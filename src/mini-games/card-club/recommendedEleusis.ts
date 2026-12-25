import {declare} from '../shared/tableDeclarations';
import {multiPack,shuffled,rank,suit,cardLabel,cardFace} from './cards';
import {actionKey,type Action,type ClubState,type ClubView} from './model';
import {removeCards,record,roundOver,finish} from './ruleHelpers';
import type {ClubGameDefinition} from './catalog';
import type {RuleExtension} from './extensionModel';
import type {RecommendedCopy,RecommendedView} from './recommendedModel';

export const eleusisDefinition:ClubGameDefinition={
 id:'eleusis',players:[4,5,6,7,8],defaultPlayers:5,family:'DEDUCTION',
 rule:'エリウシス。親が20種類以上の秘密の数学・色・並び方規則から1つを選び、必要なら種類のヒントを出します。親以外は12枚。順番に1〜4枚を選んだ順で実験、全部規則に合えば正解列、違えば直前の正解位置の不正解列に置き、出した枚数の2倍補充。ノープレイ宣言は手札公開、正しければ手札を4枚減らし、誤りなら正解札1枚を出して5枚補充。自分の番の直後に条件を満たせば予言者になり他人の実験を判定。誤判定で解除・−5点、原因のプレイヤーは補充罰なし。正解40枚（予言者になってから30枚）後の失敗は失格。初期2組の山札から追加組を補充。全員1回親、手札差・上がり/予言者得点・親の上限を計算して最多点で勝利。',
 englishRule:'Eleusis. The dealer chooses one of over twenty hidden sequence, colour or number rules, optionally giving a category hint. Each nondealer starts with twelve cards. Experiment with one to four cards in selected order: an entirely valid sequence joins the main line; otherwise put the whole string under the previous accepted position and draw twice its size. No Play reveals your hand: if no valid card, replace it with four fewer; otherwise play one valid card and draw five. Eligible players may become Prophet immediately after a turn to judge others; a false judgment loses the role and five points, with no penalty for the experiment that exposed it. Fail after forty accepted cards, or thirty since a Prophet began, and be expelled. Begin with two packs and replenish with fresh physical packs. All deal once, score hand-size differences, going-out/prophet bonuses and dealer cap.'
};
type SecretRule={label:RecommendedCopy;hint:RecommendedCopy;ok:(prefix:readonly number[],card:number)=>boolean};
const red=(c:number)=>suit(c)===1||suit(c)===2;
const prev=(p:readonly number[])=>p[p.length-1];
const cyc=(a:number,b:number)=>(b-a+13)%13;
const colorHint:RecommendedCopy=['色を使う','Uses colours','いろを つかう'],rankHint:RecommendedCopy=['数字を使う','Uses ranks','すうじを つかう'],suitHint:RecommendedCopy=['スートを使う','Uses suits','マークを つかう'],mixedHint:RecommendedCopy=['色と数字を使う','Uses colours and ranks','いろと すうじを つかう'],patternHint:RecommendedCopy=['数枚前も見る','Uses several preceding cards','すうまい まえも みる'],suitRankHint:RecommendedCopy=['スートと数字を使う','Uses suits and ranks','マークと すうじを つかう'];
const R=(label:RecommendedCopy,hint:RecommendedCopy,ok:SecretRule['ok']):SecretRule=>({label,hint,ok});
/** A deterministic menu of fully implemented mathematical predicates. The
 * dealer chooses the secret; the predicates never use a player's identity,
 * a physical deck ID, hidden cards, or outside circumstances. */
