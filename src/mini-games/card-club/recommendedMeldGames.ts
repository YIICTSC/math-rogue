import {declare,type DeclarationLine} from '../shared/tableDeclarations';
// Original implementations of factual game rules. References (not source code or text):
// https://www.pagat.com/notrump/piquet.html
// https://www.pagat.com/rummy/kaluki2.html
// https://www.pagat.com/rummy/500rum.html
// https://www.pagat.com/rummy/canasta.html
// https://www.pagat.com/fishing/cuarenta.html
// All points are fictional scoreboard points; no wagers or payouts.
import {cardLabel, combinations, high, isJoker, multiPack, pack, rank, shuffled, sorted, suit} from './cards';
import type {ClubGameDefinition,GameId} from './catalog';
import type {Action,ClubState,ClubView} from './model';
import {actionKey} from './model';
import type {RuleExtension} from './extensionModel';
import type {RecommendedView} from './recommendedModel';
import {addTeam,dealCards,finish,nextSeat,record,removeCards,roundOver} from './ruleHelpers';

const lang=(ja:string,en:string):readonly [string,string]=>[ja,en];
const row=(ja:string,en:string,cards:number[],selectable=false)=>({label:lang(ja,en),cards:[...cards],selectable});
const note=(ja:string,en:string,value:string|number)=>({label:lang(ja,en),value:String(value)});
const labeled=(a:Action,ja:string,en:string)=>({key:actionKey(a),label:lang(ja,en)});
const unique=(a:number[])=>new Set(a).size===a.length;
const sum=(a:number[],f:(c:number)=>number)=>a.reduce((n,c)=>n+f(c),0);
const team=(s:{players:unknown[]},i:number)=>s.players.length===4?i%2:i;
const red=(c:number)=>!isJoker(c)&&(suit(c)===1||suit(c)===2);
const winners=(s:ClubState)=>s.players.flatMap((p,i)=>p.score===Math.max(...s.players.map(q=>q.score))?[i]:[]);
const intIds=(v:unknown):v is number[]=>Array.isArray(v)&&v.every(c=>Number.isInteger(c)&&c>=0&&c<=107)&&unique(v);
const own=(s:ClubState,a:Action)=>intIds(a.cards)&&a.cards.every(c=>s.players[s.turn].hand.includes(c));
const allowedKeys=(a:Action,keys:string[])=>Object.keys(a).every(k=>keys.includes(k));
const sameCards=(a:number[],b:number[])=>a.length===b.length&&a.every(c=>b.includes(c));
const fresh=(s:ClubState,n=1,j=0)=>shuffled(n===1&&j===0?pack():multiPack(n,j),s.seed+s.round*1009);
const turn=(s:ClubState,i:number)=>{s.turn=i;s.phase='play';};
const drawOne=(s:ClubState,i:number)=>{const c=s.stock.pop();if(c===undefined)return false;s.players[i].hand.push(c);s.players[i].hand=sorted(s.players[i].hand);return true;};
const setDiscard=(s:ClubState)=>{s.extra.indicator=s.discard.at(-1)??-1;};
const priv=<T>(s:ClubState)=>s.extra.recommended as unknown as T;
const persist=<T>(s:ClubState)=>s.recommendedMatch as unknown as T;
const setPriv=(s:ClubState,value:object)=>{s.extra.recommended=value as Record<string,unknown>;};
const setMatch=(s:ClubState,value:object)=>{s.recommendedMatch=value as Record<string,unknown>;};

export const recommendedMeldDefinitions:ClubGameDefinition[]=[
 {id:'piquet',players:[2],defaultPlayers:2,family:'TRICK',rule:'32枚・12枚ずつ。非親は1〜5枚、親は残りの山札から1枚以上交換。白札、最長スート、連番、10以上の3・4枚組を宣言し比較。切札なしで同スートをフォローし、宣言点・トリック・ピケ等を加算。6配札（同点は2追加）で高得点が勝ち。',englishRule:'Two players, 32 cards, 12 each. Elder exchanges 1–5, dealer 1 or more from the remaining talon. Declare void of court cards, longest suit, sequences and high-rank sets; compare each category. No trump, follow suit. Six deals, two more on a tie; highest total wins.'},
 {id:'jamaicankaluki',players:[3,4,5,6],defaultPlayers:4,family:'MELD',rule:'108枚、9配札で3枚組・4枚連番の指定契約に挑戦。組は異なる数字、連番は異なるスート。ジョーカーは連続不可。未公開の初回組は確定前に組み立て、宣言後は付け足し可。捨札の呼び取りは契約前3回まで。残り札の罰点が最少の人が勝つ（初回公開と同時に上がると他者の罰点2倍）。',englishRule:'Nine contracts with 108 cards, distinct-rank sets and distinct-suit runs. Assemble the required groups before opening, then extend melds. Jokers may not be consecutive in a run. Up to three discard calls before opening. Lowest leftover penalties after nine deals wins; opening and going out in one turn doubles opponents’ penalties.'},
 {id:'500rummy',players:[2,3,4,5,6,7,8],defaultPlayers:4,family:'MELD',rule:'2人は13枚、3人以上は7枚。5人以上は2組。捨札の奥を取る場合、そのカードと上の全札を取得し、最深札を必ず役に使う。同ランクの異スート組と同スート連番、ジョーカー、付け足し。出した本人の得点から手札点を引く。500点以上で単独首位が勝ち。本卓は手番外のラミー宣言なし。',englishRule:'Thirteen cards for two players, seven otherwise. Two packs for five or more. Taking a buried discard requires taking all cards above it and immediately using the deepest card. Make distinct-suit rank groups or same-suit runs, using jokers and extensions. Score your own melded cards minus remaining hand; unique highest at 500 wins. No out-of-turn Rummy call at this table.'},
 {id:'canasta',players:[2,4],defaultPlayers:4,family:'MELD',rule:'クラシック卓。108枚、4人は対面のチームで11枚、2人は15枚。2とジョーカーがワイルド、赤3はボーナス、黒3は捨札止め。初回15/50/90/120点の条件、凍結捨札の自然札ペア、7枚組カナスタ。4人は1組、2人は2組完成してから上がれる。5000点先取。任意の相棒への許可質問は省略。',englishRule:'Classic Canasta: 108 cards, four players in opposite partnerships deal eleven, two players deal fifteen. Twos and jokers wild; red threes bonus, black threes block discards. Initial meld thresholds 15/50/90/120, frozen pile requires natural pair, seven-card melds make canastas. One canasta required to go out in four-player play, two in two-player play. First to 5000; optional partner permission omitted.'},
 {id:'cuarenta',players:[2,4],defaultPlayers:4,family:'CAPTURE',rule:'エクアドルの40枚卓。5枚ずつ配り、同数字か1〜7の合計で取り、続く連番も取る。直前の同数字取り（カイダ）2点、全取り（リンピア）2点、三枚組宣言4点、四枚組で即勝利。30点以降の組ボーナス制限、38点でリンピア不可。40点先取。',englishRule:'Ecuadorian forty-card game, five-card batches. Capture by match or sum of number cards, then a consecutive ascending chain. Immediate matching fall and clean table earn two each. Three-of-kind declaration earns four, four-of-kind wins immediately. Ronda bonuses stop at 30; no clean bonus at 38. First to 40 wins.'}
];

