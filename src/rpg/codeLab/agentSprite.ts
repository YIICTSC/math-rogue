import { assetUrl } from '../../utils/assetPaths';
import type { World } from '../engine';
import { AGENT_POSES, type CodeLabAgent, type LabGame } from './worldApi';
export const gakuroidPortrait = () => assetUrl('sprites/rpg/gakuroid/portrait.webp');
let strip: HTMLImageElement | undefined;
export function agentPose(agent:CodeLabAgent,quiet:boolean,now=Date.now()) {
  if(quiet)return 'idle';
  const work=agent.workGesture;
  if(work&&(agent.pose==='done'||agent.pose===work.kind)&&now-work.at<480)return work.kind;
  const length=agent.pose==='walk'||agent.pose==='run'?310:agent.pose==='jump'?480:agent.pose==='build'||agent.pose==='mine'?480:1200;
  return agent.pose==='sleep'||agent.pose==='error'||now-agent.changedAt<length?agent.pose:'idle';
}
export function drawGakuroids(ctx:CanvasRenderingContext2D,world:World,tile:number,
  bounds:{minX:number;maxX:number;minY:number;maxY:number},height:number|undefined,reduced:boolean,time:number) {
  for(const player of Object.values(world.players)){
    const agent=player.codeLabAgent;
    if(!agent||player.spectator||agent.realm!==world.dimensionId)continue;
    const {x,y,z}=agent.cell;
    if(x<bounds.minX||x>=bounds.maxX||z<bounds.minY||z>=bounds.maxY||height!==undefined&&Math.abs(y-height)>1.5)continue;
    if(!strip){strip=new Image();strip.src=assetUrl('sprites/rpg/gakuroid/motion.webp');}
    if(!strip.complete||!strip.naturalWidth)continue;
    const size=tile*1.9, px=(x+.5)*tile, py=(z+.52)*tile;
    const frame=Math.max(0,AGENT_POSES.indexOf(agentPose(agent,reduced)))*2+(reduced?0:Math.floor(time/180)%2);
    ctx.save();
    ctx.fillStyle='#101d24aa';
    ctx.beginPath();
    ctx.ellipse(px,py+.075*size,.23*size,.085*size,0,0,Math.PI*2);
    ctx.fill();
    if(agent.color!=='jade')ctx.filter=agent.color==='amber'?'hue-rotate(306deg) saturate(1.25)':'hue-rotate(59deg) saturate(1.23)';
    ctx.drawImage(strip,frame*64,agent.facing*64,64,64,px-size*.5,py-size*.86,size,size);
    ctx.filter='none';if(agent.lookPitch){ctx.fillStyle='#fff';ctx.font='bold '+Math.max(12,tile*.65)+'px sans-serif';ctx.textAlign='center';ctx.fillText(agent.lookPitch===1?'↑':'↓',px,py-size*.75);}
    ctx.restore();
  }
}

export function labGameMarkers(game:LabGame|undefined){
  if(!game||game.outcome)return [];
  const points=game.targets.filter(target=>!target.collected).map(target=>({...target.cell,kind:'target'}));
  if(game.goal)points.push({...game.goal,kind:'goal'});
  for(const npc of game.npcs??[])points.push({...npc.cell,kind:'npc'});
  return points;
}

export function drawLabGameMarkers(ctx:CanvasRenderingContext2D,game:LabGame|undefined,tile:number,height:number) {
  for(const marker of labGameMarkers(game)){
    if(Math.abs(marker.y-height)>1.5)continue;
    const x=(marker.x+.5)*tile,z=(marker.z+.5)*tile;
    ctx.save();
    ctx.translate(x,z);
    ctx.strokeStyle=marker.kind==='goal'?'#a3f7eb':marker.kind==='npc'?'#e1c5ff':'#ffe0a0';
    ctx.fillStyle=marker.kind==='goal'?'#1b564c':marker.kind==='npc'?'#6e4593':'#9b5b22';
    ctx.lineWidth=1.5;
    ctx.rotate(Math.PI/4);
    ctx.fillRect(-tile*.21,-tile*.21,tile*.42,tile*.42);
    ctx.strokeRect(-tile*.21,-tile*.21,tile*.42,tile*.42);
    if(marker.kind==='npc'){
      ctx.rotate(-Math.PI/4);ctx.fillStyle='#fff6ff';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`700 ${Math.max(9,tile*.3)}px system-ui`;ctx.fillText('…',0,-tile*.035);
    }
    ctx.restore();
  }
}
