import {assetUrl} from '../../../utils/assetPaths';
import type {YardHen} from './yardHens';

const henArt='sprites/frontier-quarter/codex/webp/codex/cx-000007.webp';
// Foot anchors measured from the original alpha silhouettes (one 627 px tile
// per direction). Scale 56 in the 80×40 yard geometry gives ~35 px body height.
const anchors=[[.4753,.8086],[.5112,.8102],[.4785,.8054],[.5191,.8102]] as const;
function HenFrame({frame,size,x=0,y=0}:{frame:YardHen['frame'];size:number;x?:number;y?:number}){
 return <svg x={x} y={y} width={size} height={size} viewBox={`${frame%2} ${Math.floor(frame/2)} 1 1`} overflow="hidden" aria-hidden="true">
  <image href={assetUrl(henArt)} width={2} height={2}/>
 </svg>;
}
export function HenYardActor({hen}:{hen:YardHen}){
 const [x,y]=anchors[hen.frame],size=56;
 return <g data-yard-hen={hen.cell} data-hen-frame={hen.frame} transform={`translate(0 ${-hen.height})`} pointerEvents="none" aria-hidden="true">
  <ellipse rx={10} ry={4} fill="#273122" opacity=".22"/>
  <HenFrame frame={hen.frame} size={size} x={-size*x} y={-size*y}/>
 </g>;
}
export function HenPortrait({i}:{i:number}){
 return <svg width="50" height="45" viewBox="0 0 50 45" aria-hidden="true" style={{flex:'0 0 auto'}}>
  <HenFrame frame={i%2===0?0:1} size={70} x={-10} y={-13}/>
 </svg>;
}
