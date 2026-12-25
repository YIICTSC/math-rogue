import {declare,spokenNumber,spokenRank,spokenSuit,type DeclarationLine} from '../shared/tableDeclarations';
/**
 * Independent implementations of traditional games, using only published rules,
 * not third-party code, art or text. Sources for factual rule sets are linked
 * in the game-specific comments. All scores are fictitious.
 */
import type {ClubGameDefinition,GameId} from './catalog';
import type {RuleExtension} from './extensionModel';
import type {Action,ClubState,ClubView} from './model';
import {actionKey} from './model';
import type {RecommendedView} from './recommendedModel';
import {cardLabel,high,multiPack,rank,shuffled,sorted,suit,SUITS} from './cards';
import {addTeam,dealCards,finish,nextSeat,record,removeCards,roundOver} from './ruleHelpers';

type Copy=readonly [string,string];
type Played={player:number;card:number};
type ExtraView={phase?:Copy;rows?:{label:Copy;cards:number[];selectable?:boolean}[];notes?:{label:Copy;value:string}[];actionLabels?:{key:string;label:Copy}[];multiSelect?:boolean};
const C=(ja:string,en:string):Copy=>[ja,en];
const play=(cards:number[]):Action[]=>cards.map(c=>({type:'play',cards:[c]}));
const hands=(s:ClubState)=>s.players.map(p=>p.hand);
const off=(s:ClubState)=>s.players.every(p=>p.hand.length===0);
const order=(s:ClubState,start=nextSeat(s,s.dealer))=>Array.from({length:s.players.length},(_,i)=>(start+i*s.direction+s.players.length*2)%s.players.length);
const steps=(s:ClubState,step:string,turn:number,phase:ClubState['phase']='bid')=>{s.extra.step=step;s.turn=turn;s.phase=phase;};
const beginPlay=(s:ClubState,lead=nextSeat(s,s.dealer))=>{steps(s,'play',lead,'play');s.extra.firstLeader=lead;};
const state=<T>(s:ClubState)=>s.extra.recommended as unknown as T;
const setState=<T extends object>(s:ClubState,r:T)=>{s.extra.recommended=r as unknown as Record<string,unknown>;};
const match=<T>(s:ClubState,initial:T):T=>{if(!s.recommendedMatch)s.recommendedMatch=initial as unknown as Record<string,unknown>;return s.recommendedMatch as unknown as T;};
const sname=(s:number)=>s<0?'NT':SUITS[s]??'NT';
const seat=(s:ClubState,i:number)=>s.players[i]?.name??'—';
const pair=(n:number)=>n%2;
const rankValue=(c:number,ranks:number[])=>{const i=ranks.indexOf(rank(c));return i<0?0:ranks.length-i;};
const normal=(c:number)=>high(c);
const suited=(c:number)=>suit(c);
const withTrump=(c:number,t:number,lead:number,power:(c:number)=>number,kind:(c:number)=>number=suited)=>kind(c)===t&&t>=0?100+power(c):kind(c)===lead?power(c):-1;
const winner=(trick:Played[],trump:number,power:(c:number)=>number=normal,kind:(c:number)=>number=suited):Played=>trick.reduce((best,p)=>withTrump(p.card,trump,kind(trick[0].card),power,kind)>withTrump(best.card,trump,kind(trick[0].card),power,kind)?p:best);
const follow=(hand:number[],trick:Played[],kind:(c:number)=>number=suited)=>{if(!trick.length)return hand;const legal=hand.filter(c=>kind(c)===kind(trick[0].card));return legal.length?legal:hand;};
function capture(s:ClubState,w:Played){s.players[w.player].taken.push(...s.trick.map(t=>t.card));s.players[w.player].tricks++;s.lastTrick=[...s.trick];s.trick=[];s.turn=w.player;s.capturesBy=w.player;record(s,'trick',w.player,s.players[w.player].tricks);s.extra.firstTrick=false;}
function trickPlay(s:ClubState,a:Action,resolve:(t:Played[])=>Played,onTrick:(w:Played)=>void){
  const c=a.cards![0],i=s.turn;removeCards(s,i,[c]);s.trick.push({player:i,card:c});record(s,'play',i,undefined,c);
  if(s.trick.length<s.players.length){s.turn=nextSeat(s,i);return;}
  const w=resolve(s.trick);capture(s,w);onTrick(w);
}
const lastOrSixteen=(s:ClubState,n:number)=>s.round+1>=n?finish(s):roundOver(s);
const labels=(s:ClubState,index:number,actions:(s:ClubState)=>Action[],label:(a:Action)=>Copy)=>index===s.turn&&s.phase!=='round'&&s.phase!=='result'?actions(s).map(a=>({key:actionKey(a),label:label(a)})):undefined;
const view=(v:ClubView):RecommendedView|undefined=>(v.extra as typeof v.extra&{recommendedView?:RecommendedView}).recommendedView;
const ownSelection=(v:ClubView)=>view(v)?.rows?.find(r=>r.label[1]==='Selected')?.cards??[];
const ownHand=(v:ClubView)=>v.players[v.self].hand;
const low=(as:Action[],value:(c:number)=>number=normal)=>[...as].sort((a,b)=>value(a.cards?.[0]??0)-value(b.cards?.[0]??0))[0];
const highAction=(as:Action[],value:(c:number)=>number=normal)=>[...as].sort((a,b)=>value(b.cards?.[0]??0)-value(a.cards?.[0]??0))[0];
function chooseTrick(v:ClubView,preferWin:boolean,power:(c:number)=>number=normal,kind:(c:number)=>number=suited, trump=v.trump){
  const as=v.actions.filter(a=>a.type==='play');if(!as.length)return v.actions[0];
  if(!v.trick.length)return preferWin?highAction(as,power):low(as,power);
  const wins=as.filter(a=>winner([...v.trick,{player:v.self,card:a.cards![0]}],trump,power,kind).player===v.self);
  if(preferWin)return low(wins.length?wins:as,power);
  const losing=as.filter(a=>!wins.includes(a));return highAction(losing.length?losing:as,power);
}
function selectActions(s:ClubState,selected:number[],min:number,max:number,commit:Action={type:'accept'}):Action[]{
  const as:Action[]=s.players[s.turn].hand.filter(c=>selected.includes(c)||selected.length<max).map(c=>({type:'discard',cards:[c]}));
  if(selected.length>=min&&selected.length<=max)as.push(commit);return as;
}
function toggle(selection:number[],card:number){const ix=selection.indexOf(card);if(ix>=0)selection.splice(ix,1);else selection.push(card);}
function selectionLabel(a:Action,selected:number[],commit:Copy=C('決定','Confirm')):Copy{
  if(a.type==='discard'){const c=a.cards![0];return selected.includes(c)?C(cardLabel(c)+'を戻す','Unselect '+cardLabel(c)):C(cardLabel(c)+'を選択','Select '+cardLabel(c));}
  return commit;
}
const selectedRow=(selected:number[])=>({label:C('選んだ札','Selected'),cards:[...selected]});
const contractNames=[C('クラブ','Clubs'),C('ダイヤ','Diamonds'),C('ハート','Hearts'),C('スペード','Spades'),C('切札なし','No trump'),C('ミゼルカ','Mizerka')];
const deck36=(s:ClubState)=>{s.stock=s.stock.filter(c=>rank(c)===1||rank(c)>=6);};
const deck32=(s:ClubState)=>{s.stock=s.stock.filter(c=>rank(c)===1||rank(c)>=7);};
const cardPoints=(c:number)=>(({1:11,10:10,13:4,12:3,11:2} as Record<number,number>)[rank(c)]??0);
const jassPoints=(c:number,t:number,noTrumpEights=false)=>suit(c)===t&&rank(c)===11?20:suit(c)===t&&rank(c)===9?14:noTrumpEights&&rank(c)===8?8:cardPoints(c);
const jassPower=(c:number,t:number)=>suit(c)===t?rankValue(c,[11,9,1,13,12,10,8,7,6]):normal(c);
const belotePower=(c:number,t:number)=>suit(c)===t?rankValue(c,[11,9,1,10,13,12,8,7]):rankValue(c,[1,10,13,12,11,9,8,7]);
const strengthRow=(s:ClubState,i:number,power:(c:number)=>number=normal,kind:(c:number)=>number=suited)=>i>=0?s.players[i].hand.map(card=>({card,strength:power(card)+(s.trump>=0&&kind(card)===s.trump?100:0)})):[];
const teamWinner=(s:ClubState,t:number)=>s.players.flatMap((_,i)=>i%2===t?[i]:[]);
const teamEnd=(s:ClubState,limit:number)=>{const a=s.players[0].score,b=s.players[1].score;if(Math.max(a,b)>=limit)finish(s,a>=limit&&b>=limit?[0,1,2,3]:teamWinner(s,a>b?0:1));else roundOver(s);};

// Mizerka (Poland): https://www.pagat.com/quotawhist/mizerka.html
type Miz={contract:number;talon:number[];selected:number[];exchangeCount:number;quotas:number[]};
type MizMatch={used:number[][]};
function mizStart(s:ClubState){const r:Miz={contract:-1,talon:[],selected:[],exchangeCount:0,quotas:[0,0,0]};setState(s,r);match<MizMatch>(s,{used:[[],[],[]]});
  // Six cards per hand and six in talon before the contract; then seven each.
  for(let k=0;k<6;k++){dealCards(s,1);r.talon.push(s.stock.pop()!);}
  steps(s,'contract',nextSeat(s,s.dealer));
}
function mizActions(s:ClubState):Action[]{const r=state<Miz>(s);if(s.extra.step==='contract')return contractNames.flatMap((_,value)=>match<MizMatch>(s,{used:[[],[],[]]}).used[s.turn].includes(value)?[]:[{type:'bid',value}]);if(s.extra.step==='talonExchange')return selectActions(s,r.selected,0,Math.min(13,s.stock.length));return play(follow(s.players[s.turn].hand,s.trick));}
function mizApply(s:ClubState,a:Action){const r=state<Miz>(s),i=s.turn;if(s.extra.step==='contract'){
 if(s.extra.step==='contract'&&a.type==='bid'&&a.value!==undefined)declare(s,s.turn,...(a.value===5?['cc-mizerka' as const]:a.value===4?['cc-no-trump' as const]:spokenSuit(a.value)));
  r.contract=a.value!;match<MizMatch>(s,{used:[[],[],[]]}).used[i].push(r.contract);s.trump=r.contract<4?r.contract:-1;
  for(let k=0;k<7;k++){dealCards(s,1);r.talon.push(s.stock.pop()!);}
  s.stock=r.talon;r.talon=[];s.players.forEach(p=>p.hand=sorted(p.hand));
  order(s).forEach((x,k)=>r.quotas[x]=(r.contract===5?[1,5,7]:[7,5,1])[k]);steps(s,'talonExchange',i);return;
}
if(s.extra.step==='talonExchange'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}
  removeCards(s,i,r.selected);s.discard.push(...r.selected);s.players[i].hand=sorted([...s.players[i].hand,...s.stock.splice(s.stock.length-r.selected.length)]);r.selected=[];r.exchangeCount++;
  if(r.exchangeCount===3||!s.stock.length){beginPlay(s);return;}s.turn=nextSeat(s);return;
}
trickPlay(s,a,t=>winner(t,s.trump),()=>{if(off(s)){s.players.forEach((p,k)=>p.score+=(p.tricks-r.quotas[k])*(r.contract===5?-1:1));lastOrSixteen(s,18);}});
}
const miz:RuleExtension={start:mizStart,actions:mizActions,apply:mizApply,cpu(v){
  if(v.extra.step==='contract'){const h=ownHand(v);const a=v.actions.map(a=>({a,p:a.value===5?h.reduce((n,c)=>n+(high(c)<=6?3:high(c)>=12?-3:0),0):h.reduce((n,c)=>n+(high(c)>=12?2:0)+(suit(c)===a.value?1:0),0)}));return a.sort((a,b)=>b.p-a.p)[0]?.a;}
  if(v.extra.step==='talonExchange'){const selected=ownSelection(v);if(selected.length>=Math.min(3,v.stock))return v.actions.find(a=>a.type==='accept');const mis=view(v)?.notes?.find(n=>n.label[1]==='Contract')?.value==='Mizerka';const bad=v.actions.filter(a=>a.type==='discard'&&!selected.includes(a.cards![0])&&(mis?high(a.cards![0])>=12:high(a.cards![0])<=5&&suit(a.cards![0])!==v.trump));return bad[0]??v.actions.find(a=>a.type==='accept');}
  const mis=view(v)?.notes?.find(n=>n.label[1]==='Contract')?.value==='Mizerka';return chooseTrick(v,!mis);
},recommendedView(s,i){const r=state<Miz>(s);const used=match<MizMatch>(s,{used:[[],[],[]]}).used;const out:ExtraView={phase:s.extra.step==='contract'?C('契約を選ぶ','Choose contract'):s.extra.step==='talonExchange'?C('タロンと交換','Exchange with talon'):C('トリック','Tricks'),notes:[{label:C('契約','Contract'),value:contractNames[r.contract]?.[1]??'—'},{label:C('目標トリック','Quota'),value:String(r.quotas[i])},{label:C('選択済み契約','Used contracts'),value:(used[i]??[]).map(x=>contractNames[x][0]).join('・')||'—'},...used.flatMap((xs,k)=>k===i?[]:[{label:C(seat(s,k)+'の契約履歴',seat(s,k)+' used contracts'),value:xs.map(x=>contractNames[x][0]).join('・')||'—'}])]};if(s.extra.step==='talonExchange'&&s.turn===i)out.rows=[selectedRow(r.selected)];out.actionLabels=labels(s,i,mizActions,a=>s.extra.step==='contract'?contractNames[a.value!]:s.extra.step==='talonExchange'?selectionLabel(a,r.selected,C('交換して進む','Exchange / keep')):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])));return out; }};

