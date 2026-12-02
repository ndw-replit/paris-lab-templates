import { motion } from 'framer-motion';
import { Count } from '../Count';
const rows = [
  { n: 5, label: 'days', t: 0.5 },
  { n: 9, label: 'spreadsheets', t: 1.5 },
  { n: 40, label: 'hours of chasing', t: 2.5 },
];
export function PainScene() {
  return (
    <motion.div className="scene" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: '-6vw', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } }}>
      <motion.div className="fm" style={{ fontSize: '1.6vw', letterSpacing: '0.2em', color: 'var(--ink2)' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>KESTREL FACILITIES · FINANCE</motion.div>
      <motion.div className="fd" style={{ fontSize: '6vw', fontWeight: 700, marginTop: '1.5vw' }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>Month-end:</motion.div>
      <div style={{ marginTop: '1.5vw' }}>
        {rows.map((r) => (
          <motion.div key={r.label} className="fd" style={{ fontSize: '6.4vw', fontWeight: 800, lineHeight: 1.12, display: 'flex', gap: '2vw', alignItems: 'baseline' }}
            initial={{ opacity: 0, x: '8vw' }} animate={{ opacity: 1, x: 0 }} transition={{ delay: r.t, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}>
            <span style={{ position: 'relative', minWidth: '9vw', textAlign: 'right' }}>
              <motion.span style={{ position: 'absolute', left: '-0.5vw', right: '-0.5vw', bottom: '0.8vw', height: '2.4vw', background: 'var(--gold)', originX: 0, zIndex: -1 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: r.t + 0.3, duration: 0.5 }} />
              <Count to={r.n} delay={r.t} dur={0.9} />
            </span>
            <span style={{ fontWeight: 500 }}>{r.label}.</span>
          </motion.div>
        ))}
      </div>
      <div style={{ position: 'absolute', right: '7vw', top: '16vw' }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <motion.div key={i} style={{ position: 'absolute', right: i * 0.8 + 'vw', top: i * 1.6 + 'vw', width: '17vw', height: '10vw', border: '0.25vw solid var(--navy)', background: 'var(--paper)', rotate: (i % 2 ? 4 : -3) + i }}
            initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.45, duration: 0.4 }}>
            <svg viewBox="0 0 100 60" style={{ width: '100%', height: '100%' }}><path d="M2 2 L50 34 L98 2" fill="none" stroke="#1D3557" strokeWidth="3" /></svg>
            <span className="fm" style={{ position: 'absolute', right: '0.6vw', bottom: '0.4vw', fontSize: '1vw', color: 'var(--red)' }}>RE: variance?</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
