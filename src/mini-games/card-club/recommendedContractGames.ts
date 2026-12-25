import {declare,spokenNumber,spokenSuit,type DeclarationLine} from '../shared/tableDeclarations';
import type { ClubGameDefinition, GameId } from './catalog';
import type { Action, ClubState, ClubView } from './model';
import type { RuleExtension } from './extensionModel';
import type { RecommendedView } from './recommendedModel';
import { actionKey } from './model';
import { rank, suit, high, pack, shuffled, sorted, cardLabel } from './cards';
import { record, roundOver, finish, nextSeat, dealCards, removeCards } from './ruleHelpers';

type Label = readonly [string,string];
type Game = '500'|'bridge'|'hombre'|'solow'|'skat2'|'ulti'|'coinche';
interface Bid { id:number; order:number; name:Label; trump:number; goal:number; points:number; solo?:boolean; open?:boolean; }
interface ContractData extends Record<string,unknown> {
  stage:string; bidder:number; bid:number; passed:number[]; passes:number; leader:number; actor:number; tricks:number;
  dummy:number; revealed:boolean; partner:number; namedJoker:number; leadSuits:number[]; currentLead:number;
  auction:{seat:number;label:Label}[]; firstBySuit:number[][]; exchangeSeats:number[]; exchangeCount:number;
  choice:number; hand:boolean; announcement:number; matadors:number; score:number; vulnerability:boolean[];
  order:number[]; duel:number; holder:number; challenger:number; asked:number; held:number;
  dealSize:number; originalHands:number[][]; displayed:number[]; declarations:number[]; declareChoice:number[];
  lastWinner:number; lastCard:number; quote:string; shownMatadors:number[]; multipliers:number[][]; kontraQueue:number[]; kontraStep:number;
}
const jp=(a:string,b:string):Label=>[a,b];
const suits=[jp('クラブ','Clubs'),jp('ダイヤ','Diamonds'),jp('ハート','Hearts'),jp('スペード','Spades'),jp('切札なし','No trump')];
const symbols=['♣','♦','♥','♠','NT'];
const labelSuit=(n:number):Label=>suits[n<0?4:n]??suits[4];
const joker=(c:number)=>c===52;
const r=(c:number)=>rank(c);
const card=(st:number,rr:number)=>st*13+rr-1;
const red=(st:number)=>st===1||st===2;
const opp=(i:number)=> (i+2)%4;
const rotate=(s:ClubState,from:number,steps:number=1)=> (from+steps*s.direction+s.players.length*4)%s.players.length;
const active=(s:ClubState)=>s.players.flatMap((p,i)=>p.out?[]:[i]);
const g=(s:ClubState)=>s.extra.recommended as ContractData;
const points=(c:number)=>({1:11,10:10,13:4,12:3,11:2} as Record<number,number>)[r(c)]??0;
const total=(xs:number[])=>xs.reduce((a,b)=>a+b,0);
const sumTricks=(s:ClubState,ids:number[])=>total(ids.map(i=>s.players[i].tricks));
const team=(s:ClubState,i:number)=>s.players.flatMap((_,j)=>j%2===i%2?[j]:[]);
const scoreTeam=(s:ClubState,i:number,n:number)=>team(s,i).forEach(j=>{s.players[j].score+=n;});
const scoreSolo=(s:ClubState,i:number,n:number)=>s.players.forEach((p,j)=>p.score+=j===i?n*(s.players.length-1):-n);
const highScore=(s:ClubState)=>Math.max(...s.players.map(p=>p.score));
function completeDeal(s:ClubState,rounds:number){if(s.round+1>=rounds)finish(s);else roundOver(s);}
function passedOut(s:ClubState,rounds?:number){g(s).quote='全員パス / Passed out';if(rounds)completeDeal(s,rounds);else roundOver(s);}
function stage(s:ClubState,name:string,seat:number,phase:ClubState['phase']='play'){g(s).stage=name;s.extra.step='recommended-contract';s.phase=phase;s.turn=seat;}
function start(s:ClubState,deck:number[],count:number,dir:number=1,inactive:number=-1):ContractData {
  s.direction=dir;s.extra.step='recommended-contract';s.stock=shuffled(deck,s.seed+s.round*1009);
  if(inactive>=0)s.players[inactive].out=true;
  dealCards(s,count);s.players.forEach(p=>p.hand=sorted(p.hand));
  const lead=nextSeat(s,s.dealer);
  const d:ContractData={stage:'auction',bidder:-1,bid:-1,passed:[],passes:0,leader:lead,actor:lead,tricks:0,dummy:-1,revealed:false,partner:-1,namedJoker:-1,leadSuits:[],currentLead:-1,auction:[],firstBySuit:Array.from({length:2},()=>Array(5).fill(-1)),exchangeSeats:[],exchangeCount:0,choice:-1,hand:false,announcement:0,matadors:0,score:0,vulnerability:[false,false],order:active(s).sort((a,b)=>((a-s.dealer)*dir+s.players.length*2-1)%s.players.length-((b-s.dealer)*dir+s.players.length*2-1)%s.players.length),duel:0,holder:-1,challenger:-1,asked:0,held:0,dealSize:count,originalHands:[],displayed:[],declarations:Array(s.players.length).fill(0),declareChoice:Array(s.players.length).fill(0),lastWinner:-1,lastCard:-1,quote:'',shownMatadors:[],multipliers:[],kontraQueue:[],kontraStep:0};
  s.extra.recommended=d;stage(s,'auction',lead,'bid');return d;
}
function post(s:ClubState,seat:number,label:Label){g(s).auction.push({seat,label});if(g(s).auction.length>40)g(s).auction.shift();}
function bidSet(s:ClubState,seat:number,b:Bid){const d=g(s);d.bid=b.id;d.bidder=seat;d.passes=0;s.players[seat].bid=b.goal;s.extra.claimant=seat;s.extra.obligation=b.goal;post(s,seat,b.name);record(s,'bid',seat,b.goal);if(s.game==='hombre'&&b.id===4)d.shownMatadors.push(seat);}
function pass(s:ClubState,seat:number,permanent:boolean=false){const d=g(s);d.passes++;if(permanent&&!d.passed.includes(seat))d.passed.push(seat);post(s,seat,jp('パス','Pass'));record(s,'pass',seat);}
function activeAuctionNext(s:ClubState){const d=g(s);for(let i=1;i<=s.players.length;i++){const n=rotate(s,s.turn,i);if(!s.players[n].out&&!d.passed.includes(n))return n;}return s.turn;}
function startTricks(s:ClubState,lead:number,actor=lead){const d=g(s);d.actor=actor;d.tricks=0;d.currentLead=-1;d.leadSuits=[];s.trick=[];d.originalHands=s.players.map(p=>[...p.hand]);s.extra.firstLeader=lead;stage(s,'tricks',lead);}
function nextRound(s:ClubState,who:number){const d=g(s);d.actor=who;s.turn=s.game==='bridge'&&who===d.dummy?d.bidder:who;}
function playedStrength(game:string,c:number,trump:number,namedJoker=-1):number {
  const rr=r(c),st=suit(c);
  if(game==='500'){
    if(joker(c))return 30;
    if(trump>=0&&rr===11&&st===trump)return 29;
    if(trump>=0&&rr===11&&red(st)===red(trump))return 28;
  }
  if(game==='hombre'){
    if(trump>=0){if(c===card(3,1))return 32;if(c===card(trump,red(trump)?7:2))return 31;if(c===card(0,1))return 30;}
    const list=red(st)?[13,12,11,1,2,3,4,5,6,7]:[13,12,11,7,6,5,4,3,2,1];
    return list.length-list.indexOf(rr);
  }
  if(game==='skat2'&&trump!==-1){
    if(rr===11)return 25+[3,0,1,2][st];
    return [1,10,13,12,9,8,7].length-[1,10,13,12,9,8,7].indexOf(rr);
  }
  if(game==='skat2'&&trump===-1)return [1,13,12,11,10,9,8,7].length-[1,13,12,11,10,9,8,7].indexOf(rr);
  if(game==='coinche'){
    const list=st===trump?[11,9,1,10,13,12,8,7]:[1,10,13,12,11,9,8,7];return list.length-list.indexOf(rr);
  }
  if(game==='ulti'&&trump>=0){const list=[1,10,13,12,11,9,8,7];return list.length-list.indexOf(rr);}
  return high(c);
}
function effective(game:string,c:number,trump:number,namedJoker=-1):number {
  if(game==='500'){
    if(joker(c))return trump>=0?trump:namedJoker>=0?namedJoker:5;
    if(trump>=0&&r(c)===11&&red(suit(c))===red(trump))return trump;
  }
  if(game==='hombre'&&trump>=0&&(c===card(3,1)||c===card(0,1)))return trump;
  if(game==='skat2'&&trump!==-1&&r(c)===11)return trump;
  return suit(c);
}
function compareTable(game:string,trump:number,jokerSuit:number,lead:number,c:number){
  const st=effective(game,c,trump,jokerSuit), strength=playedStrength(game,c,trump,jokerSuit);
  const isTrump=trump>=0&&st===trump;
  return ((isTrump||(game==='500'&&joker(c)&&st===5))?200:st===lead?100:0)+strength;
}
function leadingSuit(s:ClubState){return g(s).currentLead;}
function tableWinner(s:ClubState){
  const d=g(s);return s.trick.reduce((a,b)=>compareTable(s.game,s.trump,d.namedJoker,d.currentLead,b.card)>compareTable(s.game,s.trump,d.namedJoker,d.currentLead,a.card)?b:a);
}
function eligible(s:ClubState,seat:number){
  const d=g(s),hand=s.players[seat].hand,game=s.game,ts=s.trump,lead=d.currentLead;
  if(!s.trick.length)return hand;
  const follow=hand.filter(c=>effective(game,c,ts,d.namedJoker)===lead),trumps=hand.filter(c=>effective(game,c,ts,d.namedJoker)===ts);
  if(game==='hombre'&&ts>=0&&lead===ts&&follow.length){
    const matador=(c:number)=>playedStrength(game,c,ts)>=30;
    const usual=follow.filter(c=>!matador(c));
    if(usual.length)return follow;
    const forced=follow.filter(c=>matador(s.trick[0].card)&&playedStrength(game,c,ts)<playedStrength(game,s.trick[0].card,ts));
    if(!forced.length)return hand;
    return follow;
  }
  if(game==='coinche'||game==='ulti'){
    const w=tableWinner(s),oppWinning=game==='ulti'||w.player%2!==seat%2;
    let list=follow.length?follow:ts>=0&&trumps.length&&oppWinning?trumps:hand;
    const requireBeat=game==='ulti'||(ts>=0&&((lead===ts&&follow.length)||(!follow.length&&oppWinning&&trumps.length)));
    if(requireBeat){
      const higher=list.filter(c=>compareTable(game,ts,-1,lead,c)>compareTable(game,ts,-1,lead,w.card));
      if(higher.length)return higher;
    }
    return list;
  }
  if(follow.length)return follow;
  if(game==='500'&&ts<0&&d.namedJoker<0&&hand.includes(52)&&d.bid>=0&&bid500(d.bid).solo)return [52];
  return hand;
}
function plays(s:ClubState):Action[]{
  const d=g(s),seat=d.actor;return eligible(s,seat).flatMap(c=>{
    const extra=seat===s.turn?{}:{target:seat};
    if(s.game==='500'&&joker(c)&&s.trump<0&&d.namedJoker<0&&!s.trick.length){const valid=[0,1,2,3].filter(st=>!d.leadSuits.includes(st));return (valid.length?valid:s.players[seat].hand.length===1?[0,1,2,3]:[]).map(st=>({type:'play',cards:[c],suit:st,...extra} as Action));}
    return [{type:'play',cards:[c],...extra} as Action];
  });
}
function playCard(s:ClubState,a:Action,onTrick:(winner:number)=>void){
  const d=g(s),seat=d.actor,c=a.cards![0];removeCards(s,seat,[c]);
  if(!s.trick.length){d.currentLead=s.game==='500'&&joker(c)&&s.trump<0&&d.namedJoker<0?a.suit!:effective(s.game,c,s.trump,d.namedJoker);if(!d.leadSuits.includes(d.currentLead))d.leadSuits.push(d.currentLead);}
  s.activeSuit=d.currentLead;s.trick.push({player:seat,card:c});record(s,'play',seat,undefined,c);
  if(s.game==='bridge'&&!d.revealed){d.revealed=true;d.displayed=[d.dummy];}
  if(s.game==='hombre'&&d.bid===8&&seat===d.bidder)d.displayed=[seat];
  if(s.trick.length<active(s).length){nextRound(s,nextSeat(s,seat));return;}
  const winner=tableWinner(s).player,dump=s.trick.map(t=>t.card);
  s.players[winner].tricks++;s.players[winner].taken.push(...dump);d.tricks++;d.lastWinner=winner;d.lastCard=s.trick.find(t=>t.player===winner)!.card;
  s.lastTrick=s.trick;s.trick=[];record(s,'trick',winner);nextRound(s,winner);onTrick(winner);
}
function finishWithText(s:ClubState,japanese:string,english:string,rounds:number){g(s).quote=japanese+' / '+english;completeDeal(s,rounds);}
function turnCards(s:ClubState,n:number){while(n--&&s.stock.length)s.players[s.turn].hand.push(s.stock.pop()!);s.players[s.turn].hand=sorted(s.players[s.turn].hand);}
function discardOnce(s:ClubState,a:Action,where:number[]){const c=a.cards![0];removeCards(s,s.turn,[c]);where.push(c);record(s,'discard',s.turn,1);}
function discardActions(s:ClubState):Action[]{return s.players[s.turn].hand.map(c=>({type:'discard',cards:[c]}));}
function beginPlay(s:ClubState,lead:number=g(s).leader){startTricks(s,lead);}
function bidAction(b:Bid):Action{return {type:'bid',value:b.id};}
function lookup(bids:readonly Bid[],id:number):Bid{return bids.find(b=>b.id===id)!;}
function suitActions(sts:number[]=[0,1,2,3]):Action[]{return sts.map(suit=>({type:'trump',suit}));}
function bestSuit(hand:number[],game:string):number {
  return [0,1,2,3].reduce((best,st)=>quality(hand,game,st)>quality(hand,game,best)?st:best,0);
}
function quality(hand:number[],game:string,st:number){
  return total(hand.map(c=>effective(game,c,st)===st?0.65+playedStrength(game,c,st)/25:Math.max(0,high(c)-10)/8));
}
const ordinaryBids=(n:number)=>Array.from({length:n},(_,i)=>i);
const deck32=()=>pack().filter(c=>r(c)===1||r(c)>=7);
const deck40=()=>pack().filter(c=>![8,9,10].includes(r(c)));
function actionName(s:ClubState,a:Action,bids:readonly Bid[]):Label {
  if(a.type==='bid')return bids.find(b=>b.id===a.value)?.name??jp(String(a.value),String(a.value));
  if(a.type==='trump')return labelSuit(a.suit??-1);
  if(a.type==='discard')return jp('捨てる '+cardLabel(a.cards![0]),'Discard '+cardLabel(a.cards![0]));
  if(a.type==='play'&&a.suit!==undefined)return jp('JOKER → '+symbols[a.suit],'Joker → '+symbols[a.suit]);
  if(a.type==='play')return jp(cardLabel(a.cards![0]),'Play '+cardLabel(a.cards![0]));
  if(a.type==='pass')return jp('パス','Pass');
  if(a.type==='double')return jp('ダブル','Double');
  if(a.type==='accept')return jp('承認','Accept');
  if(a.type==='continue')return jp('確定して進む','Confirm & continue');
  if(a.type==='draw')return jp('タロンを取得','Take talon');
  if(a.type==='stand')return jp('手札のまま','Keep hand');
  if(a.type==='challenge')return jp('再倍','Redouble');
  return jp(a.type,a.type);
}
const phaseLabels:Record<string,Label>={
  auction:jp('競り','Auction'),tricks:jp('トリック','Play tricks'),discard:jp('秘密の捨札','Choose discards'),
  nominate:jp('切札またはジョーカーのスートを選択','Choose trump or joker suit'),
  exchange:jp('交換する札を捨てて確定','Discard exchange cards, then confirm'),
  soloAccept:jp('提案の回答','Accept or pass proposal'),soloRaise:jp('提案を単独契約に変更','Raise to a solo contract'),
  hombreChoose:jp('最終契約を選ぶ','Select final contract'),hombreStop:jp('全トリックへの挑戦','Try all nine tricks?'),hombreAbandon:jp('交換を確定してプレイ','Play or concede'),
  coincheRaise:jp('クワンシュへの回答','Answer the coinche'),skatChoose:jp('スカートまたはハンドを選ぶ','Take skat or play hand'),
  skatDeclare:jp('最終契約の宣言','Declare final game'),skatOffer:jp('競り値を提示','Offer a bid'),skatHold:jp('提示された値を受ける','Hold offered bid'),skatLast:jp('全員パス直前','Forehand final choice'),
  ultiTalon:jp('捨札を作り次の契約を宣言','Exchange talon and declare'),ultiDeclare:jp('契約を宣言','Declare a higher contract'),
  ultiDouble:jp('コントラの選択','Choose doubles'),ultiRedouble:jp('レコントラの選択','Choose redoubles'),ultiMarriage:jp('役を宣言','Announce marriage'),ultiSurrender:jp('基本契約をプレイ・降参','Play or concede')
};
function view(s:ClubState,index:number,bids:readonly Bid[],actions:(s:ClubState)=>Action[],labels?:(s:ClubState,a:Action)=>Label):RecommendedView{
  const d=g(s),b=bids.find(b=>b.id===d.bid),rows=d.displayed.filter(i=>i!==index||s.game==='bridge'&&i===d.dummy).map(i=>({label:jp((s.game==='bridge'&&i===d.dummy?'ダミー: ':'公開: ')+s.players[i].name,(s.game==='bridge'&&i===d.dummy?'Dummy: ':'Exposed: ')+s.players[i].name),cards:[...s.players[i].hand],selectable:s.game==='bridge'&&d.dummy===i&&d.actor===i&&s.turn===index&&s.phase==='play'}));
  if(s.game==='hombre')for(const i of d.shownMatadors)rows.push({label:jp('公開マタドール: '+s.players[i].name,'Exposed matadors: '+s.players[i].name),cards:[card(3,1),card(0,1)],selectable:false});
  const notes:{label:Label,value:string}[]=[{label:jp('配札','Deal'),value:String(s.round+1)}];
  if(b&&d.bidder>=0){notes.push({label:jp('契約','Contract'),value:b.name[0]+' / '+b.name[1]},{label:jp('宣言者','Declarer'),value:s.players[d.bidder].name});}
  if(d.partner>=0&&s.game!=='500')notes.push({label:jp('パートナー','Partner'),value:s.players[d.partner].name});
  if(s.phase==='play'&&s.trump>=-1)notes.push({label:jp('切札','Trump'),value:s.trump===-1?'NT':s.trump===4?'Jacks':symbols[s.trump]??'—'});
  if(s.game==='bridge'){notes.push({label:jp('脆弱性','Vulnerability'),value:d.vulnerability.map((v,i)=>v?i===0?'N/S':'E/W':'').filter(Boolean).join(' & ')||'None'},{label:jp('倍数','Multiplier'),value:'×'+s.extra.multiplier});if(d.stage==='tricks')notes.push({label:jp('プレイする席','Hand to play'),value:s.players[d.actor].name});}
  if(s.game==='skat2'){notes.push({label:jp('競り値','Bid value'),value:String(d.held||d.asked||0)});if(d.stage==='skatHold')notes.push({label:jp('提示','Offer'),value:String(d.asked)});if(d.hand)notes.push({label:jp('ハンド','Hand game'),value:'✓'});}
  if(s.game==='500'&&d.namedJoker>=0)notes.push({label:jp('ジョーカーのスート','Joker suit'),value:symbols[d.namedJoker]});
  if(s.game==='ulti'&&d.declarations.some(Boolean))notes.push({label:jp('公開マリッジ','Declared marriages'),value:d.declarations.map((n,i)=>n?s.players[i].name+' '+n:'').filter(Boolean).join(' · ')});
  if(s.game==='coinche')notes.push({label:jp('倍数','Multiplier'),value:'×'+s.extra.multiplier});
  if(d.stage==='discard'||d.stage==='exchange'||d.stage==='ultiTalon')notes.push({label:jp('残り交換','Discard / exchange'),value:String(Math.max(0,s.players[s.turn].hand.length-d.dealSize))});
  if(d.quote)notes.push({label:jp('配札結果','Deal result'),value:d.quote});
  if(d.auction.length)notes.push({label:jp('公開競り履歴','Auction history'),value:d.auction.slice(-8).map(x=>s.players[x.seat].name+': '+x.label[0]+' ('+x.label[1]+')').join(' · ')});
  return {phase:s.phase==='round'?jp('配札結果','Deal result'):s.phase==='result'?jp('対戦結果','Match result'):phaseLabels[d.stage]??jp('対戦','Play'),rows,notes,actionLabels:s.turn===index&&!['result','round'].includes(s.phase)?actions(s).map(a=>({key:actionKey(a),label:labels?.(s,a)??actionName(s,a,bids)})):[]};
}
/* AUSTRALIAN 500: 43-card, fixed partners. Contract ordering and value are distinct. */
const ST500=[3,0,1,2,-1];
const bids500:Bid[]=[];
for(let goal=6;goal<=10;goal++)for(let i=0;i<5;i++){
  const st=ST500[i];bids500.push({id:(goal-6)*5+i,order:(goal-6)*10+i*2,name:jp(goal+' '+symbols[st<0?4:st],goal+' '+symbols[st<0?4:st]),trump:st,goal,points:40+(goal-6)*100+i*20});
}
bids500.push({id:25,order:19,name:jp('ミゼール（0トリック）','Misère (zero tricks)'),trump:-1,goal:0,points:250,solo:true},{id:26,order:45,name:jp('オープン・ミゼール','Open misère'),trump:-1,goal:0,points:500,solo:true,open:true});bids500.sort((a,b)=>a.order-b.order);
const bid500=(id:number)=>lookup(bids500,id);
function start500(s:ClubState){start(s,[...pack().filter(c=>r(c)===1||r(c)>=(red(suit(c))?4:5)),52],10);}
function actions500(s:ClubState):Action[]{
  const d=g(s);if(d.stage==='auction')return [{type:'pass'},...bids500.filter(b=>b.order>(d.bid<0?-1:bid500(d.bid).order)&&(b.id!==25||d.bid>=0&&bid500(d.bid).goal===7)).map(bidAction)];
  if(d.stage==='discard')return discardActions(s);
  if(d.stage==='nominate')return [{type:'pass'},...suitActions()];
  return plays(s);
}
function finalize500(s:ClubState){const d=g(s);if(d.bid<0){passedOut(s);return;}const b=bid500(d.bid);s.trump=b.trump;d.partner=opp(d.bidder);d.actor=d.bidder;if(b.solo)s.players[d.partner].out=true;stage(s,'discard',d.bidder);turnCards(s,3);}
function settle500(s:ClubState){
  const d=g(s),b=bid500(d.bid),ids=team(s,d.bidder),won=b.solo?s.players[d.bidder].tricks===0:sumTricks(s,ids)>=b.goal,n=sumTricks(s,ids);
  const delta=won?(n===10&&!b.solo?Math.max(250,b.points):b.points):-b.points;
  scoreTeam(s,d.bidder,delta);if(!b.solo)scoreTeam(s,d.bidder+1,10*(10-n));
  d.quote=(won?'契約成功':'契約失敗')+' / '+(won?'Contract made':'Contract defeated')+' '+(delta>=0?'+':'')+delta;
  if(won&&s.players[d.bidder].score>=500)finish(s,team(s,d.bidder));else if(s.players[d.bidder].score<=-500)finish(s,team(s,d.bidder+1));else roundOver(s);
}
function apply500(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='auction'){
    if(a.type==='pass')pass(s,p,true);else bidSet(s,p,bid500(a.value!));
    if(d.passed.length===s.players.length||d.bid>=0&&d.passed.length===s.players.length-1){finalize500(s);return;}s.turn=activeAuctionNext(s);return;
  }
  if(d.stage==='discard'){discardOnce(s,a,s.stock);if(s.players[p].hand.length===10){if(s.trump<0&&s.players[p].hand.includes(52))stage(s,'nominate',p);else beginPlay(s,p);}return;}
  if(d.stage==='nominate'){d.namedJoker=a.type==='trump'?a.suit!:-1;if(d.namedJoker>=0)post(s,p,jp('JOKER → '+symbols[d.namedJoker],'Joker → '+symbols[d.namedJoker]));beginPlay(s,p);return;}
  playCard(s,a,()=>{if(bid500(d.bid).open&&d.tricks===1)d.displayed=[d.bidder];if(d.tricks===10)settle500(s);});
}
function cpu500(v:ClubView):Action|undefined{
  const hand=v.players[v.self].hand,choices=v.actions;
  if(v.phase==='bid'){
    const bids=choices.filter(a=>a.type==='bid').map(a=>({a,b:bid500(a.value!)}));
    const st=bestSuit(hand,v.game),q=quality(hand,v.game,st)+2.3,choose=bids.filter(({b})=>!b.solo&&b.trump===st&&b.goal<=q);
    return choose[0]?.a??choices.find(a=>a.type==='pass');
  }
  if(choices[0]?.type==='discard')return weakest(choices,v.game,v.trump);
  if(choices.some(a=>a.type==='trump'))return choices.find(a=>a.type==='pass');
  return cpuTrick(v);
}
/* Contract Bridge: duplicate scoring, eight boards with standard vulnerability cycle. */
const bridgeBids:Bid[]=ordinaryBids(35).map(id=>{const goal=6+Math.floor(id/5)+1,st=id%5===4?-1:id%5;return {id,order:id,name:jp((goal-6)+' '+symbols[st<0?4:st],(goal-6)+' '+symbols[st<0?4:st]),trump:st,goal,points:0};});
const bridgeBid=(n:number)=>lookup(bridgeBids,n);
const VULNERABILITY=[[false,false],[true,false],[false,true],[true,true],[true,false],[false,true],[true,true],[false,false]];
function startBridge(s:ClubState){const d=start(s,pack(),13);d.vulnerability=[...VULNERABILITY[s.round%VULNERABILITY.length]];d.leader=s.dealer;s.turn=s.dealer;}
function actionsBridge(s:ClubState):Action[]{
  const d=g(s);if(d.stage!=='auction')return plays(s);
  const a:Action[]=[{type:'pass'},...bridgeBids.filter(b=>b.id>d.bid).map(bidAction)];
  if(d.bidder>=0&&s.extra.multiplier===1&&s.turn%2!==d.bidder%2)a.push({type:'double'});
  if(d.bidder>=0&&s.extra.multiplier===2&&s.turn%2===d.bidder%2)a.push({type:'challenge'});
  return a;
}
export function bridgeScore(contract:number,tricks:number,vul:boolean,multiplier:number){
  const b=bridgeBid(contract),level=b.goal-6,t=b.trump,delta=tricks-b.goal,low=t===0||t===1;
  const base=t===-1?40+30*(level-1):(low?20:30)*level;
  if(delta>=0){
    let score=base*multiplier+(base*multiplier>=100?(vul?500:300):50);
    if(level===6)score+=vul?750:500;if(level===7)score+=vul?1500:1000;
    if(multiplier===1)score+=delta*(low?20:30);else score+=50*(multiplier/2)+delta*(vul?200:100)*(multiplier/2);
    return score;
  }
  const under=-delta;
  if(multiplier===1)return -under*(vul?100:50);
  let penalty=0;
  for(let i=0;i<under;i++)penalty+=vul?(i===0?200:300):(i===0?100:i<3?200:300);
  return -penalty*(multiplier/2);
}
function finalizeBridge(s:ClubState){
  const d=g(s);if(d.bid<0){passedOut(s,8);return;}const b=bridgeBid(d.bid),st=b.trump<0?4:b.trump;
  d.bidder=d.firstBySuit[d.bidder%2][st];s.extra.claimant=d.bidder;s.trump=b.trump;d.dummy=opp(d.bidder);
  d.partner=d.dummy;const lead=(d.bidder+1)%4;startTricks(s,lead);
}
function settleBridge(s:ClubState){
  const d=g(s),made=sumTricks(s,team(s,d.bidder)),value=bridgeScore(d.bid,made,d.vulnerability[d.bidder%2],s.extra.multiplier);
  scoreTeam(s,value>=0?d.bidder:d.bidder+1,Math.abs(value));finishWithText(s,(value>=0?'契約成功':'契約失敗')+' '+Math.abs(value),(value>=0?'Made':'Down')+' '+Math.abs(value),8);
}
function applyBridge(s:ClubState,a:Action){
  const d=g(s),p=s.turn;if(d.stage==='auction'){
    if(a.type==='pass')pass(s,p);else if(a.type==='bid'){
      const b=bridgeBid(a.value!),st=b.trump<0?4:b.trump;if(d.firstBySuit[p%2][st]<0)d.firstBySuit[p%2][st]=p;
      bidSet(s,p,b);s.extra.multiplier=1;
    }else{d.passes=0;s.extra.multiplier=a.type==='double'?2:4;post(s,p,a.type==='double'?jp('ダブル','Double'):jp('リダブル','Redouble'));record(s,'bid',p,s.extra.multiplier);}
    if(d.passes>=(d.bid<0?4:3)){finalizeBridge(s);return;}s.turn=nextSeat(s);return;
  }
  playCard(s,a,()=>{if(d.tricks===13)settleBridge(s);});
}
function cpuBridge(v:ClubView){
  if(v.phase!=='bid')return cpuTrick(v);
  const hand=v.players[v.self].hand,q=total(hand.map(c=>Math.max(0,high(c)-10))),st=bestSuit(hand,'bridge');
  const passAction=v.actions.find(a=>a.type==='pass');
  const bids=v.actions.filter(a=>a.type==='bid').map(a=>({a,b:bridgeBid(a.value!)}));
  if(q>=12){
    const maxLevel=q>=25?4:q>=18?3:q>=15?2:1;
    const choice=bids.find(({b})=>b.trump===st&&b.goal<=6+maxLevel);
    if(choice)return choice.a;
  }
  return passAction??v.actions[0];
}
/* Danish Rasle L'Hombre. Three active hands, the fourth opposite dealer sits out. */
const hombreBids:Bid[]=[
 {id:0,order:0,name:jp('ゲーム','Game'),trump:-2,goal:5,points:1},
 {id:1,order:1,name:jp('スペード・ゲーム','Spade game'),trump:3,goal:5,points:1},
 {id:2,order:2,name:jp('トゥルネ','Tourné'),trump:-2,goal:5,points:1},
 {id:3,order:3,name:jp('ノロ','Nolo'),trump:-1,goal:0,points:2,solo:true},
 {id:4,order:4,name:jp('グラン・トゥルネ','Grand tourné'),trump:-2,goal:5,points:2},
 {id:5,order:5,name:jp('ソロ','Solo'),trump:-2,goal:5,points:2},
 {id:6,order:6,name:jp('スペード・ソロ','Spade solo'),trump:3,goal:5,points:3},
 {id:7,order:6,name:jp('ピュア・ノロ','Pure nolo'),trump:-1,goal:0,points:3,solo:true},
 {id:8,order:7,name:jp('オープン・ノロ','Nolo ouvert'),trump:-1,goal:0,points:5,solo:true,open:true},
];
const hb=(n:number)=>lookup(hombreBids,n);
function startHombre(s:ClubState){const d=start(s,deck40(),9,-1,s.players.length===4?opp(s.dealer):-1);d.order=[d.leader,nextSeat(s,d.leader),s.dealer];d.holder=d.order[0];d.challenger=d.order[1];}
function allowedHb(s:ClubState,b:Bid){return b.id!==4||s.players[s.turn].hand.includes(card(3,1))&&s.players[s.turn].hand.includes(card(0,1));}
function actionsHombre(s:ClubState):Action[]{
  const d=g(s);
  if(d.stage==='auction'){
    const a:Action[]=[{type:'pass'},...hombreBids.filter(b=>b.order>(d.bid<0?-1:hb(d.bid).order)&&allowedHb(s,b)).map(bidAction)];
    if(d.bid>=0&&d.bidder!==s.turn&&d.order.indexOf(s.turn)<d.order.indexOf(d.bidder)&&allowedHb(s,hb(d.bid)))a.push({type:'accept'});
    return a;
  }
  if(d.stage==='hombreChoose'){
    if(d.bid===0)return [0,1,2,3].map(id=>bidAction(hb(id)));
    if(d.bid===5)return [5,6].map(id=>bidAction(hb(id)));
  }
  if(d.stage==='nominate')return suitActions([0,1,2]);
  if(d.stage==='exchange'){
    const mandatory=d.exchangeSeats[0]===d.bidder&&[2,4].includes(d.bid)&&d.exchangeCount===0;
    return [...d.exchangeCount<s.stock.length?discardActions(s):[],...mandatory?[]:[{type:'continue'} as Action]];
  }
  if(d.stage==='hombreAbandon')return [{type:'continue'},{type:'stand'}];
  if(d.stage==='hombreStop')return [{type:'continue'},{type:'stand'}];
  return plays(s);
}
function finishAuctionHombre(s:ClubState){
  const d=g(s);if(d.bid<0){passedOut(s,s.players.length*2);return;}
  if([0,5].includes(d.bid)){stage(s,'hombreChoose',d.bidder);return;}
  configureHombre(s);
}
function configureHombre(s:ClubState){
  const d=g(s),b=hb(d.bid);if([0,5].includes(d.bid)){stage(s,'nominate',d.bidder);return;}
  if([2,4].includes(d.bid)){s.extra.indicator=s.stock.at(-1)!;s.trump=suit(s.extra.indicator);}else s.trump=b.trump;
  exchangeHombre(s);
}
function exchangeHombre(s:ClubState){
  const d=g(s),defenders=Array.from({length:2},(_,i)=>{let z=d.bidder;for(let n=0;n<=i;n++)z=nextSeat(s,z);return z;});
  d.exchangeSeats=[0,1,2,3,4].includes(d.bid)?[d.bidder,...d.bid===3?[]:defenders]:[5,6].includes(d.bid)?defenders:[];
  d.exchangeCount=0;if(d.exchangeSeats.length&&s.stock.length){stage(s,'exchange',d.exchangeSeats[0]);return;}playHombre(s);
}
function playHombre(s:ClubState){const d=g(s);if([0,1,2,4].includes(d.bid)){stage(s,'hombreAbandon',d.bidder);return;}beginPlay(s);}
function outcomeHombre(s:ClubState,abandon=false){
  const d=g(s),b=hb(d.bid),n=s.players[d.bidder].tricks,def=Math.max(...active(s).filter(i=>i!==d.bidder).map(i=>s.players[i].tricks));let outcome=abandon?0:b.solo?n===0?1:n===1?0:-1:n>def?1:n===def?0:-1;
  const penalty=d.bid===3?Math.max(0,n-1):d.bid===8?3:[6,7].includes(d.bid)?2:1;
  let delta=outcome===1?b.points:-b.points-(outcome===-1?penalty:0);
  if(d.announcement===1)delta+=n===9?1:-1;
  scoreSolo(s,d.bidder,delta);
  finishWithText(s,(outcome===1?'成功':outcome===0?'ベート':'コディーユ')+' '+delta,(outcome===1?'Won':outcome===0?'Bête':'Kodille')+' '+delta,s.players.length*2);
}
function applyHombre(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='auction'){
    if(a.type==='pass')pass(s,p,true);
    else if(a.type==='accept')bidSet(s,p,hb(d.bid));else bidSet(s,p,hb(a.value!));
    if(d.duel===0){const [f,m,b]=d.order,called=d.auction.some(q=>q.seat===f)&&d.auction.some(q=>q.seat===m);if(called&&(d.passed.includes(f)||d.passed.includes(m))){d.duel=1;s.turn=b;return;}s.turn=p===f?m:f;return;}
    if(d.passed.length>=2){finishAuctionHombre(s);return;}
    const survivor=d.order.find(i=>i!==p&&!d.passed.includes(i));s.turn=survivor??p;return;
  }
  if(d.stage==='hombreChoose'){d.bid=a.value!;s.extra.obligation=hb(d.bid).goal;post(s,p,hb(d.bid).name);configureHombre(s);return;}
  if(d.stage==='nominate'){s.trump=a.suit!;exchangeHombre(s);return;}
  if(d.stage==='exchange'){
    if(a.type==='discard'){discardOnce(s,a,s.discard);d.exchangeCount++;return;}
    turnCards(s,d.exchangeCount);d.exchangeSeats.shift();d.exchangeCount=0;
    if(d.exchangeSeats.length&&s.stock.length)stage(s,'exchange',d.exchangeSeats[0]);else playHombre(s);return;
  }
  if(d.stage==='hombreAbandon'){if(a.type==='stand')outcomeHombre(s,true);else beginPlay(s);return;}
  if(d.stage==='hombreStop'){if(a.type==='continue'){d.announcement=1;stage(s,'tricks',d.actor);}else outcomeHombre(s);return;}
  playCard(s,a,()=>{
    const b=hb(d.bid),n=s.players[d.bidder].tricks,def=Math.max(...active(s).filter(i=>i!==d.bidder).map(i=>s.players[i].tricks));
    if(d.tricks===9||b.solo&&d.bid!==3&&n>=2){outcomeHombre(s);return;}
    if(!b.solo&&d.announcement===0){
      if(n===5&&d.tricks===5){stage(s,'hombreStop',d.bidder);return;}
      const remaining=9-d.tricks;if(n>def+remaining||def>n+remaining){outcomeHombre(s);return;}
    }
  });
}
function cpuHombre(v:ClubView){
  if(v.phase==='bid'){
    const hand=v.players[v.self].hand,st=bestSuit(hand,'hombre'),power=quality(hand,'hombre',st);
    const allowed=v.actions.filter(a=>a.type==='bid').sort((a,b)=>hb(a.value!).order-hb(b.value!).order);
    const pick=allowed.find(a=>!hb(a.value!).solo&&hb(a.value!).order<=Math.floor(power*0.8));
    return pick??v.actions.find(a=>a.type==='accept'&&power>=4)??v.actions.find(a=>a.type==='pass')??v.actions[0];
  }
  if(v.actions.some(a=>a.type==='trump'))return v.actions.find(a=>a.suit===bestSuit(v.players[v.self].hand,v.game))??v.actions[0];
  if(v.actions.some(a=>a.type==='discard')){
    const weak=v.actions.filter(a=>a.type==='discard'&&effective(v.game,a.cards![0],v.trump)!==v.trump&&playedStrength(v.game,a.cards![0],v.trump)<5);
    if(weak.length&&v.players[v.self].handCount>5)return weak[0];
    return v.actions.find(a=>a.type==='continue')??v.actions[0];
  }
  if(v.actions.some(a=>a.type==='stand'))return v.actions.find(a=>a.type==='continue')&&v.trick.length===0&&v.lastTrick.length===0?v.actions.find(a=>a.type==='continue'):v.actions.find(a=>a.type==='stand');
  return cpuTrick(v);
}
/* British Solo Whist, rotating exposed trump, proposal/acceptance and solo bids. */
const soloBids:Bid[]=[
  {id:0,order:0,name:jp('プロップ（提案・8トリック）','Proposal (8 tricks)'),trump:-2,goal:8,points:1},
  {id:1,order:1,name:jp('ソロ（5トリック）','Solo (5 tricks)'),trump:-2,goal:5,points:1},
  {id:2,order:2,name:jp('ミゼール','Misère'),trump:-1,goal:0,points:2,solo:true},
  {id:3,order:3,name:jp('アバンダンス（9）','Abundance (9)'),trump:-2,goal:9,points:3},
  {id:4,order:4,name:jp('アバンダンス・イン・トランプ','Abundance in trumps'),trump:-2,goal:9,points:3},
  {id:5,order:5,name:jp('オープン・ミゼール','Misère ouverte'),trump:-1,goal:0,points:4,solo:true,open:true},
  {id:6,order:6,name:jp('アバンダンス・デクレアド（13）','Abundance declared (13)'),trump:-1,goal:13,points:6},
];
const sb=(n:number)=>lookup(soloBids,n);
function startSolo(s:ClubState){const d=start(s,pack(),13);s.extra.indicator=s.players[s.dealer].hand.at(-1)!;/* Deal sorting retains the publicly exposed final card below. */const original=shuffled(pack(),s.seed+s.round*1009);s.extra.indicator=original[0];s.trump=suit(s.extra.indicator);d.choice=s.trump;}
function actionsSolo(s:ClubState):Action[]{
  const d=g(s);
  if(d.stage==='auction'||d.stage==='soloRaise'){
    return [{type:'pass'},...soloBids.filter(b=>b.id>d.bid&&(b.id!==4||d.bid===3)).map(bidAction),...d.bid===0&&d.partner<0&&d.bidder!==s.turn?[{type:'accept'} as Action]:[]];
  }
  if(d.stage==='soloAccept')return [{type:'pass'},{type:'accept'}];
  if(d.stage==='nominate')return suitActions();
  return plays(s);
}
function finalizeSolo(s:ClubState){
  const d=g(s);if(d.bid<0){passedOut(s,8);return;}
  if(d.bid===0&&d.partner<0){
    if(d.passed.includes(d.leader)&&d.leader!==d.bidder&&d.announcement===0){d.announcement=1;stage(s,'soloAccept',d.leader,'bid');return;}
    stage(s,'soloRaise',d.bidder,'bid');return;
  }
  if(d.bid===3){stage(s,'nominate',d.bidder);return;}
  s.trump=sb(d.bid).trump===-1?-1:d.choice;beginPlay(s,d.bid===6?d.bidder:d.leader);
}
function settleSolo(s:ClubState){
  const d=g(s),b=sb(d.bid),p=d.bidder,ids=d.bid===0?[p,d.partner]:[p],n=sumTricks(s,ids),win=b.goal===0?n===0:n>=b.goal,delta=(win?1:-1)*b.points;
  if(d.bid===0)s.players.forEach((q,i)=>q.score+=ids.includes(i)?delta:-delta);else scoreSolo(s,p,delta);
  finishWithText(s,win?'契約成功':'契約失敗',win?'Contract made':'Contract defeated',8);
}
function applySolo(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='soloAccept'){
    if(a.type==='accept'){d.partner=p;post(s,p,jp('コップ','Cop'));finalizeSolo(s);}else stage(s,'soloRaise',d.bidder,'bid');return;
  }
  if(d.stage==='soloRaise'){
    if(a.type==='pass'){passedOut(s,8);return;}bidSet(s,p,sb(a.value!));d.partner=-1;finalizeSolo(s);return;
  }
  if(d.stage==='auction'){
    if(a.type==='pass')pass(s,p,true);
    else if(a.type==='accept'){d.partner=p;post(s,p,jp('コップ','Cop'));record(s,'bid',p,8);}
    else {bidSet(s,p,sb(a.value!));d.partner=-1;}
    if(d.passed.length>=(d.bid<0?4:3)||d.partner>=0&&active(s).every(i=>i===d.bidder||i===d.partner||d.passed.includes(i))){finalizeSolo(s);return;}
    s.turn=activeAuctionNext(s);return;
  }
  if(d.stage==='nominate'){s.trump=a.suit!;beginPlay(s);return;}
  playCard(s,a,()=>{if(sb(d.bid).open&&d.tricks===1)d.displayed=[d.bidder];if(d.tricks===13)settleSolo(s);});
}
function cpuSolo(v:ClubView){
  const hand=v.players[v.self].hand;
  if(v.phase==='bid'){
    const strength=quality(hand,'solow',v.trump),accept=v.actions.find(a=>a.type==='accept');
    if(accept&&strength>4)return accept;
    const list=v.actions.filter(a=>a.type==='bid').map(a=>({a,b:sb(a.value!)}));
    const pick=list.find(({b})=>b.id===0&&strength>=4||b.id===1&&strength>=6||b.id===3&&quality(hand,'solow',bestSuit(hand,'solow'))>=9);
    return pick?.a??v.actions.find(a=>a.type==='pass')??v.actions[0];
  }
  if(v.actions.some(a=>a.type==='trump'))return v.actions.find(a=>a.suit===bestSuit(hand,v.game))??v.actions[0];
  return cpuTrick(v);
}
/* French Coinche (ordinary four-suit version, in-turn coinche, belote-only scoring). */
const coincheBids:Bid[]=Array.from({length:10},(_,i)=>i===9?250:80+i*10).flatMap((goal,i)=>[0,1,2,3].map(st=>({id:i*4+st,order:i,name:jp(goal===250?'カポ '+symbols[st]:goal+' '+symbols[st],goal===250?'Capot '+symbols[st]:goal+' '+symbols[st]),trump:st,goal,points:goal})));
const cb=(n:number)=>lookup(coincheBids,n);
function startCoinche(s:ClubState){start(s,deck32(),8,-1);}
function actionsCoinche(s:ClubState):Action[]{
  const d=g(s);
  if(d.stage==='coincheRaise')return [{type:'pass'},{type:'challenge'}];
  if(d.stage==='auction'){
    return [{type:'pass'},...coincheBids.filter(b=>b.order>(d.bid<0?-1:cb(d.bid).order)).map(bidAction),...d.bid>=0&&cb(d.bid).goal!==250&&s.turn%2!==d.bidder%2?[{type:'double'} as Action]:[]];
  }
  return plays(s);
}
function beginCoinche(s:ClubState){const d=g(s);if(d.bid<0){passedOut(s);return;}s.trump=cb(d.bid).trump;beginPlay(s);}
function coincheCardPoints(c:number,trump:number){return suit(c)===trump&&r(c)===11?20:suit(c)===trump&&r(c)===9?14:points(c);}
function settleCoinche(s:ClubState){
  const d=g(s),b=cb(d.bid),p=d.bidder,ids=team(s,p),n=sumTricks(s,ids),own=total(ids.flatMap(i=>s.players[i].taken.map(c=>coincheCardPoints(c,s.trump))))+(ids.includes(d.lastWinner)?10:0);
  const belote=d.declarations.filter((_,i)=>i%2===p%2).some(x=>x===2)?20:0;
  const win=b.goal===250?n===8:own+belote>=(b.goal===80?82:b.goal),round10=(x:number)=>Math.floor((x+5)/10)*10;
  const contract=b.points*s.extra.multiplier;
  if(win){scoreTeam(s,p,(n===8?250:round10(own))+belote+contract);scoreTeam(s,p+1,round10(162-own));}
  else {scoreTeam(s,p,belote);scoreTeam(s,p+1,b.goal===250?500:160+contract);}
  d.quote=(win?'契約成功':'契約失敗')+' / '+(win?'Contract made':'Contract defeated')+' '+own+' '+(belote?' + Belote 20':'');
  if(highScore(s)>=2000){const a=s.players[0].score,b=s.players[1].score;finish(s,team(s,a===b?(win?p:p+1):a>b?0:1));}else roundOver(s);
}
function applyCoinche(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='auction'){
    if(a.type==='pass')pass(s,p);
    else if(a.type==='double'){s.extra.multiplier=2;post(s,p,jp('クワンシュ','Coinche'));d.exchangeSeats=[d.bidder,opp(d.bidder)];stage(s,'coincheRaise',d.exchangeSeats.shift()!,'bid');return;}
    else {bidSet(s,p,cb(a.value!));if(cb(d.bid).goal===250){beginCoinche(s);return;}}
    if(d.passes>=(d.bid<0?4:3)){beginCoinche(s);return;}s.turn=nextSeat(s);return;
  }
  if(d.stage==='coincheRaise'){
    if(a.type==='challenge'){s.extra.multiplier=4;post(s,p,jp('シュルクワンシュ','Surcoinche'));beginCoinche(s);return;}
    pass(s,p);if(d.exchangeSeats.length)stage(s,'coincheRaise',d.exchangeSeats.shift()!,'bid');else beginCoinche(s);return;
  }
  const seat=d.actor,c=a.cards![0];
  if(seat%2===d.bidder%2&&d.originalHands[seat].includes(card(s.trump,12))&&d.originalHands[seat].includes(card(s.trump,13))&&suit(c)===s.trump&&[12,13].includes(r(c))){
    d.declarations[seat]++;post(s,seat,d.declarations[seat]===1?jp('ブロット','Belote'):jp('ルブロット','Rebelote'));
  }
  playCard(s,a,()=>{if(d.tricks===8)settleCoinche(s);});
}
function cpuCoinche(v:ClubView){
  if(v.phase==='bid'){
    const hand=v.players[v.self].hand,st=bestSuit(hand,v.game),score=total(hand.map(c=>coincheCardPoints(c,st)))+20;
    const bids=v.actions.filter(a=>a.type==='bid').map(a=>({a,b:cb(a.value!)}));
    return bids.find(({b})=>b.trump===st&&b.goal<=score+10)?.a??v.actions.find(a=>a.type==='pass')??v.actions[0];
  }
  return cpuTrick(v);
}
/* Skat: sequential forehand/middlehand/rearhand auction, skat or hand, null and grand. */
const SKAT_BASE=[12,9,10,11,24],SKAT_NAMES=[jp('クラブ','Clubs'),jp('ダイヤ','Diamonds'),jp('ハート','Hearts'),jp('スペード','Spades'),jp('グラン','Grand')];
const skatContracts:Bid[]=[];
for(let st=0;st<5;st++)for(let ann=0;ann<4;ann++){
  const suffix=[jp('',''),jp('・シュナイダー',' Schneider'),jp('・シュヴァルツ',' Schwarz'),jp('・オープン',' Ouvert')][ann];
  skatContracts.push({id:st*4+ann,order:st*4+ann,name:jp(SKAT_NAMES[st][0]+suffix[0],SKAT_NAMES[st][1]+suffix[1]),trump:st,goal:ann===0?61:ann===1?90:120,points:SKAT_BASE[st],open:ann===3});
}
skatContracts.push({id:20,order:20,name:jp('ヌル','Null'),trump:-1,goal:0,points:23,solo:true},{id:21,order:21,name:jp('ヌル・オープン','Null ouvert'),trump:-1,goal:0,points:46,open:true,solo:true});
const sk=(id:number)=>lookup(skatContracts,id);
const SKAT_VALUES=[...new Set([23,35,46,59,...SKAT_BASE.flatMap((b,i)=>Array.from({length:i===4?10:17},(_,n)=>b*(n+2)))])].sort((a,b)=>a-b);
function startSkat(s:ClubState){const d=start(s,deck32(),10,1,s.players.length===4?s.dealer:-1);d.order=[d.leader,nextSeat(s,d.leader),nextSeat(s,nextSeat(s,d.leader))];d.holder=d.order[0];d.challenger=d.order[1];stage(s,'skatOffer',d.challenger,'bid');}
function actionsSkat(s:ClubState):Action[]{
  const d=g(s);if(d.stage==='skatOffer')return [{type:'pass'},...SKAT_VALUES.filter(n=>n>d.held).map(value=>({type:'bid',value}) as Action)];
  if(d.stage==='skatHold')return [{type:'pass'},{type:'accept'}];
  if(d.stage==='skatLast')return [{type:'pass'},{type:'bid',value:18}];
  if(d.stage==='skatChoose')return [{type:'draw'},{type:'stand'}];
  if(d.stage==='discard')return discardActions(s);
  if(d.stage==='skatDeclare')return skatContracts.filter(b=>((d.hand||b.id>=20||b.id%4===0)&&(!b.solo|| (b.id===20?(d.hand?35:23):(d.hand?59:46))>=d.held))).map(bidAction);
  return plays(s);
}
function endSkatDuel(s:ClubState,winner:number){
  const d=g(s);
  if(d.duel===0){d.holder=winner;d.challenger=d.order[2];d.duel=1;stage(s,'skatOffer',d.challenger,'bid');return;}
  if(!d.held){stage(s,'skatLast',winner,'bid');return;}
  d.bidder=winner;s.extra.claimant=winner;s.players[winner].bid=d.held;s.extra.obligation=d.held;stage(s,'skatChoose',winner);
}
export function skatMatadors(holding:number[],trump:number){
  const ranks=[card(0,11),card(3,11),card(2,11),card(1,11),...trump<4?[1,10,13,12,9,8,7].map(rr=>card(trump,rr)):[]],withTop=holding.includes(ranks[0]);
  let n=0;while(n<ranks.length&&holding.includes(ranks[n])===withTop)n++;return n;
}
export function skatValue(holding:number[],trump:number,hand:boolean,ann:number,captured:number,tricks:number){
  const m=skatMatadors(holding,trump),schneider=captured>=90||captured<=30,schwarz=tricks===0||tricks===10;
  return SKAT_BASE[trump]*(m+1+(hand?1:0)+(schneider||ann>=1?1:0)+(ann>=1?1:0)+(schwarz||ann>=2?1:0)+(ann>=2?1:0)+(ann>=3?1:0));
}
function settleSkat(s:ClubState){
  const d=g(s),p=d.bidder,b=sk(d.bid),t=s.players[p].tricks,score=total([...s.players[p].taken,...s.stock].map(points));
  const ann=b.id<20?b.id%4:0,base=b.solo?(b.id===20?(d.hand?35:23):(d.hand?59:46)):b.points;
  const value=b.solo?base:skatValue([...d.originalHands[p],...s.stock],s.trump,d.hand,ann,score,t),made=b.solo?t===0:score>=61&&(ann===0||ann===1&&score>=90||ann>=2&&t===10);
  const overbid=value<d.held,delta=made&&!overbid?value:-2*(overbid?Math.ceil(d.held/base)*base:value);
  s.players[p].score+=delta;d.quote=(overbid?'オーバービッド':made?'契約成功':'契約失敗')+' / '+(overbid?'Overbid':made?'Contract made':'Contract defeated')+' '+delta+(b.solo?'':' · '+score+'/120');
  completeDeal(s,s.players.length*3);
}
function applySkat(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='skatOffer'){
    if(a.type==='pass'){pass(s,p);endSkatDuel(s,d.holder);}else {d.asked=a.value!;post(s,p,jp(String(d.asked),String(d.asked)));stage(s,'skatHold',d.holder,'bid');}return;
  }
  if(d.stage==='skatHold'){
    if(a.type==='pass'){pass(s,p);d.held=d.asked;endSkatDuel(s,d.challenger);}
    else{d.held=d.asked;post(s,p,jp('受ける '+d.held,'Hold '+d.held));stage(s,'skatOffer',d.challenger,'bid');}return;
  }
  if(d.stage==='skatLast'){if(a.type==='pass'){passedOut(s,s.players.length*3);return;}d.held=18;d.bidder=p;s.extra.claimant=p;s.players[p].bid=18;s.extra.obligation=18;stage(s,'skatChoose',p);return;}
  if(d.stage==='skatChoose'){
    d.hand=a.type==='stand';post(s,p,d.hand?jp('ハンド','Hand'):jp('スカート取得','Take skat'));if(d.hand)stage(s,'skatDeclare',p);else{turnCards(s,2);stage(s,'discard',p);}return;
  }
  if(d.stage==='discard'){discardOnce(s,a,s.stock);if(s.players[p].hand.length===10)stage(s,'skatDeclare',p);return;}
  if(d.stage==='skatDeclare'){d.bid=a.value!;const b=sk(d.bid);s.trump=b.trump;s.extra.obligation=b.goal;post(s,p,b.name);beginPlay(s);if(b.open)d.displayed=[d.bidder];return;}
  playCard(s,a,()=>{if(d.tricks===10||sk(d.bid).solo&&s.players[d.bidder].tricks>0)settleSkat(s);});
}
function cpuSkat(v:ClubView){
  const hand=v.players[v.self].hand,choices=v.actions;
  if(v.phase==='bid'){
    const power=quality(hand,'skat2',bestSuit(hand,'skat2')),limit=power>=7?36:power>=5?24:power>=4?18:0;
    const numbers=choices.filter(a=>a.type==='bid'&&a.value!<=limit);
    if(numbers.length)return numbers[0];
    const ask=v.extra.recommendedView?.notes?.find(n=>n.label[1]==='Offer');
    if(choices.some(a=>a.type==='accept')&&Number(ask?.value??1000)<=limit)return choices.find(a=>a.type==='accept');
    return choices.find(a=>a.type==='pass')??choices[0];
  }
  if(choices.some(a=>a.type==='draw'))return choices.find(a=>a.type==='draw');
  if(choices[0]?.type==='discard')return weakest(choices,'skat2',bestSuit(hand,'skat2'));
  if(choices.some(a=>a.type==='bid')){const st=bestSuit(hand,'skat2'),limit=v.players[v.self].bid??18;return choices.find(a=>a.type==='bid'&&sk(a.value!).trump===st&&a.value!%4===0&&skatValue(hand,st,false,0,61,5)>=limit)??choices.find(a=>a.type==='bid'&&a.value===16)??choices[0];}
  return cpuTrick(v);
}
/* Rabló Ulti: talon robber auction, contract components settled independently. */
type Component='game'|'forty'|'twenty'|'ulti'|'sweep'|'betli';
type Term={kind:Component;points:number;label:Label};
interface UltiBid extends Bid { terms:Term[]; }
const termLabel:Record<Component,Label>={game:jp('基本ゲーム','Parti'),forty:jp('40–100','40–100'),twenty:jp('20–100','20–100'),ulti:jp('ウルティ（最後の切札7）','Ulti (last trump seven)'),sweep:jp('ドゥルフマルシュ（全トリック）','Durchmars (all tricks)'),betli:jp('ベトリ（0トリック）','Betli (zero tricks)')};
const ultiBids:UltiBid[]=[];
function pushUlti(terms:Term[],t:number,open=false,extra=''){
  const score=total(terms.map(x=>x.points)),base=total(terms.filter(x=>x.kind!=='game').map(x=>x.points))||score;
  const prefix=t===2?jp('ハート ','Heart '):t===-2?jp('マイナー ','Minor '):jp(extra?'ハート ':'',extra);
  const parts=terms.filter(x=>terms.length===1||x.kind!=='game');
  ultiBids.push({id:ultiBids.length,order:base*10+(terms.length>1?(terms.find(x=>x.kind==='game')?.points??0):0),name:jp(prefix[0]+(open?'公開 ':'')+parts.map(x=>x.label[0]).join(' + '),prefix[1]+(open?'Open ':'')+parts.map(x=>x.label[1]).join(' + ')),trump:t,goal:terms.some(x=>x.kind==='betli')?0:terms.some(x=>x.kind==='sweep')?10:terms.some(x=>x.kind==='twenty'||x.kind==='forty')?100:50,points:score,solo:terms.some(x=>x.kind==='betli'),open,terms});
}
const term=(kind:Component,points:number):Term=>({kind,points,label:termLabel[kind]});
for(const st of [-2,2])for(const kind of ['game','forty','twenty'] as const)for(const u of [false,true])for(const sweep of [0,1,2]){
  if(sweep&&kind==='game'&&!u)continue;
  const f=st===2?2:1,terms:Term[]=[];
  if(kind!=='game'||!sweep)terms.push(term(kind,f*(kind==='game'?1:kind==='forty'?4:8)));
  if(u)terms.push(term('ulti',4*f));
  if(sweep)terms.push(term('sweep',sweep===2?24:6*f));
  pushUlti(terms,st,sweep===2);
}
for(const [kind,n,open,prefix] of [['betli',5,false,''],['betli',10,false,'Heart '],['betli',20,true,''],['sweep',6,false,''],['sweep',12,false,'Heart '],['sweep',24,true,'']] as const)pushUlti([term(kind,n)],-1,open,prefix);
ultiBids.sort((a,b)=>a.order-b.order);
const ub=(id:number)=>ultiBids.find(b=>b.id===id)!;
function startUlti(s:ClubState){
  const d=start(s,deck32(),10,-1);stage(s,'ultiTalon',d.leader);turnCards(s,2);d.declareChoice.fill(-1);
}
function availableUlti(s:ClubState){const d=g(s);return ultiBids.filter(b=>b.order>(d.bid<0?-1:ub(d.bid).order));}
function marriageMask(hand:number[]){let mask=0;for(let st=0;st<4;st++)if(hand.includes(card(st,12))&&hand.includes(card(st,13)))mask|=1<<st;return mask;}
function subsetMasks(mask:number){const a:number[]=[];for(let i=1;i<16;i++)if((i&mask)===i)a.push(i);return a;}
function marriageOptions(s:ClubState){
  const d=g(s),p=s.turn,mask=marriageMask(d.originalHands[p]),b=ub(d.bid),forty=b.terms.some(t=>t.kind==='forty'),twenty=b.terms.some(t=>t.kind==='twenty'),sweep=b.terms.some(t=>t.kind==='sweep');
  if(s.trump<0||p!==d.bidder&&(forty||twenty||sweep))return [];
  if(p===d.bidder&&forty)return mask&(1<<s.trump)?[1<<s.trump]:[];
  if(p===d.bidder&&twenty)return [0,1,2,3].filter(st=>st!==s.trump&&(mask&(1<<st))).map(st=>1<<st);
  return subsetMasks(mask);
}
function marriageValue(mask:number,trump:number){return total([0,1,2,3].map(st=>(mask&(1<<st))?(st===trump?40:20):0));}
function multiTargets(s:ClubState,termIndex:number):number[]{return active(s).filter(i=>i!==g(s).bidder);}
function doubleChoices(s:ClubState,first:boolean){
  const d=g(s),p=s.turn,b=ub(d.bid),isDeclarer=p===d.bidder;
  if(first&&isDeclarer)return [];
  const options:Action[]=[];
  for(let i=0;i<b.terms.length;i++){
    const targets=s.trump>=0?[multiTargets(s,i)[0]]:isDeclarer?multiTargets(s,i):[p];
    for(const target of targets){
      const mult=d.multipliers[i][target];
      if(first?mult===1:mult>1&&mult<64&&Math.log2(mult)%2===(isDeclarer?1:0))options.push({type:'double',value:i,target});
    }
  }
  return options;
}
function actionsUlti(s:ClubState):Action[]{
  const d=g(s);if(d.stage==='ultiTalon')return discardActions(s);
  if(d.stage==='ultiDeclare')return availableUlti(s).map(bidAction);
  if(d.stage==='auction'){const possible=availableUlti(s);return [{type:'pass'},...possible.length?[{type:'draw'} as Action,...possible.map(bidAction)]:[]];}
  if(d.stage==='nominate')return suitActions([0,1,3]);
  if(d.stage==='ultiSurrender')return [{type:'continue'},{type:'stand'}];
  if(d.stage==='ultiMarriage'){const options=marriageOptions(s),required=s.turn===d.bidder&&ub(d.bid).terms.some(t=>t.kind==='forty'||t.kind==='twenty');return [...required&&options.length?[]:[{type:'continue'} as Action],...options.map(value=>({type:'meld',value}) as Action)];}
  if(d.stage==='ultiDouble'||d.stage==='ultiRedouble')return [{type:'continue'},...doubleChoices(s,d.stage==='ultiDouble')];
  let a=plays(s);
  if(d.actor===d.bidder&&s.trump>=0&&ub(d.bid).terms.some(x=>x.kind==='ulti')&&d.tricks<9&&a.some(x=>x.cards![0]!==card(s.trump,7)))a=a.filter(x=>x.cards![0]!==card(s.trump,7));
  return a;
}
function finishBidUlti(s:ClubState){const d=g(s),b=ub(d.bid);if(b.trump===-2){stage(s,'nominate',d.bidder);return;}s.trump=b.trump;beginUlti(s);}
function beginUlti(s:ClubState){const d=g(s),b=ub(d.bid);if(s.trump!==2&&s.trump>=0&&b.terms.length===1&&b.terms[0].kind==='game'){stage(s,'ultiSurrender',d.bidder);return;}beginTricksUlti(s);}
function beginTricksUlti(s:ClubState){
  const d=g(s),b=ub(d.bid);startTricks(s,d.bidder);d.multipliers=b.terms.map(()=>Array(s.players.length).fill(1));d.declareChoice.fill(-1);d.kontraQueue=Array(s.players.length).fill(0);prepareUltiCard(s);
}
function prepareUltiCard(s:ClubState){
  const d=g(s),p=d.actor;if(d.tricks!==0){stage(s,'tricks',p);return;}
  s.turn=p;
  if(d.declareChoice[p]===-1){if(marriageOptions(s).length){stage(s,'ultiMarriage',p);return;}d.declareChoice[p]=0;}
  if(p!==d.bidder&&!d.kontraQueue[p]&&doubleChoices(s,true).length){stage(s,'ultiDouble',p);return;}
  stage(s,'tricks',p);
}
function beginRedouble(s:ClubState){const d=g(s);d.passes=0;d.choice=d.actor;stage(s,'ultiRedouble',d.bidder);}
function changeUltiDouble(s:ClubState,a:Action){
  const d=g(s),n=a.value!,target=a.target!;const next=d.multipliers[n][target]*2;
  if(s.trump>=0)for(const i of multiTargets(s,n))d.multipliers[n][i]=next;else d.multipliers[n][target]=next;
  d.passes=0;post(s,s.turn,jp(termLabel[ub(d.bid).terms[n].kind][0]+' ×'+next,termLabel[ub(d.bid).terms[n].kind][1]+' ×'+next));
}
const ultiCardPoints=(c:number)=>r(c)===1||r(c)===10?10:0;
function settleUlti(s:ClubState){
  const d=g(s),b=ub(d.bid),p=d.bidder,nt=s.trump<0,tricks=s.players[p].tricks,base=total(s.players[p].taken.map(ultiCardPoints))+(d.lastWinner===p?10:0),own=base+d.declarations[p],enemy=90-base+total(d.declarations.filter((_,i)=>i!==p)),f=s.trump===2?2:1;
  const sweep=b.terms.some(x=>x.kind==='sweep'),bidUlti=b.terms.some(x=>x.kind==='ulti'),simple=b.terms.some(x=>x.kind==='game'),trumpSeven=nt?-1:card(s.trump,7);
  const lastSeven=s.lastTrick.find(x=>x.card===trumpSeven),winSeven=!!lastSeven&&d.lastWinner===lastSeven.player,ourSeven=lastSeven?.player===p;
  const log:string[]=[];const scores=active(s).filter(i=>i!==p).map(enemySeat=>{
    let delta=0;
    b.terms.forEach((t,i)=>{
      const mult=d.multipliers[i][enemySeat],score=t.points;let val=0,success=false;
      if(t.kind==='game'){
        success=tricks>0&&(tricks===10||own>enemy);
        const extra=!sweep&&(tricks===10||tricks===0)?3*f:Math.max(own,enemy)>=100?score*2:score;
        val=(success?1:-1)*extra*mult;
      }else if(t.kind==='forty') {success=base+40>=100&&d.declarations[p]===40&&tricks>0;val=(success?1:-1)*score*mult;}
      else if(t.kind==='twenty'){success=base+20>=100&&d.declarations[p]===20&&tricks>0;val=(success?1:-1)*score*mult;}
      else if(t.kind==='ulti'){success=!!ourSeven&&winSeven;val=success?score*mult:-score*mult-score;}
      else if(t.kind==='betli'){success=tricks===0;val=(success?1:-1)*score*mult;}
      else {success=tricks===10;val=(success?1:-1)*score*mult;}
      delta+=val;log.push(s.players[enemySeat].name+' '+t.label[0]+' '+(val>=0?'+':'')+val);
    });
    if(!nt&&!bidUlti&&lastSeven){const bonus=(ourSeven?1:-1)*(winSeven?2*f:-4*f);delta+=bonus;log.push(s.players[enemySeat].name+' サイレント・ウルティ / Silent ulti '+bonus);}
    if(!nt&&!sweep&&!simple&&(tricks===0||tricks===10)){const bonus=(tricks===10?1:-1)*3*f;delta+=bonus;log.push(s.players[enemySeat].name+' 全取り / Unbid sweep '+bonus);}
    s.players[enemySeat].score-=delta;return delta;
  });
  s.players[p].score+=total(scores);d.quote=log.join(' · ')+' / '+total(scores);
  completeDeal(s,9);
}
function applyUlti(s:ClubState,a:Action){
  const d=g(s),p=s.turn;
  if(d.stage==='ultiTalon'){
    discardOnce(s,a,s.stock);if(s.players[p].hand.length===10)stage(s,'ultiDeclare',p,'bid');return;
  }
  if(d.stage==='auction'||d.stage==='ultiDeclare'){
    if(a.type==='draw'){turnCards(s,2);stage(s,'ultiTalon',p);return;}
    if(a.type==='pass'){
      pass(s,p);if(d.passes===3){finishBidUlti(s);return;}stage(s,'auction',nextSeat(s,p),'bid');return;
    }
    bidSet(s,p,ub(a.value!));stage(s,'auction',nextSeat(s,p),'bid');return;
  }
  if(d.stage==='nominate'){s.trump=a.suit!;beginUlti(s);return;}
  if(d.stage==='ultiSurrender'){if(a.type==='stand'){scoreSolo(s,p,-2);finishWithText(s,'降参','Surrender',9);}else beginTricksUlti(s);return;}
  if(d.stage==='ultiMarriage'){d.declareChoice[p]=a.type==='meld'?a.value!:0;d.declarations[p]=marriageValue(d.declareChoice[p],s.trump);if(d.declarations[p])post(s,p,jp('マリッジ '+d.declarations[p],'Marriage '+d.declarations[p]));prepareUltiCard(s);return;}
  if(d.stage==='ultiDouble'){if(a.type==='double'){changeUltiDouble(s,a);return;}d.kontraQueue[p]=1;stage(s,'tricks',p);return;}
  if(d.stage==='ultiRedouble'){
    if(a.type==='double'){changeUltiDouble(s,a);return;}
    if(++d.passes>=3){stage(s,'tricks',d.choice);d.actor=d.choice;return;}stage(s,'ultiRedouble',nextSeat(s,p));return;
  }
  playCard(s,a,()=>{
    if(d.tricks===1&&ub(d.bid).open)d.displayed=active(s);
    if(d.tricks===10){settleUlti(s);return;}
    if(d.tricks===1&&d.multipliers.some(m=>m.some(x=>x>1)))beginRedouble(s);
  });
  if(d.stage==='tricks'&&d.tricks===0)prepareUltiCard(s);
}
function cpuUlti(v:ClubView){
  const hand=v.players[v.self].hand,choices=v.actions;
  if(v.phase==='bid'){
    const b=choices.filter(a=>a.type==='bid').map(a=>({a,b:ub(a.value!)}));
    const pick=b.find(({b})=>b.terms.length===1&&b.terms[0].kind==='game');
    return pick?.a??choices.find(a=>a.type==='pass')??b[0]?.a??choices[0];
  }
  if(choices[0]?.type==='discard')return weakest(choices,'ulti',bestSuit(hand,'ulti'));
  if(choices.some(a=>a.type==='trump'))return choices.find(a=>a.suit===bestSuit(hand,'ulti'))??choices[0];
  if(choices.some(a=>a.type==='meld'))return choices.filter(a=>a.type==='meld').sort((a,b)=>marriageValue(b.value!,v.trump)-marriageValue(a.value!,v.trump))[0];
  if(choices.some(a=>a.type==='continue'))return choices.find(a=>a.type==='continue');
  return cpuTrick(v);
}
function weakest(choices:Action[],game:string,trump:number){return choices.reduce((best,a)=>(
  (a.cards?.[0]!==undefined?(effective(game,a.cards[0],trump)===trump&&trump>=0?100:0)+playedStrength(game,a.cards[0],trump):Infinity)<
  (best.cards?.[0]!==undefined?(effective(game,best.cards[0],trump)===trump&&trump>=0?100:0)+playedStrength(game,best.cards[0],trump):Infinity)?a:best),choices[0]);}
