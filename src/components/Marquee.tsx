import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface MarqueeProps {
  items: string[];
  reverse?: boolean;
  className?: string;
}

export default function Marquee({ items, reverse = false, className }: MarqueeProps) {
  return (
    <div className={cn('flex overflow-hidden select-none gap-4 py-1.5 bg-arc-card-hi text-arc-accent font-mono text-[10px] font-bold uppercase tracking-widest', className)}>
      <motion.div
        animate={{ x: reverse ? [0, '-100%'] : ['-100%', 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="flex shrink-0 items-center justify-around gap-8 min-w-full"
      >
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap">
            {item} <span className="text-arc-teal">◆</span>
          </span>
        ))}
      </motion.div>
      <motion.div
        animate={{ x: reverse ? [0, '-100%'] : ['-100%', 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="flex shrink-0 items-center justify-around gap-8 min-w-full"
      >
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap">
            {item} <span className="text-arc-teal">◆</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}
