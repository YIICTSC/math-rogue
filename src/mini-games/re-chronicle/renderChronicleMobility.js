import {makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {MOBILITY_ROOM,MOBILITY_BENCH,TRANSFER_CURTAIN,FOLD_TUNNEL,MOTH_DRAFT,MOTH_LEDGE,MIST_GRILLE,MIST_CANOPY,MIST_LEDGE,IMPULSE_PLATE,IMPULSE_BRIDGE,THREAD_ANCHOR,BEAT_NOTES,TEST_FIXTURES,beatActive} from './chronicleMobility';
const shape=makeStyle({z:.405,occ:22,shade:'bevel'});
const hairline=makeStyle({z:.393,occ:0,shade:'flat'});
const disk=(batch,x,y,r,c)=>batch.poly(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return [x+Math.cos(a)*r,y+Math.sin(a)*r];}),c);
export function drawChronicleMobility(r,game,w,motion){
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
 block(...MOTH_LEDGE,0xd4eaaa,0x526853);
 block(...MIST_CANOPY,0xb4dce2,0x46586c);block(...MIST_LEDGE,0xb4dce2,0x46586c);
 if(visible(MOTH_DRAFT[0]+MOTH_DRAFT[2]*.5,MOTH_DRAFT[1]+100)){
  for(let i=0;i<6;i++){
   const x=MOTH_DRAFT[0]+14+i*24,y=MOTH_DRAFT[1]+19+((i*43-(motion?t*.8:0))%227+227)%227;
   fx.band(x,y+24,x+8,y-13,11,7,0xdaeeaf,.25);
  }
 }
 if(!state.mist||visible(MIST_GRILLE[0],MIST_GRILLE[1])){
  const [x,y,w,h]=MIST_GRILLE;
  b.line(x,y,x,y+h,2,0xa9cdd7);b.line(x+w,y,x+w,y+h,2,0xa9cdd7);
  for(let i=1;i<8;i++)b.line(x,y+i*11,x+w,y+i*11,1,state.mist?0x5b829e:0xb1dfe8);
 }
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
 if(state.moth){
  const {x,y}=game.player,v=motion?Math.sin(t*.36)*3:0;
  b.poly([[x,y-10],[x-11,y-16-v],[x-9,y-4],[x,y-5]],0xdceaa2);
  b.poly([[x,y-10],[x+11,y-16+v],[x+9,y-4],[x,y-5]],0xc8d988);
  b.rect(x-2,y-13,4,10,0x657d67);fx.star(x,y-11,4,0xffffb7,.53,1);
 }
 if(state.mist){
  const {x,y}=game.player;
  for(let i=0;i<7;i++){const phase=motion?(i*5+t*.23)%18:i*5%18;fx.rect(x+(i-3)*2,y-21+phase,4,4,0xb5e9f9,.42);}
 }
 if(state.charge>=29&&motion)fx.band(game.player.x-game.player.face*24,game.player.y-6,game.player.x,game.player.y-6,1,4,0xf6cc8a,.43);
}
