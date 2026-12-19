import assert from 'node:assert/strict';
import { POCKET_SERVICE_ROUNDS, POCKET_SERVICE_EDITIONS } from '../src/mini-games/after-school-rush/pocket/serviceRounds.ts';
import {controlsFor,resolveControl} from '../src/mini-games/after-school-rush/controls.ts';
const clock=(now=0,before=now)=>({now,before,dt:now-before});
const step=(m,s,now,before=now)=>m.tick?.(s,clock(now,before))??s;
const take=(m,s,i,now=0)=>m.tap(s,i,clock(now));
const frame=(m,s)=>m.display(s,clock());
let reachableStates=0,legalEdgeCount=0;
const solveGraph=(entry,stage)=>{
 const m=entry.game.mechanic, start=m.initial, startKey=start.join(','),nodes=new Map([[startKey,start]]),edgesBack=new Map(),finished=[];
 const queue=[startKey],control=controlsFor(entry);
 assert.equal(control.columns,3);assert.equal(control.scheme,'select');
 for(let q=0;q<queue.length;q++){
  const key=queue[q],s=nodes.get(key);
  if(m.result(s)==='clear'){finished.push(key);continue;}
  for(const [i,b] of frame(m,s).buttons.entries()){
    const t=take(m,s,i);
    assert.equal(!t,!!b.disabled,'visible and controller-enabled moves agree');
    assert.deepEqual(resolveControl(control,i,6,'a'),{index:i});
    if(!t)continue;
    const next=t.join(',');
    if(!nodes.has(next)){nodes.set(next,t);queue.push(next);}
    edgesBack.set(next,[...(edgesBack.get(next)??[]),key]);
    legalEdgeCount++;
  }
 }
 assert(finished.length);
 const recoverable=new Set(finished),back=[...finished];
 for(let i=0;i<back.length;i++)for(const p of edgesBack.get(back[i])??[])if(!recoverable.has(p)){recoverable.add(p);back.push(p);}
 assert.equal(recoverable.size,nodes.size,'no reachable crane state is a softlock');
 for(const [key,s] of nodes){
  if(m.result(s)==='clear'){assert.equal(frame(m,s).meter,1);continue;}
  const h=stage.hint(s);
  assert.equal(typeof h.index,'number',key);
  assert(take(m,s,h.index),'hint gives an exact selectable move');
 }
 reachableStates+=nodes.size;
};
for(const {entry} of POCKET_SERVICE_ROUNDS){
 const {stages}=POCKET_SERVICE_EDITIONS[entry.key];
 assert.equal(stages.length,6);
 assert.equal(new Set(stages.map(s=>s.title[0])).size,6);
 if(entry.chapter===3){
  for(const stage of stages){
   const full=stage.configure(entry),m=full.game.mechanic;
   assert.deepEqual(m.initial,stage.configure(entry).game.mechanic.initial);
   const c=controlsFor(full);assert.equal(c.columns,3);
   for(const pace of [29,96,220]){
    let s=m.initial,last=0, actions=0;
    for(let t=pace;t<=full.game.seconds*1000&&!m.result(s);t+=pace){
      s=step(m,s,t,last);last=t;
      if(m.result(s))break;
      const h=stage.hint(s);
      if(h.index===undefined)continue;
      assert.deepEqual(resolveControl(c,h.index,3,'a'),{index:h.index});
      assert(!frame(m,s).buttons[h.index].disabled);
      const next=take(m,s,h.index,t);
      assert(Array.isArray(next));s=next;actions++;
    }
    assert.equal(m.result(s),'clear',stage.title[0]+' @ input cadence '+pace);
    assert.equal(frame(m,s).meter,1);
    assert(actions>=2&&actions<=14);
   }
   // Full arithmetic must produce exactly the same failure/tank state when the
   // browser coalesces frames, including simultaneous failures and readiness.
   for(let until=50;until<20000;until+=293){
    let s=m.initial;
    for(let t=37;t<until;t+=37)s=step(m,s,t);
    s=step(m,s,until);
    assert.deepEqual(step(m,m.initial,until),s);
    assert.equal(m.tick(s,clock(until)),undefined,'a repeated frame has no side effect');
   }
  }
  const fast=entry.game.mechanic;let s=fast.initial;
  for(let t=180;t<entry.game.seconds*1000&&!fast.result(s);t+=180){
   s=step(fast,s,t);
   const index=frame(fast,s).buttons.findIndex(b=>!b.disabled&&b.mark==='good');
   const tap=index>=0?index:frame(fast,s).buttons.findIndex(b=>!b.disabled);
   if(tap>=0)s=take(fast,s,tap,t)??s;
  }
  assert.equal(fast.result(s),'clear');
  const last=stages.at(-1).configure(entry).game.mechanic;
  assert.equal(last.result(step(last,last.initial,20000)),'mistake','leaving failed valves does really exhaust the reserve');
  assert.deepEqual(last.initial,stages.at(-1).configure(entry).game.mechanic.initial,'failure cannot poison a retry');
 }else{
  for(const stage of stages)solveGraph(stage.configure(entry),stage);
  const m=entry.game.mechanic;
  let s=[4,3].reduce((v,i)=>take(m,v,i),m.initial);
  assert.equal(take(m,s,2),undefined,'low shelf obstructs the payload');
  assert.equal(take(m,s,5),undefined,'reset cannot discard a carried parcel');
  s=[1,2,2,4,3].reduce((p,i)=>take(m,p,i),s);
  assert.equal(m.result(s),'clear','the exact short course completes with seven touch/confirm actions');
  const heavy=stages[3].configure(entry).game.mechanic;
  s=[4,4,3].reduce((p,i)=>take(heavy,p,i),heavy.initial);
  assert.equal(take(heavy,s,4),undefined,'bulky parcels cannot use the narrow slot right below');
  const polarity=stages[4].configure(entry).game.mechanic;
  const wrong=frame(polarity,polarity.initial).props[0].text[1];
  const flipped=take(polarity,polarity.initial,5);
  const right=frame(polarity,flipped).props[0].text[1];
  assert(wrong.includes('◆')&&right.includes('●'));
 }
}
console.log('PASS 12 full stages + 2 Rush cuts: timed event partition, 3 controller cadences, pressure expiry/retry; '+reachableStates+' crane states and '+legalEdgeCount+' transitions proven recoverable.');

