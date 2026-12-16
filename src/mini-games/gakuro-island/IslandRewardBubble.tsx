import {islandRewardIcon,type IslandReward} from './islandActionFeedback';
import './islandScene.css';

export function IslandRewardBubble({reward}:{reward:IslandReward}){
 return <div className="gi-reward-bubble" data-island-reward={reward.cue} aria-hidden="true">
  <span>{islandRewardIcon[reward.cue]}</span><strong>{reward.name}</strong><b>+{reward.count}</b>
 </div>;
}

// The SVG worlds express their players in map units, so use an explicit SVG anchor.
export function IslandSvgReward({reward,x,y,scale=1}:{reward:IslandReward;x:number;y:number;scale?:number}){
 const letters=[...reward.name],width=Math.min(136,Math.max(54,38+letters.length*10));
 const name=letters.length>9?letters.slice(0,8).join('')+'…':reward.name;
 return <g transform={`translate(${x} ${y}) scale(${scale})`} pointerEvents="none" aria-hidden="true" data-island-reward={reward.cue}>
  <g key={reward.id} className="gi-reward-svg">
   <path d="M-4 -2h8l-4 5z" fill="#f1ce79"/>
   <rect x={-width/2} y="-22" width={width} height="22" rx="9" fill="#fff8de" stroke="#f1ce79" strokeWidth="1.5"/>
   <text x="0" y="-7" textAnchor="middle" fontSize="10" fontWeight="700" fill="#244a3f">{islandRewardIcon[reward.cue]} {name} +{reward.count}</text>
  </g>
 </g>;
}
