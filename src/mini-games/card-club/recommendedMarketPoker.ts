import {declare,spokenNumber,type DeclarationLine} from '../shared/tableDeclarations';
import {pack,rank,suit,high,shuffled,combinations,cardLabel} from './cards';
import {actionKey,type Action,type ClubState,type ClubView} from './model';
import type {ClubGameDefinition} from './catalog';
import {dealCards,nextSeat,removeCards,record,roundOver,finish} from './ruleHelpers';
import type {RuleExtension} from './extensionModel';
import type {RecommendedView,RecommendedCopy} from './recommendedModel';

const note=(jp:string,en:string,value:string|number)=>({label:[jp,en] as RecommendedCopy,value:String(value)});
const al=(a:Action,jp:string,en:string)=>({key:actionKey(a),label:[jp,en] as RecommendedCopy});
const cardsText=(a:Action)=>(a.cards??[]).map(cardLabel).join(' ');
const seat=(s:ClubState,offset=1,from=s.dealer)=>(from+offset+s.players.length)%s.players.length;

export const marketPokerDefinitions:ClubGameDefinition[]=[
 {id:'newmarket',players:[3,4,5,6,7,8],defaultPlayers:4,family:'SHED',
 rule:'英国式ニューマーケット。別途、♥A・♣K・♦Q・♠Jを賞点の目印にします。52枚を配り、使わない伏せ手札1組を作ります。最初は好きなスートの自分の最小札。以後、同スートの1つ上を持つ人が必ず出します。Aまたは次札なしで停止し、最後に出した人が新しく開始。賞点札で蓄積点を獲得、最初に手札0の人は他の人の残り枚数分も獲得。賞点は次回へ持越し、全員1回親で残りを均等に分配。点はこの対戦だけの得点です。',
 englishRule:'British Newmarket. Heart A, club K, diamond Q and spade J mark four point pools. Deal 52 cards including a spare hidden hand. Lead your lowest of any suit. Whoever holds the next rank of that suit must play; an ace or missing next rank stops the run. Last player leads anew. Play a marked card to collect its pool; empty your hand to collect rivals’ remaining card counts. Unclaimed pools carry forward. One dealer circuit, then split any remaining pools. Points exist only within this match.'},
 {id:'poker',players:[2,3,4,5,6,7,8],defaultPlayers:4,family:'POKER',
 rule:'標準的な5枚ドローポーカーの固定点卓。52枚、各5枚。各ディール最初に1点、交換前2点幅・交換後4点幅でチェック、コール、レイズ（各回3回まで）、フォールドを選びます。最初の競りの後、残った人は0〜3枚を交換。最後まで残った5枚の役とキッカーで比較し、同じ強さならプールを分配します。全員1回親の合計点で勝敗。実金銭・購入・換金なし。',
 englishRule:'Five-card draw poker, fixed-point tournament. A 52-card deck, five cards per seat. One point entry each deal; two-point increments before the draw and four after. Check, call, raise (up to three raises per round) or fold. Surviving players exchange zero to three cards. At showdown, compare full five-card rank and kickers; exact ties split the pool. One dealer circuit, highest cumulative points wins. No money, purchases or cash-out.'}
];
const AWARD=[26,12,24,49] as const; // ♥A, ♣K, ♦Q, ♠J; prizes use virtual match points only.
type Market={pools:number[];last:number;forced:number;plays:number};
const marketData=(s:ClubState)=>s.extra.recommended as unknown as Market;
function marketStart(s:ClubState){
 const prior=(s.recommendedMatch?.marketPools as number[]|undefined)??[0,0,0,0];
 const pools=prior.map(x=>x+s.players.length);
 s.recommendedMatch={...s.recommendedMatch,marketPools:[...pools]};
 const deck=shuffled(pack(),s.seed+s.round*1009);
 s.stock=[];s.players.forEach(p=>{p.score-=4;p.hand=[]});
 // The spare seat is between the dealer and the next player.
 for(let k=0;k<deck.length;k++){const j=k%(s.players.length+1);if(j===0)s.stock.push(deck[k]);else s.players[seat(s,j)].hand.push(deck[k]);}
 s.turn=seat(s);s.phase='play';s.extra.step='marketLead';s.extra.recommended={pools,last:-1,forced:-1,plays:0};
}
function marketActions(s:ClubState):Action[]{
 const m=marketData(s),hand=s.players[s.turn].hand;
 if(m.forced>=0)return hand.includes(m.forced)?[{type:'play',cards:[m.forced]}]:[];
 return [0,1,2,3].flatMap(c=>{const x=hand.filter(x=>suit(x)===c).sort((a,b)=>high(a)-high(b))[0];return x===undefined?[]:[{type:'play' as const,cards:[x]}]});
}
function marketApply(s:ClubState,a:Action){
 const m=marketData(s),i=s.turn,card=a.cards![0],p=s.players[i];
 if(s.table.length)s.discard.push(...s.table);s.table=[card];removeCards(s,i,[card]);m.last=i;m.plays++;record(s,'play',i,undefined,card);
 const reward=AWARD.indexOf(card as typeof AWARD[number]);
 if(reward>=0){p.score+=m.pools[reward];record(s,'points',i,m.pools[reward]);m.pools[reward]=0;}
 if(!p.hand.length){
  let gain=0;s.players.forEach((q,j)=>{if(j!==i){q.score-=q.hand.length;gain+=q.hand.length;}});p.score+=gain;record(s,'goingOut',i,gain);
  if(s.round+1>=s.players.length){const share=m.pools.reduce((n,x)=>n+x,0)/s.players.length;s.players.forEach(q=>q.score+=share);m.pools.fill(0);s.recommendedMatch={...s.recommendedMatch,marketPools:[...m.pools]};finish(s);}
  else{s.recommendedMatch={...s.recommendedMatch,marketPools:[...m.pools]};roundOver(s);}return;
 }
 const next=rank(card)===1?-1:rank(card)===13?suit(card)*13:card+1;
 const holder=next>=0?s.players.findIndex(q=>q.hand.includes(next)):-1;
 if(holder>=0){m.forced=next;s.turn=holder;s.extra.step='marketFollow';}
 else{m.forced=-1;s.turn=i;s.extra.step='marketLead';}
}
export const marketRules:RuleExtension={start:marketStart,actions:marketActions,apply:marketApply,cpu:v=>{
 const hand=v.players[v.self].hand;return [...v.actions].sort((a,b)=>{
  const strength=(x:Action)=>{const c=x.cards![0];let run=0;for(let h=high(c);h<=14;h++)if(hand.some(k=>suit(k)===suit(c)&&high(k)===h))run++;else break;return run*20+(AWARD.includes(c as typeof AWARD[number])?50:0)-high(c);};
  return strength(b)-strength(a);
 })[0];
},recommendedView:(s,i)=>{
 const m=marketData(s),v:RecommendedView={phase:s.extra.step==='marketFollow'?['次の数字を出す','Play the required next rank']:['停止：新しいスートの一番低い札を選ぶ','Stop: lead your lowest card of any suit'],
 notes:[...AWARD.map((c,j)=>note(cardLabel(c),cardLabel(c),m.pools[j])),note('使わない伏せ手札','Spare hidden hand',s.stock.length),note('配札','Deal',(s.round+1)+' / '+s.players.length)],
 rows:[...(s.table.length?[{label:['直前に出した札','Last card played'] as RecommendedCopy,cards:[...s.table]}]:[]),...AWARD.map((c,j)=>({label:[cardLabel(c)+' · '+m.pools[j]+'点',cardLabel(c)+' · '+m.pools[j]+' pts'] as RecommendedCopy,cards:[c]}))],
 actionLabels:s.turn===i&&s.phase==='play'?marketActions(s).map(a=>al(a,'出す '+cardsText(a),'Play '+cardsText(a))):[]};
 return v;
}};