// ---- Piquet: exchanges, declarations and no-trump trick play ----
type PDecl={primary:number;secondary:number;points:number;cards:number[]};
type Piquet={elder:number;stage:string;draft:number[];taken:number[][];exchange:number[];white:boolean[];category:number;decl:(PDecl|null)[][];totals:number[];repique:boolean[];pique:boolean;revealed:{owner:number;cards:number[];category:number}[];};
function pDeclare(hand:number[],cat:number):PDecl|null{
 const bySuit=Array.from({length:4},(_,st)=>hand.filter(c=>suit(c)===st).sort((a,b)=>high(a)-high(b)));
 if(cat===0){
  const points=bySuit.map(cards=>({primary:cards.length,secondary:sum(cards,c=>rank(c)===1?11:Math.min(rank(c),10)),points:cards.length,cards})).sort((a,b)=>b.primary-a.primary||b.secondary-a.secondary);
  return points[0]?.primary?points[0]:null;
 }
 if(cat===1){
  const runs:number[][]=[];
  for(const cards of bySuit){let run:number[]=[];for(const c of cards){if(run.length&&high(c)!==high(run.at(-1)!)+1){if(run.length>=3)runs.push(run);run=[];}run.push(c);}if(run.length>=3)runs.push(run);}
  runs.sort((a,b)=>b.length-a.length||high(b.at(-1)!)-high(a.at(-1)!));
  return runs.length?{primary:runs[0].length,secondary:high(runs[0].at(-1)!),points:sum(runs.map(r=>r.length),n=>n>=5?n+10:n),cards:runs.flat()}:null;
 }
 const groups=[10,11,12,13,14].map(r=>hand.filter(c=>high(c)===r)).filter(g=>g.length>=3).sort((a,b)=>b.length-a.length||high(b[0])-high(a[0]));
 return groups.length?{primary:groups[0].length,secondary:high(groups[0][0]),points:sum(groups.map(x=>x.length),n=>n===4?14:3),cards:groups.flat()}:null;
}
const pCompare=(a:PDecl|null,b:PDecl|null)=>!a?b?-1:0:!b?1:a.primary-b.primary||a.secondary-b.secondary;
function pStart(s:ClubState){
 s.stock=fresh(s).filter(c=>rank(c)===1||rank(c)>=7);dealCards(s,12);const elder=nextSeat(s,s.dealer);setPriv(s,{elder,stage:'white',draft:[],taken:[[],[]],exchange:[0,0],white:[false,false],category:0,decl:[[],[]],totals:[0,0],repique:[false,false],pique:false,revealed:[]} satisfies Piquet);
 s.extra.step='white';turn(s,elder);
}
function pLimit(s:ClubState,p:Piquet){return s.turn===p.elder?Math.min(5,s.stock.length):s.stock.length;}
function pActions(s:ClubState):Action[]{
 const p=priv<Piquet>(s),h=s.players[s.turn].hand;
 if(p.stage==='white')return [...h.every(c=>![11,12,13].includes(rank(c)))?[{type:'reveal' as const}]:[],{type:'pass'}];
 if(p.stage==='exchange'){
  const max=pLimit(s,p);return [...h.filter(c=>p.draft.includes(c)||p.draft.length<max).map(c=>({type:'exchange' as const,cards:[c]})),...p.draft.length?[{type:'continue' as const}]:[]];
 }
 if(p.stage==='declare')return [...pDeclare(h,p.category)?[{type:'bid' as const,value:1}]:[],{type:'pass'}];
 return (s.trick.length&&h.some(c=>suit(c)===suit(s.trick[0].card))?h.filter(c=>suit(c)===suit(s.trick[0].card)):h).map(c=>({type:'play',cards:[c]}));
}
function pScore(s:ClubState,p:Piquet,i:number,n:number){
 if(!n)return;p.totals[i]+=n;s.extra.points[i]=p.totals[i];
 if(p.stage==='declare'&&p.totals[i]>=30&&!p.totals[1-i]&&!p.repique[i]){p.totals[i]+=60;p.repique[i]=true;record(s,'repique',i,60);declare(s,i,'cc-repique');}
 if(p.stage==='trick'&&i===p.elder&&p.totals[i]>=30&&!p.totals[1-i]&&!p.repique[i]&&!p.pique){p.totals[i]+=30;p.pique=true;record(s,'pique',i,30);declare(s,i,'cc-pique');}
 s.extra.points[i]=p.totals[i];
}
function pApply(s:ClubState,a:Action){
 const p=priv<Piquet>(s),i=s.turn,h=s.players[i].hand;
 if(p.stage==='white'){
  if(a.type==='reveal'){p.white[i]=true;p.totals[i]+=10;p.revealed.push({owner:i,cards:[...h],category:-1});record(s,'carteBlanche',i,10);declare(s,i,'cc-carte-blanche');}
  if(i===p.elder)turn(s,s.dealer);else {p.stage='exchange';s.extra.step='exchange';turn(s,p.elder);}return;
 }
 if(p.stage==='exchange'){
  if(a.type==='exchange'){const c=a.cards![0];p.draft=p.draft.includes(c)?p.draft.filter(x=>x!==c):[...p.draft,c];return;}
  const cards=p.draft;p.taken[i]=[...cards];p.exchange[i]=cards.length;removeCards(s,i,cards);s.discard.push(...cards);for(let n=0;n<cards.length;n++)drawOne(s,i);p.draft=[];
  record(s,'exchange',i,cards.length);if(i===p.elder)turn(s,s.dealer);else{p.stage='declare';s.extra.step='declare';turn(s,p.elder);}return;
 }
 if(p.stage==='declare'){
  p.decl[i][p.category]=a.type==='bid'?pDeclare(h,p.category):null;
  if(i===p.elder){turn(s,s.dealer);return;}
  const [x,y]=p.decl.map(ds=>ds[p.category]);const cmp=pCompare(x,y);
  if(cmp!==0){const win=cmp>0?0:1,d=cmp>0?x:y;if(d){declare(s,win,(['cc-point','cc-sequence','cc-set'] as const)[p.category]);pScore(s,p,win,d.points);p.revealed.push({owner:win,cards:[...d.cards],category:p.category});record(s,'declaration',win,d.points);}}
  if(++p.category>=3){p.stage='trick';s.extra.step='trick';turn(s,p.elder);}else turn(s,p.elder);return;
 }
 const c=a.cards![0];removeCards(s,i,[c]);s.trick.push({player:i,card:c});
 if(s.trick.length===1){pScore(s,p,i,1);turn(s,1-i);return;}
 const first=s.trick[0],second=s.trick[1],win=suit(first.card)===suit(second.card)&&high(second.card)>high(first.card)?second.player:first.player;
 if(win===second.player)pScore(s,p,win,1);s.players[win].tricks++;s.players[win].taken.push(...s.trick.map(t=>t.card));s.lastTrick=[...s.trick];s.trick=[];
 if(!s.players.some(x=>x.hand.length)){
  // End-of-deal bonuses cannot trigger pique.
  p.totals[win]++;for(let j=0;j<2;j++){const t=s.players[j].tricks;if(t>6)p.totals[j]+=t===12?40:10;if(t===12)declare(s,j,'cc-capot');s.players[j].score+=p.totals[j];s.extra.points[j]=p.totals[j];}
  const equal=s.players[0].score===s.players[1].score;
  if(s.round>=7||s.round>=5&&!equal){const best=winners(s);const low=Math.min(...s.players.map(x=>x.score)),highScore=Math.max(...s.players.map(x=>x.score));setMatch(s,{rubicon:equal?0:low<100?low+highScore+100:highScore-low+100});finish(s,best);}else roundOver(s);return;
 }
 turn(s,win);
}
function pView(s:ClubState,index:number):RecommendedView{
 const p=priv<Piquet>(s),names=[lang('ポイント','Point'),lang('連番','Sequence'),lang('同ランク','Set')];
 return {phase:p.stage==='white'?lang('白札の宣言','Carte blanche'):p.stage==='exchange'?lang('交換する札を選択','Choose cards to exchange'):p.stage==='declare'?names[p.category]||lang('宣言','Declare'):lang('トリック','Tricks'),multiSelect:true,
 rows:[...p.revealed.map(x=>row(x.category===-1?'白札':'宣言済み','#'+(x.owner+1)+' declaration',x.cards)),...(index===s.turn&&p.stage==='exchange'?[row('交換予定','Exchange selection',p.draft,true)]:[]),...(index>=0&&p.taken[index]?.length?[row('自分の交換捨札','Your private discards',p.taken[index])]:[])],
 notes:[note('配札','Deal',Math.min(s.round+1,8)),note('交換枚数','Exchange counts',p.exchange.join(' / ')),note('配札点','Hand points',p.totals.join(' / ')),...(s.phase==='result'?[note('ルビコン点 (仮想)','Rubicon score (virtual)',persist<{rubicon:number}>(s)?.rubicon??0)]:[])],
 actionLabels:index===s.turn&&s.phase==='play'?(p.stage==='exchange'?pActions(s).map(a=>a.type==='continue'?labeled(a,'交換を確定','Confirm exchange'):labeled(a,'選択 / 解除 '+cardLabel(a.cards![0]),'Select / remove '+cardLabel(a.cards![0]))):p.stage==='declare'?pActions(s).map(a=>a.type==='bid'?labeled(a,'最良の役を宣言','Declare best combination'):labeled(a,'宣言しない','Pass declaration')):undefined):undefined};
}
function pCPU(v:ClubView){const a=v.actions,h=v.players[v.self].hand,step=v.extra.step;if(step==='white')return a.find(x=>x.type==='reveal')||a[0];if(step==='declare')return a.find(x=>x.type==='bid')||a[0];
 if(step==='exchange'){
  const selected=v.extra.recommendedView?.rows?.find(r=>r.label[1]==='Exchange selection')?.cards??[], candidates=a.filter(x=>x.type==='exchange'&&!selected.includes(x.cards![0]));
  const worth=(c:number)=>high(c)+h.filter(d=>d!==c&&suit(d)===suit(c)).length*4+h.filter(d=>d!==c&&rank(d)===rank(c)).length*6;
  const c=candidates.sort((x,y)=>worth(x.cards![0])-worth(y.cards![0]))[0];return c||a.find(x=>x.type==='continue')||a[0];
 }
 const choices=a.filter(x=>x.type==='play');if(!choices.length)return a[0];if(suit(v.trick[0]?.card??-1)>=0&&v.trick.length){const beat=choices.filter(x=>suit(x.cards![0])===suit(v.trick[0].card)&&high(x.cards![0])>high(v.trick[0].card)).sort((x,y)=>high(x.cards![0])-high(y.cards![0]));if(beat.length)return beat[0];return choices.sort((x,y)=>high(x.cards![0])-high(y.cards![0]))[0];}return choices.sort((x,y)=>high(y.cards![0])-high(x.cards![0]))[0];}
const piquet:RuleExtension={start:pStart,actions:pActions,apply:pApply,cpu:pCPU,recommendedView:pView};

// ---- Cuarenta: forty-card captures with live score and five-card batches ----
type Cuarenta={stage:string;leader:number;announced:number[];rondas:number[][];rondaFalls:{team:number;rank:number}[];last:number;lastPlayer:number;batch:number;};
const cRank=(c:number)=>rank(c)<=7?rank(c):rank(c)-3;
function cStart(s:ClubState){s.stock=fresh(s).filter(c=>![8,9,10].includes(rank(c)));const leader=nextSeat(s,s.dealer);setPriv(s,{stage:'announce',leader,announced:[],rondas:s.players.map(()=>[]),rondaFalls:[],last:-1,lastPlayer:-1,batch:0} satisfies Cuarenta);cDeal(s);}
function cDeal(s:ClubState){const d=priv<Cuarenta>(s);dealCards(s,5);d.announced=[];d.rondas=s.players.map(()=>[]);d.last=-1;d.lastPlayer=-1;d.stage='announce';d.batch++;s.extra.step='announce';turn(s,d.leader);}
function cCapture(card:number,table:number[]):number[][]{
 const r=cRank(card),matches=table.filter(c=>rank(c)===rank(card)).map(c=>[c]),all=[...matches];
 if(rank(card)<=7){
  function go(at:number,n:number,chosen:number[]){if(n===r){if(chosen.length>=2)all.push(chosen);return;}if(n>r)return;for(let i=at;i<table.length;i++)if(rank(table[i])<=7)go(i+1,n+cRank(table[i]),[...chosen,table[i]]);}go(0,0,[]);
 }
 const full:number[][]=[];
 for(const base of all){let xs=[base];for(let q=r+1;q<=10;q++){const opts=table.filter(c=>cRank(c)===q&&!base.includes(c));if(!opts.length)break;xs=xs.flatMap(a=>opts.filter(c=>!a.includes(c)).map(c=>[...a,c]));}full.push(...xs);}
 return full;
}
const cGroup=(s:ClubState,i:number)=>Array.from({length:13},(_,k)=>s.players[i].hand.filter(c=>rank(c)===k+1)).sort((a,b)=>b.length-a.length)[0];
function cActions(s:ClubState):Action[]{const d=priv<Cuarenta>(s),h=s.players[s.turn].hand;if(d.stage==='announce'){const n=cGroup(s,s.turn).length;return [...n>=3?[{type:'bid' as const,value:n}]:[],{type:'pass'}];}
 return h.flatMap(c=>[{type:'play' as const,cards:[c]},...cCapture(c,s.table).map(t=>({type:'play' as const,cards:[c,...t]}))]);}
