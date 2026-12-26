// Use the production rule helpers/host action interface on controlled
// teaching-only states. These are not player saves or online room state.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
 export {tutorialVisuals} from './src/mini-games/card-club/tutorialVisuals';
 export {createClubGame,legalActions} from './src/mini-games/card-club/engine';
 export {bridgeScore,skatMatadors,skatValue} from './src/mini-games/card-club/recommendedContractGames';
 export {cancellationWinner,viraContracts} from './src/mini-games/card-club/recommendedTrickGames';
 export {marriagePlayable,marriageValue} from './src/mini-games/card-club/marriageGames';
 export {douShape,douBeats} from './src/mini-games/card-club/recommendedDouDizhu';
 export {pokerRank,comparePoker} from './src/mini-games/card-club/recommendedMarketPoker';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const code=(t,pack=0)=>{assert(/^[CDHS](?:[2-9]|10|A|J|Q|K)$/.test(t),t);return 'CDHS'.indexOf(t[0])*13+['A','2','3','4','5','6','7','8','9','10','J','Q','K'].indexOf(t.slice(1))+pack*54;};
const row=(id,step,n)=>m.tutorialVisuals[id][step].rows[n].items;
const cards=(items,tone)=>items.filter(x=>x.type==='card'&&(tone===undefined||tone===x.tone)).map(x=>code(x.card));
const players=n=>Array.from({length:n},(_,i)=>({id:'teach-'+i,name:'Seat '+i,hero:'high-school-warrior',cpu:false}));
const state=(game,n)=>m.createClubGame(game,players(n),42);
const play=(s)=>m.legalActions(s).filter(a=>a.type==='play').map(a=>a.cards);
// Must follow the lead in the actual Nap implementation.
{
 const s=state('nap',3);s.phase='play';s.extra.step='play';s.turn=1;s.trump=2;
 s.trick=[{player:0,card:cards(row('nap','terms-2',0))[0]}];s.players[1].hand=cards(row('nap','terms-2',1));
 assert.deepEqual(play(s),cards(row('nap','terms-2',1),'good').map(c=>[c]));
}
// In 500 both same-colour jacks really are the trump suit.
{
 const s=state('500',4);s.phase='play';s.extra.recommended.stage='play';s.extra.recommended.currentLead=2;s.turn=1;s.trump=2;
 const trumps=cards(row('500','terms-2',2),'good');
 s.trick=[{player:0,card:code('H7')}];s.players[1].hand=[...trumps,code('C7')];
 assert.deepEqual(play(s).map(x=>x[0]).sort(),trumps.sort());
}
// Level 1 hearts = 7 tricks; doubling actually changes the contract score.
assert(m.bridgeScore(2,7,false,1)>0&&m.bridgeScore(2,6,false,1)<0);
assert(m.bridgeScore(2,7,false,2)!==m.bridgeScore(2,7,false,1));
assert.equal(m.skatMatadors([code('CJ')],4),1);
assert.equal(m.skatValue([code('CJ')],4,false,0,62,6),48);
assert.equal(m.viraContracts.find(c=>c.id===15).n,0);
assert.equal(m.viraContracts.find(c=>c.id===13).n,2);
// Closed stock: win with a higher card of the led suit; otherwise trump.
{
 const first=row('schnapsen','terms-2',0),second=row('schnapsen','terms-2',1);
 assert.deepEqual(m.marriagePlayable('schnapsen',cards(first).slice(1),[{card:cards(first)[0]}],2,true),cards(first,'good'));
 assert.deepEqual(m.marriagePlayable('schnapsen',cards(second).slice(1),[{card:cards(second)[0]}],2,true),cards(second,'good'));
 assert.equal(cards(row('schnapsen','terms-3',0)).reduce((s,c)=>s+m.marriageValue(c),0),21);
}
// Cancellation keeps the highest surviving lead card, using the actual second pack.
{
 const seen=new Set(),items=row('cansellation','terms-1',0).filter(x=>x.type==='card');
 const trick=items.map((x,i)=>{const c=code(x.card,seen.has(x.card)?1:0);seen.add(x.card);return {player:i,card:c};});
 assert.equal(m.cancellationWinner(trick).card,cards(items,'good')[0]);
}
// Actual Dou Dizhu parsing: pair, bomb, and the different rocket sizes.
{
 const low=m.douShape([code('C6'),code('D6')],3),higher=m.douShape([code('S7'),code('H7')],3);
 assert(m.douBeats(higher,low));assert(!m.douBeats(m.douShape([code('C8')],3),low));
 assert.equal(m.douShape([52,53],3).kind,'rocket');
 assert.equal(m.douShape([52,53,106,107],4).kind,'rocket');
 assert.notEqual(m.douShape([52,53],4)?.kind,'rocket');
}
// Scopone prioritizes the same-value card rather than a sum.
{
 const s=state('scopone',4);s.phase='play';s.turn=0;s.players[0].hand=[code('S4')];
 s.table=['D4','C2','S2','H7'].map(x=>code(x));const a=play(s);
 assert(a.some(x=>x.length===2&&x.includes(code('D4'))));assert(!a.some(x=>x.includes(code('C2'))&&x.includes(code('S2'))));
}
// Poker comparisons remain in-game educational points, never real money.
{
 const a=['CA','DA','HK','SK','C4'].map(x=>code(x)),b=['CQ','HQ','S8','D5','H2'].map(x=>code(x));
 assert(m.comparePoker(m.pokerRank(a),m.pokerRank(b))>0);
}
console.log('PASS production action/score witnesses: Nap, 500, Bridge, Skat, Vira, Schnapsen, Cansellation, Dou Dizhu, Scopone, Poker.');
