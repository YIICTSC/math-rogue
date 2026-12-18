import {makeStyle,hexToLinear} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {FINAL_ECHO_POINTS,FINAL_ECHO_LEDGES,canExploreFinalEcho,paperBirdAt} from './finalEcho.ts';

const foot=makeStyle({z:.419,occ:43,shade:'bevel'}),objects=makeStyle({z:.542,occ:0,shade:'flat'});
const indigo=0x242339,glass=0x5b7ca8,ice=0x9dd8ed,paper=0xf8e6b9,violet=0xa08bc8;
const {mirror,watch,bird,window:ledgeWindow}=FINAL_ECHO_POINTS;
function glassBall(b,x,y,lit){
 b.poly([[x,y-24],[x+12,y-16],[x+13,y-7],[x,y+3],[x-13,y-7],[x-12,y-16]],indigo);
 b.poly([[x,y-21],[x+9,y-15],[x+10,y-7],[x,y-1],[x-10,y-7],[x-9,y-15]],lit?ice:glass);
 b.line(x,y-22,x,y-1,1,paper);
}
function paperCrane(b,x,y,flap=0){
 b.poly([[x-13,y-4],[x-3,y-6],[x+3,y-13+flap],[x+7,y-5],[x+15,y-6],[x+7,y+2],[x+3,y+9],[x-6,y+2]],paper);
 b.line(x-11,y-4,x+6,y+1,1,0xc49a85);
 b.line(x+3,y-7+flap,x+5,y+1,1,0xc4948c);
 b.rect(x+7,y-3,1,1,indigo);
}
export function drawFinalEcho(r,g,w,motion){
  const {progress,finalEchoScene:phase,tick,player,camera,cameraY}=g;
  if(!canExploreFinalEcho(progress))return;
  const culling=(x,y)=>x>=camera-124&&x<=camera+w+124&&y>=cameraY-96&&y<=cameraY+420;
  const b=r.batch.style(objects);
  const aura=r.fx.style({blend:'add',lit:false,z:.408});
  if(culling(mirror.x,mirror.y)){
    const {x,y}=mirror;
    b.rect(x-13,y-23,26,23,indigo);b.rect(x-16,y-25,32,4,violet);
    glassBall(b,x,y-32,!!phase);aura.glow(x,y-37,19,phase?ice:violet,phase?.30:.16);
  }
  if(!phase?.active)return;
  // New physical lines of light over the unchanged old walkway. Never bake them into the base scene.
  const floor=r.batch.style(foot);
  for(const [x,y,width,height] of FINAL_ECHO_LEDGES){
    if(!culling(x+width/2,y))continue;
    floor.rect(x,y,width,height,indigo);floor.rect(x,y,width,2,ice);
    floor.rect(x+4,y+3,width-8,2,glass);
    for(let mark=x+12;mark<x+width-8;mark+=22)floor.rect(mark,y+6,4,1,violet);
    aura.band(x,y+1,x+width,y+1,1,3,ice,.49);
  }
  if(culling(watch.x,watch.y))glassBall(b,watch.x,watch.y-22,true);
  if(culling(ledgeWindow.x,ledgeWindow.y)){
    const {x,y}=ledgeWindow;b.rect(x-16,y-50,32,24,indigo);
    b.line(x-15,y-51,x+15,y-51,2,paper);b.line(x,y-49,x,y-28,1,glass);
    b.line(x-14,y-39,x+14,y-39,1,glass);
    b.rect(x-11,y-49,9,9,progress.finalEcho?.rescued?paper:glass);
    aura.glow(x,y-42,22,progress.finalEcho?.rescued?paper:ice,.27);
  }
  const seen=phase.demonstratingSince!==undefined&&tick-phase.demonstratingSince<98;
  if(seen&&!motion)for(const [x,y] of [[646,329],[797,269],[947,181]]){
    if(culling(x,y)){paperCrane(b,x,y);aura.band(x-20,y+3,x-4,y+3,1,2,ice,.29);}
  }
  const actor=paperBirdAt(phase,motion?tick:seen?phase.demonstratingSince+98:tick,player,progress.finalEcho);
  if(actor&&culling(actor.x,actor.y)){
    paperCrane(b,actor.x,actor.y,motion?Math.sin(tick*.27)*4:0);aura.glow(actor.x,actor.y,10,paper,.26);
    if(motion&&seen)aura.band(actor.x-24,actor.y+7,actor.x-3,actor.y+1,2,4,paper,.33);
    r.addLight({x:actor.x,y:actor.y,color:hexToLinear(paper),intensity:.32,radius:46,kind:'point'});
  }
  if(!progress.finalEcho?.rescued&&!phase.carrying&&culling(bird.x,bird.y))b.rect(bird.x-8,bird.y-7,16,1,violet);
}
