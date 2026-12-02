export interface SceneDetails { title: string; filePath: string; }
const p = (f: string) => 'src/components/video/scenes/' + f + '.tsx';
export const SCENE_DETAILS: Record<string, SceneDetails> = {
  pain: { title: 'Month-end pain', filePath: p('PainScene') },
  october: { title: 'October in one view', filePath: p('OctoberScene') },
  cockpit: { title: 'The cockpit', filePath: p('CockpitScene') },
  value: { title: 'The value', filePath: p('ValueScene') },
  decision: { title: 'Decision', filePath: p('DecisionScene') },
};
