import { Link, useLocation } from 'react-router-dom';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { useEffect } from 'react';
import { Search, Wallet, LogOut, ExternalLink } from 'lucide-react';
import { cn, formatAddress } from '../lib/utils';
import { useNativeBalance } from '../lib/hooks';
import { formatUnits } from 'viem';

function ArcMark() {
  // Simplified Arc-style arch mark
  return (
    <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
      <path d="M6 26 Q16 4 26 26" stroke="var(--color-arc-primary)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M11 26 Q16 14 21 26" stroke="var(--color-arc-accent)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Header() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
const { switchChain } = useSwitchChain();

useEffect(() => {
  if (isConnected) {
    switchChain({ chainId: 5042002 });
  }
}, [isConnected]);
  const location = useLocation();
  const { data: balance } = useNativeBalance(address);

  const nav = [
    { label: 'Feed', path: '/', icon: Search },
    { label: 'Forge', path: '/launch', icon: null },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-arc-border bg-arc-bg/85 backdrop-blur-md">
      <div className="container mx-auto px-4 h-12 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 group">
            <ArcMark />
            <span className="text-base font-bold tracking-tight">
              ARC<span className="text-arc-accent">FORGE</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-0.5">
            {nav.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  location.pathname === item.path
                    ? 'bg-arc-card text-arc-primary'
                    : 'text-arc-muted hover:text-arc-text hover:bg-arc-card/50'
                )}
              >
                {item.icon && <item.icon className="w-3.5 h-3.5" />}
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-arc-card border border-arc-border rounded text-[10px] font-mono text-arc-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-arc-teal animate-pulse" />
            ARC TESTNET
          </div>

          {isConnected ? (
            <div className="flex items-center gap-1.5">
              {balance && (
                <div className="hidden md:flex flex-col items-end px-2 py-1 bg-arc-card border border-arc-border rounded">
                  <span className="text-[9px] font-mono text-arc-muted uppercase leading-none">Balance</span>
                  <span className="text-[11px] font-mono font-bold leading-tight text-arc-accent">
                    {Number(formatUnits(balance.value, balance.decimals)).toFixed(2)} {balance.symbol}
                  </span>
                </div>
              )}
              <div className="px-2 py-1 bg-arc-card border border-arc-border rounded text-[11px] font-mono">
                {formatAddress(address)}
              </div>
              <button
                onClick={() => disconnect()}
                className="p-1.5 hover:bg-arc-danger/10 hover:text-arc-danger rounded transition-colors"
                title="Disconnect"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect({ connector: connectors[0] })}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-arc-primary text-arc-bg text-xs font-bold rounded hover:bg-arc-primary-hi active:scale-95 transition-all"
            >
              <Wallet className="w-3.5 h-3.5" />
              CONNECT
            </button>
          )}

          <a
            href="https://faucet.circle.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1 px-2 py-1.5 text-[10px] font-mono text-arc-muted hover:text-arc-accent border border-arc-border rounded transition-colors"
          >
            FAUCET <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
