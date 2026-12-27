// Real source/catalog/engine checks for recommendation membership, new text and the exact demo cards.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const compiled=await build({stdin:{contents:`
 export {RECOMMENDED_CURRICULUM_IDS,RECOMMENDED_ADDITIONAL_IDS,RECOMMENDED_CLUB_IDS,RECOMMENDED_GENRE_GROUPS,recommendedGenrePosition} from './src/mini-games/card-club/recommendedModel';
 export {beginnerLessons,beginnerLessonsFor,genreTermLedger,RELOCATED_FIRST_DEFINITIONS} from './src/mini-games/card-club/recommendedBeginnerLessons';
 export {GENRE_LABELS,searchGames} from './src/mini-games/card-club/discovery';
 export {CLUB_GAMES,REFERENCE_GAMES,referenceGame} from './src/mini-games/card-club/catalog';
 export {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';
 export {allTutorialStories,allTutorialVisuals,allTutorialPairs} from './src/mini-games/card-club/tutorialAll';
 export {planDiagram} from './src/mini-games/card-club/tutorialVisualMotion';
 export {createClubGame,legalActions,applyAction} from './src/mini-games/card-club/engine';
 export {isMeld} from './src/mini-games/card-club/rummy';
 export {ginHand} from './src/mini-games/card-club/gin';
 export {usesSeatedTable} from './src/mini-games/card-club/seatedTable.ts';
 export {yanivValue,yanivDiscard} from './src/mini-games/card-club/newRequestedGames';
 export {ladderCardStrength} from './src/mini-games/card-club/ladder';
 export {cribPeg} from './src/mini-games/card-club/cribbage';
 export {pokerRank,comparePoker} from './src/mini-games/card-club/recommendedMarketPoker';
 export {golfScore} from './src/mini-games/card-club/classicLayouts';
 export {blackjackValue} from './src/mini-games/card-club/cards';
 export {speculationStrength} from './src/mini-games/card-club/speculation';
 export {casinoBuildValid,casinoCaptureValid,casinoValues} from './src/mini-games/card-club/cassino';
 export {worldPenalty} from './src/mini-games/card-club/worldPenalties';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const expected=[{"category":"トリックテイキング","ids":["spar","put","heart2","blacklady","cansellation","nap","fipsen","pitch","500","solow","99","mizerka","schnapsen","sheepshead","mittlere","piquet","spady","belote","coinche","botifarra","hombre","skat2","ulti","bridge","vira"]},{"category":"カシノ系のゲーム","ids":["scopone","cuarenta","royalcassino"]},{"category":"ラミー系のゲーム","ids":["ginrummy","yaniv","500rummy","jamaicankaluki","canasta"]},{"category":"手札出しきりゲーム","ids":["newmarket"]},{"category":"大貧民の仲間","ids":["daihinmin","doudizhu"]},{"category":"クリベッジの仲間","ids":["cribbage"]},{"category":"ポーカーの仲間","ids":["poker"]},{"category":"レイアウトゲーム","ids":["golf","eleusis"]},{"category":"加算ゲーム","ids":["pontoon"]},{"category":"マネージメントゲーム","ids":["speculation"]}];const sequence=expected.flatMap(g=>g.ids);
assert.equal(m.CLUB_GAMES.length,104);assert.equal(m.REFERENCE_GAMES.length,469);assert.equal(Object.keys(m.allTutorialStories).length,104);
assert.deepEqual(m.RECOMMENDED_GENRE_GROUPS.map(g=>({category:g.category,ids:[...g.ids]})),expected);
assert.deepEqual([...m.RECOMMENDED_CLUB_IDS],sequence);assert.equal(new Set(sequence).size,42);assert.equal(m.RECOMMENDED_CURRICULUM_IDS.length,39);
assert.deepEqual([...m.RECOMMENDED_ADDITIONAL_IDS],['blacklady','yaniv','royalcassino']);
assert.deepEqual([...sequence].sort(),[...m.RECOMMENDED_CURRICULUM_IDS,...m.RECOMMENDED_ADDITIONAL_IDS].sort());
assert.deepEqual(m.searchGames('','おすすめゲーム','available').map(x=>x.id),sequence);
for(const g of expected)for(const [i,id] of g.ids.entries()){
 assert.equal(m.referenceGame(id).category,g.category);assert(m.GENRE_LABELS[g.category]);assert(m.allTutorialStories[id]&&m.allTutorialVisuals[id]&&m.allTutorialPairs[id]);const p=m.recommendedGenrePosition(id);assert.equal(p.index,i+1);assert.equal(p.count,g.ids.length);assert.equal(p.recommendedIndex,sequence.indexOf(id)+1);assert.equal(p.group.label[1],m.GENRE_LABELS[g.category]);
}
for(const g of m.CLUB_GAMES.filter(x=>!sequence.includes(x.id)))assert.equal(m.recommendedGenrePosition(g.id),undefined);
assert.deepEqual(m.searchGames('ヤニブ','おすすめゲーム','available').map(x=>x.id),['yaniv']);
assert.deepEqual(m.searchGames('ヤニブ','ラミー系のゲーム','available').map(x=>x.id),['yaniv']);assert.deepEqual(m.searchGames('ヤニブ','手札出しきりゲーム','available'),[]);assert(m.usesSeatedTable('yaniv'));assert(m.usesSeatedTable('newmarket'));
const oldTerms=new Set(Object.values(m.tutorialCurriculum).flatMap(x=>x.introduced));assert.equal(oldTerms.size,155);
assert.equal(Object.values(m.tutorialCurriculum).reduce((sum,x)=>sum+x.lines.length,0),83);
const seen=new Set();for(const row of m.genreTermLedger){
 const text=[...(m.tutorialCurriculum[row.game]?.lines??[]),...m.beginnerLessonsFor(row.game).map(x=>x.text)].map(x=>x[0]).join(' ');
 for(const word of row.review){assert(seen.has(word),row.game+' review before first '+word);assert(text.includes(word),row.game+' missing review '+word);}
 for(const word of row.introduced){assert(!seen.has(word),word+' duplicated');assert(text.includes(word),row.game+' missing first-use '+word);seen.add(word);}
}
assert.deepEqual([...seen].sort(),[...oldTerms].sort());assert.equal(m.genreTermLedger.flatMap(x=>x.review).length,92);assert.equal(Object.keys(m.RELOCATED_FIRST_DEFINITIONS).length,11);
for(const [term,game] of Object.entries({'スート':'spar','トリック':'spar','切札':'spar','ノートランプ':'spar','マストフォロー':'spar','タロン':'mizerka','スカート':'fipsen','レイオフ':'500rummy','出し切り':'newmarket','ダブル':'coinche'}))assert(m.genreTermLedger.find(x=>x.game===game).introduced.includes(term),game+'/'+term);
assert.deepEqual(m.genreTermLedger.filter(x=>x.introduced.includes('スカート')).map(x=>x.game),['fipsen']);assert(m.genreTermLedger.find(x=>x.game==='schnapsen').review.includes('タロン'));
const expectedCounts={spar:3,scopone:2,ginrummy:2,yaniv:3,newmarket:1,daihinmin:2,cribbage:3,poker:4,golf:2,pontoon:2,speculation:2,mizerka:1,'500rummy':1,coinche:1,blacklady:1,royalcassino:2};
assert.equal(m.beginnerLessons.length,32);assert.equal(new Set(m.beginnerLessons.map(x=>x.game+'/'+x.id)).size,32);
const kana=/[一-龯A-Za-z]/u;let visualRows=0,visualItems=0;
const bodies=new Map();
for(const row of m.beginnerLessons){
 assert(sequence.includes(row.game));assert(row.text.length===3&&row.text.every(t=>t.trim()));assert(!kana.test(row.text[2]),row.game+'/'+row.id+' contains non-kana');assert(row.text[0].length<=108,'too long '+row.game+'/'+row.id);
 const scene=row.visual;assert(scene.rows.length<=3&&scene.rows.length>0);assert(!kana.test(scene.title[2]));
 const body=JSON.stringify([scene.kind,scene.rows.map(r=>r.items.map(i=>i.raw))]);
 const prior=bodies.get(row.game)??new Set(Object.values(m.allTutorialVisuals[row.game]).map(s=>JSON.stringify([s.kind,s.rows.map(r=>r.items.map(i=>i.raw))])));
 assert(!prior.has(body),row.game+'/'+row.id+' repeated diagram');prior.add(body);bodies.set(row.game,prior);
 const motion=m.planDiagram(scene,true);assert(motion.last>0,row.game+'/'+row.id+' not animated');
 for(const r of scene.rows){visualRows++;assert(!kana.test(r.label[2]));assert(r.items.length>0&&r.items.length<=6);for(const i of r.items){visualItems++;if(i.type==='chip')assert(!kana.test(i.text[2]),i.raw);}}
}
assert.deepEqual(Object.fromEntries(Object.keys(expectedCounts).map(id=>[id,m.beginnerLessonsFor(id).length])),expectedCounts);
for(const g of expected)assert(m.beginnerLessonsFor(g.ids[0]).every(x=>x.id.startsWith('basics-')));
const unchanged={
 'src/mini-games/card-club/tutorialCurriculum.ts':'9d49593d41d765cfc1f19e5285fa7ec669b92653',
 'src/mini-games/card-club/tutorialAll.ts':'eba243d85a78560105908c740bac2d1b691d6320',
 'src/mini-games/card-club/tutorialContent.ts':'625614d09232ff193d3d9f3ca38c4e1b53d76062',
 'src/mini-games/card-club/tutorialVisuals.ts':'390b794dddadd28fd4c3a55f215dbd76c6ea2300',
 'src/mini-games/card-club/tutorialHosts.ts':'6c5b593a7adbccbf89b779c3fc2c09dd8d436e76',
 'src/mini-games/card-club/useTutorialVoice.ts':'95dbc69f03d9ed117a9fd30faf9df912f8e17358',
 'src/mini-games/card-club/cardClub.css':'fcd6a0a151cad9036ca18d8267e58c46e79acdd7',
 'public/kotoba-chibi/accent-data.mjs':'e8738fa0e90f4f1ca6a0ffd1fd2dbc2f2c11bc43',
 'public/kotoba-chibi/curriculum-accent-data.mjs':'b570bb71cfd0b115fbd94e0b37c2e1e6d57d92dd',
 'public/kotoba-chibi/island-resident-accent-data.mjs':'ef697aefb0f9badd042cd6d14c111d750c109486',
 'public/kotoba-chibi/rpg-resident-accent-data.mjs':'2101d7f14bf97c77970aa63d1f60832d77fbef0d',
 'public/kotoba-chibi/card-club-all-accent-data.mjs':'6cbd9961d5deb81e616754ddd8afb10ec1886275',
 'public/kotoba-chibi/traditional-guide-accent-data.mjs':'3e052f7dbfc6f284204469e88c10b254d844f5d7',
 'public/kotoba-chibi/worker.js':'7e584fc310a5df5b8287a17afba675cb2039a58b',
 'public/kotoba-chibi/accent-context.mjs':'c07f3e7771852cda80762f404b9448f17bae69eb',
 'public/kotoba-chibi/card-club-beginner-worker.js':'6ed93a194e3174492a3a3620cfd9bc790cecbfc1',
 'public/kotoba-chibi/card-club-beginner-accent-context.mjs':'2f3acf76802365cb2e13c9f39dec0dcc2a0c670a',
 'public/kotoba-chibi/card-club-beginner-accent-data.mjs':'bfb04dc4baec03ef70819f68b7cfb7151f237e9f',
 'public/kotoba-chibi/NOTICE.txt':'ab41fbc6784849dc4c00ed0591a063f38b708473'
};for(const [path,hash] of Object.entries(unchanged)){const data=readFileSync(path);assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),hash,path);}
const code=s=>s==='JK'?52:'CDHS'.indexOf(s[0])*13+['A','2','3','4','5','6','7','8','9','10','J','Q','K'].indexOf(s.slice(1));
const cs=(...xs)=>xs.map(code);const state=(id,n)=>m.createClubGame(id,Array.from({length:n},(_,i)=>({id:'teach-'+i,name:'Seat '+i,hero:'high-school-warrior',cpu:false})),42);
const plays=s=>m.legalActions(s).filter(a=>a.type==='play').map(a=>a.cards);
const witness=(g,id,row)=>m.beginnerLessons.find(x=>x.game===g&&x.id===id).visual.rows[row].items.filter(x=>x.type==='card').map(x=>code(x.card));
// Actual standard follow and last-trick scoring in Spar.
{
 const s=state('spar',3);assert(s.players.every(p=>p.hand.length===7));s.turn=1;s.trick=[{player:0,card:code('C8')}];s.players[1].hand=cs('CK','SK');assert.deepEqual(plays(s),[cs('CK')]);s.players[1].hand=cs('HA','S9');assert.deepEqual(plays(s),cs('HA','S9').map(c=>[c]));
 for(const [rank,amount] of [['C6',3],['C7',2],['C8',1]]){const a=state('spar',3);a.turn=0;a.players[0].hand=cs(rank);a.players[1].hand=cs('HA');a.players[2].hand=cs('S9');for(const c of [rank,'HA','S9'])assert(m.applyAction(a,a.turn,{type:'play',cards:cs(c)}));assert.deepEqual(a.players.map(p=>p.score),[amount*2,-amount,-amount]);assert.equal(a.phase,'result');}
}
// Scopone same-value priority, addition only if no matching value, and leave.
{
 const s=state('scopone',4);s.turn=0;assert.equal(s.stock.length,0);assert(s.players.every(p=>p.hand.length===9));s.players[0].hand=cs('D4');s.table=cs('C4','H2','S2');assert.deepEqual(plays(s),[cs('D4','C4')]);s.players[0].hand=cs('D6');s.table=cs('C2','H4');assert.deepEqual(plays(s),[cs('D6','C2','H4')]);s.players[0].hand=cs('D5');assert.deepEqual(plays(s),[cs('D5')]);
}
assert(m.isMeld(witness('ginrummy','basics-1',0)));assert(m.isMeld(witness('ginrummy','basics-1',1)));assert(!m.isMeld(witness('ginrummy','basics-1',2)));
assert.equal(m.ginHand(cs('C7','D7','H7','H4','H5','H6','D4')).points,4);
{
 assert(m.yanivDiscard(witness('yaniv','basics-2',0)));assert(m.yanivDiscard(witness('yaniv','basics-2',1)));assert(m.yanivDiscard(cs('H8','H9','H10')));assert(!m.yanivDiscard(cs('H8','H9')));assert.equal(m.yanivValue(code('CA')),1);assert.equal(m.yanivValue(code('HJ')),10);assert.equal(m.yanivValue(52),0);
 const d=state('yaniv',2);d.turn=0;d.players[0].hand=cs('C7','D7');d.table=cs('C2','C3','C4');assert(m.applyAction(d,0,{type:'discard',cards:cs('C7','D7')}));assert.equal(d.phase,'play');assert.equal(d.extra.step,'yanivDraw');assert.equal(d.players[0].hand.length,0);assert.deepEqual(m.legalActions(d).map(a=>a.type),['draw','pick','pick']);assert(!m.applyAction(d,0,{type:'knock'}));assert(!m.applyAction(d,0,{type:'pick',index:code('C3')}));assert(m.applyAction(d,0,{type:'pick',index:code('C2')}));assert.deepEqual(d.players[0].hand,cs('C2'));assert.equal(d.phase,'play');
 for(const [rival,score] of [['H3',-35],['H5',-35],['H6',0]]){const s=state('yaniv',2);s.turn=0;s.players[0].hand=cs('CA','D4');s.players[1].hand=cs(rival);assert(m.legalActions(s).some(a=>a.type==='knock'));assert(m.applyAction(s,0,{type:'knock'}));assert(s.players[0].score===score);}
}
{
 assert(m.ladderCardStrength(code('C3'),false)<m.ladderCardStrength(code('C2'),false));assert(m.ladderCardStrength(code('C3'),true)>m.ladderCardStrength(code('C2'),true));assert(m.ladderCardStrength(52,false)>m.ladderCardStrength(code('C2'),false));
 const s=state('daihinmin',3);s.turn=0;s.players[0].hand=cs('H8','S8','C9');s.table=cs('C7','D7');Object.assign(s.ladder,{count:2,form:'set',rank:7,last:1,reversed:false});assert.deepEqual(plays(s),[cs('H8','S8')]);
}
assert.equal(m.cribPeg(witness('cribbage','basics-2',0),15),5);const crib=state('cribbage',2);crib.extra.step='cribPeg';crib.turn=0;crib.total=28;crib.players[0].hand=cs('C3','D4');assert.deepEqual(plays(crib),[cs('C3')]);
const ranks=[0,1,2,3,4,5,6,7,8];const pokerRows=[...m.beginnerLessonsFor('poker').slice(0,3).flatMap(x=>x.visual.rows.map(row=>row.items.filter(x=>x.type==='card').map(x=>code(x.card))))];assert.deepEqual(pokerRows.map(cards=>m.pokerRank(cards)[0]).sort(),ranks);
assert.equal(m.golfScore(cs('H9','C5','H5','C9','D2','SK')),8);assert(m.golfScore(cs('H9','C9','D5','S4','H2','SK'))>0);
assert.equal(m.blackjackValue(cs('CA','H6')),17);assert.equal(m.blackjackValue(cs('CA','H6','D8')),15);
{
 const s=state('pontoon',2);s.extra.step='pontoonPlay';s.turn=0;s.players[0].hand=cs('C10','H5');assert(!m.legalActions(s).some(a=>a.type==='stand'));s.players[0].hand=cs('C10','H6');assert(m.legalActions(s).some(a=>a.type==='stand'));assert.equal(m.blackjackValue(cs('C10','H6','D6')),22);
}
assert(m.speculationStrength(code('SK'))>m.speculationStrength(code('HK'))&&m.speculationStrength(code('HK'))>m.speculationStrength(code('DK'))&&m.speculationStrength(code('DK'))>m.speculationStrength(code('CK')));
{
 const s=state('royalcassino',2);s.turn=0;s.players[0].hand=cs('DK');s.table=cs('C8','H5');assert(m.casinoCaptureValid(s,{type:'play',cards:cs('DK','C8','H5')}));s.players[0].hand=cs('H6','D10');s.table=cs('C4');assert(m.casinoBuildValid(s,{type:'build',value:10,cards:cs('H6','C4')}));s.players[0].hand=cs('H6');assert(!m.casinoBuildValid(s,{type:'build',value:10,cards:cs('H6','C4')}));assert.deepEqual(m.casinoValues(s,code('CA')),[1,14]);
}
{
 const s=state('blacklady',4);assert.equal(s.extra.classic.contract,2);for(let i=0;i<4;i++)assert(m.applyAction(s,s.turn,m.legalActions(s)[0]));assert.equal(s.extra.classic.contract,1);for(let i=0;i<4;i++)assert(m.applyAction(s,s.turn,m.legalActions(s)[0]));assert.equal(s.extra.step,'play');assert.equal(m.worldPenalty('blacklady',code('SQ')),13);assert.equal(m.worldPenalty('blacklady',code('H3')),1);
 s.extra.board=[];s.turn=0;s.trick=[];s.players.forEach((p,i)=>{p.hand=cs(['C6','C7','C8','C9'][i]);p.taken=i<2?cs(['H2','H4'][i]):[];p.score=0;p.bags=0;});for(const c of ['C6','C7','C8','C9'])assert(m.applyAction(s,s.turn,{type:'play',cards:cs(c)}));assert.deepEqual(s.players.map(p=>p.score),[-1,-1,13,13]);
}
{
 const s=state('coinche',4);const bid=m.legalActions(s).find(a=>a.type==='bid');assert(bid&&m.applyAction(s,s.turn,bid));const double=m.legalActions(s).find(a=>a.type==='double');assert(double&&m.applyAction(s,s.turn,double));assert.equal(s.extra.multiplier,2);const answer=m.legalActions(s).find(a=>a.type==='challenge');assert(answer&&m.applyAction(s,s.turn,answer));assert.equal(s.extra.multiplier,4);
}
// Mizerka's actual talon is the 13 undealt cards after selecting a contract, not the two-card Skat.
{
 const s=state('mizerka',3);assert(s.players.every(p=>p.hand.length===6));assert(m.applyAction(s,s.turn,m.legalActions(s).find(a=>a.type==='bid'&&a.value===0)));assert.equal(s.extra.step,'talonExchange');assert.equal(s.stock.length,13);assert(s.players.every(p=>p.hand.length===13));assert.deepEqual([...s.extra.recommended.quotas].sort((a,b)=>a-b),[1,5,7]);
 const oldCount=s.stock.length,oldHand=[...s.players[s.turn].hand],seat=s.turn;const discard=m.legalActions(s).find(a=>a.type==='discard');assert(discard&&m.applyAction(s,seat,discard));const accept=m.legalActions(s).find(a=>a.type==='accept');assert(accept&&m.applyAction(s,seat,accept));assert.equal(s.stock.length,oldCount-1);assert.equal(s.players[seat].hand.length,oldHand.length);
}
// Newmarket is the actual first shedding recommendation. The last card scores rival hand counts.
{ const s=state('newmarket',3);s.turn=0;s.players.forEach(p=>p.score=0);s.players[0].hand=witness('newmarket','basics-1',0);const rivals=witness('newmarket','basics-1',1);s.players[1].hand=rivals.slice(0,1);s.players[2].hand=rivals.slice(1);assert(m.applyAction(s,0,{type:'play',cards:cs('H9')}));assert.equal(s.players[0].hand.length,0);assert.equal(s.phase,'round');assert.equal(s.players[0].score,3);assert.deepEqual(s.players.map(p=>p.score),[3,-1,-2]); }
// 500 Rummy needs a real meld and legal layoff, not a generic Rummy example.
{
 const s=state('500rummy',2);s.turn=0;s.extra.step='meld';s.players[0].hand=cs('H4','H5','H6','H7','C7','D2');
 const meld=m.legalActions(s).find(a=>a.type==='meld'&&a.cards?.length===3&&cs('H4','H5','H6').every(c=>a.cards.includes(c)));
 assert(meld&&m.applyAction(s,0,meld));const add=m.legalActions(s).find(a=>a.type==='layoff'&&a.cards?.[0]===code('H7'));assert(add);assert(!m.legalActions(s).some(a=>a.type==='layoff'&&a.cards?.[0]===code('C7')));assert(m.applyAction(s,0,add));assert(s.extra.melds[0].cards.includes(code('H7')));
}
console.log('PASS exact 42 in 10 real genres, all 104 guides, 155 distinct first terms / 83 old lines / 92 review refs; 32 distinct new localized animated scenes, '+visualRows+' rows / '+visualItems+' tokens; production teaching action witnesses and all prior audio/source hashes.');
