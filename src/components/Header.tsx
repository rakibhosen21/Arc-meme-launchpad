import { Link, useLocation } from 'react-router-dom';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { Rocket, Search, Wallet, LogOut } from 'lucide-react';
import { cn, formatAddress } from '../lib/utils';

export default function Header() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const location = useLocation();

  const navItems = [
    { label: 'Explore', path: '/', icon: Search },
    { label: 'Launch', path: '/launch', icon: Rocket },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-arc-border bg-arc-bg/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-arc-accent rounded flex items-center justify-center rotate-3 group-hover:rotate-0 transition-transform">
              <Rocket className="w-5 h-5 text-arc-bg" />
            </div>
            <span className="text-xl font-bold tracking-tight">
              ARC<span className="text-arc-accent">PAD</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors",
                  location.pathname === item.path
                    ? "bg-arc-card text-arc-accent"
                    : "text-arc-muted hover:text-white hover:bg-arc-card/50"
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-arc-card border border-arc-border rounded-full text-xs font-mono text-arc-muted">
            <div className="w-2 h-2 rounded-full bg-arc-success animate-pulse" />
            ARC TESTNET
          </div>

          {isConnected ? (
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end mr-2">
                <span className="text-xs font-mono text-arc-muted uppercase leading-none mb-1">Connected</span>
                <span className="text-sm font-medium">{formatAddress(address)}</span>
              </div>
              <button
                onClick={() => disconnect()}
                className="p-2 hover:bg-arc-danger/10 hover:text-arc-danger rounded-md transition-colors"
                title="Disconnect"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect({ connector: connectors[0] })}
              className="flex items-center gap-2 px-6 py-2 bg-arc-accent text-arc-bg font-bold rounded-md hover:brightness-110 active:scale-95 transition-all"
            >
              <Wallet className="w-4 h-4" />
              CONNECT
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
