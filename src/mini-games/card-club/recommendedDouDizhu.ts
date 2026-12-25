import {declare,spokenNumber} from '../shared/tableDeclarations';
import {cardFace,cardLabel,high,rank,multiPack,shuffled,sorted,combinations} from './cards';
import {actionKey,type Action,type ClubState,type ClubView} from './model';
import {nextSeat,removeCards,record,recordPilePlay,roundOver,finish} from './ruleHelpers';
import type {ClubGameDefinition} from './catalog';
import type {RuleExtension} from './extensionModel';
import type {RecommendedCopy,RecommendedView} from './recommendedModel';
export const douDefinition:ClubGameDefinition={
 id:'doudizhu',players:[3,4],defaultPlayers:3,family:'SHED',
 rule:'闘地主。3人は54枚・17枚＋地主3枚、4人は108枚・25枚＋地主8枚。1〜3で競り、地主一人に他全員が協力して対抗。1枚/同位2・3枚、三つ組の付け札、順子、連続ペア/三つ組、飛行機、爆弾、ロケット、3人の四つ組付け札を使います。同型・同枚数で上回り、爆弾とロケットは例外。4人は単札の付け札・四つ組付け札なし、4枚以上の爆弾は枚数優先、同色ジョーカーはペア可、ロケットは4枚。連続パスで最後の人が新しく開始。地主側または協力側の最初の上がりで得点交換。3人の爆弾/ロケットと春天、4人の6枚以上爆弾/ロケットで倍。全員1回親で終了。得点はこの対戦内のみ。',
 englishRule:'Dou Dizhu. Three seats use 54 cards, 17 each plus a 3-card landlord hand; four seats use 108, 25 each plus 8. Bid 1–3, then the landlord plays alone against the others. Singles, pairs, triplets, attachments, runs, paired and triple runs, airplanes, bombs, rockets, and three-seat quadplexes. Overplay only the same shape and size, except bombs and rockets. Four seats omit single attachments and quadplexes; bombs of four or more rank by size first, same-colour joker pairs work, all four jokers form a rocket. Consecutive passes reset the lead. First empty hand wins for its side. Multiply for bombs/rockets and three-seat springs; with four seats only bombs of six or more and rockets multiply. One circuit of dealers, match-only points.'
};
const ddRank=(c:number)=>cardFace(c)>=52?(cardFace(c)===52?16:17):rank(c)===2?15:high(c);
export const douLabel=(c:number)=>cardFace(c)>=52?(cardFace(c)===52?'JOKER B':'JOKER R'):cardLabel(c);
type Kind='single'|'pair'|'triple'|'tripleSingle'|'triplePair'|'straight'|'pairRun'|'tripleRun'|'planeSingles'|'planePairs'|'bomb'|'rocket'|'quadSingles'|'quadPairs';
export type DouShape={kind:Kind;rank:number;size:number};
const names:Record<Kind,RecommendedCopy>={single:['単札','Single'],pair:['ペア','Pair'],triple:['三つ組','Triple'],tripleSingle:['三つ組＋単札','Triple + single'],triplePair:['三つ組＋ペア','Triple + pair'],straight:['順子','Straight'],pairRun:['連続ペア','Pair run'],tripleRun:['連続三つ組','Triple run'],planeSingles:['飛行機＋単札','Airplane + singles'],planePairs:['飛行機＋ペア','Airplane + pairs'],bomb:['爆弾','Bomb'],rocket:['ロケット','Rocket'],quadSingles:['四つ組＋単札2枚','Quad + singles'],quadPairs:['四つ組＋ペア2組','Quad + pairs']};
const groups=(cards:readonly number[])=>{const map=new Map<number,number[]>();for(const c of cards){const r=ddRank(c),list=map.get(r)??[];list.push(c);map.set(r,list);}return [...map].sort((a,b)=>a[0]-b[0]);};
const consecutive=(rs:readonly number[])=>rs.length>0&&rs.at(-1)!<=14&&rs.every((r,i)=>i===0||r===rs[i-1]+1);
/** Parse the actual selected physical cards, including the different 4-player table. */
export function douShape(cards:readonly number[],n:number):DouShape|null{
 if(!cards.length||new Set(cards).size!==cards.length)return null;
 const g=groups(cards),ns=g.map(([r,list])=>({r,n:list.length})),size=cards.length;
 if(!cards.every(c=>Number.isInteger(c)&&c>=0&&c<(n===3?54:108)))return null;
 const mk=(kind:Kind,r:number):DouShape=>({kind,rank:r,size});
 const allJoker=ns.every(x=>x.r>=16);
 if(allJoker&&ns.length===2&&size===(n===3?2:4)&&ns.every(x=>x.n===(n===3?1:2)))return mk('rocket',99);
 if(ns.length===1){const x=ns[0];if(size===1)return mk('single',x.r);if(size===2&&x.r<=15||size===2&&n===4)return mk('pair',x.r);if(size===3&&x.r<=15)return mk('triple',x.r);if(size>=4&&x.r<=15&&(n===4||size===4))return mk('bomb',x.r);return null;}
 if(ns.length===2){const core=ns.find(x=>x.n===3&&x.r<=15),side=ns.find(x=>x!==core);if(core&&side){if(n===3&&side.n===1)return mk('tripleSingle',core.r);if(side.n===2)return mk('triplePair',core.r);}}
 const rs=ns.map(x=>x.r),m=ns[0].n;
 if(consecutive(rs)&&ns.every(x=>x.n===m)){if(m===1&&rs.length>=5)return mk('straight',rs.at(-1)!);if(m===2&&rs.length>=3)return mk('pairRun',rs.at(-1)!);if(m===3&&rs.length>=2)return mk('tripleRun',rs.at(-1)!);}
 // A wing can never have the same rank as a member of its triple core.
 for(const mode of n===3?['planeSingles','planePairs'] as const:['planePairs'] as const){
  const unit=mode==='planeSingles'?4:5;if(size%unit)continue;const k=size/unit;if(k<2)continue;
  for(let start=3;start+k-1<=14;start++){
   const core=Array.from({length:k},(_,i)=>start+i);
   if(!core.every(r=>ns.some(x=>x.r===r&&x.n===3)))continue;
   const wings=ns.filter(x=>!core.includes(x.r));
   if(mode==='planeSingles'&&wings.reduce((a,x)=>a+x.n,0)===k&&wings.every(x=>x.n<=2)&&!(wings.some(x=>x.r===16)&&wings.some(x=>x.r===17)))return mk(mode,start+k-1);
   if(mode==='planePairs'&&wings.length===k&&wings.every(x=>x.n===2))return mk(mode,start+k-1);
  }
 }
 if(n===3){const quad=ns.find(x=>x.n===4&&x.r<=15);if(quad){const others=ns.filter(x=>x!==quad);if(others.length===2&&others.every(x=>x.n===1)&&!(others.every(x=>x.r>=16)))return mk('quadSingles',quad.r);if(others.length===2&&others.every(x=>x.n===2))return mk('quadPairs',quad.r);}}
 return null;
}
export function douBeats(a:DouShape,b:DouShape|null):boolean{
 if(!b)return true;if(b.kind==='rocket')return false;if(a.kind==='rocket')return true;
 if(a.kind==='bomb')return b.kind!=='bomb'||a.size>b.size||a.size===b.size&&a.rank>b.rank;
 if(b.kind==='bomb')return false;return a.kind===b.kind&&a.size===b.size&&a.rank>b.rank;
}
type Dou={landlord:number;highest:number;bidder:number;passes:number;auctionMarker:number;redeals:number;last:number;multiplier:number;played:number[];turns:number};
const douData=(s:ClubState)=>s.extra.recommended as unknown as Dou;
/** Produce accessible representative options; manual ordered card selection
 * remains valid for every other physical realization, not a restricted rule. */