function cPoints(s:ClubState,i:number,n:number){if(n<=0)return false;addTeam(s,team(s,i),n);if(s.players[i].score>=40){finish(s,s.players.flatMap((_,j)=>team(s,j)===team(s,i)?[j]:[]));return true;}return false;}
function cApply(s:ClubState,a:Action){
 const d=priv<Cuarenta>(s),i=s.turn;
 if(d.stage==='announce'){
  if(a.type==='bid'){const group=cGroup(s,i);if(group.length===4){record(s,'four',i,4);declare(s,i,'cc-cuatro');finish(s,s.players.flatMap((_,j)=>team(s,j)===team(s,i)?[j]:[]),'four');return;}
   d.rondas[i]=group;if(s.players[i].score<30){record(s,'ronda',i,4);declare(s,i,'cc-ronda');if(cPoints(s,i,4))return;}}
  d.announced.push(i);if(d.announced.length===s.players.length){d.stage='capture';s.extra.step='capture';turn(s,d.leader);}else turn(s,nextSeat(s));return;
 }
 const [c,...taken]=a.cards!;removeCards(s,i,[c]);const fall=d.last>=0&&taken.includes(d.last)&&rank(d.last)===rank(c)&&team(s,d.lastPlayer)!==team(s,i);
 if(taken.length){
  s.table=s.table.filter(x=>!taken.includes(x));s.players[i].taken.push(c,...taken);
  const clean=!s.table.length&&s.players[i].score<38;
  if(fall){record(s,'caida',i,2);if(d.rondas[d.lastPlayer]?.includes(d.last)&&s.players[i].score<30)d.rondaFalls.push({team:team(s,i),rank:rank(c)});}
  if(clean)record(s,'limpia',i,2);
  const calls:DeclarationLine[]=[];if(fall)calls.push('cc-caida');if(clean)calls.push('cc-limpia');declare(s,i,...calls);
  if(cPoints(s,i,(fall?2:0)+(clean?2:0)))return;
  d.last=-1;d.lastPlayer=-1;
 }else{s.table.push(c);d.last=c;d.lastPlayer=i;}
 if(s.players.some(p=>p.hand.length)){turn(s,nextSeat(s));return;}
 if(s.stock.length){cDeal(s);return;}
 // Ronda-fall bonus is recognised at end of the hand, never reveals a held rank earlier.
 for(const f of d.rondaFalls){const seat=s.players.findIndex((_,j)=>team(s,j)===f.team);if(s.players[seat].score<30){record(s,'rondaFall',seat,10);if(cPoints(s,seat,10))return;}}
 const totals=[0,0];s.players.forEach((p,k)=>{totals[team(s,k)]+=p.taken.length;});let top=totals[0]===totals[1]?team(s,nextSeat(s,s.dealer)):totals[0]>totals[1]?0:1;
 const add=totals[top]>=20?6+2*Math.ceil((totals[top]-20)/2):2;const seat=s.players.findIndex((_,j)=>team(s,j)===top);record(s,'carton',seat,add);if(!cPoints(s,seat,add))roundOver(s);
}
function cView(s:ClubState,index:number):RecommendedView{const d=priv<Cuarenta>(s);return {phase:d.stage==='announce'?lang('ロンダ宣言','Ronda declaration'):lang('場札を取る','Capture cards'),rows:[row('場札','Table',s.table,true)],notes:[note('配札内の組','Batch',d.batch),note('捕獲枚数','Captured',s.players.map(x=>x.taken.length).join(' / ')),note('目標','Goal',40),...(index>=0?[note('自分のロンダ','Your ronda',d.rondas[index]?.length?d.rondas[index].map(cardLabel).join(' '):'—')]:[])],multiSelect:true,actionLabels:index===s.turn&&s.phase==='play'&&d.stage==='announce'?cActions(s).map(a=>a.type==='bid'?labeled(a,a.value===4?'四枚組！':'ロンダ！',a.value===4?'Four of a kind!':'Ronda!'):labeled(a,'パス','Pass')):undefined};}
function cCPU(v:ClubView){return v.actions.find(a=>a.type==='bid')||[...v.actions].sort((a,b)=>(b.cards?.length??0)-(a.cards?.length??0))[0];}
const cuarenta:RuleExtension={start:cStart,actions:cActions,apply:cApply,cpu:cCPU,recommendedView:cView};

