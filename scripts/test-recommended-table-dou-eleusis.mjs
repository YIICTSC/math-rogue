import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/src/mini-games/card-club/'+n+'.ts');
 const {createClubGame,viewFor,cpuAction,applyAction,legalActions}=await load('engine');
 const {douShape,douBeats,douCandidates}=await load('recommendedDouDizhu');
 const {ELE_RULES,eleAccept}=await load('recommendedEleusis');
 const {definition,isPlayable}=await load('catalog'),{ClubSession}=await load('session');
 const input=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'P'+i,hero:'high-school-warrior',cpu:true}));
 const card=(r,c=0)=>13*c+r-1;
 const same=(r,n)=>Array.from({length:n},(_,i)=>54*Math.floor(i/4)+card(r,i%4));
 const make=(id,n,seed=7)=>createClubGame(id,input(n),seed);
 const act=(s,a)=>assert(applyAction(s,s.turn,a),s.extra.step+' '+JSON.stringify(a));
 const kind=(cards,n,k)=>assert.equal(douShape(cards,n)?.kind,k,JSON.stringify(cards));
 // Every standard group; attachments, joker colours, exact same-size comparison.
 kind([card(3)],3,'single');kind(same(4,2),3,'pair');kind(same(5,3),3,'triple');
 kind([...same(5,3),card(9)],3,'tripleSingle');kind([...same(5,3),...same(9,2)],3,'triplePair');
 kind([3,4,5,6,7].map(r=>card(r)),3,'straight');kind([3,4,5].flatMap(r=>same(r,2)),3,'pairRun');
 kind([3,4].flatMap(r=>same(r,3)),3,'tripleRun');
 kind([...same(3,3),...same(4,3),...same(8,2)],3,'planeSingles');
 kind([...same(3,3),...same(4,3),...same(8,2),...same(9,2)],3,'planePairs');
 kind(same(5,4),3,'bomb');kind([52,53],3,'rocket');
 kind([...same(5,4),card(6),card(8)],3,'quadSingles');kind([...same(5,4),...same(7,2),...same(9,2)],3,'quadPairs');
 assert.equal(douShape([card(10),card(11),card(12),card(13),card(1),card(2)],3),null);
 assert.equal(douShape([...same(3,3),...same(4,3),52,53],3),null);
 assert.equal(douShape([...same(5,4),...same(6,2)],3),null);
 assert.equal(douShape([...same(3,3),card(4)],4),null);
 assert.equal(douShape([...same(5,4),card(6),card(8)],4),null);
 kind(same(6,6),4,'bomb');kind([52,106],4,'pair');kind([53,107],4,'pair');assert.equal(douShape([52,53],4),null);
 kind([52,53,106,107],4,'rocket');
 assert(douBeats(douShape(same(3,6),4),douShape(same(2,5),4)));
 assert(!douBeats(douShape(same(8,3),3),douShape([card(4)],3)));
 assert(douBeats(douShape([52,53],3),douShape(same(2,4),3)));
 assert(!douBeats(douShape([card(4),card(5),card(6),card(7),card(8),card(9)],3),douShape([3,4,5,6,7].map(r=>card(r)),3)));
 const ds=make('doudizhu',3),marker=ds.extra.recommended.auctionMarker;
 assert(ds.players[ds.turn].hand.includes(marker));assert.equal(ds.stock.length,3);
 for(let j=0;j<3;j++)act(ds,{type:'pass'});assert.equal(ds.round,0);assert.equal(ds.extra.recommended.redeals,1);
 act(ds,{type:'bid',value:3});const lord=ds.turn;assert.equal(ds.players[lord].hand.length,20);assert.equal(ds.stock.length,0);
 ds.players[lord].hand=[card(3)];act(ds,{type:'play',cards:[card(3)]});assert.equal(ds.players[lord].score,12);assert(ds.players.every((p,i)=>i===lord||p.score===-6));
 const four=make('doudizhu',4);act(four,{type:'bid',value:3});const land=four.turn;assert.equal(four.players[land].hand.length,33);four.players[land].hand=same(4,6);act(four,{type:'play',cards:same(4,6)});assert.equal(four.players[land].score,18);
 const hand=[...same(3,3),...same(4,3),...same(5,2),...same(6,2),card(7),card(8)];assert(douCandidates(hand,3,null).some(a=>douShape(a.cards,3).kind==='planePairs'));
 // Eleusis secret bank and structural plays; the set of tempting actions may
 // not disclose the hidden rule. Secret is visible only to the dealer.
 assert(ELE_RULES.length>=20);
 const bootEle=()=>{const e=make('eleusis',4);act(e,{type:'name',value:0});act(e,{type:'continue'});return e;};
 const e=bootEle();const d=e.extra.recommended,actor=e.turn;d.main=[card(4,0)];e.players[actor].hand=[card(7,1),card(6,0),card(2,3)];assert.equal(legalActions(e).filter(a=>a.type==='play').length,3);
 assert(!JSON.stringify(viewFor(e,actor)).includes('Alternate colours'));assert(JSON.stringify(viewFor(e,e.dealer)).includes('Alternate colours'));
 act(e,{type:'play',cards:[card(7,1),card(6,0)]});assert.equal(d.main.length,3);assert.equal(e.players[actor].hand.length,1);assert.equal(e.extra.step,'eleusisAfter');
 act(e,{type:'name',value:-1});assert.equal(d.prophet,actor);
 const other=e.turn,bad=card(9,3);e.players[other].hand=[bad,card(1,1)];act(e,{type:'play',cards:[bad]});assert.equal(e.turn,actor);assert.equal(e.extra.step,'eleusisPredict');act(e,{type:'accept'});assert.equal(d.prophet,-1,'false prophet is removed');assert(d.failed[actor]);assert.equal(e.players[other].hand.length,1,'false prophet grants no penalty');assert(d.sides.some(x=>x.cards[0]===bad));
 const badPlay=bootEle(),b=badPlay.extra.recommended,wrong=badPlay.turn;b.main=[card(6,0)];badPlay.players[wrong].hand=[card(7,3),card(5,1),card(2,1)];act(badPlay,{type:'play',cards:[card(7,3),card(5,1)]});assert.equal(b.sides.at(-1).cards.length,2);assert.equal(b.main.length,1,'whole false string rejected');assert.equal(badPlay.players[wrong].hand.length,5);
 const goodNo=bootEle(),gn=goodNo.extra.recommended,gnp=goodNo.turn;gn.main=[card(3,0)];goodNo.players[gnp].hand=[card(4),card(5),card(6),card(7),card(8,3)];act(goodNo,{type:'pass'});assert.equal(goodNo.players[gnp].hand.length,1);
 const badNo=bootEle(),bn=badNo.extra.recommended,bnp=badNo.turn;bn.main=[card(3,0)];badNo.players[bnp].hand=[card(4,1),card(5),card(6,3)];act(badNo,{type:'pass'});assert.equal(badNo.players[bnp].hand.length,7);assert.equal(bn.main.at(-1),card(4,1));
 const expel=bootEle(),ex=expel.extra.recommended,exp=expel.turn;ex.main=Array.from({length:40},(_,i)=>card(3,i%2));ex.main[39]=card(3,0);expel.players[exp].hand=[card(4),card(7,3)];act(expel,{type:'play',cards:[card(4)]});assert(expel.players[exp].out);
 const scored=bootEle(),sd=scored.extra.recommended,first=scored.turn,prophet=(first+1)%4,otherSeat=(first+2)%4;sd.main=[card(3,0)];sd.prophet=prophet;sd.wasProphet[prophet]=true;sd.prophetBefore=3;sd.prophetBonus=4;
 scored.players[first].hand=[card(4,1)];scored.players[prophet].hand=[card(10),card(11),card(12),card(13),card(1)];scored.players[otherSeat].hand=[2,3,4,5,6,7,8];act(scored,{type:'play',cards:[card(4,1)]});assert.equal(scored.turn,prophet);act(scored,{type:'accept'});assert.equal(scored.phase,'round');assert.equal(scored.players[first].score,11);assert.equal(scored.players[prophet].score,7);assert.equal(scored.players[scored.dealer].score,6);
 // A nearly exhausted stock with an actual rejected string introduces a
 // fresh pack. Preserve each prior physical card in the checkpoint history.
 const refill=bootEle(),rf=refill.extra.recommended,rfp=refill.turn;
 const baseColour=c=>Math.floor((c%54)/13)===0||Math.floor((c%54)/13)===3;
 const wrongRefill=refill.players[rfp].hand.find(c=>baseColour(c)===baseColour(rf.main[0]));
 assert(wrongRefill!==undefined,'checkpoint has an actually rejected card');
 rf.sides.push({after:1,cards:refill.stock.splice(0,refill.stock.length-4)});
 act(refill,{type:'play',cards:[wrongRefill]});
 assert.equal(rf.packs,3);assert.equal(refill.players[rfp].hand.length,13);
 const rfPhysical=[...refill.stock,...refill.discard,...refill.table,...refill.players.flatMap(p=>p.hand),...rf.main,...rf.sides.flatMap(t=>t.cards)];
 assert.equal(rfPhysical.length,156);assert.equal(new Set(rfPhysical).size,156);
 // Match CPU, physical inventory and private view conservation through all seats.
 let matches=0,commands=0,prophecies=0,maxPacks=0;
 for(const id of ['doudizhu','eleusis'])for(const n of definition(id).players)for(const seed of [1,19,42]){
  const s=make(id,n,seed);
  for(let turn=0;turn<12000;turn++){
   const d=s.extra.recommended;
   const physical=[...s.stock,...s.discard,...s.table,...s.players.flatMap(p=>p.hand),...(id==='eleusis'?[...d.main,...d.sides.flatMap(t=>t.cards)]:[])];
   const count=id==='eleusis'?52*d.packs:n===3?54:108;
   assert.equal(physical.length,count,id+' inventory');assert.equal(new Set(physical).size,count,id+' unique physical cards');if(id==='doudizhu')assert.equal(s.players.reduce((x,p)=>x+p.score,0),0,'zero-sum points');
   if(id==='eleusis'){maxPacks=Math.max(maxPacks,d.packs);if(s.extra.step==='eleusisPredict')prophecies++;}
   if(s.phase==='result')break;
   const v=viewFor(s,s.turn);assert(!('recommended' in v.extra));assert(!('recommendedMatch' in v));assert.equal(v.seed,0);
   if(s.phase!=='round')for(let j=0;j<n;j++)if(j!==s.turn)assert.equal(v.players[j].hand.length,0,id+' private hand');
   const a=cpuAction(v);assert(a,id+' CPU action at '+s.extra.step+' round '+s.round);
   const before=JSON.stringify(s);assert(!applyAction(s,(s.turn+1)%n,a));assert.equal(JSON.stringify(s),before);
   act(s,a);commands++;
  }
  assert.equal(s.phase,'result',id+' full match');assert(s.winners.length);matches++;
 }
 assert(isPlayable('doudizhu')&&isPlayable('eleusis'));assert(prophecies>0,'CPU prophets genuinely predict');
 for(const id of ['doudizhu','eleusis']){
  const packets=[];const room=new ClubSession('p0','012345',(seat,packet)=>packets.push({seat,packet}));assert(room.join({...input(2)[0],cpu:false}));assert(room.join({...input(2)[1],cpu:false}));assert(room.configure(id,definition(id).defaultPlayers));assert(room.start(22));
  const current=room.state;assert(packets.filter(q=>q.packet.phase==='game').every(q=>!('recommended' in q.packet.view.extra)&&!('recommendedMatch' in q.packet.view)));
  assert(!room.command('p0',legalActions(current)[0],current.revision-1));room.leave('p1');assert(current.players[1].cpu);
 }
 console.log('PASS Dou Dizhu 3/4 all legal groups, spring/large-bomb scoring, Eleusis secret rules, ordered strings, No Play, prophet, elimination and scoring; '+matches+' full matches, '+commands+' commands, '+prophecies+' prophet decisions, '+maxPacks+' physical packs.');
}finally{await server.close();}
