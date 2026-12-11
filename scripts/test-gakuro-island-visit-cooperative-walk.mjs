import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const src='src/mini-games/gakuro-island/islandVisitCooperativeWalk.ts';
const {outputFiles:[out]}=await build({entryPoints:[src],bundle:true,write:false,platform:'node',format:'esm'});
const {
 planIslandVisitObservation:plan,
 createIslandVisitCooperativeWalk:create,
 stepIslandVisitCooperativeWalk:step,
 islandVisitCooperativeWalkSummary:summary,
}=await import('data:text/javascript;base64,'+Buffer.from(out.text).toString('base64'));

const tags={g:'grass',b:'bridge',s:'sand',p:'plaza',r:'river',h:'path',w:'sea'};
const fromRows=rows=>({version:1,access:'view-only',width:rows[0].length,height:rows.length,
 terrain:rows.flatMap(row=>[...row].map(c=>tags[c]))});
const map=fromRows(['ggwgggg','ggbrrgg','sgwrrwg','phwgggg','ggwgggg']);
const origin={x:0,z:0};
const prior=JSON.stringify(map);
const goals=plan(map,origin);
assert.deepEqual(goals,plan(map,origin),'same consented map has identical landmarks');
assert.equal(goals.length,4);
assert.equal(new Set(goals.map(p=>[p.x,p.z].join(','))).size,4);
assert(goals.some(p=>p.terrain==='bridge'),'bridge landmarks are walkable');
assert(new Set(goals.map(p=>p.terrain)).size>=3,'terrain-aware landmark variety');
assert(goals.every(p=>p.x<=2),'unreachable/distant disconnected land never picked');
assert.equal(JSON.stringify(map),prior);
assert(Object.isFrozen(goals)&&goals.every(Object.isFrozen));

assert.deepEqual(plan({...map,learning:'private'},origin),[]);
assert.deepEqual(plan(map,{x:2,z:0}),[],'water start rejected');
assert.deepEqual(plan(map,{x:7,z:0}),[]);
assert.deepEqual(plan(map,{x:0.5,z:0}),[]);
assert.deepEqual(plan(fromRows(['gw','wg']),origin),[],'diagonal-only terrain is not connected');
assert.deepEqual(plan(fromRows(['gg']),origin),[],'one landmark cannot accidentally complete a cooperative goal');
assert.equal(plan(fromRows(['gps']),origin).length,2,'small connected territory still gets two reachable cards');
assert(plan(fromRows(['g'.repeat(64)]),origin).every(p=>p.x<=12),'maximum walking radius is limited by route steps');
const big=fromRows(Array.from({length:64},()=>('gbph').repeat(16)));
assert.equal(plan(big,{x:31,z:31}).length,4);
for(const bad of [NaN,Infinity,0,1,1000000])assert.equal(create(map,origin,100,bad),null);
assert.equal(create(map,origin,50,50),null);
assert.equal(create(fromRows(['gw','wg']),origin,10,100),null);

const at=100,ends=1000;
let state=create(map,origin,at,ends);
const initial=state;
const approval=(now,...approvedSeats)=>({type:'approvals',now,approvedSeats});
const observe=(now,seat,checkpoint)=>({type:'observe',now,seat,checkpoint});
assert.equal(step(state,observe(101,11,1)),state,'unapproved seat cannot check in');
for(const seats of [[0],[1,1],[1,2,3,4],[,],[1001],[1.5],['11']])assert.equal(step(state,approval(101,...seats)),state);
state=step(state,approval(102,18,11,40));
assert.deepEqual(state.approvedSeats,[11,18,40]);
const first=step(state,observe(104,11,1));
assert.equal(step(first,observe(104,11,1)),first,'same visitor can count only once');
assert.equal(step(first,observe(103,18,1)),first,'older event is not applied');
assert.equal(step(first,observe(104,18,99)),first,'unknown card cannot contribute');
assert.equal(step(first,observe(104,18,1.5)),first);
const checkSnapshot=(s,n)=>{
 const result=summary(s),first=result.checkpoints[0];
 assert.equal(first.observedCount,n);
 assert.equal(first.done,n>=2);
 assert.deepEqual(Object.keys(result).sort(),['checkpoints','complete','phase','requiredWalkers']);
 assert.deepEqual(Object.keys(first).sort(),['done','id','observedCount','terrain','x','z']);
 assert(!/seat|inventory|learning|player|position|token|save/i.test(JSON.stringify(result)));
 assert(Object.isFrozen(result)&&Object.isFrozen(result.checkpoints)&&Object.isFrozen(first));
 return result;
};
assert.equal(checkSnapshot(first,1).complete,false);
state=step(first,observe(105,18,1));
assert.equal(checkSnapshot(state,2).complete,false,'another checkpoint remains');
for(const goal of goals.slice(1)){
 state=step(state,observe(state.now+1,11,goal.id));
 state=step(state,observe(state.now+1,18,goal.id));
}
assert.equal(checkSnapshot(state,2).complete,true);
state=step(state,approval(state.now+1,11,40));
assert.equal(checkSnapshot(state,1).complete,false,'revocation removes previous contribution');
assert.equal(step(state,observe(state.now+1,18,1)),state);
state=step(state,approval(state.now+1,11,18,40));
checkSnapshot(state,1);
state=step(state,observe(state.now+1,40,1));
checkSnapshot(state,2);
assert.equal(checkSnapshot(initial,0).complete,false,'prior state must stay unchanged');

const closed=step(state,{type:'close',now:ends-1});
assert.deepEqual(summary(closed),{phase:'closed',checkpoints:[],complete:false,requiredWalkers:2});
assert.equal(step(closed,observe(ends-1,11,1)),closed);
const expired=step(state,observe(ends,11,1));
assert.deepEqual(summary(expired),{phase:'expired',checkpoints:[],complete:false,requiredWalkers:2});
assert.equal(step(expired,approval(ends+1,11,18)),expired);
assert.deepEqual(summary(step(state,{type:'tick',now:ends+1})),summary(expired));
checkSnapshot(create(map,origin,ends,ends+600),0);
assert.equal(JSON.stringify(map),prior,'game steps never alter the original consented map');

const game=await readFile(src,'utf8');
assert(!/\b(WebSocket|localStorage|sessionStorage|networkRequest|setTimeout|fetch)\b/.test(game));
for(const file of ['IslandVisitDevEntry.tsx','IslandVisitPanel.tsx','islandVisitRoom.ts','islandVisitWire.ts','islandVisitBrowserAdapter.ts']){
 assert(!(await readFile('src/mini-games/gakuro-island/'+file,'utf8')).includes('islandVisitCooperativeWalk'));
}
console.log('PASS local observation rules: connected landmarks, two authorized visitors per card, deduplication, cancellation/revocation/expiry, aggregate-only output, no live visit wiring');