// ---- Meld helpers for 500 Rummy and Kalooki (ordered joker positions) ----
type Group={form:'set'|'run';cards:number[];r:number;st:number;start:number};
type MState={meta:Group[];draft:Group[];credits:Record<number,number>;lastDraw:number;required:number;recycled:boolean;caller:number;resume:number;queue:number[];calls:number[];redo:boolean;openedNow:boolean;};
const newM=(n:number):MState=>({meta:[],draft:[],credits:{},lastDraw:-1,required:-1,recycled:false,caller:-1,resume:-1,queue:[],calls:Array(n).fill(0),redo:false,openedNow:false});
const wildcard=isJoker;
function groupAction(g:Group):Action{return {type:'meld',cards:[...g.cards],form:g.form,value:g.form==='set'?g.r:g.start,...g.form==='run'?{suit:g.st}:{}};}
function setValid(cards:number[],r:number,kind:'rum'|'kaluki'){
 if(!intIds(cards)||cards.length<3||r<1||r>13)return false;const natural=cards.filter(c=>!wildcard(c));
 if(!natural.length||natural.some(c=>rank(c)!==r))return false;
 return kind==='kaluki'?natural.length>=2:cards.length<=4&&new Set(natural.map(suit)).size===natural.length;
}
function runValid(cards:number[],st:number,start:number,kind:'rum'|'kaluki'){
 if(!intIds(cards)||cards.length<(kind==='kaluki'?4:3)||st<0||st>3||start<1||start+cards.length-1>14||start===1&&start+cards.length-1===14)return false;
 let naturals=0;for(let k=0;k<cards.length;k++){const c=cards[k],r=start+k===14?1:start+k;if(wildcard(c)){if(kind==='kaluki'&&k&&wildcard(cards[k-1]))return false;}else{if(suit(c)!==st||rank(c)!==r)return false;naturals++;}}
 return naturals>0;
}
function groupFrom(a:Action,hand:number[],kind:'rum'|'kaluki'):Group|null{
 const c=a.cards;if(!intIds(c)||!c.every(x=>hand.includes(x))||a.type!=='meld'||!allowedKeys(a,['type','cards','form','value','suit']))return null;
 if(a.form==='set'){const r=a.value??rank(c.find(x=>!wildcard(x))??-1);return setValid(c,r,kind)?{form:'set',cards:[...c].sort((a,b)=>a-b),r,st:-1,start:-1}:null;}
 if(a.form==='run'){
  // For custom card picking, resolve the requested physical cards to a fixed represented sequence.
  const natural=c.filter(x=>!wildcard(x)),st=a.suit??suit(natural[0]),starts=a.value===undefined?Array.from({length:14-c.length+1},(_,i)=>i+1):[a.value];
  for(const start of starts){if(runValid(c,st,start,kind))return {form:'run',cards:[...c],r:-1,st,start};let hand=[...c],ordered:number[]=[];
   for(let k=0;k<c.length;k++){const r=start+k===14?1:start+k;const ix=hand.findIndex(x=>!wildcard(x)&&rank(x)===r&&suit(x)===st);const j=ix>=0?ix:hand.findIndex(wildcard);if(j<0)break;ordered.push(hand.splice(j,1)[0]);}
   if(!hand.length&&runValid(ordered,st,start,kind))return {form:'run',cards:ordered,r:-1,st,start};
  }
 }
 return null;
}
function groups(hand:number[],kind:'rum'|'kaluki',minimal=false,cap=1000,required=-1):Group[]{
 const out:Group[]=[],joker=hand.filter(wildcard),min=kind==='kaluki'?4:3;
 const seen=new Set<string>();const put=(g:Group)=>{if(required>=0&&!g.cards.includes(required))return;const k=JSON.stringify([g.form,g.r,g.st,g.start,g.cards]);if(!seen.has(k)&&out.length<cap){seen.add(k);out.push(g);}};
 for(let r=1;r<=13;r++){const natural=hand.filter(c=>!wildcard(c)&&rank(c)===r);if(!natural.length)continue;
  const maxLen=kind==='rum'?4:minimal?3:Math.min(12,natural.length+joker.length);
  for(let n=3;n<=maxLen;n++)for(let j=0;j<=Math.min(joker.length,n-(kind==='kaluki'?2:1));j++){
   const k=n-j;if(k>natural.length)continue;
   for(const ns of combinations(natural,k)){if(kind==='rum'&&new Set(ns.map(suit)).size!==k)continue;for(const js of combinations(joker,j)){put({form:'set',r,st:-1,start:-1,cards:[...ns,...js].sort((a,b)=>a-b)});if(out.length>=cap)break;}if(out.length>=cap)break;}
  }
 }
 // Enumerate ordered runs for each fixed suit/start; duplicate physical identities retained.
 for(let st=0;st<4;st++)for(let start=1;start<=14-min+1;start++){
  const max=minimal?min:Math.min(6,14-start+1);
  for(let n=min;n<=max;n++){if(start===1&&start+n-1===14)continue;
   function fill(pos:number,chosen:number[]){if(out.length>=cap)return;if(pos===n){if(runValid(chosen,st,start,kind))put({form:'run',r:-1,st,start,cards:chosen});return;}
    const r=start+pos===14?1:start+pos;
    const candidates=hand.filter(c=>!chosen.includes(c)&&(!wildcard(c)&&suit(c)===st&&rank(c)===r||wildcard(c)&&!(kind==='kaluki'&&pos&&wildcard(chosen[pos-1]))));
    for(const c of candidates)fill(pos+1,[...chosen,c]);
   }fill(0,[]);
  }
 }
 return out;
}
function putGroup(s:ClubState,g:Group,owner=s.turn){const m=priv<MState>(s);m.meta.push({...g,cards:[...g.cards]});s.extra.melds.push({owner,cards:[...g.cards]});}
function updateGroup(s:ClubState,index:number,g:Group){const m=priv<MState>(s);m.meta[index]=g;s.extra.melds[index].cards=[...g.cards];}
function extend(g:Group,c:number,kind:'rum'|'kaluki',side:number):Group|null{
 if(g.form==='set'){const cards=[...g.cards,c];return setValid(cards,g.r,kind)?{...g,cards}:null;}
 const end=g.start+g.cards.length-1;
 if(kind==='kaluki'&&side<0&&end!==14)return null;
 // Ace-low sequence ending at king cannot grow around the corner.
 const start=g.start+(side<0?-1:0),cards=side<0?[c,...g.cards]:[...g.cards,c];
 return runValid(cards,g.st,start,kind)?{...g,start,cards}:null;
}
function jokerShift(g:Group,c:number):Group|null{
 if(g.form!=='run'||wildcard(c)||suit(c)!==g.st)return null;const pos=g.cards.findIndex((x,k)=>wildcard(x)&&rank(c)===(g.start+k===14?1:g.start+k));if(pos<0)return null;
 const w=g.cards[pos],cards=[...g.cards];cards[pos]=c;
 const replaced={...g,cards};return extend(replaced,w,'kaluki',g.start+g.cards.length-1===14?-1:1);
}
function layoffs(hand:number[],meta:Group[],kind:'rum'|'kaluki'):Action[]{return meta.flatMap((g,index)=>hand.flatMap(c=>g.form==='set'?(extend(g,c,kind,1)?[{type:'layoff' as const,cards:[c],index,value:1}]:[]):[...[-1,1].flatMap(value=>extend(g,c,kind,value)?[{type:'layoff' as const,cards:[c],index,value}]:[]),...kind==='kaluki'&&jokerShift(g,c)?[{type:'layoff' as const,cards:[c],index,value:0}]:[]]));}
const rumValue=(c:number)=>wildcard(c)||rank(c)===1?15:Math.min(rank(c),10);
const kalValue=(c:number)=>wildcard(c)?50:rank(c)===1?red(c)?1:15:Math.min(rank(c),10);
function rumCredit(m:MState,g:Group,cards:number[],i:number){
 for(const c of cards)m.credits[c]=i; // card contribution separately tracked from owner of the combination.
}
function rumScore(s:ClubState){const m=priv<MState>(s);const score=s.players.map(p=>-sum(p.hand,rumValue));
 for(const g of m.meta)for(let k=0;k<g.cards.length;k++){const c=g.cards[k],seat=m.credits[c];if(seat!==undefined)score[seat]+=g.form==='run'&&g.start===1&&k===0&&!wildcard(c)&&rank(c)===1?1:rumValue(c);}
 s.players.forEach((p,i)=>{p.score+=score[i];s.extra.points[i]=score[i];});const w=winners(s);if(w.length===1&&s.players[w[0]].score>=500)finish(s,w);else roundOver(s);
}
function rumStart(s:ClubState){s.stock=fresh(s,s.players.length>=5?2:1,2);dealCards(s,s.players.length===2?13:7);s.discard.push(s.stock.pop()!);setDiscard(s);setPriv(s,newM(s.players.length));s.extra.step='draw';turn(s,nextSeat(s,s.dealer));}
function hasRumUse(hand:number[],meta:Group[],c:number){return layoffs([c],meta,'rum').length>0||groups(hand,'rum',true,2000,c).length>0;}
function rumActions(s:ClubState):Action[]{
 const m=priv<MState>(s),h=s.players[s.turn].hand;
 if(s.extra.step==='draw'){
  const top=s.discard.length-1;return [...s.stock.length?[{type:'draw' as const}]:[{type:'pass' as const}],...s.discard.flatMap((c,index)=>index===top||hasRumUse([...h,...s.discard.slice(index)],m.meta,c)?[{type:'draw' as const,target:1,index,cards:[c]}]:[])];
 }
 const required=m.required;const meld=groups(h,'rum',false,1000,required).map(groupAction),lo=layoffs(h,m.meta,'rum').filter(a=>required<0||a.cards!.includes(required));
 return [...meld,...lo,...required<0?h.filter(c=>c!==m.lastDraw).map(c=>({type:'discard' as const,cards:[c]})):[]];
}
function rumValidate(s:ClubState,a:Action){if(s.extra.step!=='meld'||!own(s,a))return false;const m=priv<MState>(s);if(m.required>=0&&!a.cards!.includes(m.required))return false;return !!groupFrom(a,s.players[s.turn].hand,'rum');}
function rumApply(s:ClubState,a:Action){
 const m=priv<MState>(s),i=s.turn,h=s.players[i].hand,e=s.extra;
 if(e.step==='draw'){
  if(a.type==='pass'){rumScore(s);return;}
  m.lastDraw=-1;m.required=-1;
  if(a.target===1){const tail=s.discard.splice(a.index!);h.push(...tail);if(tail.length===1)m.lastDraw=tail[0];else m.required=tail[0];s.players[i].hand=sorted(h);}else drawOne(s,i);
  setDiscard(s);e.step='meld';record(s,'draw',i);return;
 }
 if(a.type==='meld'){const g=groupFrom(a,h,'rum')!;removeCards(s,i,g.cards);putGroup(s,g);rumCredit(m,g,g.cards,i);record(s,'meld',i,g.cards.length);}
 else if(a.type==='layoff'){const c=a.cards![0],g=extend(m.meta[a.index!],c,'rum',a.value!)!;removeCards(s,i,[c]);updateGroup(s,a.index!,g);rumCredit(m,g,[c],i);record(s,'layoff',i,undefined,c);}
 else if(a.type==='discard'){const c=a.cards![0];removeCards(s,i,[c]);s.discard.push(c);setDiscard(s);record(s,'discard',i,undefined,c);}
 if(m.required>=0&&a.cards?.includes(m.required))m.required=-1;
 if(!s.players[i].hand.length){rumScore(s);return;}
 if(a.type==='discard'){e.step='draw';m.lastDraw=-1;turn(s,nextSeat(s));const key=s.turn+':'+s.stock.join(',')+':'+s.discard.join(',')+':'+s.players.map(p=>p.hand.join(',')).join('|')+':'+m.meta.map(g=>g.cards.join(',')).join('|');if(e.seen.includes(key)){rumScore(s);return;}e.seen.push(key);}
}
function meldLabel(a:Action){const cards=(a.cards??[]).map(cardLabel).join(' ');if(a.type==='meld')return labeled(a,(a.form==='run'?'連番 ':'組 ')+cards,(a.form==='run'?'Run ':'Set ')+cards+(a.form==='run'?' from '+a.value:''));if(a.type==='layoff')return labeled(a,'追加 #'+(a.index!+1)+' '+cards,'Add to #'+(a.index!+1)+' '+cards+(a.value===0?' (shift joker)':''));return labeled(a,a.type==='draw'?'捨札を取る '+cards:'捨てる '+cards,a.type==='draw'?'Take '+cards:'Discard '+cards);}
function groupRows(s:ClubState,m:MState){return s.extra.melds.map((g,i)=>row('#'+(i+1)+' '+(m.meta[i]?.form==='run'?'連番':'組'),'#'+(i+1)+' '+(m.meta[i]?.form==='run'?'run '+(m.meta[i]?.start??''):'set '+(m.meta[i]?.r??'')),g.cards));}
function rumView(s:ClubState,index:number):RecommendedView{const m=priv<MState>(s);return {phase:s.extra.step==='draw'?lang('引く・捨札を拾う','Draw or take discards'):lang('メルド・捨てる','Meld or discard'),rows:[row('捨札（右が最新）','Discard pile (latest on right)',s.discard,true),...groupRows(s,m)],notes:[note('目標','Goal',500),...(index===s.turn&&m.required>=0?[note('必ず役に使う札','Must meld first',cardLabel(m.required))]:[])],multiSelect:true,selectionCommands:index===s.turn&&s.phase==='play'&&s.extra.step==='meld'?[{action:{type:'meld',form:'set'},min:3,max:4,label:lang('選択札で組','Meld selected set')},{action:{type:'meld',form:'run'},min:3,max:13,label:lang('選択札で連番','Meld selected run')}]:undefined,actionLabels:index===s.turn&&s.phase==='play'?rumActions(s).filter(a=>a.type==='draw'&&a.target===1||a.type==='meld'||a.type==='layoff').map(a=>a.type==='draw'?labeled(a,'ここから '+(s.discard.length-a.index!)+' 枚を取る '+cardLabel(a.cards![0]),'Take '+(s.discard.length-a.index!)+' cards from '+cardLabel(a.cards![0])):meldLabel(a)):undefined};}
const keepValue=(card:number,h:number[],kind:'rum'|'kaluki'|'canasta')=>card<0?0:wildcard(card)?99:h.filter(c=>c!==card&&!wildcard(c)&&rank(c)===rank(card)).length*7+(kind==='canasta'?0:h.filter(c=>c!==card&&!wildcard(c)&&suit(c)===suit(card)&&Math.abs(rank(c)-rank(card))<=2).length*3);
function rumCPU(v:ClubView){const a=v.actions,h=v.players[v.self].hand;if(v.extra.step==='draw'){
 const discard=a.filter(x=>x.target===1);const good=discard.filter(x=>x.cards?.length&&x.index!==undefined&&x.index<v.discard-1&&keepValue(x.cards[0],h,'rum')>=7).sort((x,y)=>(y.index??0)-(x.index??0));return good[0]||a.find(x=>x.type==='draw'&&x.target===undefined)||a[0];}
 return a.filter(x=>x.type==='meld'||x.type==='layoff').sort((x,y)=>(y.cards?.length??0)-(x.cards?.length??0))[0]||a.filter(x=>x.type==='discard').sort((x,y)=>keepValue(x.cards![0],h,'rum')-keepValue(y.cards![0],h,'rum')||rumValue(y.cards![0])-rumValue(x.cards![0]))[0]||a[0];}