export const ELE_RULES:readonly SecretRule[]=[
 R(['色を交互にする','Alternate colours','いろを こうごにする'],colorHint,(p,c)=>red(c)!==red(prev(p))),
 R(['偶数と奇数を交互にする','Alternate parity','ぐうすうと きすうを こうごにする'],rankHint,(p,c)=>rank(c)%2!==rank(prev(p))%2),
 R(['スートを次の順へ回す ♣♦♥♠','Rotate suits ♣♦♥♠'],suitHint,(p,c)=>suit(c)===(suit(prev(p))+1)%4),
 R(['数字を1〜3進める（Kの次はA）','Advance one to three ranks, wrapping at king'],rankHint,(p,c)=>[1,2,3].includes(cyc(rank(prev(p)),rank(c)))),
 R(['前の数字が奇数なら赤、偶数なら黒','Odd previous rank calls for red, even for black'],mixedHint,(p,c)=>red(c)===(rank(prev(p))%2===1)),
 R(['同じスートか同じ数字','Match suit or rank'],suitHint,(p,c)=>suit(c)===suit(prev(p))||rank(c)===rank(prev(p))),
 R(['同じ偶奇で別のスート','Same parity, different suit'],suitRankHint,(p,c)=>rank(c)%2===rank(prev(p))%2&&suit(c)!==suit(prev(p))),
 R(['赤からは奇数へ、黒からは偶数へ','Red calls for an odd rank; black for even'],mixedHint,(p,c)=>(rank(c)%2===1)===red(prev(p))),
 R(['前が6以下なら赤、7以上なら黒','Ranks up to six call for red; others black'],mixedHint,(p,c)=>red(c)===(rank(prev(p))<=6)),
 R(['赤の後に大きめ、黒の後に小さめ','After red, equal or higher; after black, equal or lower'],mixedHint,(p,c)=>red(prev(p))?rank(c)>=rank(prev(p)):rank(c)<=rank(prev(p))),
 R(['同じ数字を避けて色を変える','Change colour and avoid repeating rank'],mixedHint,(p,c)=>red(c)!==red(prev(p))&&rank(c)!==rank(prev(p))),
 R(['隣の数字か、同じスート','Adjacent rank or matching suit'],suitHint,(p,c)=>suit(c)===suit(prev(p))||[1,12].includes(cyc(rank(prev(p)),rank(c)))),
 R(['色が2枚ずつのかたまりで変わる','Repeat each colour twice, then switch'],patternHint,(p,c)=>red(c)===(Math.floor(p.length/2)%2===0?red(p[0]):!red(p[0]))),
 R(['スートを向かいのスートへ移す','Move two suits around ♣♦♥♠'],suitHint,(p,c)=>suit(c)===(suit(prev(p))+2)%4),
 R(['数字の合計が3の倍数','Sum of consecutive ranks divisible by three'],rankHint,(p,c)=>(rank(c)+rank(prev(p)))%3===0),
 R(['直前2枚が同じ色なら次は反対、違えば同色','If the last two share a colour, switch; otherwise repeat the last colour'],patternHint,(p,c)=>p.length<2||red(c)===(red(p[p.length-2])===red(prev(p))?!red(prev(p)):red(prev(p)))),
 R(['色を3枚ずつまとめて交互にする','Alternate groups of three cards by colour'],patternHint,(p,c)=>red(c)===(Math.floor(p.length/3)%2===0?red(p[0]):!red(p[0]))),
 R(['直前が赤なら偶数、黒なら奇数','Red calls for even, black for odd'],mixedHint,(p,c)=>(rank(c)%2===0)===red(prev(p))),
 R(['低い数字と高い数字を交互にする（1〜6と7〜13）','Alternate low ranks 1–6 and high ranks 7–13'],rankHint,(p,c)=>(rank(c)<=6)!==(rank(prev(p))<=6)),
 R(['直前2枚が同スートなら変える、それ以外は直前と同じ','If the last two share a suit, switch; otherwise match last suit'],patternHint,(p,c)=>p.length<2||((suit(p[p.length-2])===suit(prev(p)))!== (suit(c)===suit(prev(p))))),
 R(['数字を2、4、6、8のいずれかだけ進める','Advance two, four, six or eight ranks cyclically'],rankHint,(p,c)=>[2,4,6,8].includes(cyc(rank(prev(p)),rank(c)))),
 R(['偶奇かスートを合わせる','Match parity or suit'],suitRankHint,(p,c)=>rank(c)%2===rank(prev(p))%2||suit(c)===suit(prev(p))),
];
export function eleAccept(rule:number,main:readonly number[],string:readonly number[]):boolean{
 const r=ELE_RULES[rule];if(!r)return false;
 const prefix=[...main];
 for(const c of string){if(prefix.length&&!r.ok(prefix,c))return false;prefix.push(c);}
 return true;
}
type Side={after:number;cards:number[]};
type Pending={actor:number;cards:number[];noPlay:boolean};
type Ele={rule:number;hint:boolean;main:number[];sides:Side[];packs:number;prophet:number;wasProphet:boolean[];failed:boolean[];prophetStartMain:number;prophetBefore:number;prophetBonus:number;pending?:Pending;afterActor:number;noPlayShown:number[];turns:number};
const data=(s:ClubState)=>s.extra.recommended as unknown as Ele;
function eleStart(s:ClubState){
 const d:Ele={rule:-1,hint:false,main:[],sides:[],packs:2,prophet:-1,wasProphet:s.players.map(()=>false),failed:s.players.map(()=>false),prophetStartMain:0,prophetBefore:0,prophetBonus:0,afterActor:-1,noPlayShown:[],turns:0};
 s.extra.recommended=d as unknown as Record<string,unknown>;s.extra.step='eleusisChoose';s.stock=shuffled(multiPack(2),s.seed+s.round*1009);s.players.forEach(p=>{p.hand=[];p.out=false;});
 for(let j=0;j<12;j++)for(let i=0;i<s.players.length;i++){const seat=(s.dealer+i+1)%s.players.length;if(seat!==s.dealer)s.players[seat].hand.push(s.stock.pop()!);}
 s.phase='play';s.turn=s.dealer;s.direction=1;
}
function eleDraw(s:ClubState,n:number){
 const d=data(s),drawn:number[]=[];
 for(let i=0;i<n;i++){
  if(s.stock.length<=4){const extra=multiPack(1).map(c=>c+d.packs*54);d.packs++;s.stock=shuffled([...s.stock,...extra],s.seed+s.round*1009+d.packs*89+s.revision);}
  drawn.push(s.stock.pop()!);
 }
 return drawn;
}
function eleNext(s:ClubState,after:number){
 const d=data(s);for(let k=1;k<=s.players.length;k++){const j=(after+k)%s.players.length;if(j!==s.dealer&&j!==d.prophet&&!s.players[j].out){s.turn=j;s.extra.step='eleusisPlay';return;}}
 eleFinish(s);
}
function canProphet(s:ClubState,seat:number){const d=data(s);return d.prophet<0&&!d.wasProphet[seat]&&!s.players[seat].out&&seat!==s.dealer&&s.players.filter((p,i)=>i!==s.dealer&&i!==seat&&!p.out).length>=2;}
function eleFinish(s:ClubState){
 const d=data(s),highHand=Math.max(0,...s.players.flatMap((p,i)=>i===s.dealer?[]:[p.hand.length]));
 const scores=s.players.map((p,i)=>i===s.dealer?0:highHand-p.hand.length+(p.hand.length===0?4:0)+(d.prophet===i?d.prophetBonus:0)-(d.failed[i]?5:0));
 const best=Math.max(0,...scores.filter((_,i)=>i!==s.dealer));
 scores[s.dealer]=d.prophet>=0?Math.min(best,d.prophetBefore*2):best;
 s.players.forEach((p,i)=>{p.score+=scores[i];record(s,'points',i,scores[i]);});d.pending=undefined;s.extra.step='eleusisScore';s.extra.points=scores;
 if(s.round+1>=s.players.length)finish(s);else roundOver(s);
}
function eleAfter(s:ClubState,actor:number){
 const d=data(s);
 if(!s.players[actor].hand.length||!s.players.some((p,j)=>j!==s.dealer&&j!==d.prophet&&!p.out)){eleFinish(s);return;}
 if(canProphet(s,actor)){d.afterActor=actor;s.turn=actor;s.extra.step='eleusisAfter';}
 else eleNext(s,actor);
}
function validPending(s:ClubState,p:Pending){const d=data(s);return p.noPlay?!s.players[p.actor].hand.some(c=>eleAccept(d.rule,d.main,[c])):eleAccept(d.rule,d.main,p.cards);}
function adjudicate(s:ClubState,pending:Pending,prediction?:boolean){
 const d=data(s),actor=pending.actor,player=s.players[actor],beforeMain=d.main.length,hadProphet=d.prophet>=0,valid=validPending(s,pending);
 const eligibleExpulsion=hadProphet?beforeMain-d.prophetStartMain>=30:beforeMain>=40;
 let exposedFalse=false;
 if(prediction!==undefined&&hadProphet&&prediction!==valid){d.failed[d.prophet]=true;record(s,'challenge',d.prophet,-5);d.prophet=-1;d.prophetBonus=0;exposedFalse=true;}
 if(pending.noPlay){
  d.noPlayShown=[...player.hand];record(s,'reveal',actor,player.hand.length);
  if(valid){const count=Math.max(0,player.hand.length-4);s.stock.unshift(...player.hand);player.hand=[];player.hand.push(...eleDraw(s,count));record(s,'points',actor,4);}
  else {
   const chosen=player.hand.find(c=>eleAccept(d.rule,d.main,[c]))!;
   removeCards(s,actor,[chosen]);d.main.push(chosen);record(s,'play',actor,1,chosen);
   if(!exposedFalse){player.hand.push(...eleDraw(s,5));record(s,'draw',actor,5);if(eligibleExpulsion)player.out=true;}
   if(hadProphet&&!exposedFalse)d.prophetBonus++;
  }
 } else {
  d.noPlayShown=[];const cs=[...pending.cards];removeCards(s,actor,cs);record(s,'play',actor,cs.length);
  if(valid){d.main.push(...cs);record(s,'answerYes',actor,cs.length);}
  else{d.sides.push({after:beforeMain,cards:cs});record(s,'answerNo',actor,cs.length);if(!exposedFalse){player.hand.push(...eleDraw(s,cs.length*2));record(s,'draw',actor,cs.length*2);if(eligibleExpulsion)player.out=true;}}
  if(hadProphet&&!exposedFalse)d.prophetBonus+=cs.length*(valid?1:2);
 }
 d.turns++;d.pending=undefined;eleAfter(s,actor);
}
function eleActions(s:ClubState):Action[]{
 const d=data(s),hand=s.players[s.turn].hand;
 switch(s.extra.step){
 case 'eleusisChoose':return ELE_RULES.map((_,value)=>({type:'name',value}));
 case 'eleusisHint':return [{type:'continue'},{type:'reveal'}];
 case 'eleusisPredict':return [{type:'accept'},{type:'challenge'}];
 case 'eleusisAfter':return [{type:'continue'},...(canProphet(s,s.turn)?[{type:'name' as const,value:-1}]:[])];
 default:return [{type:'pass'},...hand.map(c=>({type:'play' as const,cards:[c]}))];
 }
}
function eleSelection(hand:readonly number[],a:Action):boolean{return a.type==='play'&&Array.isArray(a.cards)&&a.cards.length>=1&&a.cards.length<=4&&new Set(a.cards).size===a.cards.length&&a.cards.every(c=>hand.includes(c))&&Object.keys(a).every(k=>k==='type'||k==='cards');}
function eleApply(s:ClubState,a:Action){
 // The secret rule selection (eleusisChoose) and rule contents are never voiced.
 if(s.extra.step==='eleusisHint'&&a.type==='reveal')declare(s,s.turn,'cc-hint');
 else if(s.extra.step==='eleusisAfter'&&a.type==='name'&&a.value===-1)declare(s,s.turn,'cc-prophet');
 else if(s.extra.step==='eleusisPlay'&&a.type==='pass')declare(s,s.turn,'cc-no-play');
 else if(s.extra.step==='eleusisPredict'&&(a.type==='accept'||a.type==='challenge'))declare(s,s.turn,a.type==='accept'?'cc-rule-match':'cc-rule-mismatch');
 const d=data(s),i=s.turn;
 if(s.extra.step==='eleusisChoose'){d.rule=a.value!;s.extra.step='eleusisHint';return;}
 if(s.extra.step==='eleusisHint'){d.hint=a.type==='reveal';d.main.push(...eleDraw(s,1));record(s,'reveal',s.dealer,undefined,d.main[0]);eleNext(s,s.dealer);return;}
 if(s.extra.step==='eleusisPredict'){adjudicate(s,d.pending!,a.type==='accept');return;}
 if(s.extra.step==='eleusisAfter'){
  if(a.type==='name'){d.prophet=i;d.wasProphet[i]=true;d.prophetStartMain=d.main.length;d.prophetBefore=d.main.length+d.sides.reduce((n,x)=>n+x.cards.length,0);d.prophetBonus=0;record(s,'bid',i);}
  eleNext(s,i);return;
 }
 const p:Pending={actor:i,noPlay:a.type==='pass',cards:a.type==='pass'?[...s.players[i].hand]:[...a.cards!]};
 if(d.prophet>=0){d.pending=p;s.turn=d.prophet;s.extra.step='eleusisPredict';}
 else adjudicate(s,p);
}
function publicEvidence(v:ClubView){
 const rows=v.extra.recommendedView?.rows??[],main=[...(rows.find(x=>x.label[1]==='Accepted sequence')?.cards??[])];
 const sides=rows.filter(x=>x.label[1].startsWith('Rejected after ')).map(x=>({after:Number(x.label[1].split(' ').at(-1)),cards:[...x.cards]}));
 let guesses=ELE_RULES.flatMap((_,id)=>eleAccept(id,[],main)&&sides.every(x=>!eleAccept(id,main.slice(0,x.after),x.cards))?[id]:[]);
 if(!guesses.length)guesses=ELE_RULES.map((_,i)=>i);
 return {rows,main,guesses};
}
export const eleRules:RuleExtension={start:eleStart,actions:eleActions,apply:eleApply,
 validate:(s,a)=>s.extra.step==='eleusisPlay'&&eleSelection(s.players[s.turn].hand,a),
 selectionValid:(v,a)=>v.extra.step==='eleusisPlay'&&eleSelection(v.players[v.self].hand,a),
 cpu:v=>{
  const {rows,main,guesses}=publicEvidence(v);
  if(v.extra.step==='eleusisChoose')return v.actions[(v.round*7+v.dealer*3+v.players.length)%v.actions.length];
  if(v.extra.step==='eleusisHint')return v.actions.find(a=>a.type==='reveal');
  if(v.extra.step==='eleusisAfter')return v.actions.find(a=>a.type===(guesses.length===1?'name':'continue'))??v.actions[0];
  if(v.extra.step==='eleusisPredict'){
   const play=rows.find(x=>x.label[1]==='Experiment pending'),none=rows.find(x=>x.label[1]==='No Play: exposed hand'),positive=guesses.filter(id=>none?!none.cards.some(c=>eleAccept(id,main,[c])):!!play&&eleAccept(id,main,play.cards)).length;
   return v.actions.find(a=>a.type===(positive*2>=guesses.length?'accept':'challenge'));
  }
  const hand=v.players[v.self].hand;const choose=(prefix:number[],left:number[])=>[...left].map(c=>({c,score:guesses.filter(id=>eleAccept(id,prefix,[c])).length})).sort((a,b)=>b.score-a.score||rank(a.c)-rank(b.c)||cardFace(a.c)-cardFace(b.c))[0];
  const one=choose(main,hand);if(!one||one.score===0)return v.actions.find(a=>a.type==='pass');
  const string=[one.c];if(guesses.length===1)while(string.length<4){const next=choose([...main,...string],hand.filter(c=>!string.includes(c)));if(!next?.score)break;string.push(next.c);}
  return {type:'play',cards:string};
 },
 recommendedView(s,index){
  const d=data(s),end=s.phase==='round'||s.phase==='result',isDealer=index===s.dealer,active=s.turn===index&&s.phase==='play',revealed=end||isDealer;
  const phase:RecommendedCopy=s.extra.step==='eleusisChoose'?['親が秘密の規則を選ぶ','Dealer chooses a secret rule']:s.extra.step==='eleusisHint'?['親がヒントを決める','Dealer decides whether to give a hint']:s.extra.step==='eleusisPredict'?['予言者が実験を判定する','Prophet judges the experiment']:s.extra.step==='eleusisAfter'?['予言者になるか、次の人へ','Become Prophet or continue']:end?['配札の得点','Deal score']:['規則に合うカードを並べて実験','Experiment with cards that may match the rule'];
  const rows:NonNullable<RecommendedView['rows']>[number][]=[{label:['正解の列','Accepted sequence'],cards:[...d.main]}];
  for(const x of d.sides)rows.push({label:['正解 '+x.after+'枚目の後の不正解','Rejected after '+x.after],cards:[...x.cards]});
  if(d.pending)rows.push({label:d.pending.noPlay?['ノープレイ：公開した手札','No Play: exposed hand']:['判定待ちの実験','Experiment pending'],cards:[...d.pending.cards]});
  else if(d.noPlayShown.length)rows.push({label:['前回のノープレイ公開札','Last No Play disclosure'],cards:[...d.noPlayShown]});
  const notes:NonNullable<RecommendedView['notes']>[number][]=[{label:['親','Dealer'],value:s.players[s.dealer].name},{label:['予言者','Prophet'],value:d.prophet<0?'—':s.players[d.prophet].name},{label:['正解枚数','Accepted cards'],value:String(d.main.length)},{label:['不正解枚数','Rejected cards'],value:String(d.sides.reduce((x,y)=>x+y.cards.length,0))},{label:['失格まで','Expulsion threshold'],value:d.prophet>=0?String(Math.max(0,30-d.main.length+d.prophetStartMain)):String(Math.max(0,40-d.main.length))},...(d.hint&&d.rule>=0?[{label:ELE_RULES[d.rule].hint,value:''}]:[]),...(revealed&&d.rule>=0?[{label:ELE_RULES[d.rule].label,value:''}]:[])];
  const actionLabels=active?eleActions(s).map(a=>{const label:RecommendedCopy=s.extra.step==='eleusisChoose'?ELE_RULES[a.value!].label:s.extra.step==='eleusisHint'?(a.type==='reveal'?['種類のヒントを出す','Give a category hint']:['ヒントなし','No hint']):s.extra.step==='eleusisPredict'?(a.type==='accept'?['規則に合っている','Correct']:['規則に合っていない','Incorrect']):s.extra.step==='eleusisAfter'?(a.type==='name'?['予言者になる','Become Prophet']:['次の人へ','Continue']):a.type==='pass'?['ノープレイを宣言','Declare No Play']:['実験 '+a.cards!.map(cardLabel).join(' '),'Experiment '+a.cards!.map(cardLabel).join(' ')];return {key:actionKey(a),label};}):[];
  return {phase,rows,notes,actionLabels,multiSelect:s.extra.step==='eleusisPlay',selectionCommands:active&&s.extra.step==='eleusisPlay'?[{action:{type:'play'},min:1,max:4,label:['選んだ順に実験','Experiment in selected order']}]:[]};
 }};