function cpuTrick(v:ClubView){
  const choices=v.actions.filter(a=>a.type==='play');if(!choices.length)return v.actions[0];
  const game=v.game,d=v.extra.claimant,seat=choices[0].target??v.self,lose=(game==='solow'||game==='hombre'||game==='500'||game==='skat2'||game==='ulti')&&v.extra.obligation===0;
  const pair=game==='bridge'||game==='500'||game==='coinche',wantLow=lose;
  const lead=v.activeSuit>=0?v.activeSuit:v.trick.length?suit(v.trick[0].card):-1;
  const weight=(c:number)=>compareTable(game,v.trump,-1,lead,c);
  if(!v.trick.length)return choices.reduce((best,a)=>wantLow?weight(a.cards![0])<weight(best.cards![0])?a:best:weight(a.cards![0])>weight(best.cards![0])?a:best);
  const best=v.trick.reduce((x,y)=>weight(y.card)>weight(x.card)?y:x),wins=choices.filter(a=>weight(a.cards![0])>weight(best.card)),losses=choices.filter(a=>weight(a.cards![0])<=weight(best.card));
  const partnerWinning=pair?best.player%2===seat%2:d>=0&&d!==seat&&best.player!==d;
  if(wantLow||partnerWinning||!wins.length)return weakest(losses.length?losses:choices,game,v.trump);
  return weakest(wins,game,v.trump);
}
function labelFor(s:ClubState,a:Action,bids:readonly Bid[]):Label{
  const d=g(s);
  if(s.game==='bridge'&&a.type==='challenge')return jp('リダブル','Redouble');
  if(s.game==='hombre'&&a.type==='accept')return jp('セルフ（同じ競り値）','Self (hold bid)');
  if(s.game==='hombre'&&d.stage==='hombreAbandon'&&a.type==='stand')return jp('ベートで降りる','Concede for bête');
  if(s.game==='hombre'&&d.stage==='hombreStop')return a.type==='stand'?jp('成功を確定','Take the win'):jp('トゥ（9トリックに挑戦）','Tout (try all nine)');
  if(s.game==='solow'&&a.type==='accept')return jp('コップ（提案を受ける）','Cop (accept proposal)');
  if(s.game==='coinche'&&a.type==='double')return jp('クワンシュ','Coinche');
  if(s.game==='coinche'&&a.type==='challenge')return jp('シュルクワンシュ','Surcoinche');
  if(s.game==='skat2'&&d.stage==='skatOffer'&&a.type==='bid'||s.game==='skat2'&&d.stage==='skatLast'&&a.type==='bid')return jp(String(a.value),String(a.value));
  if(s.game==='skat2'&&d.stage==='skatHold'&&a.type==='accept')return jp('受ける '+d.asked,'Hold '+d.asked);
  if(s.game==='skat2'&&d.stage==='skatDeclare'&&a.type==='bid'){const b=sk(a.value!);return d.hand?jp(b.name[0]+' ハンド',b.name[1]+' Hand'):b.name;}
  if(s.game==='500'&&d.stage==='nominate'&&a.type==='pass')return jp('JOKERのスート指定なし','Leave joker unassigned');
  if(s.game==='ulti'&&a.type==='meld')return jp('マリッジ '+marriageValue(a.value!,s.trump)+' ('+[0,1,2,3].filter(st=>(a.value!&(1<<st))!==0).map(st=>symbols[st]).join(' ')+')','Marriage '+marriageValue(a.value!,s.trump)+' ('+[0,1,2,3].filter(st=>(a.value!&(1<<st))!==0).map(st=>symbols[st]).join(' ')+')');
  if(s.game==='ulti'&&a.type==='double'){const term=ub(d.bid).terms[a.value!],m=d.multipliers[a.value!][a.target!]*2,who=s.trump<0?' · '+s.players[a.target!].name:'';return jp(term.label[0]+' ×'+m+who,term.label[1]+' ×'+m+who);}
  if(s.game==='ulti'&&a.type==='stand'&&d.stage==='ultiSurrender')return jp('降参（-2）','Concede (-2)');
  return actionName(s,a,bids);
}

