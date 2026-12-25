import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const {CLUB_GAMES,REFERENCE_GAMES}=await server.ssrLoadModule('/src/mini-games/card-club/catalog.ts');
 const {RECOMMENDED_NEW_IDS}=await server.ssrLoadModule('/src/mini-games/card-club/recommendedModel.ts');
 // The original card-conservation contract below enumerates all historic games;
 // new rules have their own physical-private-pile conservation proofs.
 const legacy=CLUB_GAMES.filter(g=>!RECOMMENDED_NEW_IDS.includes(g.id));assert.equal(legacy.length,78);
 const {createClubGame,legalActions,applyAction,viewFor,cpuAction}=await server.ssrLoadModule('/src/mini-games/card-club/engine.ts');
 const {ClubSession,CARD_CLUB_HEROES}=await server.ssrLoadModule('/src/mini-games/card-club/session.ts');
 const {clubSeatsFor,recommendedClubGames,CARD_CLUB_ROOM_CAPACITY}=await server.ssrLoadModule('/src/mini-games/card-club/lobbyGames.ts');
 const {cardClubInviteCode,cardClubInviteUrl,normalizeCardClubCode}=await server.ssrLoadModule('/src/mini-games/card-club/invite.ts');
 const {EXTENDED_TRICKS,extendedDeck}=await server.ssrLoadModule('/src/mini-games/card-club/extendedTricks.ts');
 const {classicDeck}=await server.ssrLoadModule('/src/mini-games/card-club/classicCommon.ts');
 const {POPULAR_IDS}=await server.ssrLoadModule('/src/mini-games/card-club/popularCatalog.ts');
 const {WORLD_IDS}=await server.ssrLoadModule('/src/mini-games/card-club/worldCatalog.ts');
 const {DIVERSITY_IDS}=await server.ssrLoadModule('/src/mini-games/card-club/diversityCatalog.ts');
 const {TRADITIONAL_IDS}=await server.ssrLoadModule('/src/mini-games/card-club/traditionalCatalog.ts');
 const inputs=n=>Array.from({length:n},(_,i)=>({id:`p${i}`,name:`Player ${i}`,hero:CARD_CLUB_HEROES[i].id,cpu:false}));
 assert.equal(REFERENCE_GAMES.length,469);
 assert.equal(new Set(REFERENCE_GAMES.map(g=>g.id)).size,469);
 let matches=0,moves=0;
 const verifyCards=s=>{
   const cards=[...s.stock,...s.discard,...s.table,...s.trick.map(t=>t.card),...s.players.flatMap(p=>[...p.hand,...p.taken]),...s.extra.board.filter(c=>c>=0),...s.extra.melds.flatMap(m=>m.cards),...s.extra.piles.flat(),...(s.extra.classic?[...s.extra.classic.rows.flat(),...s.extra.classic.hidden.flat(),...s.extra.classic.crib].filter(c=>c>=0):[])];
   const expected=['yaniv','mitch','royalcassino','pokerbull','trumpcrew',...POPULAR_IDS,...WORLD_IDS,...TRADITIONAL_IDS,...DIVERSITY_IDS].includes(s.game)?classicDeck(s.game,s.players.length).length:EXTENDED_TRICKS.has(s.game)?extendedDeck(s.game,s.players.length).length:s.game==='oldmaid'?51:s.game==='daihinmin'?53:['scopa','scopone'].includes(s.game)?40:52;
   assert.equal(cards.length,expected,`${s.game}: conserved card count`);assert.equal(new Set(cards).size,expected,`${s.game}: no duplicated cards`);
 };
 for(const d of legacy.filter(d=>d.id!=='trumpcrew'&&(!process.env.CLUB_ONLY||process.env.CLUB_ONLY.split(',').includes(d.id))))for(const n of d.players)for(const seed of [1,15,77]){
   const s=createClubGame(d.id,inputs(n),seed);
   for(let move=0;move<20000&&s.phase!=='result';move++){
     verifyCards(s);const v=viewFor(s,s.turn),a=cpuAction(v);assert(a,`${d.id}: no action at ${s.phase}`);assert.equal(v.seed,0,'Shuffle seed is private');if(s.phase!=='round'&&s.phase!=='result')assert.deepEqual(v.whistHonors,[0,0],'Original-hand honours stay private');
     for(let other=0;other<n;other++)if(other!==v.self&&s.phase!=='result'&&s.phase!=='round')assert(v.players[other].hand.length<=(s.game==='blackjack'&&other===s.dealer?1:0),`${d.id}: opponent hand exposed`);
     const before=JSON.stringify(s);assert.equal(applyAction(s,(s.turn+1)%n,a),false,'Out-of-turn input rejected');assert.equal(JSON.stringify(s),before,'Rejected command cannot mutate');
     assert(applyAction(s,s.turn,a),`${d.id}: CPU generated illegal action`);moves++;
   }
   assert.equal(s.phase,'result',`${d.id}: match did not finish (${s.round}, ${s.revision})`);assert(s.winners.length,`${d.id}: winners required`);verifyCards(s);matches++;
 }
 const w=createClubGame('whist',inputs(4),7);w.phase='play';w.turn=1;w.trick=[{player:0,card:1}];w.players[1].hand=[2,14,40];assert.deepEqual(legalActions(w).map(a=>a.cards[0]),[2],'Must follow suit');
 const o=createClubGame('oldmaid',inputs(3),5);assert(!o.players.flatMap(p=>p.hand).includes(11),'Exactly one queen removed');
 const capture=createClubGame('scopa',inputs(2),3);capture.turn=0;capture.players[0].hand=[11];capture.table=[24,2,5];assert.deepEqual(legalActions(capture),[{type:'play',cards:[11,24]}],'An equal-rank capture takes priority over a sum');
 const ladder=createClubGame('daihinmin',inputs(3),2);ladder.turn=0;ladder.players[0].hand=[2,15,28,52,3];ladder.ladder.count=0;const revolution=legalActions(ladder).find(a=>a.revolution&&a.cards.length===4);assert(revolution,'Joker can complete a four-card revolution');assert(applyAction(ladder,0,revolution));assert(ladder.ladder.reversed,'Revolution reverses rank order');
 const f=createClubGame('fantan',inputs(3),1);f.turn=0;f.table=[];f.players[0].hand=[6,2];assert.deepEqual(legalActions(f),[{type:'play',cards:[6]}],'Fan Tan starts on seven and cannot pass if playable');
 const d=createClubGame('doubt',inputs(3),5);d.turn=0;d.players[0].hand=[0,1,2];d.table=[];d.claim=1;assert(applyAction(d,0,{type:'play',cards:[1,2]}));const hidden=viewFor(d,1);assert(hidden.table.every(c=>c===-1));assert(!('cards' in hidden.pending));assert(applyAction(d,1,{type:'challenge'}));assert(d.players[0].hand.includes(1)&&d.players[0].hand.includes(2),'Caught bluff takes pile');
 const packets=[];const room=new ClubSession('p0','012345',(id,p)=>packets.push({id,p}));assert(room.join(inputs(2)[0]));assert(room.join(inputs(2)[1]));assert(room.configure('gofish',3));assert(room.start(123));const t=room.state.turn,a=legalActions(room.state)[0];assert.equal(room.command('p0',a,room.state.revision),false,'Identity selects player, not claimed seat');assert.equal(room.command('p1',a,-1),false,'Stale revision rejected');room.leave('p1');assert.equal(room.state.players[1].cpu,true,'Disconnected guest is replaced by CPU');
 room.finish();assert.equal(packets.at(-1).p.view.phase,'result','Host ending sends result to connected players');room.rematch();assert.equal(room.members.length,1,'Disconnected seats do not remain as ghost humans in the next lobby');
 const endPackets=[];const endRoom=new ClubSession('p0','123456',(id,p)=>endPackets.push({id,p}));endRoom.join(inputs(2)[0]);endRoom.join(inputs(2)[1]);endRoom.configure('memory',2);endRoom.start(9);endRoom.finish();assert(endPackets.slice(-2).every(x=>x.p.phase==='game'&&x.p.view.phase==='result'),'End snapshot reaches both connected humans');
 const shared=new ClubSession('p0','012345',()=>{});
 const group=inputs(CARD_CLUB_ROOM_CAPACITY+1);
 assert(shared.join(group[0]));assert(shared.configure('ginrummy',2));
 for(let seat=1;seat<CARD_CLUB_ROOM_CAPACITY;seat++){
  assert(shared.join(group[seat]),'An open room accepts players beyond the current game seat count');
  assert(shared.count>=shared.members.length);
 }
 assert(!shared.join(group.at(-1)));
 assert.notEqual(shared.game,'ginrummy');
 for(let count=2;count<=CARD_CLUB_ROOM_CAPACITY;count++){
  assert(recommendedClubGames(count).length>=3);
  assert(recommendedClubGames(count).every(game=>clubSeatsFor(game,count)===count));
 }
 assert(shared.start(33));shared.finish();shared.rematch();
 assert.deepEqual(shared.members.map(p=>p.id),group.slice(0,-1).map(p=>p.id));
 assert(shared.configure('trumpcrew',8));assert(shared.start(34));assert.equal(shared.state.game,'trumpcrew');
 assert.equal(normalizeCardClubCode('０12３4５'),'012345');
 assert.equal(normalizeCardClubCode('01234x'),'');
 const invite=cardClubInviteUrl('https://local.example/math-rogue/?other=1#room','012345');
 assert.equal(invite,'https://local.example/math-rogue/?cardClubRoom=012345');
 assert.equal(cardClubInviteCode(invite),'012345');
 assert.equal(cardClubInviteUrl('https://localhost/','012345',true),'https://yiictsc.github.io/math-rogue/?cardClubRoom=012345');
 console.log(JSON.stringify({matches,moves,catalog:REFERENCE_GAMES.length,implemented:CLUB_GAMES.length,hiddenHands:true,invalidInputs:true,disconnectCPU:true}));
}finally{await server.close();}
