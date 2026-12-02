import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VideoCanvas, type VideoAspectRatio, useVideoPlayer, VideoPausedContext } from '@/lib/video';
import { PainScene } from './scenes/PainScene';
import { OctoberScene } from './scenes/OctoberScene';
import { CockpitScene } from './scenes/CockpitScene';
import { ValueScene } from './scenes/ValueScene';
import { DecisionScene } from './scenes/DecisionScene';

export const SCENE_DURATIONS = { pain: 6000, october: 9000, cockpit: 9000, value: 9000, decision: 7000 };
const SCENE_COMPONENTS: Record<string, React.ComponentType> = { pain: PainScene, october: OctoberScene, cockpit: CockpitScene, value: ValueScene, decision: DecisionScene };
const VIDEO_ASPECT_RATIO: VideoAspectRatio = '16:9';

export default function VideoTemplate({ durations = SCENE_DURATIONS, loop = true, paused = false, onSceneChange }: {
  durations?: Record<string, number>; loop?: boolean; paused?: boolean; onSceneChange?: (k: string) => void;
} = {}) {
  const { currentSceneKey } = useVideoPlayer({ durations, loop, paused });
  useEffect(() => { onSceneChange?.(currentSceneKey); }, [currentSceneKey, onSceneChange]);
  const baseKey = currentSceneKey.replace(/_r[12]$/, '');
  const idx = Object.keys(SCENE_DURATIONS).indexOf(baseKey);
  const Scene = SCENE_COMPONENTS[baseKey];
  return (
    <VideoPausedContext.Provider value={paused}>
      <VideoCanvas aspectRatio={VIDEO_ASPECT_RATIO} style={{ backgroundColor: 'var(--paper)', color: 'var(--navy)' }}>
        {/* persistent ledger rules + progress highlighter (owned here for every scene index) */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent calc(4.2vw - 1px), rgba(29,53,87,.05) calc(4.2vw - 1px), rgba(29,53,87,.05) 4.2vw)' }} />
        <motion.div style={{ position: 'absolute', left: 0, top: 0, height: '0.5vw', width: '100%', background: 'var(--gold)', originX: 0, zIndex: 5 }} animate={{ scaleX: (idx + 1) / 5 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
        <AnimatePresence mode="popLayout">{Scene && <Scene key={currentSceneKey} />}</AnimatePresence>
      </VideoCanvas>
    </VideoPausedContext.Provider>
  );
}