/** Full five-card rank and tiebreak vector. Suits do not break ties. */
export function pokerRank(cards:readonly number[]):number[]{
 if(cards.length!==5)throw Error('Exactly five cards are required');
 const ranks=cards.map(high).sort((a,b)=>b-a),counts=new Map<number,number>();for(const r of ranks)counts.set(r,(counts.get(r)??0)+1);
 const groups=[...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0]),unique=[...new Set(ranks)];
 const straight=unique.length===5?(unique[0]-unique[4]===4?unique[0]:unique.join(',')==='14,5,4,3,2'?5:0):0;
 const flush=cards.every(c=>suit(c)===suit(cards[0]));
 if(straight&&flush)return [8,straight];
 if(groups[0][1]===4)return [7,groups[0][0],groups[1][0]];
 if(groups[0][1]===3&&groups[1][1]===2)return [6,groups[0][0],groups[1][0]];
 if(flush)return [5,...ranks];
 if(straight)return [4,straight];
 if(groups[0][1]===3)return [3,groups[0][0],...groups.slice(1).map(x=>x[0])];
 if(groups[0][1]===2&&groups[1][1]===2)return [2,groups[0][0],groups[1][0],groups[2][0]];
 if(groups[0][1]===2)return [1,groups[0][0],...groups.slice(1).map(x=>x[0])];
 return [0,...ranks];
}
export function comparePoker(a:readonly number[],b:readonly number[]):number{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return Math.sign(d);}return 0;}
const POKER_NAMES:RecommendedCopy[]=[['ハイカード','High card'],['ワンペア','Pair'],['ツーペア','Two pair'],['スリーカード','Three of a kind'],['ストレート','Straight'],['フラッシュ','Flush'],['フルハウス','Full house'],['フォーカード','Four of a kind'],['ストレートフラッシュ','Straight flush']];
type Poker={part:1|2;bet:number;raises:number;committed:number[];acted:boolean[];drawn:boolean[];result:number[];showdown:boolean};
const pokerData=(s:ClubState)=>s.extra.recommended as unknown as Poker;
function pokerStart(s:ClubState){
 s.stock=shuffled(pack(),s.seed+s.round*1009);dealCards(s,5);s.players.forEach(p=>{p.score--;p.out=false;p.stake=0;});
 s.pool=s.players.length;s.turn=nextSeat(s,s.dealer);s.phase='play';s.extra.step='pokerBet';
 s.extra.recommended={part:1,bet:0,raises:0,committed:s.players.map(()=>0),acted:s.players.map(()=>false),drawn:s.players.map(()=>false),result:[],showdown:false};
}
function pokerActions(s:ClubState):Action[]{
 const d=pokerData(s),i=s.turn,p=s.players[i];if(p.out)return [];
 if(s.extra.step==='pokerDraw')return [{type:'stand'},...Array.from({length:3},(_,j)=>combinations(p.hand,j+1)).flat().map(cards=>({type:'exchange' as const,cards}))];
 const due=d.bet-d.committed[i],increment=d.part===1?2:4;
 return [{type:'accept'},...(due>0?[{type:'pass' as const}]:[]),...(d.raises<3?[{type:'bid' as const,value:d.bet+increment}]:[])];
}
function pokerFinishDeal(s:ClubState,showdown:boolean) {
 const d=pokerData(s),alive=s.players.flatMap((p,i)=>p.out?[]:[i]);let winners=alive;
 if(showdown){
  const best=alive.map(i=>pokerRank(s.players[i].hand)).sort((a,b)=>comparePoker(b,a))[0];
  winners=alive.filter(i=>comparePoker(pokerRank(s.players[i].hand),best)===0);
  // Every non-folded hand is publicly revealed at a showdown; folded hands
  // remain private. Use the same rank category shown by pokerRank/POKER_NAMES.
  const calls:DeclarationLine[]=['cc-high-card','pair','two-pairs','three-kind','cc-straight','cc-flush','full-house','four-kind','straight-flush'];
  for(const i of alive)declare(s,i,calls[pokerRank(s.players[i].hand)[0]]);
 }
 const share=Math.floor(s.pool/winners.length),order=Array.from({length:s.players.length},(_,j)=>seat(s,j+1)).filter(i=>winners.includes(i));
 let extra=s.pool-share*winners.length;for(const i of order){const gain=share+(extra>0?1:0);extra=Math.max(0,extra-1);s.players[i].score+=gain;record(s,'points',i,gain);}
 d.result=[...winners];d.showdown=showdown;s.pool=0;
 if(s.round+1>=s.players.length)finish(s);else roundOver(s);
}
function pokerStartDraw(s:ClubState){
 s.extra.step='pokerDraw';s.turn=nextSeat(s,s.dealer);
}
function pokerStartSecond(s:ClubState){
 const d=pokerData(s);d.part=2;d.bet=0;d.raises=0;d.committed.fill(0);d.acted.fill(false);s.players.forEach(p=>p.stake=0);s.extra.step='pokerBet';s.turn=nextSeat(s,s.dealer);
}
function pokerApply(s:ClubState,a:Action){
 const d=pokerData(s),i=s.turn,p=s.players[i];
 // The public betting operation only. No exchange or held-card prediction is spoken.
 if(s.extra.step==='pokerBet'){
  if(a.type==='accept')declare(s,i,...(d.bet-d.committed[i]>0?['cc-call' as const,...spokenNumber(d.bet-d.committed[i])]:['cc-check' as const]));
  else if(a.type==='bid')declare(s,i,d.bet>0?'cc-raise':'cc-bet',...spokenNumber(a.value));
  else if(a.type==='pass')declare(s,i,'cc-fold');
 }
 if(s.extra.step==='pokerDraw'){
  if(a.type==='exchange'){
   const cards=a.cards!;
   // Earlier players' discards may refill the pack. Never recycle the cards
   // that the current player has just chosen to exchange.
   if(s.stock.length<cards.length){s.stock.unshift(...shuffled(s.discard,s.seed+s.round*99+s.revision));s.discard=[];}
   removeCards(s,i,cards);for(let j=0;j<cards.length;j++)p.hand.push(s.stock.pop()!);
   s.discard.push(...cards);record(s,'exchange',i,cards.length);
  }else record(s,'stand',i);
  d.drawn[i]=true;
  if(s.players.every((q,j)=>q.out||d.drawn[j]))pokerStartSecond(s);else s.turn=nextSeat(s);return;
 }
 if(a.type==='pass'){p.out=true;d.acted[i]=true;record(s,'pass',i);}
 else {
  let target=d.bet;
  if(a.type==='bid'){target=a.value!;if(d.bet>0)d.raises++;d.bet=target;d.acted.fill(false);record(s,'bid',i,target);}
  else record(s,'stand',i,target-d.committed[i]);
  const payment=target-d.committed[i];p.score-=payment;s.pool+=payment;d.committed[i]=target;p.stake=target;d.acted[i]=true;
 }
 if(s.players.filter(q=>!q.out).length===1){pokerFinishDeal(s,false);return;}
 if(s.players.every((q,j)=>q.out||d.acted[j]&&d.committed[j]===d.bet)){if(d.part===1)pokerStartDraw(s);else pokerFinishDeal(s,true);return;}
 s.turn=nextSeat(s);
}
function pokerCpu(v:ClubView):Action|undefined{
 const hand=v.players[v.self].hand;
 if(v.extra.step==='pokerDraw'){
  const value=pokerRank(hand);if(value[0]>=4)return v.actions.find(a=>a.type==='stand');
  const counts=new Map<number,number>();hand.forEach(c=>counts.set(rank(c),(counts.get(rank(c))??0)+1));
  const keep=hand.filter(c=>(counts.get(rank(c))??0)>1);
  if(!keep.length){
   const suits=[0,1,2,3].map(n=>hand.filter(c=>suit(c)===n)).sort((a,b)=>b.length-a.length);
   if(suits[0].length===4)keep.push(...suits[0]);
   else keep.push(...[...hand].sort((a,b)=>high(b)-high(a)).slice(0,2));
  }
  const desired=hand.filter(c=>!keep.includes(c)).slice(0,3);
  return v.actions.find(a=>a.type==='exchange'&&a.cards?.length===desired.length&&a.cards.every(c=>desired.includes(c)))??v.actions.find(a=>a.type==='stand')??v.actions[0];
 }
 const amount=Math.max(...v.players.map(p=>p.stake))-v.players[v.self].stake,value=pokerRank(hand),strong=value[0]>= (v.extra.recommendedView?.notes?.find(n=>n.label[1]==='Betting round')?.value==='2'?2:3);
 if(strong)return v.actions.find(a=>a.type==='bid')??v.actions.find(a=>a.type==='accept');
 if(amount>=8&&value[0]===0)return v.actions.find(a=>a.type==='pass')??v.actions[0];
 return v.actions.find(a=>a.type==='accept')??v.actions[0];
}
export const pokerRules:RuleExtension={start:pokerStart,actions:pokerActions,apply:pokerApply,cpu:pokerCpu,
 recommendedHand(s,viewer,seat){const p=s.players[seat],d=pokerData(s),reveal=s.phase==='round'||s.phase==='result';if(seat===viewer)return [...p.hand];return reveal&&d.showdown&&!p.out?[...p.hand]:[];},
 recommendedView:(s,i)=>{
 const d=pokerData(s),self=s.players[i],end=s.phase==='round'||s.phase==='result',a=s.turn===i&&!end?pokerActions(s):[];
 const phase:RecommendedCopy=end?(d.showdown?['公開比較','Showdown']:['他の全員がフォールド','Everyone else folded']):s.extra.step==='pokerDraw'?['手札を0〜3枚交換する','Exchange zero to three cards']:d.part===1?['交換前の点数宣言','First betting round']:['交換後の点数宣言','Second betting round'];
 return {phase,multiSelect:s.extra.step==='pokerDraw',notes:[note('共通点','Point pool',s.pool),note('宣言回','Betting round',d.part),note('現在の最高点','Current contribution',d.bet),note('レイズ残り','Raises remaining',3-d.raises),...s.players.map((p,j)=>note(p.name,p.name,p.out?'—':d.committed[j])),...(self?.hand.length===5?[{label:['自分の役: '+POKER_NAMES[pokerRank(self.hand)[0]][0],'Your hand: '+POKER_NAMES[pokerRank(self.hand)[0]][1]] as RecommendedCopy,value:''}]:[])],
  rows:end&&d.showdown?s.players.flatMap((p,j)=>p.out?[]:[{label:[p.name+' · '+POKER_NAMES[pokerRank(p.hand)[0]][0],p.name+' · '+POKER_NAMES[pokerRank(p.hand)[0]][1]] as RecommendedCopy,cards:[...p.hand]}]):[],
  actionLabels:a.map(a=>{if(a.type==='exchange')return al(a,'交換 '+cardsText(a),'Exchange '+cardsText(a));if(a.type==='stand')return al(a,'交換しない','Keep all five');if(a.type==='pass')return al(a,'フォールド','Fold');if(a.type==='accept'){const due=d.bet-d.committed[i];return al(a,due?'コール '+due+'点':'チェック',due?'Call '+due+' pts':'Check');}return al(a,d.bet?'レイズ '+a.value+'点':'ベット '+a.value+'点',d.bet?'Raise to '+a.value+' pts':'Open '+a.value+' pts');})};
 }};
