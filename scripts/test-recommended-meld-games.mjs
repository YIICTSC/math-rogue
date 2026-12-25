import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
const {createClubGame,applyAction,legalActions,viewFor,cpuAction}=await server.ssrLoadModule('/src/mini-games/card-club/engine.ts');
const {definition,isPlayable}=await server.ssrLoadModule('/src/mini-games/card-club/catalog.ts');
const {recommendedMeldRules}=await server.ssrLoadModule('/src/mini-games/card-club/recommendedMeldGames.ts');
const {actionKey}=await server.ssrLoadModule('/src/mini-games/card-club/model.ts');
const {rank,suit,isJoker,multiPack}=await server.ssrLoadModule('/src/mini-games/card-club/cards.ts');
const {ClubSession,CARD_CLUB_HEROES}=await server.ssrLoadModule('/src/mini-games/card-club/session.ts');
const players=n=>Array.from({length:n},(_,i)=>({id:'P'+i,name:'Player '+i,hero:CARD_CLUB_HEROES[i].id,cpu:false}));
const make=(id,n=definition(id).defaultPlayers,seed=1234)=>createClubGame(id,players(n),seed);
const act=(s,a)=>{assert.ok(a,'expected legal action for '+s.game+' / '+s.extra.step);assert.equal(applyAction(s,s.turn,a),true,JSON.stringify(a));};
const get=(s,test)=>legalActions(s).find(test);
const select=(s,type,fields={})=>act(s,get(s,a=>a.type===type&&Object.entries(fields).every(([k,v])=>JSON.stringify(a[k])===JSON.stringify(v))));
const invalid=(s,a,seat=s.turn)=>{const before=JSON.stringify(s);assert.equal(applyAction(s,seat,a),false,JSON.stringify(a));assert.equal(JSON.stringify(s),before);};
const setHands=(s,hs)=>s.players.forEach((p,k)=>p.hand=[...hs[k]]);
function hidden(s){
 for(let i=0;i<s.players.length;i++){
  const v=viewFor(s,i);assert.ok(!('recommendedMatch'in v));assert.ok(!('recommended'in v.extra));assert.equal(v.extra.seen.length,0);
  if(s.phase==='play'){
   v.players.forEach((p,k)=>assert.deepEqual(p.hand,k===i?s.players[i].hand:[]));
   if(i!==s.turn){assert.equal(v.actions.length,0);assert.equal(v.extra.recommendedView?.actionLabels?.length??0,0);assert.equal(v.extra.recommendedView?.selectionCommands?.length??0,0);assert.ok(!(v.extra.recommendedView?.rows??[]).some(r=>r.label[1].startsWith('Your draft')||r.label[1]==='Exchange selection'));}
  }
 }
}
function conserved(s){
 const all=[...s.stock,...s.discard,...s.table,...s.trick.map(t=>t.card),...s.players.flatMap(p=>[...p.hand,...p.taken]),...s.extra.melds.flatMap(g=>g.cards),...s.extra.piles.flat()];
 const n=s.game==='piquet'?32:s.game==='cuarenta'?40:s.game==='500rummy'&&s.players.length<=4?54:108;
 assert.equal(all.length,n,'Card count '+s.game);assert.equal(new Set(all).size,n,'No duplicate physical cards '+s.game);
}
function drain(s,predicate,max=15000,timing){let steps=0;while(!predicate(s)&&steps++<max){const start=performance.now(),v=viewFor(s,s.turn),a=cpuAction(v);assert.ok(a,s.game+' has no CPU action at '+s.extra.step);assert.ok(v.actions.some(x=>actionKey(x)===actionKey(a)),s.game+' CPU selected non-legal action');act(s,a);if(timing)timing.push(performance.now()-start);}assert.ok(predicate(s),s.game+' exceeded '+max+' actions at '+s.extra.step);return steps;}
const ids=['piquet','jamaicankaluki','500rummy','canasta','cuarenta'];
for(const id of ids){assert.ok(isPlayable(id));assert.equal(typeof recommendedMeldRules[id].start,'function');for(const n of definition(id).players){const s=make(id,n,56789);assert.equal(s.players.length,n);hidden(s);for(const p of s.players)assert.equal(new Set(p.hand).size,p.hand.length);}}
assert.equal(multiPack(2,2).length,108);assert.equal(new Set(multiPack(2,2)).size,108);assert.equal(rank(56),3);assert.ok(isJoker(107));