export function douCandidates(hand:readonly number[],n:number,previous:DouShape|null):Action[]{
 const g=groups(hand);const out=new Map<string,Action>();
 const put=(cards:number[])=>{const a=douShape(cards,n);if(!a||!douBeats(a,previous))return;const action={type:'play' as const,cards:[...cards].sort((x,y)=>x-y)};out.set(actionKey(action),action);};
 for(const [r,cs] of g){
  for(let i=1;i<=Math.min(cs.length,n===3?4:8);i++){if(i<=3||r<=15)put(cs.slice(0,i));}
  if(r<=15&&cs.length>=3)for(const [q,ws] of g)if(q!==r){if(n===3)put([...cs.slice(0,3),ws[0]]);if(ws.length>=2)put([...cs.slice(0,3),...ws.slice(0,2)]);}
  if(n===3&&r<=15&&cs.length>=4){
   const rem=g.filter(([q])=>q!==r);for(const [a,b] of combinations(rem,2)){put([...cs.slice(0,4),a[1][0],b[1][0]]);if(a[1].length>=2&&b[1].length>=2)put([...cs.slice(0,4),...a[1].slice(0,2),...b[1].slice(0,2)]);}
  }
 }
 put(hand.filter(c=>ddRank(c)>=16));
 for(const m of [1,2,3]){
  const min=m===1?5:m===2?3:2;
  for(let start=3;start<=14;start++)for(let end=start+min-1;end<=14;end++){
   const core=Array.from({length:end-start+1},(_,j)=>g.find(x=>x[0]===start+j));
   if(core.some(x=>!x||x[1].length<m))continue;
   const seq=core.flatMap(g=>g![1].slice(0,m));put(seq);
   if(m!==3)continue;
   const k=core.length,rest=g.filter(([q])=>q<start||q>end);
   // Give several reasonable low/high/preserve-sets wing choices; users can
   // freely select any legal attachment via the same host-validated command.
   for(const order of [rest,[...rest].reverse(),[...rest].sort((a,b)=>a[1].length-b[1].length||a[0]-b[0])]){
    if(n===3){for(const filtered of [order,order.filter(([r])=>r!==16),order.filter(([r])=>r!==17)]){const wing=filtered.flatMap(x=>x[1].slice(0,2)).slice(0,k);if(wing.length===k)put([...seq,...wing]);}}
    const pairs=order.filter(x=>x[1].length>=2);for(let off=0;off<=Math.min(3,pairs.length-k);off++){const wing=pairs.slice(off,off+k).flatMap(x=>x[1].slice(0,2));if(wing.length===2*k)put([...seq,...wing]);}
   }
  }
 }
 // Presentation is compact, but the selection command accepts all legal
 // physical groups, including any alternatives not in this suggestion list.
 return [...out.values()].sort((a,b)=>a.cards!.length-b.cards!.length||ddRank(a.cards![0])-ddRank(b.cards![0]));
}
function douStart(s:ClubState,redeals=0){
 const n=s.players.length,handSize=n===3?17:25,deck=shuffled(multiPack(n===3?1:2,2),s.seed+s.round*1009+redeals*313);
 s.players.forEach(p=>{p.hand=[];p.bid=null;p.taken=[];p.out=false;});s.stock=[];s.discard=[];s.table=[];s.pilePlays=[];s.direction=-1;s.phase='play';
 const marker=deck[Math.floor(handSize*n/2)],start=s.dealer;
 for(let j=0;j<handSize*n;j++)s.players[(start-j%n+n)%n].hand.push(deck[j]);
 s.players.forEach(p=>p.hand=sorted(p.hand));s.stock=deck.slice(handSize*n);s.turn=s.players.findIndex(p=>p.hand.includes(marker));
 s.extra.step='douAuction';s.extra.recommended={landlord:-1,highest:0,bidder:-1,passes:0,auctionMarker:marker,redeals,last:-1,multiplier:1,played:s.players.map(()=>0),turns:0};if(redeals)record(s,'deal');
}
function douActions(s:ClubState):Action[]{
 const d=douData(s);
 if(s.extra.step==='douAuction')return [{type:'pass'},...Array.from({length:3-d.highest},(_,j)=>({type:'bid' as const,value:d.highest+j+1}))];
 const last=s.table.length?douShape(s.table,s.players.length):null;
 return [...(last?[{type:'pass' as const}]:[]),...douCandidates(s.players[s.turn].hand,s.players.length,last)];
}
function auctionDone(s:ClubState){const d=douData(s);d.landlord=d.bidder;s.turn=d.landlord;s.players[s.turn].hand=sorted([...s.players[s.turn].hand,...s.stock]);s.stock=[];s.extra.step='douPlay';d.passes=0;record(s,'contract',s.turn,d.highest);}
function douApply(s:ClubState,a:Action){
 if(s.extra.step==='douAuction'&&a.type==='bid')declare(s,s.turn,...spokenNumber(a.value));
 if(s.extra.step==='douPlay'&&a.type==='play'&&a.cards){const shape=douShape(a.cards,s.players.length);if(shape?.kind==='bomb')declare(s,s.turn,'cc-bomb');else if(shape?.kind==='rocket')declare(s,s.turn,'cc-rocket');}
 const d=douData(s),i=s.turn,p=s.players[i],n=s.players.length;
 if(s.extra.step==='douAuction'){
  if(a.type==='bid'){d.highest=a.value!;p.bid=a.value!;d.bidder=i;d.passes=0;record(s,'bid',i,a.value);if(a.value===3){auctionDone(s);return;}}
  else{d.passes++;record(s,'pass',i);if(!d.highest&&d.passes===n){douStart(s,d.redeals+1);return;}if(d.highest&&d.passes===n-1){auctionDone(s);return;}}
  s.turn=nextSeat(s);return;
 }
 if(a.type==='pass'){
  d.passes++;record(s,'pass',i);
  if(d.passes===n-1){s.discard.push(...s.table);s.table=[];d.passes=0;s.turn=d.last;return;}
  s.turn=nextSeat(s);return;
 }
 const cs=a.cards!,comb=douShape(cs,n)!;if(s.table.length)s.discard.push(...s.table);recordPilePlay(s,i,cs,!s.table.length);s.table=[...cs];removeCards(s,i,cs);d.last=i;d.passes=0;d.played[i]++;d.turns++;
 if(comb.kind==='rocket'||comb.kind==='bomb'&&(n===3||comb.size>=6)){d.multiplier*=2;record(s,'double',i,d.multiplier);}
 record(s,'play',i,cs.length);
 if(!p.hand.length){
  const lord=i===d.landlord;
  if(n===3&&(lord?s.players.every((_,j)=>j===d.landlord||d.played[j]===0):d.played[d.landlord]===1)){d.multiplier*=2;record(s,'double',i,d.multiplier);}
  const each=d.highest*d.multiplier*(lord?1:-1);
  s.players.forEach((q,j)=>q.score+=j===d.landlord?each*(n-1):-each);
  record(s,'points',d.landlord,each*(n-1));if(s.round+1>=n)finish(s);else roundOver(s);return;
 }
 s.turn=nextSeat(s);
}
function douSelected(v:ClubView,a:Action){return v.extra.step==='douPlay'&&v.turn===v.self&&a.type==='play'&&Array.isArray(a.cards)&&a.cards.every(c=>v.players[v.self].hand.includes(c))&&Object.keys(a).every(k=>k==='type'||k==='cards')&&!!douShape(a.cards,v.players.length)&&douBeats(douShape(a.cards,v.players.length)!,v.table.length?douShape(v.table,v.players.length):null);}
export const douRules:RuleExtension={start:douStart,actions:douActions,apply:douApply,validate:(s,a)=>s.extra.step==='douPlay'&&a.type==='play'&&Array.isArray(a.cards)&&Object.keys(a).every(k=>k==='type'||k==='cards')&&a.cards.every(c=>s.players[s.turn].hand.includes(c))&&!!douShape(a.cards,s.players.length)&&douBeats(douShape(a.cards,s.players.length)!,s.table.length?douShape(s.table,s.players.length):null),selectionValid:douSelected,cpu:v=>{
 const hand=v.players[v.self].hand;
 if(v.extra.step==='douAuction'){
  const strength=hand.filter(c=>ddRank(c)>=15).length,highest=Math.max(0,...v.players.map(p=>p.bid??0));
  const goal=strength>=5?3:strength>=3?2:1;
  if(highest===0)return v.actions.find(a=>a.type==='bid'&&a.value===goal)??v.actions[0];
  return v.actions.find(a=>a.type==='bid'&&a.value===goal)??v.actions.find(a=>a.type==='pass');
 }
 const plays=v.actions.filter(a=>a.type==='play'),pass=v.actions.find(a=>a.type==='pass');
 const winning=plays.find(a=>a.cards!.length===hand.length);if(winning)return winning;
 if(!plays.length)return pass;
 const notes=v.extra.recommendedView?.notes,landlord=Number(notes?.find(x=>x.label[1]==='Landlord seat')?.value)-1,last=Number(notes?.find(x=>x.label[1]==='Last player seat')?.value)-1;
 if(pass&&v.self!==landlord&&last!==landlord&&last>=0&&v.players[last].handCount<=4)return pass;
 return [...plays].sort((a,b)=>{const av=douShape(a.cards!,v.players.length)!,bv=douShape(b.cards!,v.players.length)!;const score=(c:DouShape)=>c.size*28-c.rank-(c.kind==='bomb'||c.kind==='rocket'?55:0);return score(bv)-score(av);})[0];
 },recommendedView:(s,i)=>{
 const d=douData(s),n=s.players.length,v:RecommendedView={phase:s.extra.step==='douAuction'?['地主の競り：パスか高い点数を宣言','Landlord auction: pass or raise the bid']:['同型のより強い組を出すかパス','Play a stronger matching group or pass'],multiSelect:s.extra.step==='douPlay',
 notes:[{label:['地主席','Landlord seat'],value:String(d.landlord+1)},{label:['前回の席','Last player seat'],value:String(d.last+1)},{label:['地主','Landlord'],value:d.landlord<0?'—':s.players[d.landlord].name},{label:['宣言点','Bid'],value:String(d.highest)},{label:['倍率','Multiplier'],value:'×'+d.multiplier},...(s.table.length&&douShape(s.table,n)?[{label:['場の組','Current combination'] as RecommendedCopy,value:String(s.table.length)}]:[])],
 rows:s.extra.step==='douAuction'?[{label:['競り開始の表札','Exposed auction card'],cards:[d.auctionMarker]}]:[],
 handStrength:s.players[i]?.hand.map(c=>({card:c,strength:ddRank(c)})),
 selectionCommands:s.extra.step==='douPlay'&&s.turn===i&&s.phase==='play'?[{action:{type:'play'},min:1,max:s.players[i].hand.length,label:['選択した組を出す','Play selected group']}]:[],
 actionLabels:s.turn===i&&s.phase==='play'?douActions(s).map(a=>{const shape=a.cards&&douShape(a.cards,n);const label:RecommendedCopy=shape?[names[shape.kind][0]+' · '+a.cards!.map(douLabel).join(' '),names[shape.kind][1]+' · '+a.cards!.map(douLabel).join(' ')]:a.type==='bid'?['地主に'+a.value+'点','Bid '+a.value]:['パス','Pass'];return {key:actionKey(a),label};}):[]};
 return v;
 }};