const fiveHundred:RuleExtension={start:rumStart,actions:rumActions,apply:rumApply,validate:rumValidate,cpu:rumCPU,recommendedView:rumView};

// ---- Jamaican nine-contract Kalooki ----
const contracts=[[3,0,9],[2,1,10],[1,2,11],[0,3,12],[4,0,12],[3,1,13],[2,2,14],[1,3,15],[0,4,16]] as const;
type KMatch={contract:number;redo:boolean};
function kMatch(s:ClubState){if(!s.recommendedMatch)setMatch(s,{contract:0,redo:false});return persist<KMatch>(s);}
function kStart(s:ClubState){const match=kMatch(s);match.redo=false;s.stock=fresh(s,2,2);dealCards(s,contracts[match.contract][2]);s.discard.push(s.stock.pop()!);setDiscard(s);setPriv(s,newM(s.players.length));s.extra.step='draw';turn(s,nextSeat(s,s.dealer));}
const kRemaining=(s:ClubState)=>{const m=priv<MState>(s),q=contracts[kMatch(s).contract];return [q[0]-m.draft.filter(g=>g.form==='set').length,q[1]-m.draft.filter(g=>g.form==='run').length] as const;};
const kDifferent=(gs:Group[],g:Group)=>!gs.some(x=>x.form===g.form&&(g.form==='set'?g.r===x.r:g.st===x.st));
function kCanExitJokers(left:number[],meta:Group[]):boolean{
 if(!left.length||left.some(c=>!wildcard(c)))return true;
 const c=left[0];
 return meta.some((g,i)=>[-1,1].some(side=>{const n=extend(g,c,'kaluki',side);return !!n&&kCanExitJokers(left.slice(1),meta.map((x,j)=>i===j?n:x));}));
}
function kDraftCandidates(s:ClubState):{options:Group[];plan:Group[]|null}{const m=priv<MState>(s),h=s.players[s.turn].hand.filter(c=>!m.draft.some(g=>g.cards.includes(c))),remaining=kRemaining(s);
 const options=groups(h,'kaluki',true,2000).filter(g=>kDifferent(m.draft,g)&&(g.form==='set'?remaining[0]>0:remaining[1]>0));
 // A bounded exact disjoint-group search supplies a viable first action for CPU.
 let checks=0;function find(pool:Group[],used:Group[],sets:number,runs:number):Group[]|null{if(!sets&&!runs)return kCanExitJokers(h.filter(c=>!used.some(g=>g.cards.includes(c))),[...m.meta,...m.draft,...used])?used:null;if(++checks>25000)return null;
  const form=runs?'run':'set';for(const g of pool){if(g.form!==form||!kDifferent(used,g)||used.some(u=>u.cards.some(c=>g.cards.includes(c))))continue;const next=find(pool,[...used,g],sets-(form==='set'?1:0),runs-(form==='run'?1:0));if(next)return next;}return null;}
 // The contract is a minimum: include extra fitting cards before opening.
 let plan=find(options,[],remaining[0],remaining[1]);
 if(plan?.length){
  const chosen=plan.map(g=>({...g,cards:[...g.cards]})),spare=h.filter(c=>!chosen.some(g=>g.cards.includes(c))).sort((a,b)=>Number(wildcard(a))-Number(wildcard(b)));
  let changed=true;while(changed){changed=false;for(let gi=0;gi<chosen.length;gi++){
   const g=chosen[gi];for(let j=0;j<spare.length;j++){const c=spare[j];let next:Group|null=null;
    if(g.form==='set'&&setValid([...g.cards,c],g.r,'kaluki'))next={...g,cards:[...g.cards,c]};
    else if(g.form==='run'){
     if(runValid([...g.cards,c],g.st,g.start,'kaluki'))next={...g,cards:[...g.cards,c]};
     else if(runValid([c,...g.cards],g.st,g.start-1,'kaluki'))next={...g,start:g.start-1,cards:[c,...g.cards]};
    }
    if(next){chosen[gi]=next;spare.splice(j,1);changed=true;break;}
   }
  }}plan=chosen;
 }
 return {options,plan};
}
function kEnd(s:ClubState,win:number){const m=priv<MState>(s),match=kMatch(s);if(win>=0){const mul=m.openedNow?2:1;s.players.forEach((p,i)=>{const n=i===win?0:-sum(p.hand,kalValue)*mul;p.score+=n;s.extra.points[i]=n;});match.contract++;}
 if(match.contract>=9){finish(s,winners(s));return;}match.redo=win<0;roundOver(s);}
function kStock(s:ClubState,seat:number){const m=priv<MState>(s);if(!s.stock.length){if(m.recycled||s.discard.length<2){kEnd(s,-1);return false;}const top=s.discard.pop()!;s.stock=shuffled(s.discard,s.seed+s.round*1009+s.revision+97);s.discard=[top];m.recycled=true;setDiscard(s);}return drawOne(s,seat);}
function kCallWindow(s:ClubState,discarder:number){const m=priv<MState>(s),next=nextSeat(s,discarder);m.resume=next;m.caller=-1;m.queue=[];for(let k=1;k<s.players.length-1;k++){const i=(next+k)%s.players.length;if(!s.extra.opened[i]&&m.calls[i]<3)m.queue.push(i);}
 if(m.queue.length){s.extra.step='call';turn(s,m.queue.shift()!);}else {s.extra.step='draw';turn(s,next);}}
function kGiveCall(s:ClubState){const m=priv<MState>(s),caller=m.caller,top=s.discard.pop();if(top===undefined||caller<0){s.extra.step='draw';turn(s,m.resume);return;}s.players[caller].hand.push(top);if(!kStock(s,caller))return;s.players[caller].hand=sorted(s.players[caller].hand);m.calls[caller]++;record(s,'call',caller);setDiscard(s);s.extra.step='draw-stock';turn(s,m.resume);}
function kActions(s:ClubState):Action[]{
 const m=priv<MState>(s),e=s.extra,h=s.players[s.turn].hand,i=s.turn;
 if(e.step==='call')return [{type:'take'},{type:'pass'}];
 if(e.step==='call-respond')return [...!e.opened[i]?[{type:'draw' as const,target:1}]:[],{type:'accept'}];
 if(e.step==='draw'||e.step==='draw-stock')return [{type:'draw'},...e.step==='draw'&&!e.opened[i]&&s.discard.length?[{type:'draw' as const,target:1}]:[]];
 if(!e.opened[i]){
  const {options,plan}=kDraftCandidates(s),remain=kRemaining(s);
  const actions=plan?.length?[groupAction(plan[0])]:[];
  return [...actions,...m.draft.length?[{type:'close' as const}]:[],...!remain[0]&&!remain[1]&&kCanExitJokers(h.filter(c=>!m.draft.some(g=>g.cards.includes(c))),[...m.meta,...m.draft])?[{type:'continue' as const}]:[],...!m.draft.length?h.filter(c=>!wildcard(c)).map(c=>({type:'discard' as const,cards:[c]})):[]];
 }
 const ownMeta=m.meta.filter((_,j)=>s.extra.melds[j].owner===i);
 return [...groups(h,'kaluki').filter(g=>kDifferent(ownMeta,g)&&kCanExitJokers(h.filter(c=>!g.cards.includes(c)),[...m.meta,g])).map(groupAction),...layoffs(h,m.meta,'kaluki').filter(a=>{const c=a.cards![0],g=m.meta[a.index!],next=a.value===0?jokerShift(g,c):extend(g,c,'kaluki',a.value!);return !!next&&kCanExitJokers(h.filter(x=>x!==c),m.meta.map((x,j)=>j===a.index?next:x));}),...h.filter(c=>!wildcard(c)).map(c=>({type:'discard' as const,cards:[c]}))];
}
function kValidate(s:ClubState,a:Action){if(s.extra.step!=='meld'||!own(s,a)||a.type!=='meld')return false;const m=priv<MState>(s),g=groupFrom(a,s.players[s.turn].hand,'kaluki');if(!g)return false;
 if(s.extra.opened[s.turn])return kDifferent(m.meta.filter((_,i)=>s.extra.melds[i].owner===s.turn),g)&&kCanExitJokers(s.players[s.turn].hand.filter(c=>!g.cards.includes(c)),[...m.meta,g]);
 const n=kRemaining(s);return (g.form==='set'?n[0]>0:n[1]>0)&&kDifferent(m.draft,g)&&!m.draft.some(x=>x.cards.some(c=>g.cards.includes(c)));
}
function kApply(s:ClubState,a:Action){
 const m=priv<MState>(s),e=s.extra,i=s.turn,h=s.players[i].hand;
 if(e.step==='call'){
  if(a.type==='take'){declare(s,i,'cc-call');m.caller=i;if(e.opened[m.resume])kGiveCall(s);else{e.step='call-respond';turn(s,m.resume);}return;}
  if(m.queue.length)turn(s,m.queue.shift()!);else{e.step='draw';turn(s,m.resume);}return;
 }
 if(e.step==='call-respond'){if(a.type==='accept'){kGiveCall(s);return;} // own turn refuses and takes discard
  if(s.discard.length)h.push(s.discard.pop()!);else if(!kStock(s,i))return;e.step='meld';m.openedNow=false;m.draft=[];setDiscard(s);s.players[i].hand=sorted(h);return;
 }
 if(e.step==='draw'||e.step==='draw-stock'){
  if(a.target===1&&s.discard.length)h.push(s.discard.pop()!);else if(!kStock(s,i))return;s.players[i].hand=sorted(h);setDiscard(s);e.step='meld';m.openedNow=false;m.draft=[];return;
 }
 if(a.type==='close'){m.draft=[];return;}
 if(a.type==='continue'){for(const g of m.draft){removeCards(s,i,g.cards);putGroup(s,g);}m.draft=[];e.opened[i]=true;m.openedNow=true;record(s,'contract',i,contracts[kMatch(s).contract][0]+contracts[kMatch(s).contract][1]);declare(s,i,'cc-contract-open');}
 else if(a.type==='meld'){const g=groupFrom(a,h,'kaluki')!;if(!e.opened[i]){m.draft.push(g);return;}removeCards(s,i,g.cards);putGroup(s,g);}
 else if(a.type==='layoff'){const c=a.cards![0],g=a.value===0?jokerShift(m.meta[a.index!],c):extend(m.meta[a.index!],c,'kaluki',a.value!);removeCards(s,i,[c]);updateGroup(s,a.index!,g!);}
 else if(a.type==='discard'){const c=a.cards![0];removeCards(s,i,[c]);s.discard.push(c);setDiscard(s);record(s,'discard',i,undefined,c);}
 if(!s.players[i].hand.length){kEnd(s,i);return;}
 if(a.type==='discard'){kCallWindow(s,i);}
}
function kView(s:ClubState,index:number):RecommendedView{const m=priv<MState>(s),contract=contracts[Math.min(kMatch(s).contract,8)],e=s.extra,own=index===s.turn&&s.phase==='play';return {phase:e.step==='call'?lang('捨札を呼ぶ？','Call the discard?'):e.step==='call-respond'?lang('呼び取りを許可？','Allow call?'):e.step==='draw'||e.step==='draw-stock'?lang('引く','Draw'):lang('契約／メルド','Contract / meld'),
 rows:[row('捨札一番上','Top discard',s.discard.slice(-1)),...groupRows(s,m),...own?m.draft.map((g,i)=>row('自分の仮組 '+(i+1),'Your draft '+(i+1),g.cards,true)):[]],notes:[note('契約','Contract',Math.min(kMatch(s).contract+1,9)+'/9'),note('必要な3枚組 / 4枚連番','Required sets / runs',contract[0]+' / '+contract[1]),note('呼び取り回数','Calls used',m.calls.join(' / ')),...own&&!e.opened[index]?[note('残り必要数','Remaining',kRemaining(s).join(' / '))]:[]],multiSelect:true,selectionCommands:own&&e.step==='meld'?[{action:{type:'meld',form:'set'},min:3,max:20,label:lang('選択で組','Draft / meld set')},{action:{type:'meld',form:'run'},min:4,max:13,label:lang('選択で連番','Draft / meld run')}]:undefined,
 actionLabels:own?kActions(s).filter(a=>['meld','layoff','take','accept','continue','close'].includes(a.type)).map(a=>a.type==='take'?labeled(a,'呼び取る','Call discard'):a.type==='accept'?labeled(a,'呼び取りを許可','Allow call'):a.type==='continue'?labeled(a,'契約を一括公開','Open contract'):a.type==='close'?labeled(a,'仮組を全解除','Cancel draft'):meldLabel(a)):undefined};}
