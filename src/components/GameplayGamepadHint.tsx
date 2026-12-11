import React from 'react';
import type { GameplayMode } from '../hooks/useGameplayGamepad';
const hints: Record<GameplayMode, string> = {
  'gakuro-island-museum': 'LS / D-pad: Walk · A: Inspect exhibit',
  'gakuro-island': 'LS / D-pad: Walk · A: Interact · Y: Island notebook',
  're-chronicle': 'LS / D-pad: Move · A: Jump · B: Dash · X: Slash · Y: Examine · LB: Switch hero · RB: Lesson · View: Map',
  'pixel-rpg': 'LS / D-pad: Move · A: Interact · B / Y: Journal · X: World map · LB / RB: Dash',
  'flight-school': 'LS / D-pad: Steer and pitch · A: Primary · B: Brake / Hover · X: View · Menu: Pause',
  'mini-rush': 'D-pad: Move / Aim · A / B: Actions · Menu: Pause',
  'academy-sports': 'LS / D-pad: Move · A: Main action / Hold shot · B: Defend · X: Pass / Item · Y: Jump · LB: Switch · RB: Signature · RT: Dash · Menu: Pause',
  basketball: 'A: Hold shot / Block · B: Pass / Steal · X: Drive · Y: Pass / Call · LB: Rebound · RB: Skill · Menu: Menu',
  dodgeball: 'A: Throw / Catch · B: Catch · X: Duck · Y: Pass · LB: Dash · LT: Jump · RB: Super · Menu: Menu',
 tennis: 'LS / D-pad: Move · A: Topspin · B: Slice · X: Lob · Y: Drop · LB: Dash · RB: Star shot · Menu: Menu',
  'star-tide': 'LS / D-pad: Move · A: Sword / Interact · B: Tool · X: Dodge · Y: Glide · Menu: Journal',
  rpg: 'LS / D-pad: Move · RS: Look · A: Interact · X: Jump · Y: Map · B / Menu: Menu · LB / RB: Turn · LT / RT: Build',
  'rpg-home': 'LS / D-pad: Move / Place · A: Select / Place · B: Menu / Cancel · LB / RB: Rotate · Y: Flip · Menu: Menu',
  vr: 'LS / D-pad: Move · RS: Look · A: Collect (hold) · X: Hold (hold) · RT: Attack · B: Crouch · LB: Decoy · RB: Item · Y: Camera · Menu: Pause',
  'vr-online': 'LS / D-pad: Move · RS: Look · A: Collect (hold) · X: Hold (hold) · RT: Attack · LT: Reload · B: Crouch · LB: Decoy · RB: Item · LS: Supply · Y: Camera · Menu: Pause',
  'vr-bomb': 'LS / D-pad: Move · A: Bomb · X: Detonate · Y: Map · B: Supply · Menu: Pause',
  race: 'LS / D-pad: Steer · LT: Brake · A / RT: Drift · B / X: Item · Menu: Menu',
  golf: 'LS / D-pad: Aim / Spin · LB / RB: Club · A: Shot / Power / Impact · B: Cancel · X: Scores · Y: Course · Menu: Menu',
};
export default function GameplayGamepadHint({mode,variant}:{mode:GameplayMode;variant?:'royale'}) {
  return <small className="xbox-gameplay-hint" aria-label="Xbox controls">Xbox · {variant==='royale'?'LS / D-pad: Move · RS: Look · RT (hold): Fire · LT: Reload · B: Crouch · LS (hold): Sprint · LB: Cover · RB: Item · RS: Supply · X (hold): Hold · Y: Camera · Menu: Pause':hints[mode]}</small>;
}