// Mittlere Jass (Switzerland): https://www.pagat.com/jass/mittlere.html
const mittlereActions=(s:ClubState):Action[]=>{const hand=s.players[s.turn].hand;if(!s.trick.length)return play(hand);const lead=suit(s.trick[0].card),fs=hand.filter(c=>suit(c)===lead);
if(s.trump<0)return play(fs.length?fs:hand);
if(lead===s.trump){if(!fs.length||fs.length===1&&rank(fs[0])===11)return play(hand);return play(fs);}
if(!fs.length)return play(hand);
const tr=s.trick.filter(p=>suit(p.card)===s.trump),top=tr.length?Math.max(...tr.map(p=>jassPower(p.card,s.trump))):-1;
return play([...fs,...hand.filter(c=>suit(c)===s.trump&&jassPower(c,s.trump)>top)]);
};
function mittlereScore(s:ClubState,w:Played){
 if(!off(s))return;
 const pts=s.players.map((p,i)=>p.taken.reduce((n,c)=>n+jassPoints(c,s.trump,s.trump<0),0)+(i===w.player?5:0));s.extra.points=pts;
 const tr=s.players.map(p=>p.tricks);let d:number[]=[1,1,1];const sweep=tr.indexOf(12),none=tr.indexOf(0),over=pts.findIndex(x=>x>=100);
 if(sweep>=0)d=d.map((_,i)=>i===sweep?2:-1);else if(none>=0)d=d.map((_,i)=>i===none?-2:1);else if(over>=0)d=d.map((_,i)=>i===over?-2:1);else{const tie=pts.findIndex((p,i)=>pts.some((q,j)=>i!==j&&p===q));if(tie>=0)d=d.map((_,i)=>pts[i]===pts[tie]?-1:2);else d[pts.indexOf([...pts].sort((a,b)=>a-b)[1])]=-2;}
 s.players.forEach((p,i)=>p.score+=d[i]);lastOrSixteen(s,12);
}
const mittlere:RuleExtension={start(s){deck36(s);s.direction=-1;dealCards(s,12);beginPlay(s);},nextDealer(s){return (s.dealer+2)%3;},actions:mittlereActions,apply(s,a){if(s.trump<0&&s.trick.length&&suit(a.cards![0])!==suit(s.trick[0].card))s.trump=suit(a.cards![0]);trickPlay(s,a,t=>winner(t,s.trump,c=>jassPower(c,s.trump)),w=>mittlereScore(s,w));},cpu(v){const points=v.players[v.self].tricks;return chooseTrick(v,points===0||points>1&&points<5,c=>jassPower(c,v.trump));},recommendedView(s,i){return {handStrength:strengthRow(s,i,c=>jassPower(c,s.trump)),phase:C('中間点を避ける','Avoid the middle score'),notes:[{label:C('切札','Trump'),value:s.trump<0?'—':sname(s.trump)},{label:C('親の巡','Deal'),value:(s.round+1)+'/12'}]};}};

