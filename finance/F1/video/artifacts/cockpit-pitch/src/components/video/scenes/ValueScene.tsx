import { motion } from 'framer-motion';
import { Count } from '../Count';
const tiles = [
  { big: '< 3', unit: 'months', label: 'payback' },
  { big: '3.3×', unit: '', label: 'year-1 ROI on €95k' },
  { big: '−70%', unit: '', label: 'analyst hours · 40 → 12 a month' },
];
export function ValueScene() {
  return (
    <motion.div className="scene" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: '-6vw', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } }}>
      <motion.div className="fm" style={{ fontSize: '1.6vw', letterSpacing: '0.2em', color: 'var(--ink2)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>THE VALUE</motion.div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3vw' }}>
        <motion.div className="fd" style={{ fontSize: '15vw', fontWeight: 800, lineHeight: 1 }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
          €<Count to={410} dur={1.6} delay={0.2} />k
        </motion.div>
        <motion.div className="fd" style={{ fontSize: '3.4vw', fontWeight: 500, paddingBottom: '2vw' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>a year</motion.div>
      </div>
      <div style={{ display: 'flex', height: '3.6vw', marginTop: '0.5vw', fontSize: '1.6vw', fontWeight: 600 }}>
        <motion.div style={{ flex: 180, background: 'var(--navy)', color: 'var(--paper)', display: 'flex', alignItems: 'center', paddingLeft: '1vw', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.6, duration: 0.7 }}>€180k finance time released</motion.div>
        <motion.div style={{ flex: 230, background: 'var(--gold)', display: 'flex', alignItems: 'center', paddingLeft: '1vw', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2.2, duration: 0.7 }}>€230k overspend caught earlier</motion.div>
      </div>
      <div style={{ display: 'flex', gap: '2vw', marginTop: '3vw' }}>
        {tiles.map((t, i) => (
          <motion.div key={t.label} style={{ flex: i === 2 ? 1.4 : 1, borderTop: '0.4vw solid var(--navy)', paddingTop: '1vw' }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.4 + i * 0.7, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
            <div className="fd" style={{ fontSize: '6vw', fontWeight: 800, lineHeight: 1 }}>{t.big}<span style={{ fontSize: '2.4vw', fontWeight: 500 }}> {t.unit}</span></div>
            <div style={{ fontSize: '1.9vw', marginTop: '0.6vw', color: 'var(--ink2)' }}>{t.label}</div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
