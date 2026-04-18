import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Info, AlertTriangle, Loader2, Copy, Check, CandlestickChart, LineChart as LineIcon, TrendingUp, TrendingDown, Wallet, ArrowDownUp } from 'lucide-react';
import { motion } from 'motion/react';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';
import CandleChart, { type Candle } from '../components/CandleChart';
import type { UTCTimestamp } from 'lightweight-charts';
import {
  useAccount,
  usePublicClient,
  useWriteContract,
  useBlockNumber,
} from 'wagmi';
import { formatUnits, parseUnits, type Address } from 'viem';
import {
  CONTRACTS,
  curveAbi,
  memeTokenAbi,
  GRADUATION_THRESHOLD,
  isContractsDeployed,
} from '../lib/contracts';
import {
  useTokenSummary,
  useNativeBalance,
  useTokenBalance,
  useQuoteBuy,
  useQuoteSell,
  useTokenAllowance,
} from '../lib/hooks';
import { cn, formatAddress, formatPrice, formatCompact } from '../lib/utils';
import { resolveImageURI } from '../lib/ipfs';

type Side = 'buy' | 'sell';

const QUICK_BUY = ['0.1', '1', '5', '10'];
const QUICK_SELL = ['25', '50', '75', '100']; // percentages

export default function TokenView() {
  const { address: tokenParam } = useParams();
  const token = tokenParam as Address | undefined;
  const { address: user } = useAccount();
  const publicClient = usePublicClient();
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const [side, setSide] = useState<Side>('buy');
  const [amount, setAmount] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { summary, refetch: refetchSummary } = useTokenSummary(token);
  const { data: balance, refetch: refetchNative } = useNativeBalance(user);
  const { data: tokenBalRaw, refetch: refetchToken } = useTokenBalance(token, user);
  const { data: tokenAllowanceRaw } = useTokenAllowance(token, user, CONTRACTS.curve);
  const tokenBal = tokenBalRaw as bigint | undefined;
  const tokenAllowance = tokenAllowanceRaw as bigint | undefined;

  useEffect(() => {
    if (blockNumber === undefined) return;
    refetchSummary();
    refetchNative();
    refetchToken();
  }, [blockNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  const amountWei = (() => {
    try { return parseUnits(amount || '0', 18); } catch { return 0n; }
  })();

  const { data: quoteBuy } = useQuoteBuy(side === 'buy' ? token : undefined, amountWei);
  const { data: quoteSell } = useQuoteSell(side === 'sell' ? token : undefined, amountWei);

  const receive = side === 'buy'
    ? (quoteBuy ? (quoteBuy as any)[0] as bigint : 0n)
    : (quoteSell ? (quoteSell as any)[0] as bigint : 0n);

  const { writeContractAsync } = useWriteContract();

  const progress = summary
    ? Math.min(100, (Number(formatUnits(summary.realReserve, 18)) /
        Number(formatUnits(GRADUATION_THRESHOLD, 18))) * 100)
    : 0;

  // Fetch Buy/Sell events for line + candle charts.
  // Strategy: chunked scan (Arc RPC may cap log ranges), client-side filter by
  // token, incremental (only delta since last scan).
  type Tick = { ts: number; price: number; blockNumber: bigint; logIndex: number };
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [chartError, setChartError] = useState<string | null>(null);
  const lastScannedRef = useRef<bigint | null>(null);
  const scanningRef = useRef(false);

  useEffect(() => {
    setTicks([]);
    setChartError(null);
    lastScannedRef.current = null;
  }, [token]);

  useEffect(() => {
    if (!publicClient || !token || !isContractsDeployed()) return;
    if (blockNumber === undefined) return;
    if (scanningRef.current) return;
    if (lastScannedRef.current !== null && blockNumber - lastScannedRef.current < 2n) return;

    let cancelled = false;
    scanningRef.current = true;

    const CHUNK = 10_000n;
    const PARALLEL = 6;

    (async () => {
      try {
        const toBlock = blockNumber;
        const deployBlock = CONTRACTS.curveDeployBlock;
        const fromBlock = lastScannedRef.current !== null
          ? lastScannedRef.current + 1n
          : (deployBlock > 0n ? deployBlock : 0n);
        if (fromBlock > toBlock) { scanningRef.current = false; return; }

        const tokenLower = token.toLowerCase();

        // Build all chunk ranges.
        const ranges: Array<[bigint, bigint]> = [];
        for (let start = fromBlock; start <= toBlock; start += CHUNK) {
          const end = start + CHUNK - 1n > toBlock ? toBlock : start + CHUNK - 1n;
          ranges.push([start, end]);
        }

        const processRange = async ([start, end]: [bigint, bigint]) => {
          const [buys, sells] = await Promise.all([
            publicClient.getContractEvents({
              address: CONTRACTS.curve, abi: curveAbi, eventName: 'Buy',
              fromBlock: start, toBlock: end,
            }),
            publicClient.getContractEvents({
              address: CONTRACTS.curve, abi: curveAbi, eventName: 'Sell',
              fromBlock: start, toBlock: end,
            }),
          ]);
          const matches: any[] = [];
          for (const e of [...buys, ...sells]) {
            if ((e as any).args?.token?.toLowerCase() === tokenLower) matches.push(e);
          }
          if (matches.length === 0) return;

          const uniqueBlocks = Array.from(new Set(matches.map((e) => e.blockNumber as bigint)));
          const blockMap = new Map<bigint, number>();
          await Promise.all(uniqueBlocks.map(async (bn) => {
            const b = await publicClient.getBlock({ blockNumber: bn });
            blockMap.set(bn, Number(b.timestamp));
          }));
          if (cancelled) return;

          const newTicks: Tick[] = matches.map((e) => ({
            ts: blockMap.get(e.blockNumber as bigint) ?? 0,
            price: Number(formatUnits(e.args.newPrice ?? 0n, 18)),
            blockNumber: e.blockNumber as bigint,
            logIndex: e.logIndex ?? 0,
          }));
          setTicks((prev) => {
            const merged = [...prev, ...newTicks];
            merged.sort((a, b) => {
              if (a.blockNumber !== b.blockNumber) return Number(a.blockNumber - b.blockNumber);
              return a.logIndex - b.logIndex;
            });
            return merged;
          });
        };

        // Run ranges in parallel waves.
        for (let i = 0; i < ranges.length; i += PARALLEL) {
          if (cancelled) return;
          await Promise.all(ranges.slice(i, i + PARALLEL).map(processRange));
        }

        lastScannedRef.current = toBlock;
        setChartError(null);
      } catch (e: any) {
        console.warn('[TokenView] event fetch failed', e);
        setChartError(e?.shortMessage ?? e?.message ?? 'Failed to load trade history');
      } finally {
        scanningRef.current = false;
      }
    })();
    return () => { cancelled = true; };
  }, [publicClient, token, blockNumber]);

  const priceChangePct = useMemo(() => {
    if (!summary || ticks.length < 2) return null;
    const first = ticks[0].price;
    const last = summary.priceUSDC;
    if (first <= 0) return null;
    return ((last - first) / first) * 100;
  }, [ticks, summary]);

  const [chartMode, setChartMode] = useState<'line' | 'candle'>('candle');
  const [bucketSec, setBucketSec] = useState(60); // 1m default

  // Line data: raw ticks indexed by timestamp.
  const lineData = useMemo(() => ticks.map((t) => ({ t: t.ts, price: t.price })), [ticks]);

  // OHLC candles bucketed by bucketSec.
  const candleData = useMemo<Candle[]>(() => {
    if (!ticks.length) return [];
    const byBucket = new Map<number, Tick[]>();
    for (const t of ticks) {
      const key = Math.floor(t.ts / bucketSec) * bucketSec;
      const arr = byBucket.get(key) ?? [];
      arr.push(t);
      byBucket.set(key, arr);
    }
    const keys = [...byBucket.keys()].sort((a, b) => a - b);
    const out: Candle[] = [];
    let lastClose: number | undefined;
    for (const k of keys) {
      const bucket = byBucket.get(k)!;
      const open = lastClose ?? bucket[0].price;
      const close = bucket[bucket.length - 1].price;
      let high = Math.max(open, close);
      let low = Math.min(open, close);
      for (const tick of bucket) {
        if (tick.price > high) high = tick.price;
        if (tick.price < low) low = tick.price;
      }
      out.push({ time: k as UTCTimestamp, open, high, low, close });
      lastClose = close;
    }
    return out;
  }, [ticks, bucketSec]);

  const handleTrade = async () => {
    setError(null);
    if (!user || !publicClient || !token || !summary) return;
    if (amountWei === 0n) return;

    try {
      setIsBusy(true);
      if (side === 'buy') {
        // Native USDC: just send value — no approval needed.
        const h = await writeContractAsync({
          address: CONTRACTS.curve,
          abi: curveAbi,
          functionName: 'buy',
          args: [token, 0n],
          value: amountWei,
        } as any);
        await publicClient.waitForTransactionReceipt({ hash: h });
      } else {
        if ((tokenAllowance ?? 0n) < amountWei) {
          const h = await writeContractAsync({
            address: token,
            abi: memeTokenAbi,
            functionName: 'approve',
            args: [CONTRACTS.curve, amountWei],
          } as any);
          await publicClient.waitForTransactionReceipt({ hash: h });
        }
        const h = await writeContractAsync({
          address: CONTRACTS.curve,
          abi: curveAbi,
          functionName: 'sell',
          args: [token, amountWei, 0n],
        } as any);
        await publicClient.waitForTransactionReceipt({ hash: h });
      }
      setAmount('');
      refetchSummary(); refetchNative(); refetchToken();
    } catch (e: any) {
      setError(e?.shortMessage ?? e?.message ?? 'Transaction failed');
    } finally {
      setIsBusy(false);
    }
  };

  const handleQuickAmount = (chip: string) => {
    if (side === 'buy') {
      setAmount(chip);
    } else if (tokenBal) {
      const pct = BigInt(chip);
      const tokensIn = (tokenBal * pct) / 100n;
      setAmount(formatUnits(tokensIn, 18));
    }
  };

  const copyAddr = async () => {
    if (!token) return;
    await navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!token) return <div className="text-xs font-mono text-arc-muted">Invalid token.</div>;

  if (!summary) {
    return (
      <div className="py-8 text-center text-[11px] font-mono text-arc-muted">
        {isContractsDeployed() ? 'Loading token…' : 'Contracts not deployed.'}
      </div>
    );
  }

  const balLabel = side === 'buy'
    ? `${balance ? Number(formatUnits(balance.value, 18)).toFixed(4) : '—'} USDC`
    : `${tokenBal !== undefined ? formatCompact(Number(formatUnits(tokenBal, 18))) : '—'} ${summary.symbol}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-1.5 text-arc-muted hover:text-white text-xs font-mono">
          <ArrowLeft className="w-3.5 h-3.5" /> BACK
        </Link>
        <div className="flex items-center gap-1.5">
          <button
            onClick={copyAddr}
            className="flex items-center gap-1 px-2 py-1 bg-arc-card border border-arc-border rounded text-[10px] font-mono text-arc-muted hover:text-white"
          >
            {copied ? <Check className="w-3 h-3 text-arc-success" /> : <Copy className="w-3 h-3" />}
            {formatAddress(token)}
          </button>
          <a
            href={`https://testnet.arcscan.app/address/${token}`}
            target="_blank" rel="noopener noreferrer"
            className="p-1.5 bg-arc-card border border-arc-border rounded hover:bg-white/5"
          >
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Header card */}
          <div className="bg-arc-card border border-arc-border rounded-2xl overflow-hidden">
            <div className="p-5 flex gap-5">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-arc-bg border border-arc-border overflow-hidden shrink-0 ring-1 ring-white/5">
                {summary.imageURI && (
                  <img
                    src={resolveImageURI(summary.imageURI)}
                    alt={summary.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl md:text-3xl font-bold truncate leading-tight">{summary.name}</h1>
                    {priceChangePct !== null && (
                      <span
                        className={cn(
                          'flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold',
                          priceChangePct >= 0
                            ? 'bg-arc-teal/15 text-arc-teal'
                            : 'bg-arc-danger/15 text-arc-danger'
                        )}
                      >
                        {priceChangePct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {priceChangePct >= 0 ? '+' : ''}{priceChangePct.toFixed(2)}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-arc-accent tracking-widest">${summary.symbol}</p>
                  <p className="text-xs text-arc-muted line-clamp-2 mt-1.5">{summary.description || 'No description.'}</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl md:text-4xl font-bold font-mono text-arc-accent tabular-nums">
                    {formatPrice(summary.priceUSDC)}
                  </span>
                  <span className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">USDC</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 border-t border-arc-border divide-x divide-arc-border bg-arc-bg/30">
              <StatCell label="Market Cap" value={`$${formatCompact(summary.marketCapUSDC)}`} />
              <StatCell label="Reserve" value={`$${formatCompact(Number(formatUnits(summary.realReserve, 18)))}`} />
              <StatCell
                label="Creator"
                value={formatAddress(summary.creator)}
                mono
                href={`https://testnet.arcscan.app/address/${summary.creator}`}
              />
            </div>
          </div>

          {/* Chart */}
          <div className="bg-arc-card border border-arc-border rounded-2xl p-4 h-[34rem] flex flex-col">
            <div className="flex items-center justify-between mb-3 gap-2">
              <div className="flex items-center gap-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-xs font-mono text-arc-text uppercase tracking-widest font-bold">{summary.symbol}</h3>
                  <span className="text-[10px] font-mono text-arc-muted uppercase">/ USDC</span>
                </div>
                <span className="text-[10px] font-mono text-arc-muted px-2 py-0.5 bg-arc-bg/60 border border-arc-border rounded">
                  {ticks.length} {ticks.length === 1 ? 'trade' : 'trades'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {/* Timeframe (candle only) */}
                {chartMode === 'candle' && (
                  <div className="flex gap-0.5 p-0.5 bg-arc-bg border border-arc-border rounded-md">
                    {[
                      { label: '1m', v: 60 },
                      { label: '5m', v: 300 },
                      { label: '15m', v: 900 },
                      { label: '1h', v: 3600 },
                      { label: '1d', v: 86400 },
                    ].map((tf) => (
                      <button
                        key={tf.v}
                        onClick={() => setBucketSec(tf.v)}
                        className={cn(
                          'px-2 py-1 text-[10px] font-mono font-bold rounded transition-colors',
                          bucketSec === tf.v
                            ? 'bg-arc-accent text-arc-bg'
                            : 'text-arc-muted hover:text-white hover:bg-white/5'
                        )}
                      >{tf.label}</button>
                    ))}
                  </div>
                )}
                {/* Line / Candle toggle */}
                <div className="flex gap-0.5 p-0.5 bg-arc-bg border border-arc-border rounded-md">
                  <button
                    onClick={() => setChartMode('line')}
                    title="Line"
                    className={cn(
                      'p-1.5 rounded transition-colors',
                      chartMode === 'line'
                        ? 'bg-arc-accent text-arc-bg'
                        : 'text-arc-muted hover:text-white hover:bg-white/5'
                    )}
                  ><LineIcon className="w-3.5 h-3.5" /></button>
                  <button
                    onClick={() => setChartMode('candle')}
                    title="Candles"
                    className={cn(
                      'p-1.5 rounded transition-colors',
                      chartMode === 'candle'
                        ? 'bg-arc-accent text-arc-bg'
                        : 'text-arc-muted hover:text-white hover:bg-white/5'
                    )}
                  ><CandlestickChart className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-0">
              {ticks.length < 2 ? (
                <div className="h-full flex flex-col items-center justify-center gap-1 text-[11px] font-mono text-arc-muted text-center px-4">
                  {chartError ? (
                    <>
                      <span className="text-arc-danger">Chart unavailable</span>
                      <span className="text-[10px] opacity-70">{chartError}</span>
                    </>
                  ) : ticks.length === 0 ? (
                    'No trades yet. Be the first to buy.'
                  ) : (
                    'Waiting for more trades…'
                  )}
                </div>
              ) : chartMode === 'candle' ? (
                <CandleChart data={candleData} />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData}>
                    <XAxis dataKey="t" hide />
                    <YAxis domain={['auto', 'auto']} hide />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0A0A0B', borderColor: '#2D2E33', color: '#fff', fontSize: 11 }}
                      itemStyle={{ color: '#F27D26' }}
                      labelStyle={{ display: 'none' }}
                      formatter={(v: any) => [formatPrice(Number(v)), 'Price']}
                    />
                    <Line type="monotone" dataKey="price" stroke="#F27D26" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Graduation bar */}
          <div className="bg-arc-card border border-arc-border rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[10px] font-mono uppercase tracking-widest">Graduation Progress</h3>
              <span className="text-[10px] font-mono text-arc-accent">{progress.toFixed(1)}% → $10k</span>
            </div>
            <div className="h-2 bg-arc-bg rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-arc-teal to-arc-peach"
              />
            </div>
            <p className="text-[10px] text-arc-muted font-mono mt-2">
              Curve locks and migrates to a real AMM when {formatUnits(GRADUATION_THRESHOLD, 18)} USDC is raised.
            </p>
          </div>
        </div>

        {/* Trade widget */}
        <div>
          <div className="bg-arc-card border border-arc-border rounded-2xl sticky top-16 overflow-hidden shadow-xl shadow-black/20">
            {/* Tab header */}
            <div className="grid grid-cols-2 relative">
              <button
                onClick={() => { setSide('buy'); setAmount(''); }}
                className={cn(
                  'py-3 text-xs font-bold tracking-widest transition-all',
                  side === 'buy'
                    ? 'text-arc-teal bg-arc-teal/10'
                    : 'text-arc-muted hover:text-arc-text bg-arc-bg/40'
                )}
              >BUY</button>
              <button
                onClick={() => { setSide('sell'); setAmount(''); }}
                className={cn(
                  'py-3 text-xs font-bold tracking-widest transition-all',
                  side === 'sell'
                    ? 'text-arc-danger bg-arc-danger/10'
                    : 'text-arc-muted hover:text-arc-text bg-arc-bg/40'
                )}
              >SELL</button>
              <div
                className={cn(
                  'absolute bottom-0 h-[2px] w-1/2 transition-all duration-200',
                  side === 'buy' ? 'left-0 bg-arc-teal' : 'left-1/2 bg-arc-danger'
                )}
              />
            </div>

            <div className="p-4 space-y-3">
              {/* Amount input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">
                    {side === 'buy' ? 'You pay' : 'You sell'}
                  </label>
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(side === 'buy' ? (balance ? String(Number(formatUnits(balance.value, 18))) : '0') : '100')}
                    className="text-[10px] font-mono text-arc-muted hover:text-arc-accent transition-colors flex items-center gap-1"
                  >
                    <Wallet className="w-3 h-3" />
                    {balLabel}
                  </button>
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    placeholder="0.00"
                    className="w-full bg-arc-bg border border-arc-border rounded-xl pl-4 pr-20 py-4 text-2xl font-bold font-mono tabular-nums focus:outline-none focus:border-arc-accent focus:bg-arc-bg/80 transition-all"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2 py-1 bg-arc-card border border-arc-border rounded-lg">
                    <span className="text-[11px] font-mono font-bold">
                      {side === 'buy' ? 'USDC' : summary.symbol}
                    </span>
                  </div>
                </div>

                {/* Quick chips */}
                <div className="grid grid-cols-4 gap-1 pt-1">
                  {(side === 'buy' ? QUICK_BUY : QUICK_SELL).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickAmount(chip)}
                      className={cn(
                        'py-1.5 text-[10px] font-mono font-bold rounded-md border transition-all',
                        'bg-arc-bg/60 border-arc-border text-arc-muted',
                        side === 'buy'
                          ? 'hover:text-arc-teal hover:border-arc-teal/50 hover:bg-arc-teal/5'
                          : 'hover:text-arc-danger hover:border-arc-danger/50 hover:bg-arc-danger/5'
                      )}
                    >
                      {side === 'buy' ? `$${chip}` : `${chip}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Swap arrow divider */}
              <div className="flex items-center justify-center -my-1">
                <div className="p-1.5 bg-arc-bg border border-arc-border rounded-lg">
                  <ArrowDownUp className="w-3 h-3 text-arc-muted" />
                </div>
              </div>

              {/* Receive preview */}
              <div className="bg-arc-bg/60 border border-arc-border rounded-xl p-3 space-y-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">You receive</span>
                  <span className="text-[10px] font-mono text-arc-muted">
                    {side === 'buy' ? summary.symbol : 'USDC'}
                  </span>
                </div>
                <div className="text-xl font-bold font-mono tabular-nums">
                  {receive > 0n
                    ? Number(formatUnits(receive, 18)).toLocaleString(undefined, {
                        maximumFractionDigits: side === 'buy' ? 2 : 4,
                      })
                    : <span className="text-arc-muted">0.00</span>}
                </div>
                <div className="h-px bg-arc-border" />
                <div className="space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-arc-muted">Protocol fee</span>
                    <span>1.00%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-arc-muted">Network</span>
                    <span className="text-arc-accent">Arc Testnet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-arc-muted">Gas</span>
                    <span>Paid in USDC</span>
                  </div>
                </div>
              </div>

              {/* Your position (sell side, if tokens held) */}
              {side === 'sell' && tokenBal !== undefined && tokenBal > 0n && (
                <div className="bg-arc-accent/5 border border-arc-accent/20 rounded-xl p-3 space-y-1">
                  <div className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">Your position</div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm font-mono font-bold tabular-nums">
                      {formatCompact(Number(formatUnits(tokenBal, 18)))} {summary.symbol}
                    </span>
                    <span className="text-xs font-mono text-arc-muted tabular-nums">
                      ≈ ${(Number(formatUnits(tokenBal, 18)) * summary.priceUSDC).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {summary.graduated && (
                <Alert kind="error">Token graduated. Curve trading locked.</Alert>
              )}
              {error && <Alert kind="error">{error}</Alert>}

              {/* Submit */}
              <button
                onClick={handleTrade}
                disabled={isBusy || !user || summary.graduated || amountWei === 0n}
                className={cn(
                  'w-full py-3.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2',
                  'disabled:opacity-40 disabled:cursor-not-allowed',
                  side === 'buy'
                    ? 'bg-gradient-to-r from-arc-teal to-arc-teal/80 text-arc-bg hover:from-arc-teal hover:to-arc-teal shadow-lg shadow-arc-teal/20'
                    : 'bg-gradient-to-r from-arc-danger to-arc-danger/80 text-arc-bg hover:from-arc-danger hover:to-arc-danger shadow-lg shadow-arc-danger/20'
                )}
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                {!user
                  ? 'Connect wallet'
                  : amountWei === 0n
                  ? `Enter amount`
                  : `${side === 'buy' ? 'Buy' : 'Sell'} ${summary.symbol}`}
              </button>

              {side === 'buy' && (
                <div className="flex items-start gap-1.5 text-[10px] font-mono text-arc-muted pt-0.5">
                  <Info className="w-3 h-3 shrink-0 mt-0.5 text-arc-accent" />
                  <span>Native USDC — no approval needed. Executes in one transaction.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCell({
  label,
  value,
  mono,
  href,
}: {
  label: string;
  value: string;
  mono?: boolean;
  href?: string;
}) {
  const content = (
    <div className="px-4 py-3 min-w-0">
      <p className="text-[9px] font-mono text-arc-muted uppercase tracking-widest truncate">{label}</p>
      <p className={cn('text-sm font-bold truncate mt-0.5', mono && 'font-mono tabular-nums')}>
        {value}
      </p>
    </div>
  );
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group hover:bg-white/5 transition-colors"
    >
      <div className="px-4 py-3 min-w-0">
        <p className="text-[9px] font-mono text-arc-muted uppercase tracking-widest truncate">{label}</p>
        <p
          className={cn(
            'text-sm font-bold truncate mt-0.5 group-hover:text-arc-accent transition-colors',
            mono && 'font-mono tabular-nums'
          )}
        >
          {value}
        </p>
      </div>
    </a>
  ) : (
    content
  );
}

function Alert({ children, kind = 'warn' }: { children: React.ReactNode; kind?: 'warn' | 'error' }) {
  const cls = kind === 'error'
    ? 'bg-arc-danger/10 border-arc-danger/30 text-arc-danger'
    : 'bg-arc-accent/10 border-arc-accent/30 text-arc-accent';
  return (
    <div className={`flex items-start gap-1.5 p-2 rounded-lg border text-[11px] font-mono ${cls}`}>
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
      <span>{children}</span>
    </div>
  );
}
