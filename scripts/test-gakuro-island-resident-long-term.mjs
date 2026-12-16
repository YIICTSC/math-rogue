import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Manual extended regression; fast PR checks use the existing progression/wave tests.
// Use actual JST calendar boundaries, but simulate day openings without real waiting:
// 470 qualifying days are sequential tickIsland inputs, with one inactive calendar gap.
process.env.TZ = 'Asia/Tokyo';
assert.equal(new Date('2024-01-01T00:00:00Z').getHours(), 9);
const modules=['engine','islandResidentProgression','friendship','friendshipCatalog','residentErrands','residentLifeDialogue','residentLifeContext','residentMail']; const result=await build({stdin:{contents:modules.map(id=>"export * from './src/mini-games/gakuro-island/"+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,define:{'import.meta.env':'{}'}}); const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const start=new Date('2024-01-01T10:30:00+09:00').valueOf(), day=86400000, now=(n,h=0)=>start+n*day+h*3600000; const reopen=s=>m.readIslandSave(m.writeIslandSave(s)); const ids=s=>m.getResidents(s).map(r=>r.id);const stages=[[0,6],[2,8],[4,10],[7,12],[11,14],[16,16],[22,18],[29,20],[37,22],[48,24],[60,26],[75,28],[90,30],[105,32],[123,34],[145,36],[170,38],[196,40],[224,42],[255,44],[283,46],[315,48],[350,50],[386,52],[405,54],[425,56],[445,58],[470,60]];
let s=m.createIslandWithFacilityPlan({seed:'ribbon-river',name:'検査島',playerName:'研究員',mode:'real'},start);
assert.equal(ids(s).length,6);assert.equal(m.tickIsland(s,now(600),0,false).residentProgression.playedDays,0);
assert.equal(m.getConditions(m.tickIsland(s,now(599),0,false)).day,600);
assert.deepEqual(m.getIslandResidentIds(m.tickIsland(s,now(599),0,false)),m.getIslandResidentIds(s));
const R=m.RESIDENT_IDS; const seen=Object.fromEntries(R.map(id=>[id,[new Set(),new Set(),new Set(),new Set(),new Set(),new Set()]]));let actions=0;
for(let n=1;n<=470;n++){if(n%50===0)console.log('tick',n);
 const t=now(n+(n>=200?30:0));s=m.tickIsland(s,t,0,true);if(stages.some(([at])=>at===n))s=reopen(s);
 const count=stages.filter(([a])=>a<=n).at(-1)[1];assert.equal(s.residentProgression.playedDays,n);assert.deepEqual(m.getIslandResidentIds(s),R.slice(0,count));if(stages.some(([at])=>at===n))assert.deepEqual(ids(s),R.slice(0,count));assert.equal(m.tickIsland(s,t,0,true).residentProgression.playedDays,n);
 if(n%90===0) for(const h of [0,4,8,12]){const a=m.tickIsland(s,t+h*3600000);const same=reopen(a);const c=m.getConditions(a);assert.deepEqual(m.getConditions(same),c);const active=m.getIslandResidentIds(a);
 for(const id of active){const x=m.residentLifeContext(a.seed,id,c),line=m.islandResidentLifeDialogue(a.seed,id,x),offer=m.residentErrand(a,id);assert(line.ja&&line.kana&&line.english&&offer?.item);
 assert.deepEqual(m.islandResidentLifeDialogue(same.seed,id,m.residentLifeContext(same.seed,id,m.getConditions(same))),line);
 assert.deepEqual(m.residentErrand(same,id),offer);
 [x.season,x.time,x.weather,x.mood,line.ja,offer.activity??offer.item].forEach((v,i)=>seen[id][i].add(v));
 }}
}
console.log('ticks passed');for(let n=0;n<365;n+=21){const t=now(501+n);for(const h of [0,4,8,12]){const a=m.tickIsland(s,t+h*3600000),same=reopen(a), c=m.getConditions(a);assert.deepEqual(m.getConditions(same),c);for(const id of R){const x=m.residentLifeContext(a.seed,id,c),line=m.islandResidentLifeDialogue(a.seed,id,x),offer=m.residentErrand(a,id);assert.deepEqual(m.islandResidentLifeDialogue(same.seed,id,m.residentLifeContext(same.seed,id,m.getConditions(same))),line);assert.deepEqual(m.residentErrand(same,id),offer);[x.season,x.time,x.weather,x.mood,line.ja,offer.activity??offer.item].forEach((v,i)=>seen[id][i].add(v));}}}
console.log('470 qualifying days and calendar sampled'); for(let n=0;n<R.length;n++){const id=R[n],at=now(501+n);s=m.tickIsland(s,at);if(n%10===0)console.log('resident-index',n);const npc=m.getResidents(s).find(p=>p.id===id);assert(npc);const position={x:npc.x,z:npc.z};assert(m.canWalk(m.getIslandForState(s),position));const likes=m.RESIDENT_LIKES[id];const gift=likes[0];s={...s,position,energy:60,inventory:{...s.inventory,[gift]:2}};
 const t=m.talkToResident(s,id);assert.equal(t.code,'talked');const g=m.giveResidentGift(t.state,id,gift);assert.equal(g.code,'gifted');assert.equal(g.liked,true);assert.equal(g.state.inventory[gift],1);s=reopen(g.state);assert.equal(m.giveResidentGift(s,id,gift).code,'already-gifted');assert.equal(m.talkToResident(s,id).code,'already-talked');const accepted=m.acceptResidentErrand(s,id);assert.equal(accepted.code,'accepted');s=reopen(accepted.state);const fresh=m.residentErrand(s,id);assert.deepEqual(fresh,accepted.errand);const delivery=m.deliverResidentErrand({...s,inventory:{...s.inventory,[fresh.item]:fresh.quantity}},id);assert.equal(delivery.code,'delivered');assert.equal(delivery.state.coins,s.coins+fresh.coins);s=reopen(delivery.state);assert.equal(m.deliverResidentErrand(s,id).code,'already-completed');assert.equal(m.residentFriendship(s,id).points,6);actions++;}
const old=JSON.parse(m.writeIslandSave(s));delete old.state.residentProgression;const legacy=reopen(m.readIslandSave(JSON.stringify(old)));assert.deepEqual(ids(legacy),R);assert.deepEqual(legacy.friendships,s.friendships);assert.deepEqual(legacy.residentErrands,s.residentErrands);const backwards=m.tickIsland(s,now(10),0,true);assert.deepEqual(ids(backwards),R);
assert.equal(m.giveResidentGift({...backwards,position:m.getResidents(backwards).find(p=>p.id===R[0])},R[0],m.RESIDENT_LIKES[R[0]][0]).code,'clock-rollback');assert.equal(backwards.residentProgression.playedDays,470);
const sizes=Object.values(seen).map(x=>x.map(v=>v.size));
const min=sizes.reduce((a,x)=>a.map((v,i)=>Math.min(v,x[i])),Array(6).fill(Infinity));
const max=sizes.reduce((a,x)=>a.map((v,i)=>Math.max(v,x[i])),Array(6).fill(0));
assert.deepEqual(min.slice(0,4),[4,4,4,4],'every resident sees all seasons/time periods/weather types/moods');
assert(min[4]>=30 && min[5]>=12,'every resident has context-dependent lines and rotating errands');
assert.equal(actions,60);
console.log('PASS: JST calendar openings, 28 occupancy stages, legacy history and all 60 resident actions',{actions,min,max,stageCount:stages.length});