function kalPotential(hand:number[],sets:number,runs:number):number{
 const real=hand.filter(c=>!wildcard(c)),joker=hand.length-real.length;
 const counts=Array<number>(13).fill(0);for(const c of real)counts[rank(c)-1]++;
 const setWorth=(ranks:number[])=>ranks.map(n=>Math.min(3,n)).sort((a,b)=>b-a).slice(0,sets).reduce((v,n)=>v+n*n*6+n*8,0);
 if(!runs)return setWorth(counts)+joker*40;
 // Distinct suit choices, reserving cards used in the partial run before rating
 // the sets. The beam avoids overvaluing one card for two different contracts.
 const windows=Array.from({length:4},(_,st)=>{
  const faces=new Set(real.filter(c=>suit(c)===st).map(rank));
  const candidates=Array.from({length:11},(_,start)=>{
   const rr=Array.from({length:4},(_,k)=>(start+k+1===14?1:start+k+1)-1);
   const matched=rr.filter(r=>faces.has(r+1));
   const adjacent=rr.slice(0,-1).filter((r,k)=>matched.includes(r)&&matched.includes(rr[k+1])).length;
   const score=matched.length*matched.length*4+matched.length*8+adjacent;
   return {matched,score};
  });
  return candidates.sort((a,b)=>b.score-a.score).filter((q,k,all)=>all.findIndex(x=>x.matched.join(',')===q.matched.join(','))===k).slice(0,4);
 });
 if(!sets){
  // Place a wildcard into an actual non-adjacent gap, rather than rating
  // it as a separate card which may already be redundant in a completed run.
  const values=Array.from({length:4},(_,st)=>{
   const ranks=new Set(real.filter(c=>suit(c)===st).map(rank)),best=[0,0,0];
   for(let start=1;start<=11;start++){
    let mask=0;for(let k=0;k<4;k++)if(ranks.has(start+k===14?1:start+k))mask|=1<<k;
    for(let wild=0;wild<16;wild++){
     if(wild&mask||wild&(wild<<1))continue;
     const used=[0,1,2,3].filter(k=>wild&(1<<k)).length;
     const natural=[0,1,2,3].filter(k=>mask&(1<<k)).length;
     const count=natural+used;
     best[used]=Math.max(best[used],count*count*4+count*8+natural*.25);
    }
   }return best;
  });
  let best=0;function visit(st:number,left:number,j:number,score:number){if(left===0){best=Math.max(best,score+j*2);return;}if(4-st<left)return;
   for(let w=0;w<=Math.min(j,2);w++)visit(st+1,left-1,j-w,score+values[st][w]);visit(st+1,left,j,score);}
  visit(0,runs,joker,0);return best;
 }
 let best=0;
 function visit(st:number,left:number,score:number,rem:number[]){if(left===0){best=Math.max(best,score+setWorth(rem));return;}if(4-st<left)return;
  for(const w of windows[st]){const x=[...rem];for(const r of w.matched)x[r]--;visit(st+1,left-1,score+w.score,x);}visit(st+1,left,score,rem);}
 visit(0,runs,0,counts);return best+joker*40;
}
function kCPU(v:ClubView){
 const a=v.actions,h=v.players[v.self].hand,step=v.extra.step,top=v.extra.indicator;
 const need=v.extra.recommendedView?.notes?.find(n=>n.label[1]==='Required sets / runs')?.value.split(' / ').map(Number)??[3,0];
 const memo=new Map<string,number>();
 const potential=(hand:number[])=>{const key=[...hand].sort((a,b)=>a-b).join(',');let score=memo.get(key);if(score===undefined){score=kalPotential(hand,need[0],need[1]);memo.set(key,score);}return score;};
 const current=potential(h),improvement=top>=0?potential([...h,top])-current:0;
 const maxPossible=need[0]*78+need[1]*99;
 const near=current>=maxPossible-(need[1]===4?145:115),wilds=h.filter(wildcard).length;
 if(step==='call')return ((need[1]<3&&improvement>=8)||need[1]>=3&&(wilds>=2&&h.length<need[0]*3+need[1]*4+6||near&&improvement>=5))?a.find(x=>x.type==='take')||a[0]:a.find(x=>x.type==='pass')||a[0];
 if(step==='call-respond')return improvement>=18?a.find(x=>x.type==='draw')||a.find(x=>x.type==='accept')||a[0]:a.find(x=>x.type==='accept')||a[0];
 if(step==='draw'||step==='draw-stock')return improvement>=13?a.find(x=>x.target===1)||a[0]:a[0];
 const confirm=a.find(x=>x.type==='continue');if(confirm)return confirm;
 if(!v.extra.opened[v.self]){const cand=a.find(x=>x.type==='meld');const draft=v.extra.recommendedView?.rows?.some(r=>r.label[1].startsWith('Your draft'));if(cand)return cand;if(draft)return a.find(x=>x.type==='close')||a[0];}
 return a.find(x=>x.type==='layoff')||v.extra.opened[v.self]&&a.filter(x=>x.type==='meld').sort((x,y)=>(y.cards?.length??0)-(x.cards?.length??0))[0]||a.filter(x=>x.type==='discard').sort((x,y)=>(v.extra.opened[v.self]?0:potential(h.filter(c=>c!==y.cards![0]))-potential(h.filter(c=>c!==x.cards![0])))||kalValue(y.cards![0])-kalValue(x.cards![0]))[0]||a[0];
}
const jamaican:RuleExtension={start:kStart,actions:kActions,apply:kApply,validate:kValidate,cpu:kCPU,nextDealer:s=>kMatch(s).redo?s.dealer:nextSeat(s,s.dealer),recommendedView:kView};


