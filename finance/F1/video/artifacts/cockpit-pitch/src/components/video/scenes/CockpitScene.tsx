import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
const draft = 'Field Operations +11.8%: storm call-outs drove ~€140k overtime. One-off; not expected to recur.';
const audit = [
  ['09:12', 'Email received · Field Operations owner'],
  ['09:13', 'Commentary drafted · AI'],
  ['10:41', 'Approved · Thomas Petit, Finance Lead'],
];
export function CockpitScene() {
  const [chars, setChars] = useState(0);
  useSceneTimer(Array.from({ length: 48 }, (_, i) => ({ time: 2300 + i * 45, callback: () => setChars(Math.round(((i + 1) / 48) * draft.length)) })));
  const card = { background: 'var(--paper)', border: '0.2vw solid var(--navy)', padding: '1.8vw', boxShadow: '0.6vw 0.6vw 0 rgba(29,53,87,.12)' } as const;
  const lab = { fontSize: '1.3vw', letterSpacing: '0.15em', color: 'var(--ink2)' } as const;
  return (
    <motion.div className="scene" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: '-6vw', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } }}>
      <motion.div className="fd" style={{ fontSize: '4.8vw', fontWeight: 700 }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>The <span className="hl">cockpit</span></motion.div>
      <div style={{ display: 'flex', gap: '2vw', marginTop: '2.4vw', alignItems: 'stretch' }}>
        <motion.div style={{ ...card, flex: 1 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>
          <div className="fm" style={lab}>1 · OWNER EMAIL</div>
          <div style={{ fontSize: '1.9vw', marginTop: '1vw', lineHeight: 1.35 }}>“Storm week. Crews on call-outs, lots of overtime.”</div>
          <div className="fm" style={{ fontSize: '1.2vw', marginTop: '1vw', color: 'var(--ink2)' }}>Field Operations · Gmail</div>
        </motion.div>
        <motion.div className="fd" style={{ fontSize: '4vw', alignSelf: 'center' }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.6 }}>→</motion.div>
        <motion.div style={{ ...card, flex: 1.3, background: '#fff8e6' }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8, duration: 0.6 }}>
          <div className="fm" style={lab}>2 · AI-DRAFTED COMMENTARY</div>
          <div style={{ fontSize: '1.9vw', marginTop: '1vw', lineHeight: 1.35, minHeight: '10vw' }}>{draft.slice(0, chars)}<span style={{ opacity: chars < draft.length ? 1 : 0 }}>▍</span></div>
        </motion.div>
        <motion.div className="fd" style={{ fontSize: '4vw', alignSelf: 'center' }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 4.6 }}>→</motion.div>
        <motion.div style={{ ...card, flex: 0.9, background: 'var(--navy)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }} initial={{ opacity: 0, scale: 1.3, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: -2 }} transition={{ delay: 4.9, type: 'spring', stiffness: 300, damping: 16 }}>
          <div className="fm" style={{ ...lab, color: 'var(--gold)' }}>3 · APPROVED</div>
          <div className="fd" style={{ fontSize: '2.6vw', fontWeight: 700, marginTop: '0.8vw' }}>Thomas Petit</div>
          <div style={{ fontSize: '1.6vw' }}>Finance Lead</div>
        </motion.div>
      </div>
      <div style={{ display: 'flex', gap: '3vw', marginTop: '2.6vw', alignItems: 'flex-start' }}>
        <div className="fm" style={{ flex: 1, fontSize: '1.5vw' }}>
          <div style={{ ...lab, marginBottom: '0.6vw' }}>AUDIT TRAIL</div>
          {audit.map((a, i) => (
            <motion.div key={a[0]} style={{ display: 'flex', gap: '2vw', padding: '0.5vw 0', borderBottom: '0.12vw solid var(--rule)' }} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 5.6 + i * 0.5 }}>
              <span style={{ color: 'var(--ink2)' }}>{a[0]}</span><span>{a[1]}</span>
            </motion.div>
          ))}
        </div>
        <motion.div className="fd" style={{ fontSize: '4vw', fontWeight: 800, textAlign: 'right', lineHeight: 1 }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 7.2, duration: 0.6 }}>
          Ready by<br /><span className="hl">day 2</span>
        </motion.div>
      </div>
    </motion.div>
  );
}
