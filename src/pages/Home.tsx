import { Link } from 'react-router-dom';
import { Rocket, TrendingUp, Clock, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';

interface Token {
  address: string;
  name: string;
  symbol: string;
  image: string;
  marketCap: number;
  price: number;
  change24h: number;
  creator: string;
  graduated?: boolean;
}

import StatusBadge from '../components/StatusBadge';

const SAMPLE_TOKENS: Token[] = [
  {
    address: '0x1...',
    name: 'Arc Pepe',
    symbol: 'APEPE',
    image: 'https://picsum.photos/seed/pepe/400/400',
    marketCap: 45000,
    price: 0.000045,
    change24h: 12.5,
    creator: '0xabc...123',
  },
  {
    address: '0x2...',
    name: 'Circle Doge',
    symbol: 'CDOGE',
    image: 'https://picsum.photos/seed/doge/400/400',
    marketCap: 89000,
    price: 0.00089,
    change24h: -5.2,
    creator: '0xdef...456',
  },
  {
    address: '0x3...',
    name: 'USDC Rocket',
    symbol: 'ROCKET',
    image: 'https://picsum.photos/seed/rocket/400/400',
    marketCap: 12000,
    price: 0.00012,
    change24h: 120.4,
    creator: '0x789...012',
  },
];

import Marquee from '../components/Marquee';

const TRENDING_PHRASES = [
  "ARC PEPE UP 120%", 
  "CIRCLE DOGE GRADUATING SOON", 
  "USDC GAS IS THE FUTURE", 
  "NEW COIN LAUNCHED: ROCKET", 
  "TOTAL VOLUME REACHED $1.2M",
  "FAUCET ACTIVE AT CIRCLE.COM"
];

export default function Home() {
  return (
    <div className="space-y-12">
      <Marquee items={TRENDING_PHRASES} className="-mx-4 md:-mx-8 border-y border-arc-border mb-8 shadow-2xl skew-y-1" />
      
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-arc-card border border-arc-border p-8 md:p-16">
        <div className="relative z-10 max-w-2xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-bold tracking-tight leading-none mb-6"
          >
            THE NEW ERA <br />
            OF <span className="text-arc-accent italic font-serif">MEMES</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-arc-muted mb-8 leading-relaxed"
          >
            Launch on Arc Testnet for near-zero fees, paid in USDC. 
            Instant bonding curves, instant liquidity, instant vibes.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-wrap gap-4"
          >
            <Link to="/launch" className="px-8 py-4 bg-arc-accent text-arc-bg font-bold rounded-xl hover:brightness-110 transition-all flex items-center gap-2">
              <Rocket className="w-5 h-5" />
              LAUNCH A COIN
            </Link>
            <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer" className="px-8 py-4 bg-white/5 border border-arc-border text-white font-bold rounded-xl hover:bg-white/10 transition-all">
              GET TESTNET USDC
            </a>
          </motion.div>
        </div>
        
        {/* Abstract shapes for background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-arc-accent/10 blur-[100px] rounded-full" />
        <div className="absolute bottom-0 right-0 mr-40 mb-10 w-64 h-64 bg-arc-success/5 blur-[80px] rounded-full" />
      </section>

      {/* Stats/Market Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-arc-card border border-arc-border p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-arc-accent/10 flex items-center justify-center text-arc-accent">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-mono text-arc-muted uppercase tracking-wider">Total Volume</p>
            <p className="text-2xl font-bold font-mono">$1.2M USDC</p>
          </div>
        </div>
        <div className="bg-arc-card border border-arc-border p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-arc-success/10 flex items-center justify-center text-arc-success">
            <Rocket className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-mono text-arc-muted uppercase tracking-wider">Launched Today</p>
            <p className="text-2xl font-bold font-mono">42 COINS</p>
          </div>
        </div>
        <div className="bg-arc-card border border-arc-border p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-mono text-arc-muted uppercase tracking-wider">Avg. Launch Cost</p>
            <p className="text-2xl font-bold font-mono">&lt; $0.01 USDC</p>
          </div>
        </div>
      </div>

      {/* Token List */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-arc-accent" />
            TRENDING LAUNCHES
          </h2>
          <div className="flex gap-2 p-1 bg-arc-card border border-arc-border rounded-lg">
            <button className="px-4 py-1.5 text-xs font-bold rounded-md bg-arc-accent text-arc-bg">NEWEST</button>
            <button className="px-4 py-1.5 text-xs font-bold rounded-md hover:bg-white/5">MCAP</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAMPLE_TOKENS.map((token, i) => (
            <motion.div
              key={token.address}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="group"
            >
              <Link to={`/token/${token.address}`}>
                <article className="bg-arc-card border border-arc-border rounded-2xl overflow-hidden hover:border-arc-accent/50 transition-all">
                  <div className="relative aspect-square overflow-hidden">
                    <img 
                      src={token.image} 
                      alt={token.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-4 right-4 capitalize">
                      <StatusBadge status={i === 0 ? 'trending' : token.graduated ? 'graduated' : 'live'} />
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-lg leading-tight">{token.name}</h3>
                        <p className="text-xs font-mono text-arc-muted uppercase tracking-widest">{token.symbol}</p>
                      </div>
                      <div className={cn(
                        "text-sm font-mono font-bold",
                        token.change24h > 0 ? "text-arc-success" : "text-arc-danger"
                      )}>
                        {token.change24h > 0 ? '+' : ''}{token.change24h}%
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-1">
                        <p className="text-[10px] font-mono text-arc-muted uppercase">Market Cap</p>
                        <p className="font-bold font-mono">{formatCurrency(token.marketCap)}</p>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-1">
                        <p className="text-[10px] font-mono text-arc-muted uppercase">Price</p>
                        <p className="font-bold font-mono text-arc-accent">${token.price.toFixed(6)}</p>
                      </div>
                    </div>
                  </div>
                </article>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