// ---- Classic Canasta ----
type CanastaState={ranks:number[];draft:Group[];redThrees:number[][];pendingTop:number;pendingPair:number[];openedNow:boolean;frozen:boolean;previousOwnMeld:boolean;addedPartner:boolean;lastDrawFromStock:boolean;};
const canWild=(c:number)=>isJoker(c)||rank(c)===2;
const red3=(c:number)=>!isJoker(c)&&rank(c)===3&&red(c);
const black3=(c:number)=>!isJoker(c)&&rank(c)===3&&!red(c);
const naturalCan=(c:number)=>!canWild(c)&&!red3(c)&&!black3(c);
const cValue=(c:number)=>isJoker(c)?50:rank(c)===1||rank(c)===2?20:rank(c)>=8?10:5;
const canTeam=(s:ClubState,i=s.turn)=>team(s,i);
const canOwn=(s:ClubState,seat=s.turn)=>s.extra.melds.map((g,i)=>({...g,index:i,r:priv<CanastaState>(s).ranks[i]})).filter(g=>team(s,g.owner)===team(s,seat));
const canNeed=(s:ClubState)=>{
 const n=s.players[s.turn].score;return n<0?15:n<1500?50:n<3000?90:120;
};
const canRequired=(s:ClubState)=>s.players.length===2?2:1;
const completed=(s:ClubState,seat=s.turn)=>canOwn(s,seat).filter(g=>g.cards.length>=7&&g.r!==3).length;
function canSet(cards:number[],r:number,black=false){
 if(!intIds(cards)||cards.length<3)return false;if(r===3)return black&&cards.length<=4&&cards.every(black3);
 const natural=cards.filter(naturalCan);return r!==2&&r!==3&&r>=1&&r<=13&&natural.length>=2&&natural.every(c=>rank(c)===r)&&cards.filter(canWild).length<=3&&natural.length+cards.filter(canWild).length===cards.length;
}
function canNewGroup(a:Action,hand:number[],black=false):Group|null{
 const c=a.cards;if(a.type!=='meld'||!intIds(c)||!c.every(x=>hand.includes(x))||!allowedKeys(a,['type','cards','form','value'])||a.form!==undefined&&a.form!=='set')return null;
 const r=a.value??rank(c.find(x=>!canWild(x))??-1);return canSet(c,r,black)?{form:'set',cards:[...c].sort((a,b)=>a-b),r,st:-1,start:-1}:null;
}
function canOptions(hand:number[],omit=new Set<number>()):Group[]{
 const out:Group[]=[],wilds=hand.filter(canWild);
 for(const r of [1,4,5,6,7,8,9,10,11,12,13]){if(omit.has(r))continue;
  const natural=hand.filter(c=>naturalCan(c)&&rank(c)===r);if(natural.length<2)continue;
  // Representative groups for each count: actual physical selection is accepted by validate.
  for(let n=2;n<=natural.length;n++)for(let w=0;w<=Math.min(3,wilds.length);w++){if(n+w<3)continue;
   out.push({form:'set',r,st:-1,start:-1,cards:[...natural.slice(0,n),...wilds.slice(0,w)].sort((a,b)=>a-b)});
   // If the user has both kinds of wild, provide natural alternate combinations for CPU,
   // while the selector accepts arbitrary valid physical IDs.
   if(w&&wilds.length>w)out.push({form:'set',r,st:-1,start:-1,cards:[...natural.slice(0,n),...wilds.slice(-w)].sort((a,b)=>a-b)});
  }
 }
 return out;
}
function canDraftAvailable(s:ClubState){const d=priv<CanastaState>(s),used=new Set(d.draft.flatMap(g=>g.cards)),h=s.players[s.turn].hand.filter(c=>!used.has(c)),omit=new Set(d.draft.map(g=>g.r));return {hand:h,omit,options:canOptions(h,omit)};}
function canDraftCanastas(s:ClubState,extra:Group[]=[]){return completed(s)+[...priv<CanastaState>(s).draft,...extra].filter(g=>g.r!==3&&g.cards.length>=7).length;}
function canDraftCount(s:ClubState){return sum(priv<CanastaState>(s).draft.flatMap(g=>g.cards),cValue);}
function canOpened(s:ClubState,i=s.turn){return s.extra.opened[i]||s.players.length===4&&s.extra.opened[(i+2)%4];}
function canPlan(hand:number[],need:number,omit=new Set<number>(),finishOk:(left:number[],plan:Group[])=>boolean=()=>true):Group[]|null{
 if(need<=0&&finishOk(hand,[]))return [];const candidates=canOptions(hand,omit).sort((a,b)=>sum(b.cards,cValue)-sum(a.cards,cValue));let visits=0;
 function visit(pool:number[],used:Set<number>,left:number,plan:Group[]):Group[]|null{
  if(left<=0&&finishOk(pool,plan))return plan;if(++visits>12000)return null;
  // Maximal representative per number of wildcards; duplicate identity alternatives are immaterial to the sum.
  const choices=canOptions(pool,used).sort((a,b)=>sum(b.cards,cValue)-sum(a.cards,cValue));
  for(const g of choices){const used1=new Set(used);used1.add(g.r);const q=visit(pool.filter(c=>!g.cards.includes(c)),used1,left-sum(g.cards,cValue),[...plan,g]);if(q)return q;}
  return null;
 }
 if(!candidates.length)return null;return visit(hand,omit,need,[]);
}
function canPut(s:ClubState,g:Group,i=s.turn){const d=priv<CanastaState>(s),same=canOwn(s,i).find(x=>x.r===g.r);if(same){s.extra.melds[same.index].cards.push(...g.cards);if(s.extra.melds[same.index].owner!==i)d.addedPartner=true;}else{s.extra.melds.push({owner:i,cards:[...g.cards]});d.ranks.push(g.r);}s.extra.opened[i]=true;}
function canEnd(s:ClubState,who:number){const d=priv<CanastaState>(s),scores=[0,0];
 for(let g=0;g<s.extra.melds.length;g++){const m=s.extra.melds[g],t=team(s,m.owner);scores[t]+=sum(m.cards,cValue);if(m.cards.length>=7&&d.ranks[g]!==3)scores[t]+=m.cards.some(canWild)?300:500;}
 for(let i=0;i<s.players.length;i++)scores[team(s,i)]-=sum(s.players[i].hand,cValue);
 for(let t=0;t<2;t++){const redCount=s.players.reduce((n,_,i)=>n+(team(s,i)===t?d.redThrees[i].length:0),0),has=s.extra.melds.some(g=>team(s,g.owner)===t),bonus=redCount===4?800:redCount*100;scores[t]+=has?bonus:-bonus;}
 if(who>=0){scores[team(s,who)]+=100;const ownDone=s.extra.melds.some((g,k)=>g.owner===who&&g.cards.length>=7&&d.ranks[k]!==3);if(d.lastDrawFromStock&&!d.previousOwnMeld&&!d.addedPartner&&ownDone)scores[team(s,who)]+=100;}
 s.players.forEach((p,i)=>{const n=scores[team(s,i)];p.score+=n;s.extra.points[i]=n;});
 if(s.players.some(p=>p.score>=5000)&&Math.max(...s.players.map(p=>p.score))!==Math.min(...s.players.map(p=>p.score)))finish(s,winners(s));else roundOver(s);
}
function canReplaceRed(s:ClubState,i:number){const d=priv<CanastaState>(s),red=s.players[i].hand.filter(red3);if(!red.length)return true;removeCards(s,i,red);d.redThrees[i].push(...red);s.extra.piles[i]=[...d.redThrees[i]];for(let k=0;k<red.length;k++)if(!drawOne(s,i)){canEnd(s,-1);return false;}return canReplaceRed(s,i);}
function canStart(s:ClubState){s.stock=fresh(s,2,2);dealCards(s,s.players.length===2?15:11);
 setPriv(s,{ranks:[],draft:[],redThrees:s.players.map(()=>[]),pendingTop:-1,pendingPair:[],openedNow:false,frozen:false,previousOwnMeld:false,addedPartner:false,lastDrawFromStock:false} satisfies CanastaState);
 s.extra.piles=s.players.map(()=>[]);const d=priv<CanastaState>(s);
 while(s.stock.length){const c=s.stock.pop()!;s.discard.push(c);if(canWild(c)||red3(c)){d.frozen=true;continue;}break;}
 for(let i=0;i<s.players.length;i++)if(!canReplaceRed(s,i))return;
 setDiscard(s);s.extra.step='draw';turn(s,nextSeat(s,s.dealer));
}
function canResetTurn(s:ClubState){const d=priv<CanastaState>(s);d.draft=[];d.pendingTop=-1;d.pendingPair=[];d.openedNow=false;d.previousOwnMeld=s.extra.melds.some(g=>g.owner===s.turn);d.addedPartner=false;d.lastDrawFromStock=false;}
function canTakeChoices(s:ClubState):Action[]{
 const d=priv<CanastaState>(s),top=s.discard.at(-1);if(top===undefined||!naturalCan(top))return [];
 const h=s.players[s.turn].hand,open=canOpened(s),frozen=d.frozen||!open;const match=h.filter(c=>naturalCan(c)&&rank(c)===rank(top)),wild=h.filter(canWild),out:Action[]=[];
 const old=canOwn(s).find(g=>g.r===rank(top));
 if(!frozen&&old&&canSet([...old.cards,top],rank(top)))out.push({type:'draw',target:1,cards:[],index:old.index});
 for(const pair of combinations(match,2)){
  const cards=[...pair,top],g={form:'set' as const,cards,r:rank(top),st:-1,start:-1};
  if(old&&!canSet([...old.cards,...cards],g.r))continue;
  if(!open&&!canPlan(h.filter(c=>!pair.includes(c)),canNeed(s)-sum(cards,cValue),new Set([g.r]),(left,plan)=>left.length+s.discard.slice(0,-1).filter(c=>!red3(c)).length>=2||plan.filter(x=>x.cards.length>=7).length>=canRequired(s)))continue;
  out.push({type:'draw',target:1,cards:pair});
 }
 if(!frozen)for(const c of match)for(const w of wild){const cards=[c,w,top];if(!old||canSet([...old.cards,...cards],rank(top)))out.push({type:'draw',target:1,cards:[c,w]});}
 // With no prior canasta, a one-card hand cannot empty itself by taking a single discard.
 return out.filter(a=>{
  const size=(old?.cards.length??0)+(a.cards?.length??0)+1;
  const added=(old?.cards.length??0)<7&&size>=7?1:0;
  return h.length-(a.cards?.length??0)+s.discard.slice(0,-1).filter(c=>!red3(c)).length>=2||completed(s)+added>=canRequired(s);
 });
}
function canCollectPile(s:ClubState){const d=priv<CanastaState>(s),top=s.discard.pop();if(top!==d.pendingTop)throw Error('Discard changed during preparation');for(const g of d.draft){removeCards(s,s.turn,g.cards.filter(c=>c!==top));canPut(s,g);}
 const h=s.players[s.turn].hand;for(const c of s.discard){if(red3(c)){d.redThrees[s.turn].push(c);s.extra.piles[s.turn]=[...d.redThrees[s.turn]];}else h.push(c);}s.discard=[];setDiscard(s);s.players[s.turn].hand=sorted(h);d.pendingTop=-1;d.pendingPair=[];d.draft=[];d.frozen=false;d.openedNow=true;s.extra.step='meld';
 if(!s.players[s.turn].hand.length&&completed(s)>=canRequired(s))canEnd(s,s.turn);
}
function canSafe(s:ClubState,g:Group,existingIndex=-1){
 const h=s.players[s.turn].hand,left=h.length-g.cards.filter(c=>h.includes(c)).length;let n=completed(s);
 if(g.r!==3){if(existingIndex>=0){const was=s.extra.melds[existingIndex].cards.length;if(was<7&&was+g.cards.length>=7)n++;}else if(g.cards.length>=7)n++;}
 return left>=2||n>=canRequired(s);
}
function canActions(s:ClubState):Action[]{
 const d=priv<CanastaState>(s),e=s.extra,h=s.players[s.turn].hand,i=s.turn,open=canOpened(s);
 if(e.step==='draw'){
  const takes=canTakeChoices(s),must=!s.stock.length&&!d.frozen&&open&&takes.some(a=>a.index!==undefined&&a.cards?.length===0);
  return [...must?[]:[{type:'draw' as const}],...takes];
 }
 if(!open||e.step==='pick-draft'){
  const {hand,omit,options}=canDraftAvailable(s),left=hand.length,threshold=canNeed(s),enough=canDraftCount(s)>=threshold,canastas=canDraftCanastas(s);
  const canConfirm=d.draft.length>0&&(enough||d.pendingTop<0&&d.lastDrawFromStock&&canastas>=canRequired(s)&&left<=1)&&(d.pendingTop>=0?left+s.discard.slice(0,-1).filter(c=>!red3(c)).length>=2||canastas>=canRequired(s):left>=2||canastas>=canRequired(s));
  const plan=canPlan(hand,threshold-canDraftCount(s),omit,(left,plan)=>left.length+(d.pendingTop>=0?s.discard.slice(0,-1).filter(c=>!red3(c)).length:0)>=2||canDraftCanastas(s,plan)>=canRequired(s));const sortedOptions=plan?.length?[plan[0]]:[];
  const acts=sortedOptions.map(groupAction).filter((a,j,z)=>z.findIndex(x=>actionKey(x)===actionKey(a))===j);
  return [...canConfirm?[{type:'continue' as const}]:[],...acts,...d.draft.length?[{type:'close' as const}]:[],...!d.draft.length&&d.pendingTop<0?h.filter(c=>!red3(c)&&h.length>=2).map(c=>({type:'discard' as const,cards:[c]})):[]];
 }
 const existing=canOwn(s),ranks=new Set(existing.map(g=>g.r));const a=canOptions(h,ranks).filter(g=>canSafe(s,g)).map(groupAction);
 // Black threes may be melded only on a legal going-out turn.
 if(completed(s)>=canRequired(s)){const blacks=h.filter(black3);for(let n=3;n<=Math.min(4,blacks.length);n++)if(h.length-n<=1)for(const cards of combinations(blacks,n))a.push({type:'meld',form:'set',cards,value:3});}
 const adds=existing.flatMap(g=>g.r===3?[]:h.flatMap(c=>canSet([...g.cards,c],g.r)&&canSafe(s,{form:'set',r:g.r,st:-1,start:-1,cards:[c]},g.index)?[{type:'layoff' as const,cards:[c],index:g.index}]:[]));
 return [...a,...adds,...h.filter(c=>!red3(c)&&(h.length>1||completed(s)>=canRequired(s))).map(c=>({type:'discard' as const,cards:[c]}))];
}
function canValidate(s:ClubState,a:Action){
 if(!['meld','pick-draft'].includes(s.extra.step)||!own(s,a))return false;const d=priv<CanastaState>(s),open=canOpened(s),h=s.players[s.turn].hand,g=canNewGroup(a,h,open);
 if(!g)return false;
 if(!open||s.extra.step==='pick-draft')return g.r!==3&&!d.draft.some(x=>x.r===g.r||x.cards.some(c=>g.cards.includes(c)));
 return (!canOwn(s).some(x=>x.r===g.r)||g.r===3)&&canSafe(s,g)&&(g.r!==3||completed(s)>=canRequired(s)&&h.length-g.cards.length<=1);
}
function canApply(s:ClubState,a:Action){
 const d=priv<CanastaState>(s),e=s.extra,i=s.turn,h=s.players[i].hand;
 if(e.step==='draw'){
  canResetTurn(s);
  if(a.target===1){
   const top=s.discard.at(-1)!;d.pendingTop=top;d.pendingPair=a.cards??[];const g:Group={form:'set',r:rank(top),st:-1,start:-1,cards:[...d.pendingPair,top]};
   d.draft=[g];if(canOpened(s)){canCollectPile(s);return;}e.step='pick-draft';return;
  }
  d.lastDrawFromStock=true;const count=s.players.length===2?2:1;let normalDraws=0;
  for(let n=0;n<count&&s.stock.length;n++){if(!drawOne(s,i))break;normalDraws++;if(!canReplaceRed(s,i))return;}
  if(!normalDraws){canEnd(s,-1);return;}e.step='meld';return;
 }
 if(a.type==='close'){const picked=d.pendingTop>=0;d.draft=[];d.pendingTop=-1;d.pendingPair=[];if(picked)e.step='draw';return;}
 if(a.type==='continue'){
  if(d.pendingTop>=0){canCollectPile(s);return;}
  for(const g of d.draft){removeCards(s,i,g.cards);canPut(s,g);}d.draft=[];d.openedNow=true;record(s,'initialMeld',i);
 }else if(a.type==='meld'){
  const g=canNewGroup(a,h,canOpened(s))!;if(!canOpened(s)||e.step==='pick-draft'){d.draft.push(g);return;}
  removeCards(s,i,g.cards);canPut(s,g);record(s,'meld',i,g.cards.length);
 }else if(a.type==='layoff'){
  const c=a.cards![0],j=a.index!;removeCards(s,i,[c]);s.extra.melds[j].cards.push(c);if(s.extra.melds[j].owner!==i)d.addedPartner=true;record(s,'layoff',i,undefined,c);
 }else if(a.type==='discard'){
  const c=a.cards![0];removeCards(s,i,[c]);s.discard.push(c);if(canWild(c)||red3(c))d.frozen=true;setDiscard(s);record(s,'discard',i,undefined,c);
 }
 if(!s.players[i].hand.length){canEnd(s,i);return;}
 if(a.type==='discard'){e.step='draw';turn(s,nextSeat(s));}
}
function canView(s:ClubState,index:number):RecommendedView{const d=priv<CanastaState>(s),own=index===s.turn&&s.phase==='play',open=index>=0&&canOpened(s,index);const gs=s.extra.melds.map((g,i)=>row('#'+(i+1)+' '+(g.cards.length>=7?'カナスタ':'組'),'#'+(i+1)+' '+(g.cards.length>=7?'CANASTA':'Meld')+' rank '+d.ranks[i],g.cards));
 const notes=[note('目標','Goal',5000),note('捨札凍結','Discard frozen',d.frozen?'YES':'NO'),note('捨札数','Discard size',s.discard.length),note('各チーム完成組','Canastas',[completed(s,0),completed(s,1)].join(' / ')),...(own&&!open?[note('初回必要点','Opening minimum',canNeed(s)),note('仮組合計','Draft points',canDraftCount(s))]:[])];
 return {phase:s.extra.step==='draw'?lang('山札／捨札を拾う','Draw / claim discard pile'):s.extra.step==='pick-draft'?lang('取得する捨札と初回条件を確定','Prepare initial meld to take pile'):lang('カナスタを作る','Make canastas'),rows:[row('捨札上','Top discard',s.discard.slice(-1)),...d.redThrees.map((c,i)=>row('赤3 #'+(i+1),'Red threes #'+(i+1),c)),...gs,...own?d.draft.map((g,i)=>row('自分の仮組 '+(i+1),'Your draft '+(i+1),g.cards,true)):[]],notes,multiSelect:true,selectionCommands:own&&s.extra.step!=='draw'?[{action:{type:'meld',form:'set'},min:3,max:20,label:lang('選択札で組','Meld selected cards')}]:undefined,
 actionLabels:own?canActions(s).filter(a=>a.type==='meld'||a.type==='layoff'||a.type==='continue'||a.type==='close'||a.target===1).map(a=>a.type==='continue'?labeled(a,'初回メルド公開','Commit initial meld'):a.type==='close'?labeled(a,'仮組を解除','Cancel draft'):a.target===1?labeled(a,'捨札全体を取得 '+(a.cards??[]).map(cardLabel).join(' '),'Take pile '+(a.cards??[]).map(cardLabel).join(' ')):meldLabel(a)):undefined};}
