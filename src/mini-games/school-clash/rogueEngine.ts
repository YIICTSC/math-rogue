/** Original club-themed run economy. No external art, text, or music. */
export type Copy=readonly [string,string,string];
export const ROUTES=[
 {id:'street',icon:'↗',name:['通学路','School road','つうがくろ'],desc:['標準の敵。戦利品と強化を獲得。','Balanced encounter; earn a perk and tokens.','ふつうの てき。きょうかと コイン。'],difficulty:1,count:0,cost:0,heal:0,meter:0,bonus:0},
 {id:'ambush',icon:'⚡',name:['挑戦状','Challenge letter','ちょうせんじょう'],desc:['強敵が増える。報酬コイン＋8、経験の証＋2。','More and tougher rivals; +8 tokens and +2 badges.','つよい てき。コイン＋8、あかし＋2。'],difficulty:1.28,count:1,cost:0,heal:0,meter:0,bonus:8},
 {id:'canteen',icon:'✚',name:['購買部','Canteen','こうばいぶ'],desc:['コイン5枚で体力30回復。敵は少なめ。','Pay 5 tokens to heal 30; a smaller encounter.','コイン5で たいりょく30。てき すくなめ。'],difficulty:.92,count:-1,cost:5,heal:30,meter:0,bonus:0},
 {id:'club',icon:'◆',name:['部室の支援','Club support','ぶしつの しえん'],desc:['コイン4枚で気力50回復。連携の好機。','Spend 4 tokens for 50 gauge; prepare your assist.','コイン4で きりょく50。'],difficulty:1,count:0,cost:4,heal:0,meter:50,bonus:0},
 {id:'shortcut',icon:'◈',name:['旧校舎の抜け道','Hidden passage','ぬけみち'],desc:['敵が少ない代わりに戦利品が減る。','Fewer rivals, fewer tokens.','てきも コインも すくなめ。'],difficulty:.85,count:-1,cost:0,heal:0,meter:0,bonus:-3},
 {id:'rally',icon:'✦',name:['部活対抗戦','Club rivalry','ぶかつ たいこうせん'],desc:['速い敵に囲まれる。報酬コイン＋5。','Fast rivals surround you; +5 tokens.','すばやい てき。コイン＋5。'],difficulty:1.12,count:1,cost:0,heal:0,meter:0,bonus:5},
 {id:'cache',icon:'▣',name:['忘れ物の箱','Lost and found','わすれものの はこ'],desc:['体力を少し消費し、コインと気力を先に得る。','Trade 8 HP for +4 tokens and +20 gauge.','たいりょく8で コイン4と きりょく20。'],difficulty:1,count:0,cost:-4,heal:-8,meter:20,bonus:0},
] as const;
export type RouteId=typeof ROUTES[number]['id'];
export const PERKS=[
 {id:'drive',icon:'拳',name:['熱血の一撃','Hot-blooded strike','ねっけつの いちげき'],desc:['全攻撃の威力＋15%。','All attack damage +15%.','こうげき＋15%。']},
 {id:'tempo',icon:'迅',name:['疾風のリズム','Swift rhythm','しっぷうの リズム'],desc:['攻撃の硬直を短縮（各12%）。','Attack recovery −12% per rank.','こうげきの すき−12%。']},
 {id:'reach',icon:'閃',name:['間合いの達人','Master of distance','まあいの たつじん'],desc:['攻撃範囲＋18%。','Attack reach +18%.','こうげき はんい＋18%。']},
 {id:'boots',icon:'靴',name:['俊足シューズ','Sprint shoes','しゅんそく シューズ'],desc:['移動速度＋15%。','Movement speed +15%.','いどう＋15%。']},
 {id:'heart',icon:'♥',name:['根性の徽章','Badge of grit','こんじょうの バッジ'],desc:['最大体力＋15、体力15回復。','Max HP +15 and heal 15.','さいだい たいりょく＋15。']},
 {id:'armor',icon:'盾',name:['守りの誓い','Oath of defense','まもりの ちかい'],desc:['被ダメージ−12%。','Incoming damage −12%.','うける ダメージ−12%。']},
 {id:'parry',icon:'返',name:['見切りの極意','Read the opening','みきりの ごくい'],desc:['ジャストガード受付＋3フレーム、反撃威力＋6。','Parry window +3 frames; counter +6 damage.','ガードの じかん＋3、はんげき＋6。']},
 {id:'focus',icon:'気',name:['集中の呼吸','Focused breath','しゅうちゅうの こきゅう'],desc:['敵に命中するたび気力＋2。','Gain +2 gauge each hit.','ヒットで きりょく＋2。']},
 {id:'special',icon:'技',name:['必殺の研鑽','Signature training','ひっさつの けんさん'],desc:['必殺技コスト−6、威力＋12%。','Special cost −6; damage +12%.','ひっさつ−6、いりょく＋12%。']},
 {id:'partner',icon:'絆',name:['相棒との絆','Partner bond','あいぼうとの きずな'],desc:['連携技コスト−5、威力＋20%。','Assist cost −5; damage +20%.','れんけい−5、いりょく＋20%。']},
 {id:'recovery',icon:'薬',name:['放課後の活力','After-school vigor','ほうかごの かつりょく'],desc:['敵撃破ごとに体力3回復。','Heal 3 HP per rival defeat.','てきを たおすと たいりょく3。']},
 {id:'combo',icon:'連',name:['連撃のスパイス','Combo spark','れんげきの スパイス'],desc:['3ヒット以上で追加ダメージ、連撃が長持ち。','Bonus damage at 3+ hits; longer combo window.','3ヒットから ダメージが ふえる。']},
 {id:'air',icon:'翔',name:['空中の心得','Aerial discipline','くうちゅうの こころえ'],desc:['ジャンプ中の攻撃＋30%、ジャンプ高度＋8%。','Air attacks +30%; jump height +8%.','ジャンプ こうげき＋30%。']},
 {id:'fortune',icon:'￥',name:['勝利の貯金箱','Victory piggy bank','しょうりの ちょきんばこ'],desc:['撃破ボーナスコイン＋1、強化に役立つ。','Earn +1 token for each rival defeat.','てきごとに コイン＋1。']},
 {id:'burst',icon:'爆',name:['反撃の火花','Counter sparks','はんげきの ひばな'],desc:['ジャストガードで周囲にも反撃ダメージ。','Perfect guards damage nearby rivals too.','ジャストガードで まわりも こうげき。']},
 {id:'snack',icon:'🍙',name:['補給のおにぎり','Rice-ball break','おにぎり'],desc:['体力35回復。使い切り。','Heal 35 HP now; one-time.','たいりょく35 かいふく。']},
 {id:'battery',icon:'◆',name:['気力ドリンク','Energy drink','きりょく ドリンク'],desc:['気力を100回復。使い切り。','Fill gauge to 100; one-time.','きりょくを まんたんに。']},
 {id:'cash',icon:'★',name:['戦利品の山','Bonus tokens','せんりひん'],desc:['コイン8枚を即獲得。使い切り。','Gain 8 tokens now; one-time.','コイン8 まい。']},
] as const;
export type PerkId=typeof PERKS[number]['id'];
export type Permanent='vitality'|'power'|'start'|'guard'|'stock'|'fortune';
export const PERMANENTS=[
 {id:'vitality',icon:'♥',name:['体力の基礎','Stamina foundation','たいりょくの きそ'],desc:['開始最大体力＋10','Starting max HP +10','さいだい たいりょく＋10']},
 {id:'power',icon:'拳',name:['筋力トレーニング','Strength training','きんりょく'],desc:['開始攻撃力＋5%','Starting damage +5%','こうげき＋5%']},
 {id:'start',icon:'気',name:['闘志の準備','Fighting spirit','とうしの じゅんび'],desc:['開始気力＋10','Starting gauge +10','きりょく＋10']},
 {id:'guard',icon:'盾',name:['防御の復習','Defense drills','ぼうぎょの ふくしゅう'],desc:['被ダメージ−5%','Damage taken −5%','うける ダメージ−5%']},
 {id:'stock',icon:'✚',name:['予備の救急箱','Spare first-aid kit','きゅうきゅうばこ'],desc:['開始予備体力＋1本（最大2）','Start with +1 extra life (max 2)','よび たいりょく＋1']},
 {id:'fortune',icon:'￥',name:['部費の積立','Club savings','ぶひの つみたて'],desc:['開始コイン＋3','Start with +3 tokens','コイン＋3']},
] as const;
export type Career={badges:number;rank:Partial<Record<Permanent,number>>;attempts:number;wins:number;best:number;settled:string[]};
export type RouteRecord={stage:number;wave:number;route:RouteId};
export type RogueState={seed:number;nonce:string;ranks:Partial<Record<PerkId,number>>;careerRank:Career['rank'];coins:number;earned:number;route:RouteId|null;path:RouteRecord[];offers:PerkId[];parries:number;perfectWindow:number;guardHeld:boolean;finished:false|true;cadence?:'chapter'|'expedition';};
export const CAREER_KEY='school-clash-rogue-career:v1',CHECKPOINT_KEY='school-clash-rogue-run:v1';
export const emptyCareer=():Career=>({badges:0,rank:{},attempts:0,wins:0,best:0,settled:[]});
const int=(v:unknown,max=999999)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
export function readCareer(raw:string|null):Career{try{const v=JSON.parse(raw||'null');if(!v||typeof v!=='object')return emptyCareer();const out=emptyCareer();out.badges=int(v.badges);out.attempts=int(v.attempts);out.wins=int(v.wins,out.attempts);out.best=int(v.best,1e9);for(const {id} of PERMANENTS)out.rank[id]=int(v.rank?.[id],id==='stock'?2:3);out.settled=Array.isArray(v.settled)?v.settled.filter((x:unknown)=>typeof x==='string'&&x.length<100).slice(-60):[];return out;}catch{return emptyCareer();}}
export function buyPermanent(c:Career,id:Permanent):Career|null{const rank=c.rank[id]||0;if(!PERMANENTS.some(x=>x.id===id)||rank>=(id==='stock'?2:3)||c.badges<3+rank*3)return null;return {...c,badges:c.badges-3-rank*3,rank:{...c.rank,[id]:rank+1}};}
export function settleCareer(c:Career,r:RogueState,won:boolean,score:number):Career{if(c.settled.includes(r.nonce))return c;return {...c,badges:c.badges+r.earned+(won?5:0),attempts:c.attempts+1,wins:c.wins+Number(won),best:Math.max(c.best,Math.floor(score)),settled:[...c.settled,r.nonce].slice(-60)};}
export function newRogue(seed:number,nonce:string,c:Career):RogueState{return {seed:seed>>>0,nonce,ranks:{},careerRank:{...c.rank},coins:5+3*(c.rank.fortune||0),earned:0,route:null,path:[],offers:[],parries:0,perfectWindow:0,guardHeld:false,finished:false,cadence:'expedition'};}
const mix=(x:number)=>{x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;};
export function routeOptions(r:RogueState,stage:number,wave:number):RouteId[]{const n=mix(r.seed^(stage*1973+wave*719+111));const pool=ROUTES.filter(x=>x.id!=='street'&&(wave!==2||x.id!=='shortcut')&&x.cost<=r.coins).map(x=>x.id);const first=pool[n%pool.length];const pool2=pool.filter(x=>x!==first);return ['street',first,pool2[(n>>>9)%pool2.length]];}
export function offerPerks(r:RogueState,stage:number,wave:number):PerkId[]{const pool=PERKS.filter(x=>(r.ranks[x.id]||0)<3).map(x=>x.id);const out:PerkId[]=[];for(let i=0;i<3;i++){let n=mix(r.seed^((stage*(r.cadence==='expedition'?6:3)+wave+1)*6517+i*737));out.push(pool.splice(n%pool.length,1)[0]);}return out;}
export const rank=(r:RogueState|undefined,id:PerkId)=>r?.ranks[id]||0;
export const perm=(r:RogueState|undefined,id:Permanent)=>r?.careerRank[id]||0;
export const maxHp=(r:RogueState|undefined)=>100+rank(r,'heart')*15+perm(r,'vitality')*10;
export const routeDef=(r:RogueState|undefined)=>ROUTES.find(x=>x.id===r?.route)||ROUTES[0];
