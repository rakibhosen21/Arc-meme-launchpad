import { Link } from 'react-router-dom';
import { Rocket, BarChart3, Flame } from 'lucide-react';
import { motion } from 'motion/react';
import { formatCompact, formatPrice } from '../lib/utils';
import Marquee from '../components/Marquee';
import { useTokenList, useTokenSummaries } from '../lib/hooks';
import { isContractsDeployed, GRADUATION_THRESHOLD } from '../lib/contracts';
import { resolveImageURI } from '../lib/ipfs';
import type { Address } from 'viem';
import { formatUnits } from 'viem';

const TICKER = [
  'ARCFORGE · USDC-NATIVE LAUNCHPAD',
  'VIRTUAL-RESERVE BONDING CURVES',
  'GRADUATION AT $10,000 RAISED',
  'GAS PAID IN USDC',
  '1% FEE PER TRADE',
];

export default function Home() {
  const { data: tokenList, isLoading: listLoading } = useTokenList(0n, 48n);
  const addrs = (tokenList as readonly Address[] | undefined) ?? [];
  const { summaries, isLoading: summariesLoading } = useTokenSummaries(addrs);
  const isLoading = listLoading || summariesLoading;

  const totalReserve = summaries.reduce(
    (sum, s) => sum + Number(formatUnits(s.realReserve, 18)),
    0
  );
  const graduated = summaries.filter((s) => s.graduated).length;

  return (
    <div className="space-y-6">
      <Marquee items={TICKER} className="-mx-4 border-y border-arc-border" />

      {/* Dawn hero — matches arc.network */}
      <section className="relative overflow-hidden rounded-2xl border border-arc-border arc-dawn p-6 md:p-10">
        <span className="inline-block text-[10px] font-mono text-arc-accent tracking-widest uppercase mb-3 arc-tag">
          ARC L1 · MEME LAUNCHPAD
        </span>
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.05] max-w-2xl">
          FORGE THE NEXT <br className="hidden md:block" />
          <span className="text-arc-peach italic">MEME</span> ON ARC
        </h1>
        <p className="text-sm text-arc-text/80 mt-3 max-w-lg leading-relaxed">
          Stablecoin-native token launches. One transaction, zero ERC20 approvals, gas paid in USDC.
        </p>
        <div className="flex gap-2 mt-5">
          <Link
            to="/launch"
            className="flex items-center gap-1.5 px-4 py-2 bg-arc-primary text-arc-bg text-xs font-bold rounded-lg hover:bg-arc-primary-hi arc-glow transition-all"
          >
            <Rocket className="w-3.5 h-3.5" /> START BUILDING
          </Link>
          <a
            href="https://faucet.circle.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-white/5 border border-arc-border-hi text-arc-text text-xs font-bold rounded-lg hover:bg-white/10 transition-all"
          >
            GET TESTNET USDC
          </a>
        </div>
        {/* Decorative arch */}
        <svg className="hidden md:block absolute -right-10 -bottom-10 w-96 h-96 opacity-20" viewBox="0 0 200 200" fill="none">
          <path d="M20 180 Q100 20 180 180" stroke="#5DCFC9" strokeWidth="1" />
          <path d="M40 180 Q100 50 160 180" stroke="#C7CFE6" strokeWidth="1" />
          <path d="M60 180 Q100 80 140 180" stroke="#F4C79B" strokeWidth="1" />
        </svg>
      </section>

      {/* Stat strip */}
      <div className="grid grid-cols-3 gap-2">
        <Stat label="TOKENS" value={formatCompact(summaries.length)} />
        <Stat label="RESERVE" value={`$${formatCompact(totalReserve)}`} tint="accent" />
        <Stat label="GRADUATED" value={formatCompact(graduated)} tint="teal" />
      </div>

      {/* Feed header */}
      <div className="flex items-center justify-between pt-2">
        <h2 className="text-sm font-bold flex items-center gap-1.5 tracking-wide">
          <BarChart3 className="w-4 h-4 text-arc-accent" />
          <span className="arc-tag text-arc-text">LAUNCHES</span>
          <span className="text-[10px] font-mono text-arc-muted">({summaries.length})</span>
        </h2>
        <div className="flex items-center gap-1 text-[10px] font-mono text-arc-muted">
          <Flame className="w-3 h-3 text-arc-accent" /> NEWEST FIRST
        </div>
      </div>

      {!isContractsDeployed() && (
        <Banner>
          Contracts not deployed. Run <code className="bg-black/40 px-1.5 py-0.5 rounded text-arc-accent">npm run deploy:arc</code>.
        </Banner>
      )}
      {isLoading && isContractsDeployed() && (
        <p className="text-[11px] font-mono text-arc-muted">Loading launches…</p>
      )}
      {!isLoading && isContractsDeployed() && summaries.length === 0 && (
        <div className="p-10 border border-dashed border-arc-border rounded-2xl text-center text-arc-muted">
          <p className="text-xs mb-1">No tokens yet.</p>
          <Link to="/launch" className="text-arc-accent text-xs font-bold hover:underline">Be the first →</Link>
        </div>
      )}

      {/* Dense card grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {summaries.map((token, i) => {
          const progress = Math.min(100,
            (Number(formatUnits(token.realReserve, 18)) /
              Number(formatUnits(GRADUATION_THRESHOLD, 18))) * 100
          );
          return (
            <motion.div
              key={token.address}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 10) * 0.02 }}
              whileHover={{ y: -2 }}
            >
              <Link to={`/token/${token.address}`}>
                <article className="bg-arc-card border border-arc-border rounded-xl overflow-hidden hover:border-arc-primary/60 transition-all">
                  <div className="relative aspect-square bg-arc-bg">
                    {token.imageURI && (
                      <img
                        src={resolveImageURI(token.imageURI)}
                        alt={token.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {token.graduated && (
                      <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-arc-teal text-arc-bg text-[9px] font-mono font-bold rounded">
                        GRAD
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-bold text-xs truncate">{token.name}</h3>
                      <span className="text-[9px] font-mono text-arc-accent shrink-0">${token.symbol}</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-[9px] font-mono text-arc-muted uppercase">MC</span>
                      <span className="text-[11px] font-mono font-bold">${formatCompact(token.marketCapUSDC)}</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-[9px] font-mono text-arc-muted uppercase">Price</span>
                      <span className="text-[11px] font-mono font-bold text-arc-accent">{formatPrice(token.priceUSDC)}</span>
                    </div>
                    <div>
                      <div className="h-1 bg-arc-bg rounded-full overflow-hidden">
                        <div className="h-full bg-arc-teal" style={{ width: `${progress}%` }} />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-arc-muted mt-1">
                        <span>{progress.toFixed(0)}%</span>
                        <span>→ GRAD</span>
                      </div>
                    </div>
                  </div>
                </article>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, tint }: { label: string; value: string; tint?: 'accent' | 'teal' }) {
  const valueCls = tint === 'accent' ? 'text-arc-accent' : tint === 'teal' ? 'text-arc-teal' : 'text-arc-text';
  return (
    <div className="bg-arc-card border border-arc-border rounded-lg px-3 py-2">
      <p className="text-[9px] font-mono text-arc-muted uppercase tracking-widest">{label}</p>
      <p className={`text-lg font-bold font-mono ${valueCls}`}>{value}</p>
    </div>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-3 bg-arc-danger/10 border border-arc-danger/30 rounded-lg text-xs text-arc-danger font-mono">
      {children}
    </div>
  );
}
