import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/src/mini-games/card-club/'+n+'.ts');
 const {createClubGame,viewFor,cpuAction,applyAction,legalActions}=await load('engine');
 const {pokerRank,comparePoker}=await load('recommendedMarketPoker');
 const {definition,isPlayable}=await load('catalog'),{ClubSession}=await load('session');
 const {searchGames,RECOMMENDED_GENRE}=await load('discovery');
 const input=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'P'+i,hero:'high-school-warrior',cpu:true}));
 const act=(s,a)=>assert(applyAction(s,s.turn,a),JSON.stringify(a));
 const card=(r,c=0)=>13*c+r-1;
 const cases=[
  [[card(10),card(11),card(12),card(13),card(1)],[8,14]],
  [[card(9,0),card(9,1),card(9,2),card(9,3),card(11,0)],[7,9,11]],
  [[card(3,0),card(3,1),card(3,2),card(7,0),card(7,1)],[6,3,7]],
  [[card(1,1),card(13,1),card(6,1),card(3,1),card(2,1)],[5,14,13,6,3,2]],
  [[card(1,0),card(2,1),card(3,2),card(4,3),card(5,0)],[4,5]],
  [[card(4,0),card(4,1),card(4,2),card(11,0),card(8,3)],[3,4,11,8]],
  [[card(5),card(5,1),card(8),card(8,1),card(13,3)],[2,8,5,13]],
  [[card(11),card(11,2),card(1),card(7,3),card(3,1)],[1,11,14,7,3]],
  [[card(1),card(12,1),card(9,2),card(5,0),card(2,1)],[0,14,12,9,5,2]],
 ];
 for(const [hand,score] of cases)assert.deepEqual(pokerRank(hand),score);
 assert(comparePoker(cases[0][1],cases[1][1])>0);assert.equal(comparePoker([1,10,14,8,2],[1,10,14,8,2]),0);
 assert(comparePoker([1,10,14,8,2],[1,10,14,7,6])>0);
 // Newmarket lead restrictions, required next card, stop, prize and dummy.
 const m=createClubGame('newmarket',input(3),3);m.turn=0;m.extra.step='marketLead';m.extra.recommended.forced=-1;m.players[0].hand=[card(5,0),card(2,0),card(10,1)];m.players[1].hand=[card(3,0),card(1,2)];m.players[2].hand=[card(9,1)];
 assert.deepEqual(legalActions(m).map(a=>a.cards[0]),[card(2),card(10,1)]);
 act(m,{type:'play',cards:[card(2)]});assert.equal(m.turn,1);assert.deepEqual(legalActions(m),[{type:'play',cards:[card(3)]}]);act(m,{type:'play',cards:[card(3)]});assert.equal(m.turn,1);assert.equal(m.extra.step,'marketLead');const pool=m.extra.recommended.pools[0],score=m.players[1].score;act(m,{type:'play',cards:[card(1,2)]});assert(m.players[1].score>=score+pool);assert.equal(m.extra.recommended.pools[0],0);
 // Full poker two betting rounds; stale and arbitrary raises rejected; own exchanged
 // cards cannot be immediately returned; a fold never reveals an opponent hand.
 const p=createClubGame('poker',input(3),7);let rejected=JSON.stringify(p);
 assert(!applyAction(p,p.turn,{type:'bid',value:200}));assert.equal(JSON.stringify(p),rejected);
 act(p,{type:'bid',value:2});act(p,{type:'pass'});const fold=p.players.findIndex(x=>x.out);act(p,{type:'accept'});assert.equal(p.extra.step,'pokerDraw');
 const exchanger=p.turn,dropped=p.players[p.turn].hand.slice(0,3);const exchange=legalActions(p).find(a=>a.type==='exchange'&&a.cards.length===3&&a.cards.every(c=>dropped.includes(c)));act(p,exchange);
 assert(p.players[exchanger].hand.every(c=>!dropped.includes(c)));assert(dropped.every(c=>p.discard.includes(c)));
 while(p.extra.step==='pokerDraw')act(p,{type:'stand'});
 assert.equal(p.extra.recommended.part,2);act(p,{type:'bid',value:4});act(p,{type:'accept'});assert.equal(p.phase,'round');assert.equal(viewFor(p,(fold+1)%3).players[fold].hand.length,0);
 assert.equal(p.players.reduce((v,q)=>v+q.score,0),0);assert(p.extra.recommended.showdown);
 // CPU game conservation, legal-only actions, no private state leakage, exact points.
 let matches=0,commands=0;
 for(const id of ['newmarket','poker'])for(const n of definition(id).players)for(const seed of [1,19,42,177]){
  const state=createClubGame(id,input(n),seed);
  for(let iteration=0;iteration<9000;iteration++){
   const physical=[...state.stock,...state.discard,...state.table,...state.players.flatMap(x=>x.hand)];
   assert.equal(physical.length,52,id+' card count');assert.equal(new Set(physical).size,52,id+' duplicated physical card');
   assert.equal(state.players.reduce((v,p)=>v+p.score,0)+(id==='poker'?state.pool:state.extra.recommended.pools.reduce((v,x)=>v+x,0)),0,id+' point ledger');
   if(state.phase==='result')break;
   const v=viewFor(state,state.turn);assert(!('recommended' in v.extra));assert(!('recommendedMatch' in v));assert.equal(v.seed,0);
   for(let j=0;j<n;j++)if(j!==state.turn&&state.phase!=='round')assert.equal(v.players[j].hand.length,0,id+' opposing hand');
   const a=cpuAction(v);assert(a,id+' CPU action at '+state.extra.step);
   const before=JSON.stringify(state);assert(!applyAction(state,(state.turn+1)%n,a));assert.equal(JSON.stringify(state),before);
   act(state,a);commands++;
  }
  assert.equal(state.phase,'result',id+' complete match');assert(state.winners.length);matches++;
 }
 assert(isPlayable('newmarket')&&isPlayable('poker'));assert(searchGames('',RECOMMENDED_GENRE,'available').some(g=>g.id==='newmarket'));
 const packets=[];const room=new ClubSession('p0','123456',(id,packet)=>packets.push({id,packet}));assert(room.join({...input(2)[0],cpu:false}));assert(room.join({...input(2)[1],cpu:false}));assert(room.configure('poker',2));assert(room.start(13));
 const active=room.state.turn,current=room.state,command=legalActions(current)[0];assert(!room.command('p'+(active^1),command,current.revision));assert(!room.command('p'+active,command,current.revision-1));assert(room.command('p'+active,command,current.revision));room.leave('p1');assert(room.state.players[1].cpu);
 console.log('PASS Newmarket and five-card draw: full rule-specific hands/stops/pot/2-round exchange, all ranks, physical+point conservation, legal CPU, masked peer packets, stale commands and disconnect takeover:',matches,'matches',commands,'commands.');
}finally{await server.close();}
