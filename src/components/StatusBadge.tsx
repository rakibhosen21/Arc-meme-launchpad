import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function StatusBadge({ status }: { status: 'live' | 'graduated' | 'trending' }) {
  const configs = {
    live: {
      color: 'bg-arc-success',
      text: 'BONDING',
      glow: 'shadow-[0_0_8px_rgba(0,255,0,0.5)]'
    },
    graduated: {
      color: 'bg-blue-500',
      text: 'GRADUATED',
      glow: 'shadow-[0_0_8px_rgba(59,130,246,0.5)]'
    },
    trending: {
      color: 'bg-arc-accent',
      text: 'TRENDING',
      glow: 'shadow-[0_0_8px_rgba(242,125,38,0.5)]'
    }
  };

  const config = configs[status];

  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2 py-0.5 rounded border border-white/10 bg-black/40 backdrop-blur-md text-[10px] font-mono font-bold uppercase",
      config.glow
    )}>
      <motion.div 
        animate={{ opacity: [1, 0.5, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className={cn("w-1.5 h-1.5 rounded-full", config.color)} 
      />
      {config.text}
    </div>
  );
}
