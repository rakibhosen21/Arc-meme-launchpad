import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, CheckCircle2, Loader2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { parseUnits, formatUnits, decodeEventLog, type Address } from 'viem';
import { CONTRACTS, factoryAbi, LAUNCH_FEE, isContractsDeployed } from '../lib/contracts';
import { useNativeBalance } from '../lib/hooks';
import ImageUploader from '../components/ImageUploader';

type Phase = 'form' | 'launching' | 'done';

export default function Launch() {
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const { data: balance } = useNativeBalance(address);
  const [phase, setPhase] = useState<Phase>('form');
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    ticker: '',
    description: '',
    image: '',
    initialBuy: '0',
  });

  const initialBuyWei = (() => {
    try { return parseUnits(form.initialBuy || '0', 18); } catch { return 0n; }
  })();
  const totalValue = LAUNCH_FEE + initialBuyWei;

  const { writeContractAsync } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { data: receipt } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    if (!receipt) return;
    for (const log of receipt.logs) {
      try {
        const parsed = decodeEventLog({ abi: factoryAbi, data: log.data, topics: log.topics });
        if (parsed.eventName === 'CoinLaunched') {
          const tokenAddr = (parsed.args as any).token as Address;
          setPhase('done');
          setTimeout(() => navigate(`/token/${tokenAddr}`), 900);
          return;
        }
      } catch { /* not ours */ }
    }
  }, [receipt, navigate]);

  const handleLaunch = async () => {
    if (!isContractsDeployed()) { setError('Contracts not deployed.'); return; }
    if (!address) { setError('Connect a wallet first.'); return; }
    setError(null);
    try {
      setPhase('launching');
      const hash = await writeContractAsync({
        address: CONTRACTS.factory,
        abi: factoryAbi,
        functionName: 'launchCoin',
        args: [form.name, form.ticker, form.image, form.description],
        value: totalValue,
      } as any);
      setTxHash(hash);
    } catch (e: any) {
      setError(e?.shortMessage ?? e?.message ?? 'Transaction failed');
      setPhase('form');
    }
  };

  const formValid = form.name.trim().length > 0 && form.ticker.trim().length > 0;
  const balanceWei = balance?.value ?? 0n;
  const insufficient = isConnected && balanceWei < totalValue;
  const isBusy = phase === 'launching' || phase === 'done';

  return (
    <div className="max-w-xl mx-auto py-4">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1.5 text-arc-muted hover:text-white transition-colors text-xs font-mono mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> BACK
      </button>

      <AnimatePresence mode="wait">
        <motion.div
          key="form"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <header className="space-y-1">
            <p className="inline-block text-[10px] font-mono text-arc-accent tracking-widest uppercase arc-tag">
              DEPLOY · ARC TESTNET
            </p>
            <h1 className="text-2xl font-bold tracking-tight">
              FORGE A <span className="text-arc-peach italic">TOKEN</span>
            </h1>
          </header>

          <form
            onSubmit={(e) => { e.preventDefault(); handleLaunch(); }}
            className="bg-arc-card border border-arc-border rounded-2xl p-5 space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name">
                <input
                  required
                  type="text"
                  placeholder="Arc Pepe"
                  className="w-full bg-arc-bg border border-arc-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-arc-accent"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="Ticker">
                <input
                  required
                  type="text"
                  placeholder="APEPE"
                  maxLength={10}
                  className="w-full bg-arc-bg border border-arc-border rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-arc-accent"
                  value={form.ticker}
                  onChange={(e) => setForm({ ...form, ticker: e.target.value.toUpperCase() })}
                />
              </Field>
            </div>

            <Field label="Description">
              <textarea
                rows={2}
                placeholder="What is this coin about?"
                className="w-full bg-arc-bg border border-arc-border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-arc-accent"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>

            <ImageUploader value={form.image} onChange={(uri) => setForm({ ...form, image: uri })} />

            <Field label="Initial Buy (USDC, optional)">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                className="w-full bg-arc-bg border border-arc-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-arc-accent"
                value={form.initialBuy}
                onChange={(e) => setForm({ ...form, initialBuy: e.target.value })}
              />
            </Field>

            <div className="bg-arc-bg/60 border border-arc-border rounded-lg p-3 space-y-1.5 text-[11px] font-mono">
              <Row label="Supply" value="1,000,000,000" />
              <Row label="Launch fee" value={`${formatUnits(LAUNCH_FEE, 18)} USDC`} accent />
              <Row label="Initial buy" value={`${form.initialBuy || 0} USDC`} accent />
              <div className="border-t border-arc-border pt-1.5 flex justify-between">
                <span className="text-arc-muted">Total</span>
                <span className="font-bold">{formatUnits(totalValue, 18)} USDC</span>
              </div>
              <Row
                label="Your balance"
                value={balance ? `${Number(formatUnits(balanceWei, 18)).toFixed(4)} ${balance.symbol}` : '—'}
              />
            </div>

            {!isConnected && <Alert>Connect your wallet to continue.</Alert>}
            {insufficient && (
              <Alert kind="error">
                Need {formatUnits(totalValue, 18)} USDC, have {formatUnits(balanceWei, 18)}.
              </Alert>
            )}
            {error && <Alert kind="error">{error}</Alert>}

            <button
              type="submit"
              disabled={isBusy || !isConnected || insufficient || !formValid}
              className="w-full py-2.5 bg-arc-primary text-arc-bg text-sm font-bold rounded-lg hover:bg-arc-primary-hi active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {phase === 'launching' && <><Loader2 className="w-4 h-4 animate-spin" /> LAUNCHING…</>}
              {phase === 'done' && <><CheckCircle2 className="w-4 h-4" /> DEPLOYED!</>}
              {phase === 'form' && <><Rocket className="w-4 h-4" /> LAUNCH COIN</>}
            </button>
          </form>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-arc-muted">{label}</span>
      <span className={accent ? 'text-arc-accent font-bold' : 'font-bold'}>{value}</span>
    </div>
  );
}

function Alert({ children, kind = 'warn' }: { children: React.ReactNode; kind?: 'warn' | 'error' }) {
  const cls = kind === 'error'
    ? 'bg-arc-danger/10 border-arc-danger/30 text-arc-danger'
    : 'bg-arc-accent/10 border-arc-accent/30 text-arc-accent';
  return (
    <div className={`flex items-start gap-1.5 p-2.5 rounded-lg border text-[11px] font-mono ${cls}`}>
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
      <span>{children}</span>
    </div>
  );
}
