import assert from 'node:assert/strict';
import {networks} from './keyway-archive-networks.mjs';
export {networks};
export const keywayKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const keywaySave='learning-rogue:keyway-archive:v1';
const L=1,R=2,U=4,D=8,A=16,B=32,FLOOR=832,HIGH=384;
export function keywayDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-keyway-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'keyway '+k+'='+v);
 let finishing=false;
 async function until(test,name){try{await reach(async()=>{if(finishing&&await n('phase')===1)return true;if(await test())return true;assert.equal(await n('phase'),0,'unexpected terminal '+name);return false;},name);}catch(err){throw Error(name+' at '+JSON.stringify(Object.fromEntries(await Promise.all(['level','room','x','y','ground','phase','age','inventory','picked','opened','map'].map(async k=>[k,await read(k)])))),{cause:err});}}
 async function press(mask){if(tapControl)await tapControl(mask);else{const release=await hold(keywayKeys[mask]);try{await advance(40);}finally{await release();}}await advance(70);}
 async function settle(){await until(async()=>await n('ground')===1,'actual landing');}
 async function walk(target){
  if(finishing&&await n('phase')===1)return;
  const start=await n('x');if(start===target)return;
  const dir=start<target?R:L,release=await hold(keywayKeys[dir]);
  try{
   // 17ms is below one native 30Hz tick, so even coordinates are reachable
   // exactly and the actual gameplay capture has a reproducible foot position.
   for(let i=0;i<300;i++){
    if(finishing&&await n('phase')===1)return;
    const x=await n('x');if(x===target)break;
    assert.equal(await n('phase'),0,'unexpected terminal while walking');
    assert.ok(dir===R?x<target:x>target,'passed the intended walk target');
    await advance(17);
   }
   if(!(finishing&&await n('phase')===1))assert.equal(await n('x'),target,'exact physical walk');
  }finally{await release();await advance(35);}
 }
 async function floor(){
  await settle();if(finishing&&await n('phase')===1)return;if(await n('y')<FLOOR){
   if(await n('y')===HIGH&&Math.abs(await n('x')-78)<=6)await walk(64);
   if(finishing&&await n('phase')===1)return;
   await press(D);await until(async()=>await n('y')===FLOOR&&await n('ground')===1,'drop to floor');
  }
 }
 async function at(x,y){
  await floor();if(finishing&&await n('phase')===1)return;await walk(x);if(finishing&&await n('phase')===1)return;
  if(y*16!==FLOOR){await press(A);await until(async()=>await n('ground')===1&&await n('y')===y*16,'jump to surface '+y);}
 }
 const active=async()=>networks[await n('level')];
 async function collect(){
  const net=await active(),room=await n('room');
  for(const [i,[r,x,y]] of net.keys.entries()){
   if(r===room&&!((await n('picked'))&(1<<i))){
    await at(x,y);await until(async()=>!!((await n('picked'))&(1<<i)),'pickup '+i);
   }
  }
 }
 async function pass(next,{loss=false}={}){
  const net=await active(),old=await n('room'),p=net.rooms[old],q=net.rooms[next];
  assert.ok(net.edges.some(([a,b])=>a===old&&b===next||b===old&&a===next),'adjacent authored door');
  let d=q[0]<p[0]?L:q[0]>p[0]?R:q[1]<p[1]?U:D;
  if(d===L||d===R){
   await floor();const release=await hold(keywayKeys[d]);
   try{await reach(async()=>await n('room')!==old||await n('phase')!==0,'side passage');}finally{await release();await advance(35);}
  }else{await at(d===U?50:78,24);await press(d);await reach(async()=>await n('room')!==old||await n('phase')!==0,'vertical passage');}
  await want('room',next);if(!loss)await want('phase',0);
 }
 async function finish(){const net=await active();finishing=true;try{await at(64,net.goalY);await want('phase',1);}finally{finishing=false;}}
 async function win(){const net=await active();await collect();for(const next of net.route){await pass(next);await collect();}await finish();}
 async function lose(){const net=await active();await collect();await pass(net.decoy,{loss:true});await want('phase',2);await want('reason',1);await want('inventory',0);}
 async function shortPrepare(revisit=false){
  await collect();await pass(1);await want('inventory',0);await want('phase',0);await collect();
  const keep=await n('picked'),doors=await n('opened'),funds=await n('inventory');await pass(0);
  await want('picked',keep);await want('opened',doors);await want('inventory',funds);
  if(revisit){await pass(1);await collect();await want('picked',keep);await want('opened',doors);await want('inventory',funds);await pass(0);await want('inventory',funds);}
 }
 async function shortFinish(){await pass(3);await collect();await pass(4);await collect();await finish();}
 return {read,n,want,press,walk,floor,at,collect,pass,finish,win,lose,shortPrepare,shortFinish,advance};
}
