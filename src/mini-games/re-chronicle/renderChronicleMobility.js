import {makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {MOBILITY_ROOM,MOBILITY_BENCH,TRANSFER_CURTAIN,FOLD_TUNNEL,IMPULSE_PLATE,IMPULSE_BRIDGE,THREAD_ANCHOR,BEAT_NOTES,TEST_FIXTURES,beatActive} from './chronicleMobility';
import {MOTH_COLUMN,MOTH_LANTERNS,MOTH_LEDGE,MOTH_ROOM} from './lanternMoth';
const shape=makeStyle({z:.405,occ:22,shade:'bevel'});
const hairline=makeStyle({z:.393,occ:0,shade:'flat'});
const disk=(batch,x,y,r,c)=>batch.poly(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return [x+Math.cos(a)*r,y+Math.sin(a)*r];}),c);
export function drawChronicleMobility(r,game,w,motion){
 drawLanternMoth(r,game,w,motion);
 if(game.progress.room!==MOBILITY_ROOM||!game.progress.belfryMemory)return;
 const state=game.mobility,t=game.tick;
 const visible=(x,y)=>x>=game.camera-80&&x<game.camera+w+80&&y>=game.cameraY-80&&y<game.cameraY+437;
 const b=r.batch.style(shape),fx=r.fx.style({blend:'add',lit:false,z:.377});
 const at=MOBILITY_BENCH;
 if(visible(at.x,at.y)){
  b.rect(at.x-14,at.y-21,28,21,0x594850);b.rect(at.x-15,at.y-23,30,4,0xe9c494);
  b.poly([[at.x-8,at.y-24],[at.x,at.y-35],[at.x+7,at.y-23]],state.ready?0x9be1cc:0xfadc9e);
  fx.star(at.x,at.y-33,4,state.ready?0x9ff3d6:0xf9deb5,.45,1);
 }
 if(!state.ready)return;
 const block=(x,y,w,h,color,bg)=>{
  if(!visible(x+w/2,y))return;
  b.rect(x,y,w,h,bg);b.rect(x,y,w,Math.min(3,h),color);
  for(let i=6;i<w-4;i+=11)b.rect(x+i,y+4,4,Math.min(6,h-4),color);
 };
 if(!state.curtainOpen)block(...TRANSFER_CURTAIN,0xf2d4a8,0x8d6479);
 block(...FOLD_TUNNEL,0xb2d9cd,0x434758);
 if(state.plateOpen)block(...IMPULSE_BRIDGE,0x88e4cf,0x53787e);
 else block(...IMPULSE_PLATE,0xf6d59f,0x776092);
 if(state.bridge&&state.bridge.when>=t)block(...state.bridge.box,0xd8adc9,0x67426e);
 for(const [j,n] of BEAT_NOTES.entries()){
  if(!visible(n.x,n.y))continue;
  const lit=beatActive(t,j);
  b.rect(n.x-5,n.y-13,2,12,lit?0xfaddb0:0x79678c);disk(b,n.x-7,n.y,4,lit?0xfaddb0:0x79678c);
  fx.star(n.x-6,n.y,lit?9:4,0xf1ddbd,lit?.80:.21,1);
 }
 if(visible(THREAD_ANCHOR.x,THREAD_ANCHOR.y)){
  disk(b,THREAD_ANCHOR.x,THREAD_ANCHOR.y,9,0xa4cab9);disk(b,THREAD_ANCHOR.x,THREAD_ANCHOR.y,5,0x303849);
  if(state.rope){
   r.batch.style(hairline).line(THREAD_ANCHOR.x,THREAD_ANCHOR.y,game.player.x,game.player.y-17,2,0xf9e2b7);
   r.batch.style(shape);
  }
 }
 for(const fixture of TEST_FIXTURES){
  const [x,y,w,h]=fixture.box;
  if(!visible(x+w/2,y))continue;
  const hot=fixture.id==='heat', tone=hot?0xf4ab82:0xa7d7f5;
  b.rect(x+4,y+2,w-8,3,tone);b.rect(x+w*.42,y+6,w*.16,3,tone);
  if(hot){b.line(x+w/2-8,y+17,x+w/2+8,y+22,2,tone);b.line(x+w/2+8,y+22,x+w/2-8,y+27,2,tone);}
  else{b.line(x+w/2-8,y+16,x+w/2+8,y+16,2,tone);b.line(x+w/2,y+17,x+w/2,y+27,2,tone);}
  fx.band(x+w/2,y+7,x+w/2,y+h,8,w*.43,tone,state.ward===fixture.id?.085:.20);
 }
 if(state.folded){
  const {x,y,face}=game.player;
  b.poly([[x-7,y],[x-7,y-10],[x+2,y-14],[x+8*face,y-10],[x+7,y-1]],0xf4deab);
  b.line(x-5,y-9,x+4,y-5,2,0x957998);b.rect(x+3*face,y-8,2,2,0x554363);
 }
 if(state.charge>=29&&motion)fx.band(game.player.x-game.player.face*24,game.player.y-6,game.player.x,game.player.y-6,1,4,0xf6cc8a,.43);
}


