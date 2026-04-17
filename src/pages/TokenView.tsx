import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Share2, ExternalLink, TrendingUp, Info, History } from 'lucide-react';
import { motion } from 'motion/react';
import { cn, formatAddress, formatCurrency } from '../lib/utils';

import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';

const CHART_DATA = Array.from({ length: 20 }, (_, i) => ({
  time: i,
  price: 0.000045 + Math.random() * 0.00002 * (i > 10 ? 1 : -0.5)
}));

export default function TokenView() {
  const { address } = useParams();
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('');

  // Sample data
  const token = {
    address: address || '0x...',
    name: 'Arc Pepe',
    symbol: 'APEPE',
    image: 'https://picsum.photos/seed/pepe/800/800',
    description: 'The most legendary frog finally arrives on Arc Testnet. No gas worries, just vibrations.',
    marketCap: 45000,
    price: 0.000045,
    creator: '0xabc...123',
    reserve: 12000,
    graduated: false,
    holders: 128,
  };

  return (
    <div className="space-y-8">
      {/* breadcrumb & actions */}
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-arc-muted hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to feed
        </Link>
        <div className="flex gap-2">
          <button className="p-2 bg-arc-card border border-arc-border rounded-lg hover:bg-white/5 transition-all">
            <Share2 className="w-4 h-4" />
          </button>
          <a href={`https://testnet.arcscan.app/address/${address}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-arc-card border border-arc-border rounded-lg hover:bg-white/5 transition-all">
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content (Chart & Info) */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-arc-card border border-arc-border rounded-3xl overflow-hidden p-8 flex flex-col md:flex-row gap-8">
            <div className="w-32 h-32 md:w-48 md:h-48 rounded-2xl bg-arc-bg border border-arc-border overflow-hidden shrink-0">
              <img src={token.image} alt={token.name} className="w-full h-full object-cover" />
            </div>
            <div className="space-y-4 flex-1">
              <div>
                <h1 className="text-4xl font-bold">{token.name}</h1>
                <p className="text-xl font-mono text-arc-accent uppercase tracking-widest">{token.symbol}</p>
              </div>
              <p className="text-arc-muted leading-relaxed">
                {token.description}
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-arc-muted uppercase">Market Cap</span>
                  <span className="font-bold text-lg font-mono">{formatCurrency(token.marketCap)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-arc-muted uppercase">Price</span>
                  <span className="font-bold text-lg font-mono text-arc-accent">${token.price.toFixed(6)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-arc-muted uppercase">Current Reserve</span>
                  <span className="font-bold text-lg font-mono">{formatCurrency(token.reserve)} USDC</span>
                </div>
              </div>
            </div>
          </div>

          {/* Price Tracking Area */}
          <div className="bg-arc-card border border-arc-border rounded-3xl p-8 aspect-video flex flex-col space-y-4">
            <div className="flex items-center justify-between">
               <h3 className="text-sm font-mono text-arc-muted uppercase tracking-widest">Price History (USDC)</h3>
               <div className="flex gap-1">
                  {['1H', '4H', '1D', '1W'].map(t => (
                    <button key={t} className={cn(
                      "px-2 py-1 text-[10px] font-bold rounded",
                      t === '1H' ? "bg-arc-accent text-arc-bg" : "hover:bg-white/5"
                    )}>{t}</button>
                  ))}
               </div>
            </div>
            <div className="flex-1 min-h-0 w-full overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={CHART_DATA}>
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-arc-accent)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--color-arc-accent)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" hide />
                  <YAxis domain={['auto', 'auto']} hide />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151619', borderColor: '#2D2E33', color: '#fff' }}
                    itemStyle={{ color: '#F27D26' }}
                    labelStyle={{ display: 'none' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="price" 
                    stroke="var(--color-arc-accent)" 
                    strokeWidth={3} 
                    dot={false}
                    animationDuration={2000}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="w-full h-px bg-gradient-to-r from-transparent via-arc-border to-transparent my-2" />
            <div className="grid grid-cols-4 gap-8 w-full text-center">
               <div>
                  <p className="text-[10px] font-mono text-arc-muted uppercase">1H</p>
                  <p className="font-bold text-arc-success font-mono">+4.2%</p>
               </div>
               <div>
                  <p className="text-[10px] font-mono text-arc-muted uppercase">24H</p>
                  <p className="font-bold text-arc-success font-mono">+12.5%</p>
               </div>
               <div>
                  <p className="text-[10px] font-mono text-arc-muted uppercase">Vol (24h)</p>
                  <p className="font-bold font-mono">$8,240</p>
               </div>
               <div>
                  <p className="text-[10px] font-mono text-arc-muted uppercase">Holders</p>
                  <p className="font-bold font-mono">{token.holders}</p>
               </div>
            </div>
          </div>

          {/* History */}
          <section className="space-y-4">
             <h3 className="text-xl font-bold flex items-center gap-2">
                <History className="w-5 h-5 text-arc-accent" />
                RECENT ACTIVITY
             </h3>
             <div className="bg-arc-card border border-arc-border rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-white/5 text-[10px] font-mono text-arc-muted uppercase border-b border-arc-border">
                    <tr>
                      <th className="p-4">Type</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">USDC</th>
                      <th className="p-4">Buyer/Seller</th>
                      <th className="p-4">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-arc-border">
                    {[1, 2, 3, 4].map((i) => (
                      <tr key={i} className="hover:bg-white/5 transition-colors cursor-pointer text-sm">
                        <td className="p-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                            i % 2 === 0 ? "bg-arc-success/10 text-arc-success" : "bg-arc-danger/10 text-arc-danger"
                          )}>
                            {i % 2 === 0 ? 'BUY' : 'SELL'}
                          </span>
                        </td>
                        <td className="p-4 font-mono">1,200.00 {token.symbol}</td>
                        <td className="p-4 font-mono font-bold">$0.54</td>
                        <td className="p-4 font-mono text-arc-muted">{formatAddress('0x' + i.toString().repeat(40))}</td>
                        <td className="p-4 text-arc-muted">2m ago</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
             </div>
          </section>
        </div>

        {/* Sidebar (Swap Widget) */}
        <div className="space-y-6">
          <div className="bg-arc-card border border-arc-border rounded-3xl p-6 sticky top-24">
            <div className="flex gap-2 p-1 bg-arc-bg border border-arc-border rounded-xl mb-6">
              <button 
                onClick={() => setTradeType('buy')}
                className={cn(
                  "flex-1 py-2 font-bold rounded-lg transition-all",
                  tradeType === 'buy' ? "bg-arc-accent text-arc-bg shadow-lg" : "text-arc-muted hover:text-white"
                )}
              >
                BUY
              </button>
              <button 
                onClick={() => setTradeType('sell')}
                className={cn(
                  "flex-1 py-2 font-bold rounded-lg transition-all",
                  tradeType === 'sell' ? "bg-arc-accent text-arc-bg shadow-lg" : "text-arc-muted hover:text-white"
                )}
              >
                SELL
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between pl-1">
                  <label className="text-[10px] font-mono text-arc-muted uppercase tracking-widest leading-none">
                    {tradeType === 'buy' ? 'Pay with USDC' : `Sell ${token.symbol}`}
                  </label>
                  <span className="text-[10px] font-mono text-arc-muted uppercase leading-none">Balance: 0.00</span>
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    placeholder="0.00"
                    className="w-full bg-arc-bg border border-arc-border rounded-xl px-4 py-4 text-xl font-bold font-mono focus:outline-none focus:border-arc-accent transition-colors"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-arc-muted group-focus-within:text-arc-accent">
                    {tradeType === 'buy' ? 'USDC' : token.symbol}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-arc-muted">You receive</span>
                  <span className="font-bold font-mono">
                    {tradeType === 'buy' ? '0.00 ' + token.symbol : '$0.00 USDC'}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-arc-muted">Price impact</span>
                  <span className="text-arc-success">0.02%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-arc-muted">Slippage</span>
                  <span className="font-mono">1.0%</span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-arc-accent/5 rounded-xl border border-arc-accent/10">
                <Info className="w-4 h-4 text-arc-accent shrink-0 mt-0.5" />
                <p className="text-[10px] text-arc-muted leading-tight">
                  Gas paid in USDC on Arc. Estimated cost: <span className="text-arc-accent">&lt; $0.0001</span>. Settlement is instant.
                </p>
              </div>

              <button className={cn(
                "w-full py-4 font-bold rounded-xl transition-all flex items-center justify-center gap-2",
                tradeType === 'buy' ? "bg-arc-accent text-arc-bg hover:brightness-110 shadow-xl shadow-arc-accent/10" : "bg-white text-black hover:bg-white/90"
              )}>
                {tradeType === 'buy' ? 'EXECUTE BUY' : 'EXECUTE SELL'}
              </button>
            </div>
          </div>

          {/* Graduation Progress */}
          <div className="bg-arc-card border border-arc-border rounded-3xl p-6">
             <div className="flex items-center justify-between mb-4">
               <h3 className="font-bold text-sm tracking-tight uppercase">Graduation Progress</h3>
               <span className="text-xs font-mono text-arc-accent">12.5%</span>
             </div>
             <div className="h-2 bg-arc-bg border border-arc-border rounded-full overflow-hidden mb-4">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '12.5%' }}
                  className="h-full bg-arc-accent shadow-[0_0_10px_rgba(242,125,38,0.5)]"
                />
             </div>
             <p className="text-[10px] text-arc-muted uppercase tracking-tighter leading-tight">
                When market cap reaches <span className="text-white">$10,000 USDC</span>, all liquidity migrates to an AMM and the curve graduates.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BarChart3Icon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3v18h18" />
      <path d="M18 17V9" />
      <path d="M13 17V5" />
      <path d="M8 17v-3" />
    </svg>
  );
}
