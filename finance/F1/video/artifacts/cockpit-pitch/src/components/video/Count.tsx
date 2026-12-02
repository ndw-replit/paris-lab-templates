import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';
export function Count({ to, from = 0, dur = 1.4, delay = 0, dec = 0, fmt }: { to: number; from?: number; dur?: number; delay?: number; dec?: number; fmt?: (n: string) => string }) {
  const [v, setV] = useState(from);
  useEffect(() => { const c = animate(from, to, { duration: dur, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setV }); return () => c.stop(); }, [from, to, dur, delay]);
  const s = v.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return <span className="fm">{fmt ? fmt(s) : s}</span>;
}