/** Warm glints rise in the fixed collision bounds. The stationary markers and arrows work
 * with reduced motion too, so the alternative route can be found without an animation. */
function drawLanternMoth(r,game,w,motion){
 if(game.progress.room!==MOTH_ROOM||!game.progress.belfryMemory)return;
 const s=game.lanternMoth, {left,right,top,bottom}=MOTH_COLUMN;
 const b=r.batch.style(shape),fx=r.fx.style({blend:'add',lit:false,z:.377});
 const {camera,cameraY,tick,player}=game;
 const onScreen=(x,y)=>x>=camera-55&&x<camera+w+55&&y>=cameraY-55&&y<cameraY+425;
 for(const [x,y,length,height] of MOTH_LEDGE){
  if(!onScreen(x+length*.5,y))continue;
  b.rect(x,y,length,height,0x524367);b.rect(x,y,length,3,0xe3b78a);
  for(let i=7;i<length-5;i+=16)b.rect(x+i,y+5,6,3,0xa37c9e);
 }
 for(let y=top+35,i=0;y<bottom-16;y+=42,i++){
  const x=(left+right)*.5+(i%2?19:-18);
  if(!onScreen(x,y))continue;
  const glint=motion?(tick%42)*.24:0;
  const tone=s.lifting?0xffdb9e:0xc49a83;
  b.poly([[x-5,y+1],[x,y-6],[x+5,y+1],[x,y-1]],tone);
  if(s.borrowed)fx.star(x+3,y-glint,3,0xf9b885,s.lifting?.58:.19,1);
 }
 for(const at of MOTH_LANTERNS){
  if(!onScreen(at.x,at.y))continue;
  const color=s.borrowed?0xffda99:0xd1a6d7;
  b.rect(at.x-8,at.y-17,16,17,0x5b476b);
  b.rect(at.x-10,at.y-20,20,5,0xb18b9a);
  b.poly([[at.x-9,at.y-29],[at.x-3,at.y-31],[at.x,at.y-24],[at.x+4,at.y-32],[at.x+10,at.y-29],[at.x,at.y-20]],color);
  fx.star(at.x,at.y-25,5,color,s.borrowed?.67:.34,1);
 }
 if(s.borrowed){
  const {x,y,face}=player;
  const flap=motion&&s.lifting?Math.round((Math.sin(tick*.42)+1)*3):2;
  const wing=r.batch.style(hairline);
  for(const side of [-1,1]){
   const h=side===face?18:14;
   wing.poly([[x+side*2,y-12],[x+side*(h+flap),y-23+flap],[x+side*10,y-35+flap],[x+side*3,y-22]],0xe8bc9e);
   wing.poly([[x+side*3,y-15],[x+side*10,y-29+flap],[x+side*6,y-18]],0x8468b7);
   wing.line(x+side*3,y-15,x+side*(h+flap-2),y-23+flap,1,0xfbe2bd);
  }
  fx.star(x,y-19,5,0xffd1a1,s.lifting?.71:.30,1);
 }
}