// Ninety-Nine (David Parlett, revised 1990): https://www.pagat.com/exact/99.html
type NN={selections:number[][];bids:number[];selected:number[];done:number;offers:number[];offerSeat:number;premiumSeat:number;premium:number;openBids:boolean[]};
const nnValue=(c:number)=>[3,0,2,1][suit(c)];
const nnTotal=(cards:number[])=>cards.reduce((n,c)=>n+nnValue(c),0);
function nnStart(s:ClubState){deck36(s);dealCards(s,12);const m=match(s,{trump:-1});s.trump=m.trump;setState<NN>(s,{selections:[[],[],[]],bids:[-1,-1,-1],selected:[],done:0,offers:[0,0,0],offerSeat:0,premiumSeat:-1,premium:0,openBids:[false,false,false]});steps(s,'secretBid',nextSeat(s,s.dealer));}
function nnActions(s:ClubState):Action[]{const r=state<NN>(s);if(s.extra.step==='secretBid')return selectActions(s,r.selected,3,3);if(s.extra.step==='premium')return [{type:'pass'},{type:'bid',value:1},{type:'bid',value:2}];if(s.extra.step==='premiumRaise')return [{type:'pass'},{type:'bid',value:2}];return play(follow(s.players[s.turn].hand,s.trick));}
function nnBegin(s:ClubState,r:NN){if(r.premiumSeat>=0){r.openBids[r.premiumSeat]=true;s.players[r.premiumSeat].bid=r.bids[r.premiumSeat];declare(s,r.premiumSeat,r.premium===2?'cc-99-revelation':'cc-99-declare',...spokenNumber(r.bids[r.premiumSeat]));}beginPlay(s);}
function nnApply(s:ClubState,a:Action){const r=state<NN>(s),i=s.turn;
if(s.extra.step==='secretBid'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}r.selections[i]=[...r.selected];r.bids[i]=nnTotal(r.selected);removeCards(s,i,r.selected);r.selected=[];r.done++;if(r.done===3){steps(s,'premium',nextSeat(s,s.dealer));return;}s.turn=nextSeat(s);return;}
if(s.extra.step==='premium'){r.offers[i]=a.value??0;r.offerSeat++;if(r.offerSeat<3){s.turn=nextSeat(s);return;}const o=order(s);const best=Math.max(...r.offers);r.premium=best;r.premiumSeat=best?o.find(k=>r.offers[k]===best)!:-1;const earlier=best===2?o.slice(0,o.indexOf(r.premiumSeat)).find(k=>r.offers[k]===1):undefined;if(earlier!==undefined){steps(s,'premiumRaise',earlier);return;}nnBegin(s,r);return;}
if(s.extra.step==='premiumRaise'){if(a.type==='bid'){r.premiumSeat=i;r.premium=2;}nnBegin(s,r);return;}
trickPlay(s,a,t=>winner(t,s.trump),()=>{if(!off(s))return;const success=s.players.map((p,i)=>p.tricks===r.bids[i]);const count=success.filter(Boolean).length;
s.players.forEach((p,i)=>{p.score+=p.tricks+(success[i]?40-10*count:0);if(success[i]){p.bid=r.bids[i];r.openBids[i]=true;}});
if(r.premiumSeat>=0){const x=r.premium*30;if(success[r.premiumSeat])s.players[r.premiumSeat].score+=x;else s.players.forEach((p,i)=>{if(i!==r.premiumSeat)p.score+=x;});}
match(s,{trump:-1}).trump=[1,3,2,0][count];if(s.players.some(p=>p.score>=100)){s.players.forEach(p=>{if(p.score>=100)p.score+=100;});finish(s);}else roundOver(s);
});}
const nn:RuleExtension={start:nnStart,actions:nnActions,apply:nnApply,cpu(v){
 const h=ownHand(v);if(v.extra.step==='secretBid'){const selected=ownSelection(v);if(selected.length===3)return v.actions.find(a=>a.type==='accept');const expected=Math.round(h.reduce((n,c)=>n+(high(c)>=13?.85:high(c)>=11?.45:0)+(suit(c)===v.trump?.22:0),0));const target=Math.max(0,Math.min(9,expected));const remaining=3-selected.length;const sum=nnTotal([...selected]);const wanted=(target-sum)/remaining;return v.actions.filter(a=>a.type==='discard'&&!selected.includes(a.cards![0])).sort((a,b)=>Math.abs(nnValue(a.cards![0])-wanted)*4+high(a.cards![0])*.13-(Math.abs(nnValue(b.cards![0])-wanted)*4+high(b.cards![0])*.13))[0];}
 if(v.extra.step==='premium'||v.extra.step==='premiumRaise')return v.actions.find(a=>a.type==='pass');
 const bid=Number(view(v)?.notes?.find(n=>n.label[1]==='Your bid')?.value??0);return chooseTrick(v,v.players[v.self].tricks<bid);},recommendedView(s,i){const r=state<NN>(s);const rows:ExtraView['rows']=[{label:C('自分の秘密札','Your bid cards'),cards:r.selections[i]??[]}];if(s.extra.step==='secretBid'&&i===s.turn)rows.push(selectedRow(r.selected));r.selections.forEach((cs,k)=>{if(k!==i&&r.openBids[k])rows.push({label:C(seat(s,k)+'の公開ビッド',seat(s,k)+' revealed bid'),cards:cs});});if(r.premium===2&&r.premiumSeat>=0&&i!==r.premiumSeat&&s.extra.step==='play')rows.push({label:C('レベレーション手札','Revealed hand'),cards:[...s.players[r.premiumSeat].hand]});return {phase:s.extra.step==='secretBid'?C('秘密札3枚で宣言','Three secret bid cards'):s.extra.step.startsWith('premium')?C('公開プレミアム','Premium offer'):C('宣言した勝数に合わせる','Match your bid'),rows,notes:[{label:C('自分の宣言','Your bid'),value:String(r.bids[i]<0?(i===s.turn?nnTotal(r.selected):0):r.bids[i])},{label:C('公開宣言者','Premium bidder'),value:r.premiumSeat<0?'—':seat(s,r.premiumSeat)+' +'+(r.premium*30)},{label:C('切札','Trump'),value:sname(s.trump)}],actionLabels:labels(s,i,nnActions,a=>s.extra.step==='secretBid'?selectionLabel(a,r.selected,C('秘密札を確定','Lock bid cards')):a.type==='pass'?C('公開しない','No premium'):a.type==='bid'?a.value===1?C('宣言 +30','Declare +30'):C('全手札公開 +60','Reveal +60'):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};

// Cancellation Black Lady, Nakayoshi-mura: https://gamefarm.jp/rule/cansellation.html
// Base pass / kitty / clean-pool rules: https://gamefarm.jp/rule/blacklady.html
type CBC={pass:number;passed:number[][];selected:number[];count:number};
const heartCost=(c:number)=>suit(c)===2?1:suit(c)===3&&rank(c)===12?13:0;
export function cancellationWinner(t:Played[]):Played{
 const lead=suit(t[0].card);const ls=t.filter(x=>suit(x.card)===lead),ds=t.filter(x=>suit(x.card)!==lead);
 const singles=(xs:Played[])=>xs.filter(x=>xs.filter(y=>rank(x.card)===rank(y.card)).length===1);
 const alive=singles(ls);if(alive.length)return alive.reduce((a,b)=>high(a.card)>high(b.card)?a:b);
 const next=singles(ds);return next.length?next.reduce((a,b)=>high(a.card)>high(b.card)?a:b):t[0];
}
function cbStart(s:ClubState){s.stock=shuffled(multiPack(2,0),s.seed+s.round*1009);dealCards(s,Math.floor(104/s.players.length));s.table=s.stock.slice(0,Math.ceil(s.stock.length/2));setState<CBC>(s,{pass:2,passed:s.players.map(()=>[]),selected:[],count:0});match(s,{carry:0});steps(s,'passCards',nextSeat(s,s.dealer));}
function cbActions(s:ClubState):Action[]{const r=state<CBC>(s);return s.extra.step==='passCards'?selectActions(s,r.selected,r.pass,r.pass):play(follow(s.players[s.turn].hand,s.trick));}
function cbApply(s:ClubState,a:Action){const r=state<CBC>(s),i=s.turn;if(s.extra.step==='passCards'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}r.passed[i]=r.selected;r.selected=[];r.count++;
 // Until everyone commits the current pass, no recipient sees incoming cards.
 if(r.count===s.players.length){s.players.forEach((p,k)=>removeCards(s,k,r.passed[k]));s.players.forEach((p,k)=>p.hand=sorted([...p.hand,...r.passed[(k+1)%s.players.length]]));r.passed=s.players.map(()=>[]);r.count=0;if(r.pass===1){beginPlay(s);return;}r.pass=1;steps(s,'passCards',nextSeat(s,s.dealer));return;}s.turn=nextSeat(s);return;
}trickPlay(s,a,cancellationWinner,w=>{if(!off(s))return;s.players[w.player].taken.push(...s.stock);s.stock=[];s.table=[];const costs=s.players.map(p=>p.taken.reduce((n,c)=>n+heartCost(c),0));s.extra.points=costs;const m=match(s,{carry:0}),pool=52+m.carry,clean=costs.filter(x=>x===0).length;const award=clean?Math.floor(pool/clean):0;m.carry=pool-award*clean;s.players.forEach((p,i)=>p.score+=costs[i]===0?award:-costs[i]);lastOrSixteen(s,s.players.length);});}
const cancellation:RuleExtension={start:cbStart,actions:cbActions,apply:cbApply,cpu(v){if(v.extra.step==='passCards'){const chosen=ownSelection(v);return v.actions.find(a=>a.type==='accept')??highAction(v.actions.filter(a=>a.type==='discard'&&!chosen.includes(a.cards![0])),c=>heartCost(c)*50+high(c));}const as=v.actions.filter(a=>a.type==='play');if(!v.trick.length)return low(as,c=>high(c)+heartCost(c)*8);const losers=as.filter(a=>cancellationWinner([...v.trick,{player:v.self,card:a.cards![0]}]).player!==v.self);return losers.length?highAction(losers,c=>heartCost(c)*100+high(c)):low(as,c=>heartCost(c)*50+high(c));},recommendedView(s,i){const r=state<CBC>(s);return {phase:s.extra.step==='passCards'?C('右隣へ札を渡す','Pass cards right'):C('同ランクで相殺','Cancel matching ranks'),rows:[...(s.extra.step==='passCards'&&s.turn===i?[selectedRow(r.selected)]:[]),{label:C('配り残り（公開）','Exposed kitty'),cards:[...s.table]},...s.players.flatMap((p,k)=>p.taken.some(c=>heartCost(c))?[{label:C(seat(s,k)+'の罰札',seat(s,k)+' penalty cards'),cards:p.taken.filter(c=>heartCost(c)>0)}]:[])],notes:[{label:C('パス枚数','Pass count'),value:String(r.pass)},{label:C('繰り越し','Carry'),value:String(match(s,{carry:0}).carry)},{label:C('親の巡','Deal'),value:String(s.round+1)+'/'+s.players.length}],actionLabels:labels(s,i,cbActions,a=>s.extra.step==='passCards'?selectionLabel(a,r.selected,C('右隣へ送る','Pass right')):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};


 // Sheepshead, three-handed Milwaukee table:
 // https://www.pagat.com/schafkopf/shep.html (fixed trump, solo pick and leaster).
type Sheep={picker:number;pass:number;selected:number[];least:boolean};
const sheepKind=(c:number)=>[11,12].includes(rank(c))||suit(c)===1?1:suit(c);
const sheepSuitOrder=[0,3,2,1];
const sheepPower=(c:number)=>rank(c)===12?22-sheepSuitOrder.indexOf(suit(c)):rank(c)===11?18-sheepSuitOrder.indexOf(suit(c)):rankValue(c,[1,10,13,9,8,7]);
function sheepStart(s:ClubState){deck32(s);dealCards(s,10);s.trump=1;setState<Sheep>(s,{picker:-1,pass:0,selected:[],least:false});steps(s,'pickBlind',nextSeat(s,s.dealer));}
function sheepActions(s:ClubState):Action[]{const r=state<Sheep>(s);if(s.extra.step==='pickBlind')return [{type:'take'},{type:'pass'}];if(s.extra.step==='bury')return selectActions(s,r.selected,2,2);return play(follow(s.players[s.turn].hand,s.trick,sheepKind));}
function sheepApply(s:ClubState,a:Action){const r=state<Sheep>(s),i=s.turn;
 if(s.extra.step==='pickBlind'&&a.type==='take')declare(s,i,'cc-pick-blind');
if(s.extra.step==='pickBlind'){if(a.type==='take'){r.picker=i;s.extra.claimant=i;s.players[i].hand=sorted([...s.players[i].hand,...s.stock]);s.stock=[];steps(s,'bury',i);return;}r.pass++;if(r.pass===3){r.least=true;beginPlay(s);return;}s.turn=nextSeat(s);return;}
if(s.extra.step==='bury'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}removeCards(s,i,r.selected);s.players[i].taken.push(...r.selected);r.selected=[];beginPlay(s);return;}
trickPlay(s,a,t=>winner(t,1,sheepPower,sheepKind),()=>{if(!off(s))return;const pts=s.players.map(p=>p.taken.reduce((n,c)=>n+cardPoints(c),0));s.extra.points=pts;
if(r.least){const eligible=s.players.flatMap((p,k)=>p.tricks?[k]:[]);const best=Math.min(...eligible.map(k=>pts[k]));const ws=eligible.filter(k=>pts[k]===best);if(ws.length===1)s.players.forEach((p,k)=>p.score+=k===ws[0]?2:-1);}
else{const p=s.players[r.picker],own=pts[r.picker],opp=s.players.reduce((n,p,k)=>n+(k===r.picker?0:p.tricks),0);const win=own>=61;const stake=win?(opp===0?3:120-own<=29?2:1):(p.tricks===0?6:own<=30?4:2);s.players.forEach((p,k)=>p.score+=(k===r.picker?2:-1)*stake*(win?1:-1));}lastOrSixteen(s,6);
});}
const sheep:RuleExtension={start:sheepStart,actions:sheepActions,apply:sheepApply,cpu(v){if(v.extra.step==='pickBlind'){const h=ownHand(v);return v.actions.find(a=>a.type===(h.filter(c=>sheepKind(c)===1).length>=5?'take':'pass'));}if(v.extra.step==='bury'){const selected=ownSelection(v);return v.actions.find(a=>a.type==='accept')??highAction(v.actions.filter(a=>a.type==='discard'&&!selected.includes(a.cards![0])),c=>sheepKind(c)===1?-100+cardPoints(c):cardPoints(c)+high(c)*.01);}const least=v.extra.claimant<0;return chooseTrick(v,!least||v.players[v.self].tricks===0,sheepPower,sheepKind,1);},recommendedView(s,i){const r=state<Sheep>(s);return{handStrength:strengthRow(s,i,sheepPower,sheepKind),phase:s.extra.step==='pickBlind'?C('ブラインドを取る？','Pick the blind?'):s.extra.step==='bury'?C('伏せる札2枚を選択','Bury two cards'):r.least?C('最少点：1トリック以上','Leaster: take at least one trick'):C('ピッカー対2人','Picker against defenders'),rows:s.extra.step==='bury'&&s.turn===i?[selectedRow(r.selected)]:undefined,notes:[{label:C('ピッカー','Picker'),value:r.picker<0?'—':seat(s,r.picker)},{label:C('切札','Trumps'),value:'Q♣♠♥♦ J♣♠♥♦ ♦'},{label:C('親の巡','Deal'),value:(s.round+1)+'/6'}],actionLabels:labels(s,i,sheepActions,a=>s.extra.step==='pickBlind'?a.type==='take'?C('ブラインドを取る','Pick blind'):C('パス','Pass'):s.extra.step==='bury'?selectionLabel(a,r.selected,C('2枚を伏せる','Bury two')):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};

// Botifarra, eastern (strict) Catalan rules: https://www.pagat.com/manille/botifar.html
type Bot={chooser:number;delegate:boolean;doubleLevel:number;pass:number};
const botPower=(c:number)=>rankValue(c,[9,1,13,12,11,8,7,6,5,4,3,2]);
const botPoint=(c:number)=>({9:5,1:4,13:3,12:2,11:1} as Record<number,number>)[rank(c)]??0;
function botStart(s:ClubState){s.stock=s.stock.filter(c=>rank(c)!==10);s.direction=-1;dealCards(s,12);setState<Bot>(s,{chooser:s.dealer,delegate:false,doubleLevel:0,pass:0});steps(s,'trump',s.dealer);}
function botActions(s:ClubState):Action[]{const r=state<Bot>(s);if(s.extra.step==='trump')return [...[-1,0,1,2,3].map(suit=>({type:'trump' as const,suit})),...(!r.delegate?[{type:'pass' as const}]:[])];if(s.extra.step==='double')return [{type:'double'},{type:'pass'}];
const h=s.players[s.turn].hand;if(!s.trick.length)return play(h);const lead=suit(s.trick[0].card),fs=h.filter(c=>suit(c)===lead),eligible=fs.length?fs:h;
const w=winner(s.trick,s.trump,botPower),partner=w.player%2===s.turn%2,beats=eligible.filter(c=>winner([...s.trick,{player:s.turn,card:c}],s.trump,botPower).player===s.turn);
if(!partner&&beats.length)return play(beats);
const lowest=(c:number)=>botPower(c)===Math.min(...h.filter(x=>suit(x)===suit(c)).map(botPower));
return play(eligible.filter(c=>beats.includes(c)||lowest(c)||(partner||s.trick.length===1&&!fs.length)&&botPoint(c)>0));
}
function botApply(s:ClubState,a:Action){const r=state<Bot>(s),i=s.turn;
 if(s.extra.step==='trump'&&a.type==='trump')declare(s,i,...(a.suit===-1?['cc-botifarra' as const]:spokenSuit(a.suit)));
 if(s.extra.step==='double'&&a.type==='double')declare(s,i,(['cc-kontra','cc-rekontra','cc-sant-vicens'] as const)[r.doubleLevel]);
if(s.extra.step==='trump'){if(a.type==='pass'){r.delegate=true;s.turn=(i+2)%4;r.chooser=s.turn;return;}s.trump=a.suit!;s.extra.multiplier=s.trump<0?2:1;s.extra.claimant=r.chooser;steps(s,'double',nextSeat(s,i));return;}
if(s.extra.step==='double'){if(a.type==='double'){r.doubleLevel++;r.pass=0;s.extra.multiplier*=2;if(r.doubleLevel===3){beginPlay(s);return;}s.turn=nextSeat(s,i);return;}r.pass++;if(r.pass===2){beginPlay(s);return;}s.turn=(i+2)%4;return;}
trickPlay(s,a,t=>winner(t,s.trump,botPower),()=>{if(!off(s))return;const pts=[0,0];s.players.forEach((p,i)=>pts[i%2]+=p.taken.reduce((n,c)=>n+botPoint(c),0)+p.tricks);s.extra.points=s.players.map((_,i)=>pts[i%2]);const w=pts[0]>pts[1]?0:1;if(pts[w]>36)addTeam(s,w,(pts[w]-36)*s.extra.multiplier);teamEnd(s,101);});
}
const botifarra:RuleExtension={start:botStart,nextDealer:s=>(s.dealer+3)%4,actions:botActions,apply:botApply,cpu(v){if(v.extra.step==='trump'){const h=ownHand(v),a=v.actions.filter(a=>a.type==='trump');return a.sort((a,b)=>h.reduce((x,c)=>x+(suit(c)===b.suit?botPower(c):0),0)-h.reduce((x,c)=>x+(suit(c)===a.suit?botPower(c):0),0))[0];}if(v.extra.step==='double')return v.actions.find(a=>a.type==='pass');const w=v.trick.length?winner(v.trick,v.trump,botPower):null;if(w&&w.player%2===v.self%2)return highAction(v.actions,botPoint);return chooseTrick(v,true,botPower);},recommendedView(s,i){const r=state<Bot>(s);return {handStrength:strengthRow(s,i,botPower),phase:s.extra.step==='trump'?C('切札を決める','Choose trump'):s.extra.step==='double'?C('倍点の宣言','Double or pass'):C('フォロー・勝てる札・最小札','Follow, beat, or lowest'),notes:[{label:C('切札決定者','Trump chooser'),value:seat(s,r.chooser)},{label:C('切札','Trump'),value:sname(s.trump)},{label:C('倍率','Multiplier'),value:'×'+s.extra.multiplier}],actionLabels:labels(s,i,botActions,a=>a.type==='trump'?a.suit===-1?C('ボティファーラ（切札なし×2）','Botifarra (NT ×2)'):contractNames[a.suit!]:s.extra.step==='trump'?C('相棒に任せる','Delegate'):a.type==='double'?[C('コントラ','Contrar'),C('レコントラ','Recontrar'),C('サン・ビセンス','Sant Vicens')][r.doubleLevel]:a.type==='pass'?C('パス','Pass'):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};

// Spady (historical Bohemian 4-player partnership): https://gamefarm.jp/rule/spady.html
type Spady={declared:number[];declarations:string[][];declaredCount:number;twos:{team:number;trick:number}[];trickNo:number;carry:number};
const spPoint=(c:number)=>({1:6,13:5,12:4,11:3} as Record<number,number>)[rank(c)]??0;
function spStart(s:ClubState){s.stock=s.stock.filter(c=>rank(c)===1||rank(c)===2||rank(c)>=7);s.trump=suit(s.stock[0]);dealCards(s,9);const lead=nextSeat(s,s.dealer);let attempt=0;while(s.players[lead].hand.every(c=>suit(c)===s.trump)){s.stock=shuffled(hands(s).flat(),s.seed+s.round*1009+ ++attempt);s.players.forEach(p=>p.hand=[]);s.trump=suit(s.stock[0]);dealCards(s,9);}
setState<Spady>(s,{declared:[0,0,0,0],declarations:[[],[],[],[]],declaredCount:0,twos:[],trickNo:0,carry:match(s,{carry:1}).carry});steps(s,'openingLead',lead,'play');}
function spMeld(cards:number[]){const list:{label:string;points:number}[]=[];for(const r of [1,13,12,11,2]){const n=cards.filter(c=>rank(c)===r).length;if(n>=3)list.push({label:cardLabel(r-1).slice(1)+'×'+n,points:n===4?10:5});}if(cards.every(c=>![11,12,13].includes(rank(c)))){const bianca=cards.every(c=>rank(c)!==1);list.push({label:bianca?'Bianca':'Blanche',points:bianca?10:5});}return list;}
function spActions(s:ClubState):Action[]{if(s.extra.step==='openingLead')return play(s.players[s.turn].hand.filter(c=>suit(c)!==s.trump));if(s.extra.step==='declare'){return [...(spMeld(spHand(s,s.turn)).length?[{type:'meld' as const}]:[]),{type:'pass'}];}
 const h=s.players[s.turn].hand;if(!s.trick.length)return play(h);const f=h.filter(c=>suit(c)===suit(s.trick[0].card)),tr=h.filter(c=>suit(c)===s.trump),legal=f.length?f:tr.length?tr:h,wins=legal.filter(c=>winner([...s.trick,{player:s.turn,card:c}],s.trump).player===s.turn);return play(wins.length?wins:legal);
}
function spHand(s:ClubState,i:number){return [...s.players[i].hand,...s.trick.filter(p=>p.player===i).map(p=>p.card)];}
function spApply(s:ClubState,a:Action){const r=state<Spady>(s),i=s.turn;
if(s.extra.step==='openingLead'){const c=a.cards![0];removeCards(s,i,[c]);s.trick=[{player:i,card:c}];record(s,'play',i,undefined,c);steps(s,'declare',i);return;}
if(s.extra.step==='declare'){if(a.type==='meld'){const ms=spMeld(spHand(s,i));r.declared[i]=ms.reduce((n,m)=>n+m.points,0);r.declarations[i]=ms.map(m=>m.label);const lines:DeclarationLine[]=[];for(const m of ms){if(m.label==='Bianca')lines.push('cc-bianca');else if(m.label==='Blanche')lines.push('cc-blanche');else{const r=[1,13,12,11,2].find(x=>m.label.startsWith(cardLabel(x-1).slice(1)+'×'));if(r!==undefined)lines.push(...spokenRank(r),m.label.endsWith('×4')?'four-kind':'three-kind');}}declare(s,i,...lines);record(s,'meld',i,r.declared[i]);}r.declaredCount++;if(r.declaredCount===4){steps(s,'play',nextSeat(s,s.trick[0].player),'play');return;}s.turn=nextSeat(s);return;}
trickPlay(s,a,t=>winner(t,s.trump),w=>{r.trickNo++;if(rank(w.card)===2)r.twos.push({team:w.player%2,trick:r.trickNo});if(!off(s))return;
const points=[0,0];s.players.forEach((p,k)=>points[k%2]+=p.taken.reduce((n,c)=>n+spPoint(c),0));points[w.player%2]+=6;s.extra.points=s.players.map((_,i)=>points[i%2]);const gains=[0,0],bonus=[0,0];if(points[0]!==points[1])bonus[points[0]>points[1]?0:1]+=10;
const secondLast=r.twos.find(x=>x.trick===8),last=r.twos.find(x=>x.trick===9),doubleLast=secondLast&&last&&secondLast.team===last.team;
for(const x of r.twos){if(doubleLast&&x.trick===8)continue;bonus[x.team]+=x.trick===1?20:x.trick===9?(doubleLast?20:10):5;}
r.declared.forEach((v,i)=>gains[i%2]+=v);const heart=s.trump===2?2:1;const signed=((gains[0]-gains[1])+heart*(bonus[0]-bonus[1]))*r.carry;addTeam(s,0,signed);addTeam(s,1,-signed);match(s,{carry:1}).carry=points[0]===points[1]?2:1;lastOrSixteen(s,8);
});}
const spady:RuleExtension={start:spStart,actions:spActions,apply:spApply,cpu(v){if(v.extra.step==='declare')return v.actions.find(a=>a.type==='meld')??v.actions.find(a=>a.type==='pass');return chooseTrick(v,true);},recommendedView(s,i){const r=state<Spady>(s);const own=s.extra.step==='declare'&&s.turn===i?spMeld(spHand(s,i)):[];return {phase:s.extra.step==='openingLead'?C('最初の札は切札以外','Lead a non-trump'):s.extra.step==='declare'?C('手役宣言','Declare combinations'):C('勝てる札を優先','Beat if possible'),notes:[{label:C('切札','Trump'),value:sname(s.trump)},{label:C('前回同点倍率','Carry multiplier'),value:'×'+r.carry},{label:C('自分の手役','Your declarations'),value:own.map(m=>m.label+' +'+m.points).join(' / ')||'—'},...r.declarations.flatMap((ms,k)=>ms.length?[{label:C(seat(s,k)+'の宣言',seat(s,k)+' declarations'),value:ms.join(' / ')}]:[])],actionLabels:labels(s,i,spActions,a=>a.type==='meld'?C('手役を宣言','Declare combinations'):a.type==='pass'?C('宣言しない','Pass'):C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};


 // Belote: standard French 4-player table; clockwise rotation and strict
 // contract tie rule follow https://gamefarm.jp/rule/belote.html .
 // Cross-check: https://www.pagat.com/jass/belote.html .
type Meld={cards:number[];points:number;strength:number;name:string};
type Bel={deck:number[];played:number[];taker:number;pass:number;candidate:number;declarations:Meld[][];declared:boolean[];marriage:boolean[];married:number[];winningTeam:number;declPoints:number[]};
const belSeq=[7,8,9,10,11,12,13,1];
function belMelds(hand:number[],t:number):Meld[]{const ms:Meld[]=[];
 for(const r of [11,9,1,10,13,12]){const cs=hand.filter(c=>rank(c)===r);if(cs.length===4){const pts=r===11?200:r===9?150:100;ms.push({cards:cs,points:pts,strength:1000+pts*10+rankValue(cs[0],[11,9,1,10,13,12]),name:cardLabel(cs[0]).slice(1)+'×4'});}}
 for(let u=0;u<4;u++)for(let l=3;l<=5;l++)for(let k=0;k<=belSeq.length-l;k++){const cs=belSeq.slice(k,k+l).map(r=>hand.find(c=>suit(c)===u&&rank(c)===r));if(cs.every(c=>c!==undefined))ms.push({cards:cs as number[],points:l===3?20:l===4?50:100,strength:l*100+(k+l)*2+(u===t?1:0),name:String(l)+'-run'});}
 return ms;
}
function belPlans(hand:number[],t:number){const m=belMelds(hand,t),out:Meld[][]=[];function visit(at:number,chosen:Meld[],used:Set<number>){if(chosen.length)out.push(chosen);for(let k=at;k<m.length;k++)if(m[k].cards.every(c=>!used.has(c)))visit(k+1,[...chosen,m[k]],new Set([...used,...m[k].cards]));}visit(0,[],new Set());return out.sort((a,b)=>Math.max(...b.map(m=>m.strength))-Math.max(...a.map(m=>m.strength))||b.reduce((n,m)=>n+m.points,0)-a.reduce((n,m)=>n+m.points,0));}
function belStart(s:ClubState){deck32(s);const initial=[...s.stock];for(const count of [3,2])for(const i of order(s))s.players[i].hand.push(...s.stock.splice(s.stock.length-count).reverse());const c=s.stock.pop()!;s.table=[c];setState<Bel>(s,{deck:initial,played:[],taker:-1,pass:0,candidate:c,declarations:[[],[],[],[]],declared:[false,false,false,false],marriage:[false,false,false,false],married:[0,0,0,0],winningTeam:-1,declPoints:[0,0]});steps(s,'takeTrump',nextSeat(s,s.dealer));}
function belNextStock(s:ClubState){const r=state<Bel>(s);const d=r.played.length===32?[...r.played]:[...r.deck];const cut=1+((s.seed+s.round*31)>>>0)%31;return [...d.slice(cut),...d.slice(0,cut)];}
function belActions(s:ClubState):Action[]{const r=state<Bel>(s);if(s.extra.step==='takeTrump'){const candidate=suit(r.candidate);return [{type:'pass'},...(r.pass<4?[candidate]:[0,1,2,3].filter(t=>t!==candidate)).map(suit=>({type:'trump' as const,suit}))];}
 if(s.extra.step==='declare'){return [{type:'pass'},...belPlans(s.players[s.turn].hand,s.trump).map((_,index)=>({type:'meld' as const,index}))];}
 const h=s.players[s.turn].hand;if(!s.trick.length)return play(h);const led=suit(s.trick[0].card),f=h.filter(c=>suit(c)===led),tr=h.filter(c=>suit(c)===s.trump),w=winner(s.trick,s.trump,c=>belotePower(c,s.trump));const top=s.trick.filter(x=>suit(x.card)===s.trump).map(x=>belotePower(x.card,s.trump));const over=tr.filter(c=>belotePower(c,s.trump)>Math.max(-1,...top));
 if(led===s.trump)return play(over.length?over:tr.length?tr:h);
 if(f.length)return play(f);
 if(w.player%2===s.turn%2){if(over.length&&suit(w.card)===s.trump)return play([...h.filter(c=>suit(c)!==s.trump),...over]);return play(h);}
 return play(over.length?over:tr.length?tr:h);
}
function belResolveMelds(s:ClubState,r:Bel){const strengths=r.declarations.map(ms=>ms.length?Math.max(...ms.map(m=>m.strength)):0);const best=Math.max(...strengths);if(best>0){r.winningTeam=order(s).find(i=>strengths[i]===best)!%2;for(let i=0;i<4;i++)if(i%2===r.winningTeam)r.declPoints[i%2]+=r.declarations[i].reduce((n,m)=>n+m.points,0);}}
function belApply(s:ClubState,a:Action){const r=state<Bel>(s),i=s.turn;
 if(s.extra.step==='takeTrump'&&a.type==='trump')declare(s,i,...spokenSuit(a.suit));
 if(s.extra.step==='takeTrump'){if(a.type==='pass'){r.pass++;if(r.pass===8){roundOver(s);return;}s.turn=nextSeat(s);return;}r.taker=i;s.extra.claimant=i;s.trump=a.suit!;s.players[i].hand.push(r.candidate);s.table=[];
 for(const k of order(s))s.players[k].hand=sorted([...s.players[k].hand,...s.stock.splice(s.stock.length-(k===i?2:3)).reverse()]);
 r.marriage=s.players.map(p=>p.hand.some(c=>suit(c)===s.trump&&rank(c)===12)&&p.hand.some(c=>suit(c)===s.trump&&rank(c)===13));steps(s,'declare',nextSeat(s,s.dealer));return;}
 if(s.extra.step==='declare'){if(a.type==='meld'){const ms=belPlans(s.players[i].hand,s.trump)[a.index!]??[];r.declarations[i]=ms;const lines:DeclarationLine[]=[];for(const m of ms){if(m.name==='3-run')lines.push('cc-tierce');else if(m.name==='4-run')lines.push('cc-quarte');else if(m.name==='5-run')lines.push('cc-quinte');else if(m.name.endsWith('×4'))lines.push('cc-carre',...spokenRank(rank(m.cards[0])));}declare(s,i,...lines);}r.declared[i]=true;steps(s,'play',i,'play');return;}
 const c=a.cards![0];r.played.push(c);if(r.marriage[i]&&suit(c)===s.trump&&[12,13].includes(rank(c))){r.married[i]++;declare(s,i,r.married[i]===1?'cc-belote':'cc-rebelote');record(s,'meld',i,r.married[i]===1?0:20,c);}
 const first=s.extra.firstTrick;
 trickPlay(s,a,t=>winner(t,s.trump,c=>belotePower(c,s.trump)),w=>{
   if(first)belResolveMelds(s,r);if(!off(s))return;
   const points=[0,0],tricks=[0,0],mar=[0,0];
   s.players.forEach((p,k)=>{points[k%2]+=p.taken.reduce((n,c)=>n+jassPoints(c,s.trump),0);tricks[k%2]+=p.tricks;if(r.married[k]===2)mar[k%2]+=20;});
   points[w.player%2]+=10;
   const gains=[0,0],maker=r.taker%2,defender=1-maker;
   if(tricks.includes(8)){const cap=tricks.indexOf(8);gains[cap]=252+r.declPoints[cap]+mar[cap];gains[1-cap]=mar[1-cap];}
   else {const contractTotals=points.map((p,k)=>p+r.declPoints[k]+mar[k]);if(contractTotals[maker]>contractTotals[defender]){gains[0]=contractTotals[0];gains[1]=contractTotals[1];}else{gains[maker]=mar[maker];gains[defender]=162+r.declPoints[0]+r.declPoints[1]+mar[defender];}}
   s.extra.points=s.players.map((_,k)=>points[k%2]);addTeam(s,0,gains[0]);addTeam(s,1,gains[1]);const a=s.players[0].score,b=s.players[1].score;if(Math.max(a,b)>=1000)finish(s,a===b?[0,1,2,3]:teamWinner(s,a>b?0:1));else roundOver(s);
 });if(s.extra.firstTrick&&s.trick.length&&!r.declared[s.turn])steps(s,'declare',s.turn);
}
const belote:RuleExtension={start:belStart,nextStock:belNextStock,actions:belActions,apply:belApply,cpu(v){if(v.extra.step==='takeTrump'){const h=ownHand(v),valid=v.actions.filter(a=>a.type==='trump');const value=(t:number)=>h.reduce((n,c)=>n+(suit(c)===t?jassPoints(c,t)+4:0),0);const best=valid.sort((a,b)=>value(b.suit!)-value(a.suit!))[0];return best&&value(best.suit!)>=18?best:v.actions.find(a=>a.type==='pass');}if(v.extra.step==='declare')return v.actions.find(a=>a.type==='meld')??v.actions.find(a=>a.type==='pass');return chooseTrick(v,true,c=>belotePower(c,v.trump));},recommendedView(s,i){const r=state<Bel>(s),rows:ExtraView['rows']=[];if(s.table.length)rows.push({label:C('切札候補','Trump candidate'),cards:[...s.table]});if(r.winningTeam>=0)r.declarations.forEach((ms,k)=>{if(k%2===r.winningTeam)for(const m of ms)rows.push({label:C(seat(s,k)+'の公開手役',seat(s,k)+' declared meld'),cards:m.cards});});
return {handStrength:strengthRow(s,i,c=>belotePower(c,s.trump)),phase:s.extra.step==='takeTrump'?C('切札を決める','Choose trump'):s.extra.step==='declare'?C('手役を宣言する','Declare combinations'):C('フォロー／切札','Follow and trump'),rows,notes:[{label:C('切札決定者','Taker'),value:r.taker<0?'—':seat(s,r.taker)},{label:C('切札','Trump'),value:sname(s.trump)},...r.declarations.flatMap((ms,k)=>ms.length?[{label:C(seat(s,k)+'の手役',seat(s,k)+' declarations'),value:ms.map(m=>m.name).join(' / ')}]:[]),...r.married.flatMap((n,k)=>n?[{label:C(seat(s,k)+'のブロット',seat(s,k)+' Belote'),value:n===1?'Belote':'Rebelote +20'}]:[])],actionLabels:labels(s,i,belActions,a=>a.type==='trump'?contractNames[a.suit!]:a.type==='pass'?C('パス','Pass'):a.type==='meld'?(()=>{const ms=belPlans(s.players[i].hand,s.trump)[a.index!]??[];const text=ms.map(m=>m.cards.map(cardLabel).join(' ')).join(' / ')+' +'+ms.reduce((n,m)=>n+m.points,0);return C(text,text);})():C(cardLabel(a.cards![0]),cardLabel(a.cards![0])))};}};

// Fipsen, Prisdorf 3/4-player rules (including rare Kieker and Siebener Fips):
// https://gamefarm.jp/rule/fipsen.html; https://www.pagat.com/trumps/fipsen.html
type Fip={skat:number[];holder:number;bidder:number;active:boolean[];bid:number;flags:number;selected:number[];kieker:boolean;proof:number[];redeal:boolean;scored:boolean};
const FH=1,FR=2,FD=4;
const bits=(mask:number)=>Number(!!(mask&FH))+Number(!!(mask&FR))+Number(!!(mask&FD));
const fipStrength=(b:number,flags:number)=>b===6?36:b*8+bits(flags);
const fipNames=(mask:number)=>[mask&FH?'Hand':'',mask&FR?'Ruten':'',mask&FD?'Durch':''].filter(Boolean).join('+');
const fipsHand=(h:number[])=>h.filter(c=>rank(c)===7).length===4&&h.some(c=>rank(c)===1);
function fipStart(s:ClubState){s.stock=s.stock.filter(c=>suit(c)===1?rank(c)===7:rank(c)===1||rank(c)>=7);for(const k of order(s))s.players[k].hand.push(...s.stock.splice(s.stock.length-3));const skat=s.stock.splice(s.stock.length-2);for(const k of order(s))s.players[k].hand.push(...s.stock.splice(s.stock.length-2));
 setState<Fip>(s,{skat,holder:-1,bidder:-1,active:s.players.map(()=>true),bid:0,flags:0,selected:[],kieker:false,proof:[],redeal:false,scored:false});match(s,{deals:0});steps(s,'auction',nextSeat(s,s.dealer));}
function fipActions(s:ClubState):Action[]{const r=state<Fip>(s),i=s.turn,h=s.players[i].hand;let as:Action[]=[];
 if(s.extra.step==='auction'){const old=fipStrength(r.bid,r.flags),canHold=i===r.holder&&r.bidder!==i;as=[{type:'pass'}];
 for(let b=2;b<=5;b++)for(let m=0;m<8;m++){if(b===5&&!(m&FD))continue;const strength=fipStrength(b,m);if(strength>old||canHold&&strength===old)as.push({type:'bid',value:b,index:m});}
 if(h.every(c=>rank(c)<11)&& (36>old||canHold&&36===old))as.push({type:'bid',value:6,index:0});}
 else if(s.extra.step==='handDecision')as=[{type:'exchange'},{type:'accept'}];
 else if(s.extra.step==='discard')as=selectActions(s,r.selected,r.kieker?5:2,r.kieker?5:2);
 else if(s.extra.step==='trump')as=(r.flags&FR?[1]:[0,1,2,3]).map(suit=>({type:'trump',suit}));
 else if(s.extra.step==='continue')as=[{type:'accept'},{type:'continue'}];
 else as=play(follow(h,s.trick));
 if(['auction','handDecision','discard','trump'].includes(s.extra.step)&&fipsHand(h))as.push({type:'reveal'});return as;
}
function fipScore(s:ClubState,award:number,scorer=state<Fip>(s).bidder){const r=state<Fip>(s);if(r.scored)return;r.scored=true;s.players[scorer].score+=award;const m=match(s,{deals:0});m.deals++;if(m.deals>=s.players.length*2)finish(s);else roundOver(s);}
function fipSettle(s:ClubState,win:boolean){const r=state<Fip>(s),base=r.kieker?10:r.bid,amount=base*(2**bits(r.flags));fipScore(s,win?amount:-2*amount);}
function fipWinner(s:ClubState,r:Fip){const i=r.bidder;s.extra.claimant=i;r.kieker=r.bid===6;
 if(r.kieker){r.proof=[...s.players[i].hand];if(s.players.length===3){s.discard.push(...s.players[i].hand);s.players[i].hand=[];}s.players[i].hand=sorted([...s.players[i].hand,...r.skat,...s.stock]);s.stock=[];r.skat=[];steps(s,'discard',i);return;}
 if(r.flags&FH){steps(s,'trump',i);return;}steps(s,'handDecision',i);}
function fipNextOpponent(s:ClubState,r:Fip){const next=order(s).find(k=>r.active[k]&&k!==r.holder);if(next===undefined)fipWinner(s,r);else s.turn=next;}
function fipApply(s:ClubState,a:Action){const r=state<Fip>(s),i=s.turn;
 const st=s.extra.step,lines:DeclarationLine[]=[];
 if(a.type==='reveal'&&['auction','handDecision','discard','trump'].includes(st))lines.push('cc-siebener-fips');
 else if(st==='auction'&&a.type==='bid'&&a.value!==undefined){const flags=a.index??0;if(fipStrength(a.value,flags)===fipStrength(r.bid,r.flags))lines.push('cc-hold');if(a.value===6)lines.push('cc-kieker');else{lines.push(...spokenNumber(a.value));if(flags&FH)lines.push('cc-hand');if(flags&FR)lines.push('cc-ruten');if(flags&FD)lines.push('cc-durch');}}
 else if(st==='handDecision'&&a.type==='accept')lines.push('cc-hand');
 else if(st==='trump'&&a.type==='trump')lines.push(...spokenSuit(a.suit));
 else if(st==='continue'&&a.type==='continue')lines.push('cc-durch');
 declare(s,i,...lines);
 if(a.type==='reveal'&&['auction','handDecision','discard','trump'].includes(s.extra.step)){s.table=[...s.players[i].hand.filter(c=>rank(c)===7),s.players[i].hand.find(c=>rank(c)===1)!];fipScore(s,30,i);return;}
 if(s.extra.step==='auction'){if(a.type==='pass'){r.active[i]=false;if(r.holder<0){const next=order(s).find(k=>r.active[k]);if(next===undefined){r.redeal=true;roundOver(s);}else s.turn=next;return;}
 if(r.holder===i)r.holder=r.bidder;
 fipNextOpponent(s,r);return;}
 const oldBidder=r.bidder;r.bid=a.value!;r.flags=a.index??0;r.bidder=i;if(r.holder<0){r.holder=i;fipNextOpponent(s,r);return;}
 if(i===r.holder){s.turn=oldBidder;return;}s.turn=r.holder;return;}
 if(s.extra.step==='handDecision'){if(a.type==='accept'){r.flags|=FH;steps(s,'trump',i);return;}s.players[i].hand=sorted([...s.players[i].hand,...r.skat]);r.skat=[];steps(s,'discard',i);return;}
 if(s.extra.step==='discard'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}removeCards(s,i,r.selected);s.discard.push(...r.selected);r.selected=[];steps(s,'trump',i);return;}
 if(s.extra.step==='trump'){s.trump=a.suit!;if(s.trump===1)r.flags|=FR;beginPlay(s,i);return;}
 if(s.extra.step==='continue'){if(a.type==='accept'){fipSettle(s,true);return;}r.flags|=FD;beginPlay(s,i);return;}
 trickPlay(s,a,t=>winner(t,s.trump),()=>{const got=s.players[r.bidder].tricks,all=s.players.reduce((n,p)=>n+p.tricks,0),target=r.kieker||r.flags&FD?5:r.bid;
 if(got>=target){if(!r.kieker&&!(r.flags&FD)&&got===all&&all<5){steps(s,'continue',r.bidder);return;}fipSettle(s,true);}else if(all===5)fipSettle(s,false);
 });
}
const fipsen:RuleExtension={start:fipStart,nextDealer(s){return state<Fip>(s).redeal?s.dealer:(s.dealer+1)%s.players.length;},actions:fipActions,apply:fipApply,cpu(v){if(v.actions.some(a=>a.type==='reveal'))return v.actions.find(a=>a.type==='reveal');
 if(v.extra.step==='auction'){const h=ownHand(v),strength=h.filter(c=>high(c)>=12).length;return strength>=2?v.actions.find(a=>a.type==='bid'&&a.value===2&&a.index===0)??v.actions.find(a=>a.type==='pass'):v.actions.find(a=>a.type==='pass');}
 if(v.extra.step==='handDecision')return v.actions.find(a=>a.type==='exchange');
 if(v.extra.step==='discard'){const selected=ownSelection(v);return v.actions.find(a=>a.type==='accept')??low(v.actions.filter(a=>a.type==='discard'&&!selected.includes(a.cards![0])));}
 if(v.extra.step==='trump'){const h=ownHand(v);return [...v.actions].filter(a=>a.type==='trump').sort((a,b)=>h.reduce((n,c)=>n+(suit(c)===b.suit?high(c):0),0)-h.reduce((n,c)=>n+(suit(c)===a.suit?high(c):0),0))[0];}
 if(v.extra.step==='continue')return v.actions.find(a=>a.type==='accept');
 return chooseTrick(v,true);
},recommendedView(s,i){const r=state<Fip>(s),rows:ExtraView['rows']=[];if(s.extra.step==='discard'&&s.turn===i)rows.push(selectedRow(r.selected));if(r.kieker&&s.extra.step==='discard'&&i===(r.bidder+1)%s.players.length)rows.push({label:C('キーカーの確認札','Kieker proof'),cards:r.proof});return {phase:s.extra.step==='auction'?C('トリック数と追加宣言','Auction tricks and bonuses'):s.extra.step==='handDecision'?C('スカートを使う？','Use skat?'):s.extra.step==='discard'?C('捨てる札を選ぶ','Select discards'):s.extra.step==='trump'?C('切札を選ぶ','Choose trump'):s.extra.step==='continue'?C('全勝に挑戦する？','Continue for Durch?'):C('契約の勝数を取る','Make the contract'),rows,notes:[{label:C('宣言者','Bidder'),value:seat(s,r.bidder)},{label:C('現在の契約','Contract'),value:r.bid===6?'Kieker':String(r.bid)+' '+fipNames(r.flags)},{label:C('得点倍率','Multiplier'),value:'×'+2**bits(r.flags)},{label:C('完了ディール','Completed deals'),value:String(match(s,{deals:0}).deals)+'/'+(s.players.length*2)}],actionLabels:labels(s,i,fipActions,a=>{if(a.type==='reveal')return C('4枚の7＋Aを公開：30点','Reveal four sevens + ace: 30');if(a.type==='bid'){const n=a.value===6?'Kieker':String(a.value)+' '+fipNames(a.index??0);const hold=fipStrength(a.value!,a.index??0)===fipStrength(r.bid,r.flags);return C((hold?'ホールド ':'')+n,(hold?'Hold ':'')+n);}if(a.type==='pass')return C('パス','Pass');if(s.extra.step==='handDecision')return a.type==='exchange'?C('スカートを取る','Take skat'):C('ハンド宣言','Hand');if(s.extra.step==='discard')return selectionLabel(a,r.selected,C('捨て札を確定','Bury discards'));if(a.type==='trump')return contractNames[a.suit!];if(a.type==='continue')return C('ドゥルヒ：全勝に挑戦','Durch: try all five');if(a.type==='accept')return C('契約達成で終了','Stop with contract made');return C(cardLabel(a.cards![0]),cardLabel(a.cards![0]));})};}};


 // Vira (Sweden), full 40 Stockholm Vira Society contracts (1998/1999 table):
 // https://www.pagat.com/boston/vira.html and https://gamefarm.jp/rule/vira.html .
 // Digital table: three players, two dealer circuits, integer fictional pinnar;
 // no stakes, buying, cash or external communication. Source rules only.
type VK='draw'|'turn'|'gask'|'gok'|'kop'|'solo'|'vira'|'mis';
type VContract={id:number;title:Copy;kind:VK;n:number;target:number;short:number;open:0|1|2;pay:readonly number[];again:readonly number[]|null;peer:readonly number[]};
const basicV=[8,-8,-16],basicAgain=[0,-24,-40],heavyV=[8,-16,-32],heavyAgain=[0,-48,-80];
const vc=(id:number,ja:string,en:string,kind:VK,n:number,target:number,peer:readonly number[],pay:readonly number[]=basicV,again:readonly number[]|null=null,short=0,open:0|1|2=0):VContract=>({id,title:C(ja,en),kind,n,target,short,open,pay,again,peer});
export const viraContracts:VContract[]=[
vc(1,'シックス','Begär 6','draw',0,6,[0,0,1],basicV,basicAgain),
vc(2,'トゥルネ6','Turné 6','turn',1,6,[0,0,1],basicV,basicAgain),
vc(3,'セブン','7-spel','draw',0,7,[0,0,1],basicV,basicAgain),
vc(4,'ビンイェル6','Vingel 6','turn',2,6,[0,1,1],heavyV,heavyAgain),
vc(5,'ガスク0','Gask 0','gask',0,7,[0,0,1]),
vc(6,'クク','Gök','gok',0,0,[0,0,0],heavyV,null,0,1),
vc(7,'トゥルネ7','Turné 7','turn',1,7,[0,1,1],basicV,basicAgain),
vc(8,'コプミゼール1','Köpmisär 1','kop',1,0,[0,0,0],basicV,basicAgain,2),
vc(9,'ガスク1','Gask 1','gask',1,8,[0,0,1]),
vc(10,'エイト','8-spel','draw',0,8,[0,1,1],basicV,basicAgain),
vc(11,'ビンイェル7','Vingel 7','turn',2,7,[1,1,3],heavyV,heavyAgain),
vc(12,'トゥルネ8','Turné 8','turn',1,8,[1,1,3],[16,-8,-16],basicAgain),
vc(13,'コプミゼール2','Köpmisär 2','kop',2,0,[0,0,0],basicV,basicAgain,1),
vc(14,'ガスク2','Gask 2','gask',2,9,[0,1,1]),
vc(15,'ソロ6','Solo 6','solo',0,6,[0,1,1]),
vc(16,'ビンイェル8','Vingel 8','turn',2,8,[1,3,5],[16,-16,-32],heavyAgain),
vc(17,'コプミゼール3','Köpmisär 3','kop',3,0,[0,0,0],basicV,basicAgain,1),
vc(18,'ガスク3','Gask 3','gask',3,10,[0,1,2]),
vc(19,'ナイン','9-spel','draw',0,9,[1,1,3],basicV,basicAgain),
vc(20,'コプミゼール4','Köpmisär 4','kop',4,0,[1,1,1],basicV,basicAgain,1),
vc(21,'ガスク4','Gask 4','gask',4,11,[1,1,3]),
vc(22,'トリンイェル9','Tringel 9','turn',3,9,[3,5,11],[24,-24,-48],[8,-72,-120]),
vc(23,'コプミゼール5','Köpmisär 5','kop',5,0,[1,1,1],basicV,basicAgain,1),
vc(24,'ガスク6','Gask 6','gask',6,12,[1,2,4]),
vc(25,'ソロ7','Solo 7','solo',0,7,[0,1,2]),
vc(26,'コプミゼール6','Köpmisär 6','kop',6,0,[1,1,1],basicV,basicAgain,1),
vc(27,'ガスク5','Gask 5','gask',5,12,[1,3,5]),
vc(28,'ソロ8','Solo 8','solo',0,8,[1,2,4]),
vc(29,'ビラ','Vira','vira',0,13,[2,4,8]),
vc(30,'ソロ・プチ・ミゼール','Solo petite misär','mis',0,0,[2,2,2],basicV,null,1),
vc(31,'ソロ9','Solo 9','solo',0,9,[2,4,8]),
vc(32,'ソロ・グラン・ミゼール','Solo grande misär','mis',0,0,[4,4,4]),
vc(33,'ソロ10','Solo 10','solo',0,10,[4,8,16]),
vc(34,'プチ・ミゼール・ウベア','Solo petite ouverte','mis',0,0,[8,8,8],basicV,null,1,1),
vc(35,'プチ・ミゼール・ロイヤル','Solo petite royale','mis',0,0,[16,16,16],basicV,null,1,2),
vc(36,'ソロ11','Solo 11','solo',0,11,[8,16,32]),
vc(37,'グラン・ミゼール・ウベア','Solo grande ouverte','mis',0,0,[24,24,24],basicV,null,0,1),
vc(38,'グラン・ミゼール・ロイヤル','Solo grande royale','mis',0,0,[32,32,32],basicV,null,0,2),
vc(39,'ソロ12','Solo 12','solo',0,12,[16,32,64]),
vc(40,'ソロ・ビラ','Solo Vira','solo',0,13,[32,64,128]),
];
type VM={pool:number;nextPack:number[]};
type VS={preference:number;secondPref:number;bid:number;level:number;bidder:number;active:boolean[];gokPenalties:boolean[];selected:number[];ownDiscards:number[][];kind:string;min:number;max:number;exchange:number;open:0|1|2;shown:boolean;mis:boolean;target:number;short:number;trumpThen:string;offered:number[];defenseIndex:number;settled:boolean};
const vRule=(r:VS)=>viraContracts[r.bid-1];
const vSuitContract=(c:VContract)=>['draw','solo','vira','gask'].includes(c.kind);
const vStrength=(id:number,level:number)=>id*3+level;
function vLowGuards(h:number[]){const groups=[[2],[4,3],[6,5,4],[6,5,3],[8,7,6,5],[8,7,6,4],[8,7,6,3],[8,7,5,4],[8,7,5,3]];return [0,1,2,3].filter(s=>groups.some(g=>g.every(r=>h.some(c=>suit(c)===s&&rank(c)===r)))).length;}
function viraStart(s:ClubState){
 const m=match<VM>(s,{pool:0,nextPack:[]});if(s.round===0||m.pool===0){s.players.forEach(p=>p.score-=8);m.pool+=24;}
 m.nextPack=shuffled(multiPack(1,0),s.seed+9137+s.round*8191);s.pool=m.pool;const preference=suit(m.nextPack.at(-1)!);
 setState<VS>(s,{preference,secondPref:3-preference,bid:0,level:0,bidder:-1,active:[true,true,true],gokPenalties:[false,false,false],selected:[],ownDiscards:[[],[],[]],kind:'',min:0,max:0,exchange:0,open:0,shown:false,mis:false,target:0,short:0,trumpThen:'',offered:[],defenseIndex:0,settled:false});
 for(const count of [3,3,3,4])for(const i of order(s))s.players[i].hand.push(...s.stock.splice(s.stock.length-count).reverse());steps(s,'viraAuction',nextSeat(s,s.dealer));
}
function vNextStock(s:ClubState){const a=match<VM>(s,{pool:0,nextPack:[]}).nextPack;const cut=1+((s.seed+s.round*31)>>>0)%51;return [...a.slice(cut),...a.slice(0,cut)];}
function vTrumpActions(r:VS){const st=r.offered.length?[...new Set(r.offered.map(suit))]:r.level===2?[r.preference]:r.level===1?[r.preference,r.secondPref]:[0,1,2,3];return st.map(suit=>({type:'trump' as const,suit}));}
function vActions(s:ClubState):Action[]{const r=state<VS>(s),i=s.turn;
 if(s.extra.step==='viraAuction'){const strength=vStrength(r.bid,r.level),priority=order(s),canHold=r.bidder>=0&&priority.indexOf(i)<priority.indexOf(r.bidder);const as:Action[]=r.bid?[{type:'pass'}]:[];
  for(const c of viraContracts)for(let l=0;l<=(vSuitContract(c)?2:0);l++){if(vStrength(c.id,l)>strength||canHold&&vStrength(c.id,l)===strength)as.push({type:'bid',value:c.id,index:l});}return as;}
 if(s.extra.step==='viraUpgrade'){const kind=vRule(r).kind;return [{type:'accept'},...viraContracts.filter(c=>c.id>r.bid&&c.kind===kind).map(c=>({type:'bid' as const,value:c.id,index:r.level}))];}
 if(s.extra.step==='viraTrump')return vTrumpActions(r);
 if(s.extra.step==='viraSelect')return selectActions(s,r.selected,r.min,r.max);
 if(s.extra.step==='viraGaskDecision')return [{type:'continue'},{type:'pass'},...(r.level===0&&vRule(r).n<=4?[{type:'bid' as const,value:0}]:[])];
 if(s.extra.step==='viraDecision'){const c=vRule(r),minimum=c.kind==='turn'?c.n+1:c.kind==='kop'?c.n:1;return [{type:'continue'},{type:'pass'},...(r.exchange===1&&c.again&&s.stock.length>=minimum?[{type:'exchange' as const}]:[])];}
 return play(follow(s.players[i].hand,s.trick));
}
function vSelection(s:ClubState,r:VS,i:number,kind:string,min:number,max:number){r.selected=[];r.kind=kind;r.min=min;r.max=max;steps(s,'viraSelect',i);}
function vChoice(s:ClubState,r:VS,then:string,offered:number[]=[]){r.trumpThen=then;r.offered=offered;steps(s,'viraTrump',r.bidder);}
function vPeer(r:VS,trump:number){const c=vRule(r);return c.peer[trump===r.preference||trump<0&&!r.mis&&r.level===2?2:trump===r.secondPref||trump<0&&!r.mis&&r.level===1?1:0];}
function vTransfer(s:ClubState,r:VS,amount:number){s.players.forEach((p,i)=>{p.score+=i===r.bidder?2*amount:-amount;});}
function vPool(s:ClubState,r:VS,amount:number){const m=match<VM>(s,{pool:0,nextPack:[]});while(amount>m.pool){s.players.forEach(p=>p.score-=8);m.pool+=24;}s.players[r.bidder].score+=amount;m.pool-=amount;s.pool=m.pool;}
function vSettle(s:ClubState,r:VS,outcome:number){
 if(r.settled)return;r.settled=true;const c=vRule(r);const pay=r.exchange===2&&c.again?c.again:c.pay;vPool(s,r,pay[outcome]);vTransfer(s,r,vPeer(r,s.trump)*(outcome===0?1:-1));
 if(c.kind==='gok'&&outcome===0){const m=match<VM>(s,{pool:0,nextPack:[]});r.gokPenalties.forEach((p,i)=>{if(p){s.players[i].score-=8;m.pool+=8;}});s.pool=m.pool;}
 if(s.round+1>=6){const m=match<VM>(s,{pool:0,nextPack:[]}),share=Math.floor(m.pool/3),remainder=m.pool-share*3;s.players.forEach(p=>p.score+=share);const loser=s.players.findIndex(p=>p.score===Math.min(...s.players.map(p=>p.score)));s.players[loser].score+=remainder;m.pool=0;s.pool=0;finish(s);}else roundOver(s);
}
function vPrepare(s:ClubState,r:VS){const c=vRule(r);r.target=c.target;r.mis=c.target===0;r.open=c.open;r.short=c.short;s.extra.claimant=r.bidder;s.trump=-1;
 if(c.kind==='draw'){vChoice(s,r,'draw');return;}
 if(c.kind==='turn'){vChoice(s,r,'draw',s.stock.slice(-c.n).reverse());return;}
 if(c.kind==='kop'){vSelection(s,r,r.bidder,'draw',c.n,c.n);return;}
 if(c.kind==='solo'){vChoice(s,r,'decision');return;}
 if(c.kind==='mis'){steps(s,'viraDecision',r.bidder);return;}
 if(c.kind==='gask'){vSelection(s,r,r.bidder,'gaskInitial',13-c.n,13-c.n);return;}
 s.players[r.bidder].hand=sorted([...s.players[r.bidder].hand,...s.stock]);s.stock=[];vSelection(s,r,r.bidder,'allTrim',13,13);
}
function vChooseContract(s:ClubState,r:VS){const c=vRule(r);if(['solo','gask','kop'].includes(c.kind)&&viraContracts.some(x=>x.id>r.bid&&x.kind===c.kind)){steps(s,'viraUpgrade',r.bidder);return;}vPrepare(s,r);}
function vDraw(s:ClubState,r:VS,second=false){const c=vRule(r);r.exchange=second?2:1;const min=c.kind==='turn'?c.n:c.kind==='kop'?c.n:second?1:0,max=c.kind==='kop'?c.n:Math.min(13,s.stock.length);vSelection(s,r,r.bidder,'draw',min,max);}
function vDefense(s:ClubState,r:VS){
 if(r.open===2)r.shown=true;
 if(!s.stock.length||r.defenseIndex===2){r.shown=r.open!==0;beginPlay(s);return;}
 const i=(r.bidder+r.defenseIndex+1)%3;vSelection(s,r,i,'defender',0,Math.min(13,s.stock.length));
}
function vPlayOrShorten(s:ClubState,r:VS){if(r.short>0){vSelection(s,r,r.bidder,'shorten',r.short,r.short);return;}vDefense(s,r);}
function vDiscard(s:ClubState,r:VS,i:number){const n=r.selected.length;removeCards(s,i,r.selected);s.discard.push(...r.selected);r.ownDiscards[i].push(...r.selected);r.selected=[];return n;}
function vApply(s:ClubState,a:Action){const r=state<VS>(s),i=s.turn;
 const st=s.extra.step,lines:DeclarationLine[]=[];
 if((st==='viraAuction'||st==='viraUpgrade')&&a.type==='bid'&&a.value!==undefined){
  const c=viraContracts[a.value-1],level=a.index??0;
  if(st==='viraAuction'&&vStrength(c.id,level)===vStrength(r.bid,r.level))lines.push('cc-hold');
  if(c.kind==='draw')lines.push(({6:'cc-six',7:'cc-seven',8:'cc-eight',9:'cc-nine'} as Record<number,DeclarationLine>)[c.target]);
  else if(c.kind==='turn')lines.push(c.n===1?'cc-tourne':c.n===2?'cc-vingel':'cc-tringel',...spokenNumber(c.target));
  else if(c.kind==='gask')lines.push('cc-gask',...spokenNumber(c.n));
  else if(c.kind==='gok')lines.push('cc-gok');
  else if(c.kind==='kop')lines.push('cc-kop-misere',...spokenNumber(c.n));
  else if(c.kind==='solo')lines.push('cc-solo',...(c.id===40?['cc-vira' as const]:spokenNumber(c.target)));
  else if(c.kind==='vira')lines.push('cc-vira');
  else if(c.kind==='mis'){if(c.id===30||c.id===32)lines.push('cc-solo');lines.push([30,34,35].includes(c.id)?'cc-petite-misere':'cc-grande-misere');if(c.open===1)lines.push('cc-ouvert');if(c.open===2)lines.push('cc-royal');}
  if(level===1)lines.push('cc-colour');else if(level===2)lines.push('cc-preference');
 }else if(st==='viraTrump'&&a.type==='trump')lines.push(...spokenSuit(a.suit));
 else if(st==='viraGaskDecision'&&a.type==='bid'&&a.value===0)lines.push('misere');
 else if((st==='viraDecision'||st==='viraGaskDecision')&&a.type==='pass')lines.push('cc-concede');
 declare(s,i,...lines);
 if(s.extra.step==='viraAuction'){
  if(a.type==='pass'){r.active[i]=false;if(r.bid===6)r.gokPenalties[i]=vLowGuards(s.players[i].hand)<((i-r.bidder+3)%3===1?2:1);if(r.active.filter(Boolean).length===1){vChooseContract(s,r);return;}}
  else{r.bid=a.value!;r.level=a.index??0;r.bidder=i;r.gokPenalties=[false,false,false];}
  for(let k=1;k<=3;k++){const n=(i+k)%3;if(r.active[n]){s.turn=n;return;}}return;
 }
 if(s.extra.step==='viraUpgrade'){if(a.type==='bid')r.bid=a.value!;vPrepare(s,r);return;}
 if(s.extra.step==='viraTrump'){s.trump=a.suit!;r.offered=[];if(r.trumpThen==='draw')vDraw(s,r,r.exchange===2);else if(r.trumpThen==='play')vPlayOrShorten(s,r);else steps(s,'viraDecision',r.bidder);return;}
 if(s.extra.step==='viraSelect'){if(a.type==='discard'){toggle(r.selected,a.cards![0]);return;}const kind=r.kind,n=vDiscard(s,r,i);
   if(kind==='gaskInitial'){s.players[i].hand=sorted([...s.players[i].hand,...s.stock]);s.stock=[];const trim=vRule(r).n;vSelection(s,r,i,'gaskTrim',trim,trim);return;}
   if(kind==='gaskTrim'){r.exchange=1;steps(s,'viraGaskDecision',i);return;}
   if(kind==='allTrim'){r.exchange=1;if(vRule(r).kind==='vira')vChoice(s,r,'decision');else steps(s,'viraDecision',i);return;}
   if(kind==='shorten'){vDefense(s,r);return;}
   if(kind==='draw'||kind==='defender'){s.players[i].hand=sorted([...s.players[i].hand,...s.stock.splice(s.stock.length-n).reverse()]);if(kind==='draw'){if(!r.exchange)r.exchange=1;steps(s,'viraDecision',r.bidder);}else{r.defenseIndex++;vDefense(s,r);}return;}
 }
 if(s.extra.step==='viraGaskDecision'){if(a.type==='pass'){vSettle(s,r,1);return;}if(a.type==='bid'){const n=vRule(r).n;r.mis=true;r.target=0;r.short=[2,1,0,1,0][n];r.open=n>=3?1:0;s.trump=-1;vPlayOrShorten(s,r);return;}vChoice(s,r,'play');return;}
 if(s.extra.step==='viraDecision'){const c=vRule(r);if(a.type==='pass'){vSettle(s,r,['solo','mis'].includes(c.kind)?2:1);return;}if(a.type==='exchange'){vTransfer(s,r,-vPeer(r,s.trump));r.exchange=2;if(c.kind==='turn')vChoice(s,r,'draw',s.stock.slice(-c.n).reverse());else vDraw(s,r,true);return;}vPlayOrShorten(s,r);return;}
 trickPlay(s,a,t=>winner(t,s.trump),()=>{if(s.players[r.bidder].hand.length!==0)return;const n=s.players[r.bidder].tricks,miss=r.mis?n:Math.max(0,r.target-n);vSettle(s,r,miss===0?0:miss===1?1:2);});
}
const vira:RuleExtension={start:viraStart,nextStock:vNextStock,actions:vActions,apply:vApply,cpu(v){
 if(v.extra.step==='viraAuction'){const as=v.actions.filter(a=>a.type==='bid');const h=ownHand(v),strong=h.filter(c=>high(c)>=12).length;if(v.actions.some(a=>a.type==='pass')&&strong<6)return v.actions.find(a=>a.type==='pass');return as.find(a=>[1,3,10].includes(a.value??0)&&a.index===0)??v.actions.find(a=>a.type==='pass')??as[0];}
 if(v.extra.step==='viraUpgrade')return v.actions.find(a=>a.type==='accept');
 if(v.extra.step==='viraTrump'){const h=ownHand(v);return [...v.actions].sort((a,b)=>h.reduce((n,c)=>n+(suit(c)===b.suit?high(c):0),0)-h.reduce((n,c)=>n+(suit(c)===a.suit?high(c):0),0))[0];}
 if(v.extra.step==='viraSelect'){const selected=ownSelection(v),accept=v.actions.find(a=>a.type==='accept');const mis=view(v)?.notes?.find(n=>n.label[1]==='Target')?.value==='0';const opts=v.actions.filter(a=>a.type==='discard'&&!selected.includes(a.cards![0]));if(accept){const kind=view(v)?.notes?.find(n=>n.label[1]==='Selection')?.value;if((kind==='draw'||kind==='defender')&&selected.length<3){const useful=opts.filter(a=>mis?high(a.cards![0])>=12:high(a.cards![0])<=4&&suit(a.cards![0])!==v.trump);if(useful.length)return mis?highAction(useful):low(useful);}return accept;}return mis?highAction(opts):low(opts);}
 if(v.extra.step==='viraDecision'||v.extra.step==='viraGaskDecision')return v.actions.find(a=>a.type==='continue');
 const target=Number(view(v)?.notes?.find(n=>n.label[1]==='Target')?.value??6),declarer=v.extra.claimant===v.self;return chooseTrick(v,declarer?target>0:target===0?false:true);
},recommendedView(s,i){const r=state<VS>(s),c=r.bid?vRule(r):undefined,rows:ExtraView['rows']=[];
 if(s.extra.step==='viraSelect'&&i===s.turn)rows.push(selectedRow(r.selected));
 if(s.extra.step!=='play'&&i>=0&&r.ownDiscards[i]?.length)rows.push({label:C('自分の捨て札','Your discards'),cards:[...r.ownDiscards[i]]});
 if(r.offered.length)rows.push({label:C('公開タロン札','Turned talon cards'),cards:[...r.offered]});
 if(r.shown&&r.bidder!==i)rows.push({label:C('公開宣言者の手札','Declarer open hand'),cards:[...s.players[r.bidder].hand]});
 if(c?.id===38&&r.shown&&i>=0&&i!==r.bidder){const other=[0,1,2].find(k=>k!==r.bidder&&k!==i)!;rows.push({label:C('ロイヤル：味方の公開札','Royal: fellow defender hand'),cards:[...s.players[other].hand]});}
 return {phase:s.extra.step==='viraAuction'?C('40契約の競り','Forty-contract auction'):s.extra.step==='viraUpgrade'?C('契約を確定／上げる','Keep or raise contract'):s.extra.step==='viraTrump'?C('切札を選ぶ','Select trump'):s.extra.step==='viraSelect'?C('交換・捨て札の選択','Select cards'):s.extra.step==='viraDecision'||s.extra.step==='viraGaskDecision'?C('続ける・再交換・降伏','Play, exchange again or surrender'):C('契約の達成','Make the contract'),rows,notes:[{label:C('プレファレンス','Preference'),value:sname(r.preference)},{label:C('セカンド','Second preference'),value:sname(r.secondPref)},{label:C('契約','Contract'),value:c?String(c.id)+' '+c.title[0]+(r.level===2?' Pref':r.level===1?' Colour':''):'—'},{label:C('宣言者','Declarer'),value:seat(s,r.bidder)},{label:C('目標勝数','Target'),value:String(r.target)},{label:C('切札','Trump'),value:sname(s.trump)},{label:C('プール','Pool'),value:String(s.pool)},{label:C('選択枚数','Select count'),value:s.extra.step==='viraSelect'?r.min+'–'+r.max:'—'},{label:C('選択工程','Selection'),value:s.extra.step==='viraSelect'?r.kind:'—'}],actionLabels:labels(s,i,vActions,a=>{if(a.type==='discard')return selectionLabel(a,r.selected);if(a.type==='bid'){if(s.extra.step==='viraGaskDecision')return C('ミゼールに変更（全敗）','Switch to misär');const c=viraContracts[a.value!-1];const hold=s.extra.step==='viraAuction'&&vStrength(a.value!,a.index??0)===vStrength(r.bid,r.level);const su=a.index===2?' Pref':a.index===1?' Colour':'';return C((hold?'ホールド ':'')+c.title[0]+su,(hold?'Hold ':'')+c.title[1]+su);}if(a.type==='trump')return contractNames[a.suit!];if(a.type==='pass')return s.extra.step==='viraAuction'?C('パス','Pass'):C('降伏','Surrender');if(a.type==='exchange')return C('再交換','Exchange again');if(a.type==='continue')return C('プレイ開始','Play contract');if(a.type==='accept')return s.extra.step==='viraUpgrade'?C('この契約にする','Keep contract'):C('選んだ札で決定','Confirm cards');return C(cardLabel(a.cards![0]),cardLabel(a.cards![0]));})};}};

const def=(id:GameId,players:number[],family:string,rule:string,englishRule:string):ClubGameDefinition=>({id,players,defaultPlayers:players[0],family,rule,englishRule});
export const recommendedTrickDefinitions:ClubGameDefinition[]=[
 def('vira',[3],'TRICK','スウェーデンの3人戦。13枚配札・タロン13枚。40契約の競り（カラー／プレファレンスとホールド）、契約ごとの交換・再交換・降伏・公開ミゼール。トリック数の過不足で成功・単負け・コディユ、仮想点のプールと互いの点で精算。親2巡、最後にプールを分配する卓。','Three-player Stockholm Vira: 13-card hands and talon. All 40 contracts, colour/preference and holds, exchanges, second exchanges, surrender and open misär. Make the target, fail by one, or codille; fictional pool and opponent points are settled. Two dealer circuits, then divide the pool.'),

 def('fipsen',[3,4],'TRICK','プリスドルフ式。25枚から5枚ずつ。2〜5トリックの競り勝ち、ホールド、ハンド・ルーテン・ドゥルヒで倍率増加。スカート交換、特殊なキーカー、4枚の7＋Aの30点。契約成功は得点、失敗は倍の失点。親2巡の卓。','Prisdorf rules, 25-card pack and five cards each. Duel auction with hold and Hand, Ruten, Durch multipliers. Skat exchange, Kieker, and the four sevens plus ace Fips. Successful contracts gain points, failure costs twice. Two scored dealer circuits.'),
 def('belote',[4],'TRICK','フランスの4人組戦。32枚。5枚配札と候補札で切札を競り、8枚に追加配札。シークエンス・カレ・ブロットの手役。切札J・9が強く、フォローと切札の規則あり。切札決定側は相手より多得点が必要。全勝はカポット。1000点先取。','French partnership Belote. 32 cards; choose the turn-up suit or another suit on the second pass, then complete eight-card hands. Sequences, squares, and Belote-Rebelote declare. Trump J and 9 outrank all. Taking team must beat the opponents; all tricks earn capot. First to 1000.'),

 def('sheepshead',[3],'TRICK','3人のミルウォーキー式。32枚。Q・J全種と♦が固定切札。ブラインドを取って2枚伏せる人は61点以上を狙います。他の2人は協力。全員パスは1トリック以上取って最少点を争うリースター。親2巡。','Three-player Milwaukee table. 32 cards; all queens, jacks and diamonds are trumps. Picker buries two blind cards and needs 61 points against both defenders. All pass means leaster, with at least one trick required to qualify. Two dealer circuits.'),
 def('botifarra',[4],'TRICK','カタルーニャ東部式。48枚、向かい同士で組みます。9が最強。親または相棒が切札選択、切札なしは倍点。コントラ・レコントラ・サンビセンスの倍点。フォロー、勝てる札、最小札／得点札に厳しい規則。36点を超えた分を加算、101点先取。','Eastern Catalan partnership rules. 48 cards; nine highest. Dealer may delegate trump; no trump doubles. Contrar, Recontrar and Sant Vicens multiply. Strict follow, beat, lowest-card and counting-card rules apply. Excess over 36 counts toward 101.'),
 def('spady',[4],'TRICK','ボヘミアの4人組戦。36枚（3〜6を除く）。切札を公開して、初手は切札以外。最初の札の後に手役を宣言。フォロー／切札／勝てる札が必須。78札点の多数、2での特別な勝ち、♥切札と39対39繰越倍点。親2巡。','Bohemian partnership version. 36 cards without 3–6. Reveal trump, lead non-trump and announce combinations before completing trick one. Follow, trump and beat if possible. Majority of 78, special winning twos, heart trump and tie carry multipliers. Two dealer circuits.'),
 def('mizerka',[3],'TRICK','ポーランドの3人戦。最初の6枚を見て、4種の切札・切札なし・ミゼルカの未使用契約を選びます。13枚配札後にタロンと順番に交換。トリックの目標は親の左から7/5/1（ミゼルカは1/5/7で少ないほど有利）。目標との差で得点し、18ディールの合計で勝負。','Three players. Choose one of six unused contracts after the first six cards; complete the deal, then exchange with the talon in turn. Quotas are 7/5/1, or 1/5/7 in misère with reversed scoring. Score differences from quotas over 18 deals.'),
 def('mittlere',[3],'TRICK','スイスの3人ヤス。36枚を12枚ずつ配ります。最初にフォローできず出した札のスートが切札。切札Jと9が最強。取った点の中間を避けます。全勝・0勝・100点以上・同点を優先する特殊得点。12ディールで勝負。','Swiss three-handed Jass with 36 cards. First off-suit card establishes trump; trump J and 9 are strongest. Avoid the middle card-point total, with sweep, no tricks, 100+ and tied scores taking precedence. Twelve deals.'),
 def('99',[3],'TRICK','3人36枚・12枚ずつ。秘密札3枚（♣3・♦0・♥2・♠1）で残り9トリックの正確な勝数を宣言。公開宣言や全公開で追加30/60点の機会。的中人数によって次の切札が決まります。先に100点獲得を目指す1ゲーム。','Three players and 36 cards. Set aside three cards to encode an exact target (clubs 3, diamonds 0, hearts 2, spades 1) for the remaining nine tricks. A declaration or full reveal may earn a 30/60 premium. Subsequent trump depends on successful bids. One game to 100.'),
 def('cansellation',[5,6,7,8],'TRICK','なかよし村版。2組104枚を配り、2枚、次に1枚を右へ渡します。同じリードスート・ランクの札が相殺。残らなければ捨札の同ランクを相殺し最高札、全相殺ならリード者。♥−1、♠Q−13、罰札0の人が52点と繰越を分配。残り札は最終勝者が獲得。親1巡。','Nakayoshi-mura variant: two decks, pass two then one card right. Cancel duplicate lead ranks; if none survive, cancel matching off-suit ranks and take the highest survivor; all cancel means leader wins. Hearts cost 1, spade queens 13. Clean players share 52 plus carryover; last winner takes kitty. One dealer circuit.'),
];
export const recommendedTrickRules:Partial<Record<GameId,RuleExtension>>={mizerka:miz,mittlere,'99':nn,cansellation:cancellation,sheepshead:sheep,botifarra,spady,belote,fipsen,vira};

