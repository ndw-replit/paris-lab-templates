import { motion } from 'framer-motion';
import { Count } from '../Count';
const bars = [
  { name: 'Field Operations', pct: 11.8, why: 'storm call-outs · ~€140k overtime', w: 0.98 },
  { name: 'Fleet & Vehicles', pct: 7.3, why: 'diesel +9% · two vans written off', w: 0.74 },
  { name: 'IT & Digital', pct: 6.2, why: '€61k cloud double-running', w: 0.6 },
];
export function OctoberScene() {
  return (
    <motion.div className="scene" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: '-6vw', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } }}>
      <motion.div className="fd" style={{ fontSize: '4.8vw', fontWeight: 700 }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <span className="hl">October</span> in one view
      </motion.div>
      <div style={{ display: 'flex', gap: '4vw', marginTop: '3vw' }}>
        <div style={{ flex: 1 }}>
          {bars.map((b, i) => (
            <div key={b.name} style={{ marginBottom: '2.6vw' }}>
              <motion.div style={{ fontSize: '2.2vw', fontWeight: 600 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + i * 0.4 }}>{b.name}</motion.div>
              <div style={{ position: 'relative', height: '3.4vw', marginTop: '0.6vw' }}>
                <motion.div style={{ position: 'absolute', inset: 0, width: b.w * 82 + '%', border: '0.2vw dashed var(--ink2)', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.7 + i * 0.4, duration: 0.8 }} />
                <motion.div style={{ position: 'absolute', top: '0.5vw', bottom: '0.5vw', left: 0, width: b.w * 82 * (1 + b.pct / 100) + '%', background: 'var(--navy)', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.1 + i * 0.4, duration: 1, ease: [0.16, 1, 0.3, 1] }} />
                <motion.div className="fm" style={{ position: 'absolute', left: b.w * 82 * (1 + b.pct / 100) + 1.5 + '%', top: '-0.2vw', background: 'var(--gold)', padding: '0.3vw 1vw', fontSize: '2.4vw', fontWeight: 600 }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 2 + i * 0.4, type: 'spring', stiffness: 400, damping: 18 }}>+{b.pct}%</motion.div>
              </div>
              <motion.div style={{ fontSize: '1.5vw', color: 'var(--ink2)', marginTop: '0.5vw' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 + i * 0.3 }}>{b.why}</motion.div>
            </div>
          ))}
        </div>
        <motion.div style={{ width: '27vw', background: 'var(--navy)', color: 'var(--paper)', padding: '2.5vw', alignSelf: 'flex-start' }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 4.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
          <div className="fm" style={{ fontSize: '1.3vw', letterSpacing: '0.15em', opacity: 0.7 }}>TOTAL · OCTOBER</div>
          <div className="fd" style={{ fontSize: '7vw', fontWeight: 800, color: 'var(--gold)', lineHeight: 1.05, marginTop: '0.8vw' }}><Count to={256} delay={4.4} dur={1.4} fmt={(s) => '+' + s} /><span style={{ fontSize: '3vw' }}> k€</span></div>
          <div style={{ fontSize: '1.9vw', marginTop: '0.6vw' }}>over budget</div>
          <div className="fm" style={{ fontSize: '1.4vw', marginTop: '1.6vw', opacity: 0.8 }}>4,896 k€ actual<br />4,640 k€ budget</div>
          <motion.div style={{ marginTop: '1.4vw', fontSize: '1.5vw', borderTop: '0.15vw solid rgba(250,247,242,.3)', paddingTop: '1vw' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 6 }}>Explained only after close.</motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
