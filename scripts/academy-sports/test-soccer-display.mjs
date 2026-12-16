import assert from 'node:assert/strict';
import {build} from 'esbuild';

const b=await build({stdin:{contents:"export * from './src/mini-games/academy-sports/soccerDisplay';export * from './src/mini-games/academy-sports/core';export * from './src/mini-games/academy-sports/soccer';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {createSoccerDisplay,createSoccer,defaultConfig,placeRestart,stepSoccer,neutral}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const snapshot=online=>{
 const s=createSoccer(defaultConfig('soccer'));s.phase='play';s.stage='open';s.clock=0;s.online=online;
 s.players[0].p={x:0,y:0,z:0};s.ball={...s.ball,x:0,y:0,z:0};return s;
};
const count=t=>t.filter(v=>v>.0001).length;
const steps=xs=>xs.slice(1).map((n,i)=>n-xs[i]);
for(const [online,step,frames] of [[false,1000/60,2],[true,125,15]]){
 const draw=createSoccerDisplay(),s=snapshot(online),id=s.players[0].id,old=[],next=[];
 let auth=0;
 for(let i=0;i<=frames*32;i++){
  const at=i*step/frames;
  if(i%frames===0){auth=i*step/frames*.006;s.clock=at/1000;s.players[0].p.x=auth;s.ball.x=auth;}
  const got=draw(s,at,false);
  const x=got.players.get(id).x;
  assert.equal(got.ball.x,x);
  assert(x<=auth+1e-9 && x>=auth-step*.006-1e-9);
  old.push(auth);next.push(x);
 }
 const before=count(steps(old)),after=count(steps(next));
 assert(after>before*1.8);
 const peakOld=Math.max(...steps(old)),peakNew=Math.max(...steps(next).slice(frames*2));
 assert(peakNew<peakOld*.6);
 const t=32*step,authEnd=JSON.stringify(s);
 assert.equal(draw(s,t+step*3,false).players.get(id).x,auth);
 assert.equal(JSON.stringify(s),authEnd);
 s.players[0].p.x+=22;s.ball.x+=30;s.clock+=step/1000;
 const teleported=draw(s,t+step*4,false);
 assert.equal(teleported.players.get(id).x,s.players[0].p.x);
 assert.equal(teleported.ball.x,s.ball.x);
 s.players[0].p.x+=.25;s.clock+=step/1000;
 assert.equal(draw(s,t+step*5,true).players.get(id).x,s.players[0].p.x);
 s.players[0].p.x+=.25;s.clock+=step/1000;
 assert.equal(draw(s,t+step*6,false).players.get(id).x,s.players[0].p.x);
 s.players[0].p.x+=.1;s.clock+=step/1000;
 assert.equal(draw(s,t+step*7,false).players.get(id).x,s.players[0].p.x-.1);
 placeRestart(s,'kickoff',0,{x:0,y:0,z:0});
 assert.equal(draw(s,t+step*7+1,false).players.get(id).x,s.players[0].p.x);
 s.id+='-new';s.clock=0;s.players[0].p.x=3;
 assert.equal(draw(s,t+step*8,false).players.get(id).x,3);
 const dist=n=>n.toFixed(3);
 console.log(online?'8Hz online→120Hz':'60Hz solo→120Hz',{movingFramesBefore:before,movingFramesAfter:after,peakStepBefore:dist(peakOld),peakStepAfter:dist(peakNew),boundedVisualDelayMs:step});
}
{
 const draw=createSoccerDisplay(),s=snapshot(false),p=s.players[0];p.face=Math.PI-.05;draw(s,0,false);
 p.face=-Math.PI+.05;s.clock=1/60;draw(s,1000/60,false);
 assert(Math.abs(draw(s,25,false).players.get(p.id).face-Math.PI)<1e-6,'takes shortest path over the pi wrap');
}
{
 // Use the actual fixed-step soccer engine; rendering must neither write Match nor alter input.
 const s=snapshot(false),baseline=structuredClone(s),draw=createSoccerDisplay();
 for(let tick=0;tick<60;tick++){
  const input={...neutral(),x:tick<30?1:-1,dash:tick<12};
  stepSoccer(s,input,1/60);draw(s,1000*tick/60,false);draw(s,1000*(tick+.5)/60,false);
  stepSoccer(baseline,input,1/60);assert.deepEqual(s,baseline);
 }
}
console.log('PASS: shortest facing, real simulation/input unchanged, pause/resume, restart/new match/warps, no extrapolation');

{
 // Simulated render times, not a physical input-to-photon benchmark.
 const FRAME=1000/120,median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
 for(const online of [false,true]){
  const before=[],after=[],oldHalf=[],newHalf=[];
  for(let trial=0;trial<32;trial++){
   const s=snapshot(online),draw=createSoccerDisplay(),p=s.players[0],step=online?125:1000/60;
   // A single directional input is reflected in the next simulation/host sample.
   const atInput=200+trial*step/32,sampledAt=Math.ceil(atInput/step)*step;
   let sent=false,oldModel=0,foundBefore=false,foundAfter=false,foundOldHalf=false,foundNewHalf=false;
   for(let f=0;f<100;f++){
    const t=f*FRAME;
    if(t+1e-5>=sampledAt&&!sent){sent=true;s.clock=step/1000;p.p.x=s.ball.x=.75;}
    oldModel=online?oldModel+(.75*Number(sent)-oldModel)*Math.min(1,22*FRAME/1000):p.p.x;
    const x=draw(s,t,false).players.get(p.id).x;
    if(oldModel>1e-6&&!foundBefore){before.push(t-atInput);foundBefore=true;}
    if(x>1e-6&&!foundAfter){after.push(t-atInput);foundAfter=true;}
    if(oldModel>=.375&&!foundOldHalf){oldHalf.push(t-atInput);foundOldHalf=true;}
    if(x>=.375&&!foundNewHalf){newHalf.push(t-atInput);foundNewHalf=true;}
   }
  }
  assert.equal(after.length,32);assert.equal(newHalf.length,32);
  assert(Math.max(...after)<=Math.max(...before)+FRAME+1e-8);
  const summary=ns=>[median(ns),Math.max(...ns)].map(n=>Number(n.toFixed(1)));
  console.log(online?'Online':'Solo','synthetic input→visual ms (median, max)',{firstBefore:summary(before),firstAfter:summary(after),halfBefore:summary(oldHalf),halfAfter:summary(newHalf)});
 }
}
{
 // 25–30 fps, uneven snapshot delivery, missed packets, then one fresh normal packet.
 const draw=createSoccerDisplay(),s=snapshot(true),p=s.players[0],id=p.id;
 draw(s,0,false);s.clock=.125;p.p.x=.75;
 const arrive=draw(s,134,false).players.get(id).x;
 const progress=[170,210,238,269,405,565].map(t=>draw(s,t,false).players.get(id).x);
 assert.equal(arrive,0);assert.deepEqual(progress,[...progress].sort((a,b)=>a-b));
 assert(progress.every(n=>n>=0&&n<=.75));assert.equal(progress.at(-1),.75);
 s.clock=.625;p.p.x=3.75;
 assert.equal(draw(s,640,false).players.get(id).x,3.75,'expired sample snaps once, never predicts movement from stale authority');
 s.clock=.75;p.p.x=4.5;draw(s,769,false);
 const resumed=draw(s,806,false).players.get(id).x;
 assert(resumed>3.75&&resumed<4.5);
 assert.equal(draw(s,916,false).players.get(id).x,4.5);
 console.log('PASS: 25–30fps irregular delivery, stale snapshot stops, recovery resets then smooths');
}

{
 const draw=createSoccerDisplay(),s=snapshot(true),p=s.players[0],id=p.id;
 const pose=(at)=>draw(s,at,false).players.get(id).x;
 const correction=(at,clock,x)=>{
  const before=pose(at);s.clock=clock;p.p.x=x;
  assert.equal(pose(at),before,'new nearby sample does not double-jump at arrival');
  return before;
 };
 pose(0);correction(125,.125,1);
 const beforeTurn=correction(220,.250,2),midForward=pose(260);
 assert(midForward>beforeTurn,'keeps moving forward even with early sample');
 const turning=correction(270,.375,.75),midReverse=pose(310);
 assert(midReverse<turning&&midReverse>.75,'only moves backwards after new authoritative reversed target');
 const afterTurn=correction(335,.5,0),midNext=pose(400);
 assert(midNext<afterTurn&&midNext>0);
 assert.equal(pose(470),0);
 console.log('PASS: early update and sharp direction reversal remain continuous and monotonic toward latest known target');
}