function canCPU(v:ClubView){const a=v.actions,h=v.players[v.self].hand;if(v.extra.step==='draw'){
 const take=a.filter(x=>x.target===1);return take[0]||a[0];}
 const done=a.find(x=>x.type==='continue');if(done)return done;
 const open=v.extra.opened[v.self]||v.players.length===4&&v.extra.opened[(v.self+2)%4];const candidate=a.find(x=>x.type==='meld');
 if(!open){const draft=v.extra.recommendedView?.rows?.some(r=>r.label[1].startsWith('Your draft'));
  if(candidate)return candidate;if(draft)return a.find(x=>x.type==='close')||a[0];}
 const add=a.find(x=>x.type==='layoff');if(open&&add)return add;
 if(open&&candidate)return [...a.filter(x=>x.type==='meld')].sort((x,y)=>(y.cards?.length??0)-(x.cards?.length??0))[0];
 return a.filter(x=>x.type==='discard').sort((x,y)=>keepValue(x.cards![0],h,'canasta')-keepValue(y.cards![0],h,'canasta')||cValue(y.cards![0])-cValue(x.cards![0]))[0]||a[0];
}
const canasta:RuleExtension={start:canStart,actions:canActions,apply(s,a){const i=s.turn,before=s.extra.melds.map(g=>g.cards.length);canApply(s,a);const count=s.extra.melds.reduce((n,g,j)=>n+Number(g.cards.length>=7&&(before[j]??0)<7),0);if(count)declare(s,i,...Array<DeclarationLine>(count).fill('cc-canasta'));},validate:canValidate,cpu:canCPU,recommendedView:canView};
export const recommendedMeldRules:Partial<Record<GameId,RuleExtension>>={piquet,jamaicankaluki:jamaican,'500rummy':fiveHundred,canasta,cuarenta};

