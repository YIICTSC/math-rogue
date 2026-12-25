import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/src/mini-games/card-club/'+n+'.ts');
 const {CLUB_GAMES,REFERENCE_GAMES,isPlayable}=await load('catalog'),{searchGames,RECOMMENDED_GENRE}=await load('discovery'),{RECOMMENDED_CLUB_IDS,RECOMMENDED_NEW_IDS}=await load('recommendedModel'),{multiPack,rank,suit,isJoker,cardLabel}=await load('cards'),{createClubGame,viewFor,applyAction,legalActions}=await load('engine'),{recommendedExtensionFor}=await load('recommendedRegistry');
 assert.equal(REFERENCE_GAMES.length,469);assert.equal(RECOMMENDED_CLUB_IDS.length,39);assert.equal(new Set(RECOMMENDED_CLUB_IDS).size,39);assert.equal(RECOMMENDED_NEW_IDS.length,26);
 assert.deepEqual(searchGames('',RECOMMENDED_GENRE,'all').map(x=>x.id),[...RECOMMENDED_CLUB_IDS]);
 const playable=RECOMMENDED_CLUB_IDS.filter(isPlayable);assert.equal(playable.length,13+RECOMMENDED_NEW_IDS.filter(isPlayable).length);
 assert.deepEqual(searchGames('',RECOMMENDED_GENRE,'available').map(x=>x.id),playable);
 assert.equal(new Set(CLUB_GAMES.map(g=>g.id)).size,CLUB_GAMES.length);
 assert.equal(CLUB_GAMES.filter(d=>!RECOMMENDED_NEW_IDS.includes(d.id)).length,78);
 for(const id of RECOMMENDED_NEW_IDS)assert.equal(isPlayable(id),!!recommendedExtensionFor(id),'A real rule implementation is mandatory to register '+id);
 for(const pair of [['フィブセン','fipsen'],['ドウディージュー','doudizhu'],['ブロット クワンシュ','coinche'],['500ラミー','500rummy']])assert(searchGames(pair[0]).some(x=>x.id===pair[1]),pair.join(':'));
 const cards=multiPack(2,2);assert.equal(cards.length,108);assert.equal(new Set(cards).size,108);
 for(let i=0;i<54;i++){assert.equal(rank(i),rank(i+54));assert.equal(suit(i),suit(i+54));assert.equal(cardLabel(i),cardLabel(i+54));assert.equal(isJoker(i),isJoker(i+54));}
 assert.equal(isJoker(52),true);assert.equal(isJoker(54),false);assert.equal(isJoker(106),true);
 const inputs=Array.from({length:4},(_,i)=>({id:'p'+i,name:'QA '+i,hero:'high-school-warrior',cpu:false}));
 const s=createClubGame('whist',inputs,42);
 s.extra.recommended={hiddenMarker:'private-per-deal-state'};s.recommendedMatch={hiddenMarker:'private-across-deal-state'};
 for(let i=0;i<inputs.length;i++){
  const v=viewFor(s,i);assert.equal(v.seed,0);assert(!('recommendedMatch' in v));assert(!('recommended' in v.extra));assert(!JSON.stringify(v).includes('private-per-deal-state'));assert(!JSON.stringify(v).includes('private-across-deal-state'));for(let j=0;j<inputs.length;j++)if(i!==j)assert.equal(v.players[j].hand.length,0);
 }
 const a=legalActions(s)[0],before=JSON.stringify(s);assert.equal(applyAction(s,(s.turn+1)%4,a),false);assert.equal(JSON.stringify(s),before);
 console.log('PASS recommended tagged list',playable.length,'playable:',78+RECOMMENDED_NEW_IDS.filter(isPlayable).length,'total; 39 exact tags, 26 genuine-rule gating; 108 unique physical cards, compatible faces, private state structurally stripped and host turn authority');
}finally{await server.close();}