{
 const s=make('piquet',2);assert.equal(s.stock.length,8);assert.equal(s.players[0].hand.length,12);
 assert.ok([...s.stock,...s.players.flatMap(p=>p.hand)].every(c=>rank(c)===1||rank(c)>=7));while(s.extra.step==='white')select(s,'pass');
 const elder=s.turn,original=[...s.players[elder].hand],d=original[0];select(s,'exchange',{cards:[d]});hidden(s);assert.deepEqual(s.players[elder].hand,original);
 assert.ok(viewFor(s,elder).extra.recommendedView.rows.some(r=>r.label[1]==='Exchange selection'&&r.cards.includes(d)));
 select(s,'continue');assert.equal(s.stock.length,7);assert.equal(s.players[elder].hand.length,12);assert.ok(!s.players[elder].hand.includes(d));
 const dealer=s.turn;for(let k=0;k<7;k++)select(s,'exchange',{cards:[s.players[dealer].hand[k]]});select(s,'continue');assert.equal(s.stock.length,0);
 while(s.extra.step==='declare')select(s,'pass');
 const leader=s.turn;const c=s.players[leader].hand.find(c=>s.players[1-leader].hand.some(x=>suit(x)===suit(c)));select(s,'play',{cards:[c]});assert.ok(legalActions(s).every(a=>suit(a.cards[0])===suit(c)));
 const off=s.players[s.turn].hand.find(x=>suit(x)!==suit(c));if(off!==undefined)invalid(s,{type:'play',cards:[off]});
 drain(s,x=>x.phase==='round');assert.equal(s.players.reduce((n,p)=>n+p.tricks,0),12);assert.equal(s.players.flatMap(p=>p.taken).length,24);
}
{
 const s=make('cuarenta',2);assert.equal(s.stock.length,30);assert.equal(s.players[0].hand.length,5);
 while(s.extra.step==='announce')select(s,'pass');
 const i=s.turn,j=1-i;s.players[i].score=36;s.players[j].score=10;s.players[i].hand=[4];s.players[j].hand=[1];s.table=[17];Object.assign(s.extra.recommended,{last:17,lastPlayer:j});
 select(s,'play',{cards:[4,17]});assert.equal(s.phase,'result');assert.equal(s.players[i].score,40);assert.deepEqual(s.winners,[i]);assert.ok(s.log.some(x=>x.key==='caida'));assert.ok(s.log.some(x=>x.key==='limpia'));
}
{
 const s=make('cuarenta',4);while(s.extra.step==='announce')select(s,'pass');
 const i=s.turn;s.players[i].hand=[5,51];s.table=[1,3,6,10];const a=get(s,x=>x.type==='play'&&x.cards[0]===5&&[1,3,6,10].every(c=>x.cards.includes(c)));
 assert.ok(a,'numeric sum plus consecutive ranks with J after 7');act(s,a);assert.equal(s.table.length,0);assert.equal(s.players[i].taken.length,5);assert.equal(s.players[i].score,2);assert.equal(s.players[(i+2)%4].score,2);
}
{
 const s=make('500rummy',2);const i=s.turn;assert.equal(s.players[i].hand.length,13);
 s.stock=[51];s.players[i].hand=[4,17,8,9];s.discard=[30,2,3];s.extra.indicator=3;
 const take=get(s,a=>a.type==='draw'&&a.target===1&&a.index===0);assert.ok(take);act(s,take);assert.equal(s.extra.recommended.required,30);
 assert.ok(!get(s,a=>a.type==='discard'));invalid(s,{type:'meld',form:'run',cards:[8,9,3]});
 const valid={type:'meld',form:'set',cards:[4,17,30]};act(s,valid);assert.equal(s.extra.recommended.required,-1);assert.equal(s.extra.melds[0].cards.length,3);hidden(s);
 invalid(s,{type:'meld',form:'run',cards:[8,8,9]});invalid(s,{type:'meld',form:'set',cards:[4,17,30]},1-i);
 assert.ok(get(s,a=>a.type==='discard'));select(s,'discard',{cards:[2]});
}
{
 const s=make('jamaicankaluki',4),i=s.turn;assert.equal(s.stock.length,71);assert.ok(s.players.every(p=>p.hand.length===9));assert.ok([...s.stock,...s.discard,...s.players.flatMap(p=>p.hand)].some(c=>c>=54));
 s.players[i].hand=[0,13,26,1,14,27,2,15,28];s.stock=[8];s.discard=[49];s.extra.indicator=49;select(s,'draw');
 invalid(s,{type:'meld',form:'set',cards:[0,1,2]});act(s,{type:'meld',form:'set',cards:[0,13,26]});hidden(s);assert.equal(s.extra.melds.length,0);assert.equal(s.players[i].hand.length,10);
 assert.ok(!get(s,a=>a.type==='continue'));invalid(s,{type:'meld',form:'set',cards:[0,13,26]});act(s,{type:'meld',form:'set',cards:[1,14,27]});act(s,{type:'meld',form:'set',cards:[2,15,28]});
 select(s,'continue');assert.equal(s.extra.melds.length,3);assert.ok(s.extra.opened[i]);select(s,'discard',{cards:[8]});assert.equal(s.phase,'round');assert.equal(s.recommendedMatch.contract,1);
 assert.ok(s.players.every((p,k)=>k===i?p.score===0:p.score<0));
}
{
 const s=make('jamaicankaluki',4);s.recommendedMatch.contract=3;const i=s.turn;
 s.players[i].hand=[4,52,53,7,13,14,15,16,26,27,28,29];s.stock=[38];select(s,'draw');invalid(s,{type:'meld',form:'run',cards:[4,52,53,7],value:5,suit:0});
 // Distinct suit requirement for the contract persists through private draft.
 act(s,{type:'meld',form:'run',cards:[13,14,15,16]});invalid(s,{type:'meld',form:'run',cards:[13,14,15,16]});hidden(s);
 select(s,'close');assert.equal(s.extra.melds.length,0);assert.equal(s.extra.recommended.draft.length,0);
}
{
 const s=make('canasta',4);const i=s.turn;assert.ok(s.players.every(p=>p.hand.length===11));
 // Frozen natural-pair pickup + initial meld minimum.
 s.players[i].hand=[7,20,0,13,26,45];s.discard=[1,33];s.extra.indicator=33;s.extra.recommended.frozen=true;s.stock=[5,6];
 // Natural eights pair + top eights >=30 not enough without additional aces.
 const pick=get(s,a=>a.type==='draw'&&a.target===1&&a.cards?.includes(7)&&a.cards.includes(20));assert.ok(pick);act(s,pick);assert.equal(s.extra.step,'pick-draft');assert.equal(s.extra.melds.length,0);hidden(s);
 assert.ok(!get(s,a=>a.type==='continue'));act(s,{type:'meld',form:'set',cards:[0,13,26]});select(s,'continue');assert.equal(s.extra.melds.length,2);assert.equal(s.discard.length,0);assert.ok(s.extra.opened[i]);assert.equal(s.extra.recommended.frozen,false);
}
{
 const s=make('canasta',2),i=s.turn;s.players[i].hand=[0,13,26,39,54,67,80,1];s.stock=[12,25];s.discard=[50];
 select(s,'draw');act(s,{type:'meld',form:'set',cards:[0,13,26,39,54,67,80]});select(s,'continue');assert.equal(s.extra.melds[0].cards.length,7);
 // One canasta is insufficient for a two-person exit. Artificial hand fixture isolates the constraint.
 s.players[i].hand=[1];assert.ok(!get(s,a=>a.type==='discard')); // test the actual guard rather than forcing a false win
 invalid(s,{type:'discard',cards:[1]});
}
// All legal seat configurations: exact full CPU matches for ordinary table sizes.
for(const [id,n,max] of [['piquet',2,500],['cuarenta',2,2000],['cuarenta',4,2000],...Array.from({length:7},(_,i)=>['500rummy',i+2,5000]),['jamaicankaluki',3,15000],['jamaicankaluki',4,15000],['jamaicankaluki',5,25000],['canasta',4,4000],['canasta',2,4000]]){
 const s=make(id,n,1234);let steps=drain(s,x=>{conserved(x);if(x.revision%107===0)hidden(x);return x.phase==='result';},max);assert.ok(s.winners.length);assert.ok(s.players.every(p=>Number.isFinite(p.score)));
 if(id==='piquet')assert.ok(s.round===5||s.round===7);
 if(id==='jamaicankaluki')assert.equal(s.recommendedMatch.contract,9);
 if(id==='cuarenta')assert.ok(s.players.some(p=>p.score>=40)||s.resultReason==='four');
 if(id==='500rummy')assert.ok(Math.max(...s.players.map(p=>p.score))>=500);
 if(id==='canasta')assert.ok(Math.max(...s.players.map(p=>p.score))>=5000);
 console.log(id,n,'CPU complete',steps,'actions',s.round+1,'deals',s.players.map(p=>p.score),s.winners);
}
// Six-seat Kalooki intentionally keeps the standard stock exhaustion / same-contract
// redeal rule. Late contracts can need many random redeals; exercise one authentic
// seeded CPU hand and then deterministic physical deals for all nine contracts.
{
 const actual=make('jamaicankaluki',6,15),timing=[];const count=drain(actual,x=>{conserved(x);if(x.revision%997===0)hidden(x);return x.phase==='result';},150000,timing);
 const byTime=timing.sort((a,b)=>a-b),p99=byTime[Math.floor(byTime.length*.99)];
 console.log('Meld CPU host action duration p99 / max ms',p99.toFixed(2),byTime.at(-1).toFixed(2));assert.ok(p99<100,'99% of host CPU turn computations under 100ms');
 assert.equal(actual.recommendedMatch.contract,9);assert.ok(actual.winners.length);
 console.log('Six-seat natural full CPU',count,'actions',actual.round+1,'deals',actual.players.map(p=>p.score),actual.winners);
 const s=make('jamaicankaluki',6,4312);
 const quota=[[3,0],[2,1],[1,2],[0,3],[4,0],[3,1],[2,2],[1,3],[0,4]];
 for(let q=0;q<quota.length;q++){
  assert.equal(s.recommendedMatch.contract,q);
  const i=s.turn,[sets,runs]=quota[q],groups=[];
  for(let k=0;k<sets;k++){const rank=10+k;groups.push({type:'meld',form:'set',cards:[rank-1,13+rank-1,26+rank-1]});}
  for(let st=0;st<runs;st++)groups.push({type:'meld',form:'run',cards:[1,2,3,4].map(c=>13*st+c)});
  const h=groups.flatMap(g=>g.cards),pool=multiPack(2,2).filter(c=>!h.includes(c)),extra=pool.splice(pool.findIndex(c=>!isJoker(c)),1)[0],top=pool.splice(pool.findIndex(c=>!isJoker(c)),1)[0];
  s.players.forEach((p,k)=>p.hand=k===i?h.slice():pool.splice(0,h.length));s.discard=[top];s.stock=[...pool,extra];s.extra.indicator=top;conserved(s);
  select(s,'draw');for(const g of groups){act(s,g);hidden(s);conserved(s);}
  select(s,'continue');conserved(s);select(s,'discard',{cards:[extra]});conserved(s);
  assert.equal(s.recommendedMatch.contract,q+1);
  if(q<8){assert.equal(s.phase,'round');select(s,'next');}else{assert.equal(s.phase,'result');assert.ok(s.winners.length);}
 }
 console.log('Six-seat Kalooki seeded full CPU game and all 9 legal contracts with all 108 distinct physical cards');
}
for(const id of ids){
 const n=definition(id).defaultPlayers,profiles=players(n),packets=new Map(),session=new ClubSession(profiles[0].id,'MELD',(id,p)=>packets.set(id,p));
 for(const p of profiles)assert.ok(session.join(p));assert.ok(session.configure(id,n));assert.ok(session.start(761));
 const s=session.state,turn=s.turn,a=legalActions(s)[0],r=s.revision;
 assert.equal(session.command(profiles[(turn+1)%n].id,a,r),false);assert.equal(session.command(profiles[turn].id,a,r-1),false);
 assert.ok(session.command(profiles[turn].id,a,r));assert.equal(s.revision,r+1);
 assert.equal(session.command(profiles[turn].id,a,r),false);
 for(let i=0;i<n;i++){const packet=packets.get(profiles[i].id);assert.equal(packet.phase,'game');assert.ok(!('recommendedMatch'in packet.view));assert.ok(!('recommended'in packet.view.extra));if(i!==s.turn)assert.equal(packet.view.actions.length,0);}
}
console.log('5 meld/capture game rules, 6 full CPU matches, private views and host authority verified.');
}finally{await server.close();}