/** Only accepted, publicly shown contract actions, using the real auction value,
 * never the extension's internal action ID or hidden talon/discard selections. */
function contractDeclaration(s:ClubState,a:Action){
 const d=g(s),st=d.stage,i=s.turn,v=a.value;
 const type=a.type;
 const trump=(n:number):DeclarationLine[]=>n===-1?['cc-no-trump']:spokenSuit(n);
 const termKind=(kind:Component):DeclarationLine=>({
  game:'cc-parti',forty:'cc-forty-hundred',twenty:'cc-twenty-hundred',ulti:'cc-ulti',sweep:'cc-durchmars',betli:'cc-betli'
 } as const)[kind];
 let lines:DeclarationLine[]=[];
 let actor=i;
 switch(s.game){
 case '500':
  if(st==='auction'&&type==='bid'&&v!==undefined){
   const b=bid500(v);
   lines=b.id===25?['misere']:b.id===26?['cc-open-misere']:[...spokenNumber(b.goal),...trump(b.trump)];
  }else if(st==='nominate') lines=type==='trump'?spokenSuit(a.suit):type==='pass'?['no-suit']:[];
  break;
 case 'bridge':
  if(st==='auction'&&type==='bid'&&v!==undefined){
   const b=bridgeBid(v),level=b.goal-6;
   lines=[...spokenNumber(level),...trump(b.trump),...(level===6?['cc-small-slam' as const]:level===7?['cc-grand-slam' as const]:[])];
  }else if(st==='auction'&&type==='double')lines=['double'];
  else if(st==='auction'&&type==='challenge')lines=['cc-redouble'];
  break;
 case 'hombre':
  if((st==='auction'||st==='hombreChoose')&&type==='bid'&&v!==undefined){
   const calls:DeclarationLine[][]=[['cc-game'],['spade','cc-game'],['cc-tourne'],['cc-nolo'],['cc-grand-tourne'],['cc-solo'],['spade','cc-solo'],['cc-pure-nolo'],['cc-open-nolo']];
   lines=calls[hb(v).id]??[];
  }else if(st==='auction'&&type==='accept')lines=['cc-self'];
  else if(st==='nominate'&&type==='trump')lines=spokenSuit(a.suit);
  else if(st==='hombreAbandon'&&type==='stand')lines=['cc-bete'];
  else if(st==='hombreStop'&&type==='continue')lines=['cc-tout'];
  break;
 case 'solow':
  if((st==='auction'||st==='soloRaise')&&type==='bid'&&v!==undefined){
   const calls:DeclarationLine[]=['cc-prop','cc-solo','misere','cc-abundance','cc-abundance-trump','cc-open-misere','cc-abundance-declared'];
   lines=[calls[sb(v).id]];
  }else if((st==='auction'||st==='soloAccept')&&type==='accept')lines=['cc-cop'];
  else if(st==='nominate'&&type==='trump')lines=spokenSuit(a.suit);
  break;
 case 'skat2':
  if((st==='skatOffer'||st==='skatLast')&&type==='bid')lines=spokenNumber(v);
  else if(st==='skatHold'&&type==='accept')lines=['cc-hold',...spokenNumber(d.asked)];
  else if(st==='skatChoose'&&type==='stand')lines=['cc-hand'];
  else if(st==='skatDeclare'&&type==='bid'&&v!==undefined){
   const b=sk(v);
   lines=b.id>=20?['cc-null',...(b.open?['cc-open' as const]:[])]:[
    ...(b.trump===4?['cc-grand' as const]:spokenSuit(b.trump)),
    ...([[],['cc-schneider'],['cc-schwarz'],['cc-open']] as DeclarationLine[][])[b.id%4],
   ];
   if(d.hand)lines.push('cc-hand');
  }
  break;
 case 'ulti':
  if((st==='auction'||st==='ultiDeclare')&&type==='bid'&&v!==undefined){
   const b=ub(v),prefix:DeclarationLine[]=b.trump===-2?['cc-minor']:b.name[0].startsWith('ハート ')?['heart']:b.trump===-1?['cc-no-trump']:[];
   const parts=b.terms.filter(x=>b.terms.length===1||x.kind!=='game');
   lines=[...prefix,...(b.open?['cc-open' as const]:[]),...parts.map(t=>termKind(t.kind))];
  }else if(st==='nominate'&&type==='trump')lines=spokenSuit(a.suit);
  else if(st==='ultiSurrender'&&type==='stand')lines=['cc-concede'];
  else if(st==='ultiMarriage'&&type==='meld'&&v!==undefined)lines=['marriage',...spokenNumber(marriageValue(v,s.trump))];
  else if((st==='ultiDouble'||st==='ultiRedouble')&&type==='double'&&v!==undefined&&a.target!==undefined){
   const term=ub(d.bid).terms[v],m=d.multipliers[v][a.target]*2;
   lines=[st==='ultiDouble'?'cc-kontra':'cc-rekontra',termKind(term.kind),...spokenNumber(m)];
  }
  break;
 case 'coinche':
  if(st==='auction'&&type==='bid'&&v!==undefined){const b=cb(v);lines=[...(b.goal===250?['cc-capot' as const]:spokenNumber(b.goal)),...spokenSuit(b.trump)];}
  else if(st==='auction'&&type==='double')lines=['cc-coinche'];
  else if(st==='coincheRaise'&&type==='challenge')lines=['cc-surcoinche'];
  else if(st==='tricks'&&type==='play'&&a.cards?.length){
   actor=d.actor;const c=a.cards[0],hand=d.originalHands[actor];
   if(actor%2===d.bidder%2&&hand?.includes(card(s.trump,12))&&hand.includes(card(s.trump,13))&&suit(c)===s.trump&&[12,13].includes(r(c)))
    lines=[d.declarations[actor]===0?'cc-belote':'cc-rebelote'];
  }
  break;
 }
 declare(s,actor,...lines);
}

