import { motion } from 'framer-motion';
const steps = [['1–2', 'Pilot · 3 cost centres'], ['3–6', 'All 8 + approvals'], ['7–8', 'Audit sign-off'], ['9–10', 'Group rollout']];
export function DecisionScene() {
  return (
    <motion.div className="scene" style={{ color: 'var(--paper)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }}>
      <motion.div style={{ position: 'absolute', inset: 0, background: 'var(--navy)', originY: 1, zIndex: -1 }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }} />
      <motion.div className="fd" style={{ fontSize: '5.6vw', fontWeight: 700 }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>10 weeks to go-live.</motion.div>
      <div style={{ display: 'flex', gap: '0.6vw', marginTop: '1.6vw' }}>
        {steps.map((s, i) => (
          <motion.div key={s[0]} style={{ flex: 1, borderTop: '0.5vw solid var(--gold)', paddingTop: '0.8vw', originX: 0 }} initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ delay: 1 + i * 0.3, duration: 0.4 }}>
            <div className="fm" style={{ fontSize: '1.3vw', color: 'var(--gold)' }}>WEEKS {s[0]}</div>
            <div style={{ fontSize: '1.7vw' }}>{s[1]}</div>
          </motion.div>
        ))}
      </div>
      <motion.div className="fm" style={{ fontSize: '1.4vw', marginTop: '1vw', opacity: 0.75 }} initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay: 2.3 }}>Live for the January 2027 close</motion.div>
      <motion.div className="fd" style={{ fontSize: '6.4vw', fontWeight: 800, marginTop: '3vw', lineHeight: 1.05 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.8, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
        Decision: <span style={{ color: 'var(--gold)' }}>approve the pilot.</span>
      </motion.div>
      <motion.div style={{ fontSize: '2vw', marginTop: '1vw' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.6 }}>€95k · starts 4 January 2027 · Owner: Thomas Petit, Finance Lead</motion.div>
      <motion.div style={{ position: 'absolute', left: '7vw', right: '7vw', bottom: '4vw', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '0.12vw solid rgba(250,247,242,.3)', paddingTop: '1.4vw' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 4.4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2vw' }}>
          <svg viewBox="0 0 40 40" style={{ width: '3.4vw' }}><path d="M4 28 L20 8 L36 28 L20 20 Z" fill="#E9C46A" /></svg>
          <span className="fd" style={{ fontSize: '2.6vw', fontWeight: 700 }}>Kestrel Facilities</span>
        </div>
        <span className="fm" style={{ fontSize: '1.4vw', opacity: 0.75 }}>Budget vs Actuals Cockpit</span>
      </motion.div>
    </motion.div>
  );
}
