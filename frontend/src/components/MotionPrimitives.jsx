import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const EASE_ENTER = [0.22, 1, 0.36, 1];
export const EASE_UI = [0.2, 0.8, 0.2, 1];

export function PageTransition({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_ENTER }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveCard({ children, className = '', onClick, delay = 0, ...props }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      {...props}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: EASE_ENTER }}
      whileHover={onClick && !reduced ? { y: -2, transition: { duration: 0.16, ease: EASE_UI } } : undefined}
      whileTap={onClick && !reduced ? { scale: 0.99, transition: { duration: 0.09 } } : undefined}
      onClick={onClick}
      className={`ps-surface ${onClick ? 'cursor-pointer hover:border-white/25 transition-colors' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function ScoreRing({ value = 0, max = 100, size = 104, stroke = 8, label = 'Score' }) {
  const reduced = useReducedMotion();
  const pct = Math.max(0, Math.min(100, (value / Math.max(max, 1)) * 100));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const targetOffset = circumference * (1 - pct / 100);
  const [displayVal, setDisplayVal] = useState(reduced ? Math.round(value) : 0);

  useEffect(() => {
    if (reduced) {
      setDisplayVal(Math.round(value));
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 700;
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayVal(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#c6f19d"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: reduced ? targetOffset : circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.75, ease: EASE_ENTER }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-medium tracking-tight text-white ps-mono">{displayVal}</span>
        <span className="text-[11px] text-[#9aa39a]">{label}</span>
      </div>
    </div>
  );
}

export function AnimatedBar({ percent = 0, height = 6, color = '#c6f19d' }) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="w-full rounded-full overflow-hidden"
      style={{ height, backgroundColor: 'rgba(255,255,255,0.09)' }}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: reduced ? `${clamped}%` : '0%' }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: EASE_ENTER }}
      />
    </div>
  );
}

export function AudioVisualizer({ levels = [], active = false, color = '#c6f19d', className = '' }) {
  const reduced = useReducedMotion();
  const bars = levels.length ? levels : Array(16).fill(0.14);
  return (
    <div
      className={`flex items-center gap-1 h-8 ${className}`}
      aria-hidden="true"
    >
      {bars.map((lvl, idx) => {
        const h = active && !reduced ? Math.max(4, Math.round(lvl * 28)) : 4;
        return (
          <motion.span
            key={idx}
            animate={{ height: h, opacity: active ? 0.95 : 0.35 }}
            transition={{ duration: 0.08, ease: 'linear' }}
            className="w-1 rounded-full"
            style={{ backgroundColor: color }}
          />
        );
      })}
    </div>
  );
}

export function LivePulseDot({ active = true, label = 'Live' }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#c6f19d] ps-mono">
      <span className="relative flex h-2 w-2">
        {active && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#c6f19d] opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${active ? 'bg-[#c6f19d]' : 'bg-[#9aa39a]'}`} />
      </span>
      {label}
    </span>
  );
}