function contractRule(startFn:(s:ClubState)=>void,actions:(s:ClubState)=>Action[],apply:(s:ClubState,a:Action)=>void,cpu:(v:ClubView)=>Action|undefined,bids:readonly Bid[],counterClockwise=false):RuleExtension{
  return {start:startFn,actions,apply(s,a){contractDeclaration(s,a);apply(s,a);},cpu,recommendedView:(s,index)=>{
    const v=view(s,index,bids,actions,(s,a)=>labelFor(s,a,bids)),d=g(s);
    const h=s.players[index]?.hand??[];
    v.handStrength=h.map(c=>({card:c,strength:(effective(s.game,c,s.trump,d.namedJoker)===s.trump?1000:100*effective(s.game,c,s.trump,d.namedJoker))+playedStrength(s.game,c,s.trump,d.namedJoker)}));
    return v;
  },...counterClockwise?{nextDealer:(s:ClubState)=>(s.dealer+s.players.length-1)%s.players.length}:{}};
}
export const recommendedContractRules:Partial<Record<GameId,RuleExtension>>={
  '500':contractRule(start500,actions500,apply500,cpu500,bids500),
  bridge:contractRule(startBridge,actionsBridge,applyBridge,cpuBridge,bridgeBids),
  hombre:contractRule(startHombre,actionsHombre,applyHombre,cpuHombre,hombreBids,true),
  solow:contractRule(startSolo,actionsSolo,applySolo,cpuSolo,soloBids),
  skat2:contractRule(startSkat,actionsSkat,applySkat,cpuSkat,skatContracts),
  ulti:contractRule(startUlti,actionsUlti,applyUlti,cpuUlti,ultiBids,true),
  coinche:contractRule(startCoinche,actionsCoinche,applyCoinche,cpuCoinche,coincheBids,true),
};
export const recommendedContractDefinitions:ClubGameDefinition[]=[
 {id:'500',players:[4],defaultPlayers:4,family:'TRICK',rule:'オーストラリアの4人ペア戦。43枚の10枚配札、残り3枚は競り勝者が秘密に交換。切札ではジョーカー、同スートJ、同色Jが最上位。6〜10トリック／切札なし／ミゼール／オープン・ミゼール。競り契約成功で500点以上、または相手が−500点以下で勝利。',englishRule:'Australian four-seat 500, opposite partners: 43 cards, ten each, a three-card kitty. Joker, right and left bower rank highest in trump. Bid six through ten, no-trump, misère or open misère. Exchange the kitty privately. Win at 500 by making a contract, or when opponents fall to −500.'},
 {id:'bridge',players:[4],defaultPlayers:4,family:'TRICK',rule:'4人のコントラクト・ブリッジ。向かい同士で1〜7レベルの競り、ダブル／リダブル。最初のリード後にダミーを公開し宣言者が操作。13トリック、脆弱性・ゲーム・スラム・過不足トリックのデュプリケート式得点。8配札の合計点。',englishRule:'Four-seat contract bridge. Opposite partnerships auction levels 1–7, including doubles and redoubles. After the opening lead, dummy is face up and declarer plays that hand. Thirteen tricks; duplicate board scoring with vulnerability, game, slam, overtricks and undertricks; eight-board total.'},
 {id:'hombre',players:[3,4],defaultPlayers:3,family:'TRICK',rule:'デンマーク式ラスレ・オンブル。40枚、3人が9枚ずつ、4人卓は親の向かいが休席。ゲーム／トゥルネ／ソロ／ノロなどの競りと秘密のタロン交換。黒のAとマニーユ、赤黒で異なる数札順。契約成功・ベート・コディーユ、全9トリックのトゥ。親2巡の点数卓。',englishRule:'Danish Rasle L’Hombre. Forty cards, three active nine-card hands; at four seats the one opposite dealer sits out. Game, tourné, solo, nolo and related bids; private talon exchanges. Permanent black aces, manille, different red/black rank orders. Win, bête, kodille and nine-trick tout; two dealer circuits.'},
 {id:'solow',players:[4],defaultPlayers:4,family:'TRICK',rule:'英国式ソロ・ホイスト。13枚配札、親の最後のカードが切札候補。プロップ／コップの2人8トリック契約、ソロ、ミゼール、アバンダンス、公開ミゼールなどを競る。契約で一時的なパートナーか単独宣言者を決め、仮想点で8配札。',englishRule:'British Solo Whist. Thirteen each; the dealer’s final card sets initial trump. Auction proposal/acceptance for an eight-trick partnership, solo, misère, abundance or exposed misère. Temporary partnership or solo declarer according to the contract; eight deals scored in abstract points.'},
 {id:'skat2',players:[3,4],defaultPlayers:3,family:'TRICK',rule:'スカート。32枚、3人が10枚ずつ（4人卓は親休席）。2者ずつの数値競り、スカート2枚交換かハンド。切札J、グラン、ヌル、シュナイダー／シュヴァルツ／公開契約。61点とマタドールの倍率、過大入札を計算。親3巡の得点卓。',englishRule:'Skat, three active ten-card hands from 32, with dealer sitting out at four seats. Two sequential bidding duels; pick up the two-card skat or play hand. Jack trumps, Grand, Null, Schneider/Schwarz/open hand contracts. Calculate 61 card-point threshold, matadors, multipliers and overbid losses. Three dealer circuits.'},
 {id:'ulti',players:[3],defaultPlayers:3,family:'TRICK',rule:'ハンガリー式ラブロー・ウルティ。32枚、先手12枚から秘密のタロン2枚を作り競り。以降はタロン交換または直接競り。基本／40–100／20–100／最後の切札7／全取り／0取りの契約、マリッジ、成分別コントラと再倍。各成分を独立採点し9配札。',englishRule:'Hungarian robber Ulti. Thirty-two cards; forehand starts with twelve and makes a secret two-card talon. Bid after talon exchange or directly. Parti, 40–100, 20–100, last-trump-seven, all-trick and zero-trick contracts; marriages and component-specific doubles. Score each component independently over nine deals.'},
 {id:'coinche',players:[4],defaultPlayers:4,family:'TRICK',rule:'4人のブロット・クワンシュ。32枚、相対席ペア。80〜160点・カポの競り、手番でクワンシュ／シュルクワンシュ。切札J・9、フォロー・トランプの昇り義務、最後10点、宣言側のK/Qブロット20点。通常4スート・ブロットのみ採用する卓で2000点先取。',englishRule:'Four-seat French Coinche with opposite partners, 32 cards. Bid 80–160 or capot; in-turn coinche and surcoinche. Trump jack/nine, follow-suit and overtrumping, ten for last trick, declarer-side king/queen belote. Ordinary four-suit, belote-only scoring; first to 2000.'},
];
