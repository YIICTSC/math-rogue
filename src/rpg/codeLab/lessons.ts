import {formatWorldXYZ} from './worldAxes';
import {LAB_DIRECTION_LEGACY, LAB_OPS} from './catalog';
import type { World } from '../engine';
import { inspectMachine } from '../machinery';
import { blockAt } from '../voxel';
import { gridCell, labPosition, literal, query, sameCell, variable, type LabExpr, type LabPosition, type LabProgram, type LabStatement, type LabValue } from './program';
import { labShape } from './shapes';
import type { LabReport } from './runtime';
import type { LabWords } from './catalog';
import type { PracticeLayout } from './coursework';

export type LessonField = 'building' | 'math' | 'science' | 'society' | 'music' | 'information';
export type LessonFixture = 'flat' | 'stone' | 'circuit' | 'rail' | 'store' | 'garden' | 'pets' | 'trench';
export type LessonObjective =
  | {kind:'position';cell:LabPosition}
  | {kind:'blocks';cells:LabPosition[];material:string|null}
  | {kind:'variable';name:string;value:LabValue}
  | {kind:'signal';cell:LabPosition;level:number}
  | {kind:'setting';cell:LabPosition;field:'filter'|'recipe'|'stationSignal';value:string|boolean}
  | {kind:'log';text:string};
export interface LabLesson {
  id: string;
  level: number;
  field: LessonField;
  name: LabWords;
  goal: LabWords;
  hint: LabWords;
  objective: LessonObjective;
  fixture: LessonFixture;
  layout?: PracticeLayout;
  required: string[];
  solution: LabProgram;
  /** A lesson can give a target in XYZ even when its answer uses only movement. */
  showsXYZ?: boolean;
}
export interface LabSample {
  id:string;
  name:LabWords;
  program:LabProgram;
  fixture:LessonFixture;
}
type Draft = LabStatement extends infer T?T extends { id:string }?Omit<T,'id'>:never:never;
const words=(ja:string,en:string,kana:string):LabWords=>[ja,en,kana];
const cell=(x:number,y:number,z:number)=>({x,y,z});
const p=(x:number,y:number,z:number)=>literal(cell(x,y,z));
const q=(name:string,...args:(LabExpr|LabValue)[])=>query(name,...args.map(v=>v&&typeof v==='object'&&'kind' in v?v:literal(v as LabValue)));
const s=(name:string,...args:(LabExpr|LabValue)[]):Draft=>({kind:'do',expr:q(name,...args)});
const set=(name:string,expr:LabExpr):Draft=>({kind:'set',name,expr});
const forward=()=>s('stepForward');
const right=()=>s('turnRight');
const left=()=>s('turnLeft');
const lay=()=>s('layForward');
const relativeHint=words('「前」はガクロイドが向いている方。画面の視点を回しても変わらないよ。','Forward means where Gakuroid is facing, even if you orbit the camera.','「まえ」は ガクロイドが むいて いる ほう。がめんを まわしても かわらないよ。');
const mover=(f=1,r=0,u=0)=>s('move',f,r,u);
const loop=(n:number,...body:Draft[]):Draft=>({kind:'repeat',test:literal(n),body:body as LabStatement[]});
const test=(condition:LabExpr,onTrue:Draft[],onFalse:Draft[]=[]):Draft=>({kind:'if',test:condition,body:onTrue as LabStatement[],otherwise:onFalse as LabStatement[]});
const fn=(name:string,...args:LabExpr[]):LabExpr=>({kind:'function',name,args});
function numberStatements(program:LabProgram) {
  let id=0;
  const visit=(rows:LabStatement[])=>rows.forEach(s=>{
    s.id='lab-'+(++id);
    if('body' in s)visit(s.body);
    if('otherwise' in s)visit(s.otherwise);
  });
  const out=structuredClone(program);
  out.handlers.forEach(h=>visit(h.body));out.functions.forEach(f=>visit(f.body));
  return out;
}
function program(stmts:Draft[], functions:LabProgram['functions']=[], event:LabProgram['handlers'][number]['event']='run'):LabProgram {
  return numberStatements({version:1,handlers:[{event,body:stmts as LabStatement[]}],functions});
}
export const LAB_LESSONS:LabLesson[]=[];
function lesson(level:number,field:LessonField,name:LabWords,goal:LabWords,hint:LabWords,objective:LessonObjective,
  code:Draft[]|LabProgram,fixture:LessonFixture='flat',required:string[]=[]){
  const entry:LabLesson={id:'lab-'+String(LAB_LESSONS.length+1).padStart(3,'0'),level,field,name,goal,hint,objective,fixture,required,
    solution:Array.isArray(code)?program(code):code};
  LAB_LESSONS.push(entry);
  return entry;
}
const reachHint=words('ガクロイドを呼び、北から時計回りに向きを考えよう。','Call Gakuroid. Directions turn clockwise from north.','ガクロイドを よんで、きたから とけいまわりに むきを かんがえよう。');
// The first three lessons use relative directions. The fourth is the first
// lesson that gives the destination as fixed X/Y/Z coordinates.
export const LAB_FIRST_XYZ_LESSON_ID='lab-004';

function valueUsesXYZ(value:LabValue):boolean {
  return labPosition(value)||Array.isArray(value)&&value.some(valueUsesXYZ);
}
function expressionUsesXYZ(expr:LabExpr):boolean {
  if(expr.kind==='value')return valueUsesXYZ(expr.value);
  if(!('args' in expr))return false;
  const op=expr.kind==='op'?LAB_OPS[expr.name]:undefined;
  return op?.output==='position'||op?.inputs.includes('position')===true||expr.args.some(expressionUsesXYZ);
}
function statementUsesXYZ(step:LabStatement):boolean {
  return ('expr' in step&&expressionUsesXYZ(step.expr))||('test' in step&&expressionUsesXYZ(step.test))||
    ('begin' in step&&(expressionUsesXYZ(step.begin)||expressionUsesXYZ(step.end)))||
    ('list' in step&&expressionUsesXYZ(step.list))||('body' in step&&step.body.some(statementUsesXYZ))||
    ('otherwise' in step&&step.otherwise.some(statementUsesXYZ));
}
export function programUsesXYZ(program?:LabProgram):boolean {
  return !!program&&(program.handlers.some(handler=>!!handler.cell||handler.body.some(statementUsesXYZ))||
    program.functions.some(fn=>fn.body.some(statementUsesXYZ)));
}
export function lessonUsesXYZ(lesson?:LabLesson):boolean {
  if(!lesson)return false;
  const {objective}=lesson;
  return !!lesson.showsXYZ||objective.kind==='signal'||objective.kind==='setting'||
    objective.kind==='variable'&&valueUsesXYZ(objective.value)||programUsesXYZ(lesson.solution);
}

const moveGoals: [LabWords,number,number,Draft[]][]=[
  [words('はじめの一歩','First step','はじめの いっぽ'),30,28,[forward()]],
  [words('手紙を西へ','Letter to the west','てがみを にしへ'),29,29,[left(),forward()]],
  [words('東の受付','East desk','ひがしの うけつけ'),31,29,[right(),forward()]],
  [words('北の観測所','Northern lookout','きたの かんそくじょ'),30,27,[mover(),mover()]],
  [words('角の落とし物','Lost parcel at the corner','かどの おとしもの'),29,28,[mover(),mover(0,-1)]],
  [words('坂の案内係','Slope guide','さかの あんないがかり'),31,28,[mover(0,1),mover()]],
  [words('南へ折り返し','Turn for the south','みなみへ おりかえし'),31,30,[s('face',1),mover(),s('turn',1),mover()]],
  [words('三つ曲がる小道','Three turns','みっつ まがる こみち'),28,28,[s('turn',3),mover(),mover(),s('turn',1),mover()]],
  [words('目印へ小ジャンプ','A hop to the marker','めじるしへ ジャンプ'),30,28,[s('jump')]],
  [words('遠足の集合場所','Field trip rendezvous','えんそくの しゅうごうばしょ'),32,28,[mover(0,1),mover(0,1),mover()]],
];
const firstGoals=[
  words('ガクロイドを呼んで、前に1マス進もう。','Call Gakuroid and move forward one tile.','ガクロイドを よんで、まえに 1 マス すすもう。'),
  words('左をむいて、前に1マス進もう。','Turn left and move forward one tile.','ひだりを むいて、まえに 1 マス すすもう。'),
  words('右をむいて、前に1マス進もう。','Turn right and move forward one tile.','みぎを むいて、まえに 1 マス すすもう。'),
];
for(const [i,[name,x,z,code]] of moveGoals.entries()){
  const goal=words(`ガクロイドを X ${x}、Y ${-z}、Z 0 に移動させよう。`,`Move Gakuroid to X ${x}, Y ${-z}, Z 0.`,
    `ガクロイドを X ${x}、Y ${-z}、Z 0 へ うごかそう。`);
  const entry=lesson(1,'information',name,firstGoals[i]??goal,i<3?relativeHint:reachHint,{kind:'position',cell:cell(x,0,z)},[s('summon'),...code]);
  if(i>=3)entry.showsXYZ=true;
}
const tileIdeas:[LabWords,string,number,number][]=[
  [words('足場の目印','Plank marker','あしばの めじるし'),'plank',29,28],
  [words('図書室の石柱','Library stone post','としょしつの はしら'),'stonebrick',31,28],
  [words('窓にガラス','A glass window','まどの ガラス'),'glass',29,30],
  [words('かまどの台','Furnace stand','かまどの だい'),'cobble',31,30],
  [words('まちの照明','Street lantern','まちの あかり'),'crystal_lamp',32,29],
  [words('牧場の柵','Ranch fence','ぼくじょうの さく'),'fence',28,29],
];
for(const [name,material,x,z] of tileIdeas){
  const at=cell(x,0,z);
  lesson(1,'building',name,words(`${formatWorldXYZ(at)} に ${material} を置こう。`,`Place ${material} at ${formatWorldXYZ(at)}.`,
    `${formatWorldXYZ(at)} に ${material} を おこう。`),words('建築から座標と素材のブロックを組み合わせよう。','Use the Build category and combine a position with a material.','けんちくの ブロックに ざひょうと そざいを つなごう。'),
  {kind:'blocks',cells:[at],material},[s('summon'),s('placeAt',at,material)]);
}
lesson(1,'building',words('石を一つ掘る','First excavation','いしを ひとつ ほる'),
  words('目の前の石を採掘しよう。','Mine the stone in front of Gakuroid.','まえの いしを ほろう。'),reachHint,
  {kind:'blocks',cells:[cell(30,0,28)],material:null},[s('summon'),s('mine')],'stone');

const patterns:[LabWords,string,LabPosition,string,boolean][]=[
  [words('正方形の花壇','Square flower bed','せいほうけいの かだん'),'square',cell(3,1,3),'dirt',true],
  [words('作業小屋の床','Workshop floor','こやの ゆか'),'rectangle',cell(4,1,2),'plank',false],
  [words('三角形の旗台','Triangle plinth','さんかくけいの かざり'),'triangle',cell(3,1,3),'sandstone',false],
  [words('六辺の広場','Six-sided plaza','ろっかくけいの ひろば'),'polygon',cell(4,1,3),'granite',true],
  [words('噴水の円周','Fountain border','ふんすいの まわり'),'circle',cell(4,1,4),'stonebrick',true],
  [words('半円の花壇','Crescent border','はんえんの かだん'),'arc',cell(4,1,4),'mossybrick',true],
  [words('地下室の壁','Cellar wall','ちかしつの かべ'),'wall',cell(4,2,1),'cobble',false],
  [words('木造の見張り塔','Timber tower','きの みはりだい'),'pillar',cell(1,4,1),'wood',false],
  [words('研究室の階段','Laboratory stairs','けんきゅうしつの かいだん'),'stairs',cell(2,3,3),'stonebrick',false],
  [words('港の荷台','Harbor platform','みなとの にだい'),'box',cell(3,2,2),'plank',false],
  [words('ピラミッドの模型','Model pyramid','ピラミッドの もけい'),'pyramid',cell(3,3,3),'sandstone',false],
  [words('丸い集会所','Round meeting hall','まるい しゅうかいじょ'),'cylinder',cell(3,2,3),'stonebrick',true],
  [words('展望台のとんがり屋根','Lookout cone','てんぼうだいの やね'),'cone',cell(3,3,3),'plank',false],
  [words('温室のドーム','Glass dome','おんしつの ドーム'),'dome',cell(3,3,3),'glass',true],
  [words('石の立方体','Stone cube','いしの りっぽうたい'),'cube',cell(2,2,2),'polishedstone',false],
  [words('球体のモニュメント','Spherical monument','たまの モニュメント'),'sphere',cell(3,3,3),'cobble',false],
  [words('らせんの足場','Spiral steps','らせんの あしば'),'spiral',cell(3,3,3),'plank',false],
];
const buildHint=words('図形ブロックの大きさは 横X・奥行きY・高さZ の順。図形を同じマスへ二度置かないようにしよう。',
  'Shape sizes are width X, depth Y, then height Z. Avoid placing two blocks in the same space.','かたちの おおきさは よこX・おくゆきY・たかさZ の じゅん。おなじ ところに にかい おかないように しよう。');
const base=cell(28,0,26);
// Summon faces north. Approach the same original 4×2 / 3×3 / tower footprint from its south edge.
const approach=()=>[s('summon'),forward(),forward(),left(),forward(),forward(),right()];
const startingTile=(material:string)=>[...approach(),s('select',material),s('placeDirection','forward'),forward(),right()];
const beginnerPatterns:Record<string,{steps:()=>Draft[];goal:LabWords}> = {
  rectangle:{steps:()=>[...startingTile('plank'),lay(),lay(),lay(),right(),lay(),right(),lay(),lay(),lay()],
    goal:words('前に進みながら板を敷こう。右をむいて、4マスの列を2本つなごう。','Lay planks as you move forward. Turn right to join two rows of four.','まえに すすみながら いたを しこう。みぎを むいて、4 マスの れつを 2 ほん つなごう。')},
  square:{steps:()=>[...startingTile('dirt'),loop(3,lay(),lay(),right()),lay()],
    goal:words('前に2マス進みながら土を敷き、右をむく。繰り返して正方形のふちを作ろう。','Build forward twice, then turn right. Repeat to make the square border.','まえに 2 マス すすみながら つちを しき、みぎを むく。くりかえして せいほうけいの ふちを つくろう。')},
  pillar:{steps:()=>[...approach(),forward(),s('select','wood'),loop(4,s('stepUp'),s('placeDirection','down'))],
    goal:words('「上に1段」で上がり、下に木を置く。4回繰り返そう。','Go up one level, then place wood beneath you. Repeat four times.','「うえに 1 だん」で あがり、したに きを おく。4 かい くりかえそう。')},
};
const coordinateGoal=words('地図と同じ向きの座標で、4×2の床を作ろう。始点は (28, −26, 0)。東へXを3増やし、2列目は南へ1マスなのでYを1減らす。','Build a 4×2 floor using map axes. Start at (28, −26, 0), add 3 to X eastward, then subtract 1 from Y for the second row, one tile south.','ちずと おなじ むきの XYZ で 4×2 の ゆかを つくろう。(28, −26, 0) から ひがしへ X を 3 ふやし、つぎの れつは みなみへ 1 マス、Y を 1 へらす。');
const worldFloor=()=>[s('summon'),s('line',base,cell(31,0,26),'plank'),s('line',cell(28,0,27),cell(31,0,27),'plank')];
for(const [name,shape,size,material,hollow] of patterns){
  const target=labShape(shape,base,size,hollow);
  const lineOf=(dx:number,dz:number)=>s('line',q('builderCell'),q('offset',q('builderCell'),cell(dx,0,dz)),material);
  const tower=shape==='pillar', rows=shape==='rectangle', wall=shape==='wall';
  const beginner=beginnerPatterns[shape];
  const repeating=tower||rows||wall;
  const work=repeating?[s('setBuilder',base),loop(rows?size.z:size.y,
    tower?s('placeAt',q('builderCell'),material):lineOf(size.x-1,0),
    s('moveBuilder',rows?-1:0,0,rows?0:1))]:[s('shape',shape,base,size,material,hollow)];
  lesson(2,'math',name,beginner?.goal??words(`${formatWorldXYZ(base)} を基準に ${[size.x,size.z,size.y].join(', ')} の ${shape} を ${material} で作ろう。${repeating?'繰り返しを使おう。':hollow?'中を空けよう。':''}`,
    `Build a ${shape} with size ${[size.x,size.z,size.y].join(', ')} at ${formatWorldXYZ(base)} using ${material}.${repeating?' Use a loop.':hollow?' Leave it hollow.':''}`,
    `${formatWorldXYZ(base)} から ${[size.x,size.z,size.y].join(', ')} の ${shape} を ${material} で つくろう。${repeating?'くりかえしを つかおう。':hollow?'なかを あけよう。':''}`),beginner?relativeHint:buildHint,
  {kind:'blocks',cells:target,material},beginner?.steps()??[s('summon'),s('go',cell(30,0,25)),...work],'flat',(beginner?tower:repeating)?['repeat']:[]);
}
lesson(2,'building',words('十マスの歩道','Ten-tile walkway','じゅうマスの ほどう'),
  words('掘り溝の10マスを木の板でつなごう。繰り返しを使って渡ってみよう。','Bridge ten trench tiles with planks. Use a loop to cross.',
    'ほった みぞの 10 マスを いたで つなごう。くりかえしで わたろう。'),reachHint,
  {kind:'blocks',cells:Array.from({length:10},(_,i)=>cell(30,-1,28-i)),material:'plank'},
  [s('summon'),s('select','plank'),loop(10,s('moveBuild',1))],'trench',['repeat']);

const checkTasks:[LabWords,LabExpr,LabValue,string,LessonFixture][]=[
  [words('石の有無','Stone detector','いしが あるかな'),q('equal',q('block',cell(30,0,28)),'stone'),true,'stone','stone'],
  [words('空き地の調査','Empty lot','あきちの ちょうさ'),q('empty',cell(30,0,28)),true,'open','flat'],
  [words('暗いときだけ','Only at night','くらい ときだけ'),q('not',q('powered',cell(32,0,27))),true,'dark','circuit'],
  [words('水分チェック','Soil moisture','つちの みず'),q('equal',q('moisture',cell(31,0,29)),0),true,'dry','garden'],
  [words('育った麦','Ripe wheat','そだった むぎ'),q('ripe',cell(31,0,29)),true,'ripe','garden'],
  [words('出発前の駅','Station ready','はっしゃまえの えき'),q('equal',q('station',cell(30,0,27)),'arrived'),true,'boarding','rail'],
  [words('石材の在庫','Stone supply','いしの ざいこ'),q('atLeast',q('inventory',cell(31,0,27),'cobble'),4),true,'stock','store'],
  [words('ゲートを診断','Gate inspection','とびらの てんけん'),q('not',q('deviceOpen',cell(31,0,28))),true,'closed','circuit'],
  [words('収納にもう一箱','One more box','もう ひとはこ'),q('roomInChest',cell(31,0,27)),true,'room','store'],
  [words('苗の名前','Crop label','なえの なまえ'),q('equal',q('crop',cell(31,0,29)),'wheat'),true,'wheat','garden'],
  [words('工具の余裕','Check supplies','どうぐの じゅんび'),q('more',q('bag','plank'),10),true,'planks','flat'],
  [words('立体の高さ','Check vertical axis','たかさの じく'),q('equal',q('heightZ',cell(7,2,9)),2),true,'height','flat'],
  [words('動ける空間','Robot clearance','うごける ばしょ'),q('and',q('empty',cell(29,0,29)),q('empty',cell(29,1,29))),true,'clear','flat'],
  [words('雨天の判断','Weather decision','てんきの はんだん'),q('different',q('weather'),'storm'),true,'safe','flat'],
  [words('位置を確かめる','Check my location','いま いる ばしょ'),q('reached',cell(30,0,30)),true,'here','flat'],
  [words('季節の案内','Season guide','きせつの あんない'),q('equal',q('season'),'spring'),true,'spring','flat'],
  [words('体力を確かめる','Check vitality','たいりょくを みる'),q('more',q('hp'),0),true,'ready','flat'],
];
for(const [name,condition,expected,result,fixture] of checkTasks){
  const goal=words(`ワールドの状態を調べ、正しいときに判定結果 ${result} を表示しよう。`,
    `Check the world and show ${result} when the condition holds.`,`せかいを しらべて、ほんとうなら ${result} を みせよう。`);
  lesson(3,'science',name,goal,words('センサーの値を「もし」につなぐと、値で行動を変えられる。','Connect a sensor value to If to choose what happens.',
    'センサーの あたいを「もし」に つなぐと、うごきを かえられる。'),{kind:'log',text:result},[
    test(expected===true?condition:q('not',condition),[s('message',result)],[s('message','retry')]),
  ],fixture,['if']);
}

const maths:[LabWords,LabExpr,LabValue,string][]=[
  [words('階段の段数','Stair count','かいだんの だんすう'),q('add',5,7),12,'5 + 7'],
  [words('運搬の余り','Cargo remainder','にもつの あまり'),q('mod',29,6),5,'29 % 6'],
  [words('床面積','Floor area','ゆかの めんせき'),q('mul',6,4),24,'6 × 4'],
  [words('倉庫の体積','Storage volume','そうこの たいせき'),q('mul',q('mul',3,4),5),60,'3 × 4 × 5'],
  [words('時速を計算','Speed from distance','はやさを はかる'),q('div',48,3),16,'48 ÷ 3'],
  [words('高低差','Height difference','たかさの ちがい'),q('abs',q('sub',-4,6)),10,'|-4 − 6|'],
  [words('正方形の一辺','Square side length','せいほうけいの いっぺん'),q('sqrt',81),9,'√81'],
  [words('時間を丸める','Round minutes','じかんを まるめる'),q('round',17.6),18,'round(17.6)'],
  [words('支柱の高さ','Pillar height','はしらの たかさ'),q('heightZ',cell(6,8,2)),8,'Z of (6, −2, 8)'],
  [words('案内標の場所','Sign coordinate','かんばんの ばしょ'),q('offset',cell(30,0,29),cell(-2,3,-5)),cell(28,3,24),'(30, −29, 0) + (−2, 5, 3)'],
  [words('公園を横切る','Across the park','こうえんを よこぎる'),q('distance',cell(3,0,4),cell(0,0,0)),5,'distance (3, −4, 0), (0, 0, 0)'],
  [words('梁の材木','Beam length','はりの ながさ'),q('min',16,12),12,'min(16, 12)'],
  [words('頂上の標高','Highest summit','いちばん たかい ばしょ'),q('max',23,32),32,'max(23, 32)'],
  [words('二進の桁','A binary place','にしんすうの くらい'),q('pow',2,7),128,'2^7'],
  [words('信号音のラベル','Signal label','あいずの なまえ'),q('join','Track ','A'),'Track A','"Track " + "A"'],
  [words('張り紙の文字数','Sign length','かんばんの もじすう'),q('textLength','Gakuroid'),8,'length("Gakuroid")'],
  [words('入り口からの座標','Relative to the door','いりぐちからの ざひょう'),q('relativeXYZ',1,3,2),cell(31,2,27),'offset from me (1, 3, 2)'],
  [words('数字を読める形に','Read a number string','もじから かずへ'),q('asNumber','407'),407,'number("407")'],
];
for(const [name,expr,value,notation] of maths){
  lesson(4,'math',name,words(`${notation} の値を変数 result に入れよう。`,`Store the result of ${notation} in result.`,
    `${notation} の あたいを へんすう result に いれよう。`),words('計算ブロックを変数に入れ、実行後に下の値を確かめよう。',
    'Set a variable with a calculation block, then look at the debugger.','けいさんを へんすうに いれて、うごいた あとの あたいを みよう。'),
  {kind:'variable',name:'result',value},[set('result',expr)],'flat',['set']);
}

const machineTasks:[LabWords,Draft[],LessonObjective,LessonFixture][]=[
  [words('信号を送る','Send a signal','あいずを おくる'),[s('portOut',cell(31,0,27),0,15),s('wait',1)],{kind:'signal',cell:cell(31,0,26),level:15},'circuit'],
  [words('右側の街灯','Right-side lamp','みぎの あかり'),[s('portOut',cell(31,0,27),1,9),s('wait',1)],{kind:'signal',cell:cell(32,0,27),level:9},'circuit'],
  [words('左側の表示板','Left-side indicator','ひだりの あいず'),[s('portOut',cell(31,0,27),2,5),s('wait',1)],{kind:'signal',cell:cell(30,0,27),level:5},'circuit'],
  [words('短い点灯','Short flash','みじかい あかり'),[s('pulse',cell(31,0,27),0,12,1),s('wait',2)],{kind:'signal',cell:cell(31,0,26),level:0},'circuit'],
  [words('信号を消す','Clear a signal','あいずを けす'),[s('portOut',cell(31,0,27),0,0),s('wait',1)],{kind:'signal',cell:cell(31,0,26),level:0},'circuit'],
  [words('レバーで扉を開く','Open a gate with a lever','レバーで とびらを あける'),[s('useDevice',cell(29,0,27)),s('wait',1)],{kind:'signal',cell:cell(29,0,26),level:15},'circuit'],
  [words('駅の発車待ち','Hold the train','でんしゃを まつ'),[s('stationSignal',cell(30,0,27))],{kind:'setting',cell:cell(30,0,27),field:'stationSignal',value:true},'rail'],
  [words('石を仕分ける','Sort cobblestone','まるいしを わける'),[s('summon'),s('filter',cell(32,0,27),'cobble')],{kind:'setting',cell:cell(32,0,27),field:'filter',value:'cobble'},'store'],
  [words('木材を仕分ける','Sort planks','もくざいを わける'),[s('summon'),s('filter',cell(32,0,27),'plank')],{kind:'setting',cell:cell(32,0,27),field:'filter',value:'plank'},'store'],
  [words('鉄の精錬を選ぶ','Choose iron smelting','てつを つくる'),[s('recipe',cell(31,0,28),'iron_ingot')],{kind:'setting',cell:cell(31,0,28),field:'recipe',value:'iron_ingot'},'store'],
  [words('畑の収穫','Harvest an allotment','はたけの しゅうかく'),[s('harvest',cell(31,0,29)),set('result',q('crop',cell(31,0,29)))],{kind:'variable',name:'result',value:''},'garden'],
  [words('畑に水をやる','Water an allotment','はたけに みずを やる'),[s('water',cell(31,0,29)),set('result',q('moisture',cell(31,0,29)))],{kind:'variable',name:'result',value:1},'garden'],
  [words('予定を読み上げる','Announce departure','はっしゃを あんない'),[s('message','Platform 2'),s('sound',12)],{kind:'log',text:'Platform 2'},'rail'],
  [words('荷物の個数を調べる','Count a delivery','にもつを かぞえる'),[set('result',q('inventory',cell(31,0,27),'cobble'))],{kind:'variable',name:'result',value:6},'store'],
  [words('飼育の手伝い','Help at the ranch','ぼくじょうの おてつだい'),[s('feed','pet-lab'),set('result',q('hunger','pet-lab'))],{kind:'variable',name:'result',value:false},'pets'],
  [words('二種類の信号','Two independent outputs','ふたつの あいず'),[s('portOut',cell(31,0,27),0,7),s('portOut',cell(31,0,27),1,3),s('wait',1),
    set('result',q('add',q('signal',cell(31,0,26)),q('signal',cell(32,0,27))))],{kind:'variable',name:'result',value:10},'circuit'],
];
for(const [name,code,objective,fixture] of machineTasks){
  const goal=objective.kind==='variable'?String(JSON.stringify(objective.value)):objective.kind==='signal'?`${formatWorldXYZ(objective.cell)} · ${objective.level}`:
    objective.kind==='setting'?`${formatWorldXYZ(objective.cell)} · ${objective.value}`:objective.kind==='log'?objective.text:'';
  lesson(5,['rail','store'].includes(fixture)?'society':fixture==='circuit'?'science':'information',name,
    words(`実習設備で ${goal} を実現する処理を関数にしよう。`,`Use a function to achieve ${goal} with the training equipment.`,
      `れんしゅうの そうちで ${goal} に なる うごきを かんすうに しよう。`),
    words('関数ブロックの中に手順を置き、実行イベントからその関数を呼ぼう。','Build the procedure inside a function and call it from the run event.',
      'かんすうに てじゅんを いれて、じっこうの イベントから よぼう。'),objective,
    program([{kind:'do',expr:fn('service')}],[{name:'service',parameters:[],body:code as LabStatement[]}]),fixture,['function']);
}

const advanced:[LabWords,LabExpr,LabValue,string][]=[
  [words('荷物番号を追記','Append a parcel ID','にもつ ばんごうを たす'),q('append',[2,5,8],11),[2,5,8,11],'[2,5,8] + 11'],
  [words('点検済みの設備を外す','Remove inspected equipment','てんけんした そうちを のぞく'),q('remove',['gate','lamp','rail'],1),['gate','rail'],'remove 1 from [gate,lamp,rail]'],
  [words('駅の順番を引く','Look up the station','えきの じゅんばん'),q('item',['N','E','S','W'],2),'S','[N,E,S,W][2]'],
  [words('小包の本数','Count packages','こづつみを かぞえる'),q('length',[3,6,12,15,21]),5,'length([3,6,12,15,21])'],
  [words('在庫量を並べ替える','Sort stock levels','ざいこを ならべかえる'),q('sort',[32,4,17,1,9]),[1,4,9,17,32],'sort([32,4,17,1,9])'],
  [words('作業順の探索','Find a task','さぎょうを さがす'),q('find',['mine','build','press','carry'],'press'),2,'find press in [mine,build,press,carry]'],
  [words('追加注文の優先度','Compare priorities','ゆうせんを くらべる'),q('and',q('atLeast',8,5),q('less',3,4)),true,'8 >= 5 AND 3 < 4'],
  [words('二値信号を反転','Invert a binary signal','あいずを はんてん'),q('not',true),false,'NOT true'],
  [words('どちらの線も可','Either line works','どちらの せんも いい'),q('or',false,true),true,'false OR true'],
  [words('座標が一致','Match coordinates','ざひょうが おなじ'),q('equal',cell(1,2,3),q('offset',cell(1,1,1),cell(0,1,2))),true,'(1, −3, 2) == (1, −1, 1) + (0, −2, 1)'],
  [words('角度から高さ','Height from angle','かくどから たかさ'),q('round',q('mul',10,q('sin',30))),5,'round(10 × sin(30°))'],
  [words('水平距離の投影','Horizontal projection','よこの きょり'),q('round',q('mul',20,q('cos',60))),10,'round(20 × cos(60°))'],
  [words('斜面の比率','Slope ratio','さかの わりあい'),q('round',q('tan',45)),1,'round(tan(45°))'],
  [words('得点と表示文字列','Score caption','とくてんの もじ'),q('join','Score ',q('asText',q('add',19,8))),'Score 27','"Score " + text(19 + 8)'],
  [words('マス目を比較する','Compare grid distances','マスの きょりを くらべる'),q('more',q('distance',cell(0,0,0),cell(12,0,0)),q('distance',cell(0,0,0),cell(8,6,0))),true,'distance (12, 0, 0) > distance (8, 0, 6)'],
];
for(const [name,expr,value,notation] of advanced){
  lesson(6,'information',name,words(`${notation} の結果を返す関数を作り、戻り値を result に入れよう。`,
    `Return the result of ${notation} from a function and store it in result.`,`${notation} を かえす かんすうを つくり、result に いれよう。`),
  words('実行できたらJavaScript、Python表示と見比べよう。配列の最初の番号は0。','Compare the JavaScript and Python views. The first list index is 0.',
    'うごいたら JavaScript と Python を みくらべよう。リストの はじめは 0。'),
  {kind:'variable',name:'result',value},program([set('result',fn('compute'))],
    [{name:'compute',parameters:[],body:[{kind:'return',expr} as LabStatement]}]),'flat',['function','return']);
}

// Append the new lesson before sorting the visible list: stored IDs are not renumbered.
const xyzName=words('作業小屋の床：世界のXYZ','Workshop floor: world XYZ','こやの ゆか：せかいの XYZ');
export const LAB_WORLD_FLOOR_LESSON=lesson(2,'math',xyzName,coordinateGoal,
  words('線のブロックで (28, −26, 0) → (31, −26, 0) をつなごう。次は Y が −27 の列。Z は高さなのでどちらも 0。','Use Line blocks to connect (28, −26, 0) to (31, −26, 0), then repeat at Y = −27. Height Z stays 0.','せんの ブロックで (28, −26, 0) から (31, −26, 0) を つなごう。つぎは Y が −27 の れつ。たかさ Z は どちらも 0。'),
  {kind:'blocks',cells:labShape('rectangle',base,cell(4,1,2),false),material:'plank'},worldFloor(),'flat');
const beginnerOrder=['Workshop floor','Square flower bed','Timber tower',xyzName[1]];
const approachOrder=(en:string)=>{const i=beginnerOrder.indexOf(en);return i<0?beginnerOrder.length:i;};
LAB_LESSONS.sort((a,b)=>a.level-b.level||approachOrder(a.name[1])-approachOrder(b.name[1]));

export function lessonPassed(lesson:LabLesson,world:World,id:string,report:LabReport|undefined) {
  if(!report||report.status!=='done'&&report.status!=='armed'||report.error||
    !lesson.required.every(tag=>report.used?.some(used=>used===tag||LAB_DIRECTION_LEGACY[used]===tag||tag==='turn'&&used==='faceDirection')))return false;
  const result=lesson.objective;
  if(result.kind==='position'){
    const robot=world.players[id]?.codeLabAgent;
    return !!robot&&sameCell(gridCell(robot.cell),result.cell);
  }
  if(result.kind==='blocks')return result.cells.every(p=>blockAt(world,p.x,p.y,p.z)===result.material);
  if(result.kind==='log')return report.logs.includes(result.text);
  if(result.kind==='variable')return JSON.stringify(report.variables.find(([name])=>name===result.name)?.[1])===JSON.stringify(result.value);
  const {x,y,z}=result.cell,device=inspectMachine(world,x,y,z).device;
  return result.kind==='signal'?device?.signal===result.level:device?.[result.field]===result.value;
}

const sampleFor=(name:LabWords,code:Draft[]|LabProgram,fixture:LessonFixture='flat'):LabSample=>({
  id:name[1].toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,fixture,program:Array.isArray(code)?program(code):code,
});
const patternSamples=patterns.map(([name,shape,size,material,hollow])=>sampleFor(name,
  beginnerPatterns[shape]?.steps()??[s('summon'),s('go',cell(30,0,25)),s('shape',shape,base,size,material,hollow)])).sort((a,b)=>approachOrder(a.name[1])-approachOrder(b.name[1]));
patternSamples.splice(3,0,sampleFor(xyzName,worldFloor()));
const game=(seconds:number,...body:Draft[])=>program([s('gameStart',seconds),...body],[],'start');
export const LAB_SAMPLES:LabSample[]=[
  ...patternSamples,
  sampleFor(words('十マスの道','Ten-tile road','じゅうマスの みち'),[s('summon'),s('select','plank'),loop(10,s('moveBuild',1))],'trench'),
  sampleFor(words('小さな家','Little house','ちいさな いえ'),[s('summon'),s('go',cell(30,0,25)),s('shape','box',base,cell(3,3,3),'plank',true)]),
  sampleFor(words('学校の玄関','School entrance','がっこうの げんかん'),[s('summon'),s('go',cell(30,0,25)),s('shape','wall',base,cell(3,2,1),'stonebrick',false),s('mineAt',cell(29,0,26))]),
  sampleFor(words('石橋','Stone bridge','いしの はし'),[s('summon'),s('select','stonebrick'),loop(7,s('moveBuild',1))],'trench'),
  sampleFor(words('城壁','Castle wall','しろの かべ'),[s('summon'),s('go',cell(30,0,25)),s('shape','wall',base,cell(4,3,1),'cobble',false)]),
  sampleFor(words('迷路タイムアタック','Maze time trial','めいろ タイムアタック'),
    game(60,s('summon'),s('shape','wall',cell(28,0,27),cell(2,2,1),'wood',false),s('goal',cell(28,0,26)))),
  sampleFor(words('宝探し','Treasure hunt','たからさがし'),game(60,s('checkpoint',cell(30,0,28),'pearl'),s('checkpoint',cell(31,0,27),'ruby'),s('goal',cell(32,0,26)))),
  sampleFor(words('段差アスレチック','Parkour course','だんさ アスレチック'),
    game(45,s('summon'),mover(),s('shape','stairs',base,cell(2,2,2),'stonebrick',false),s('goal',cell(29,2,27)))),
  sampleFor(words('自動ドア','Automatic door','じどう ドア'),[s('useDevice',cell(29,0,27)),s('wait',1)],'circuit'),
  sampleFor(words('自動照明','Automatic light','じどう しょうめい'),[s('portOut',cell(31,0,27),0,15),s('wait',1)],'circuit'),
  sampleFor(words('信号機','Traffic signals','しんごうき'),[s('portOut',cell(31,0,27),0,15),s('wait',2),s('portOut',cell(31,0,27),0,0),s('pulse',cell(31,0,27),1,15,2)],'circuit'),
  sampleFor(words('踏切','Rail crossing','ふみきり'),[s('stationSignal',cell(30,0,27)),s('wait',2),s('stationSignal',cell(30,0,27))],'rail'),
  sampleFor(words('昇降台','Lift platform','しょうこうだい'),[s('pulse',cell(31,0,27),1,15,2)],'circuit'),
  sampleFor(words('自動鉄道','Automatic train','じどう てつどう'),[s('cartRoute',cell(30,0,27),cell(34,0,27)),s('cartStart',cell(30,0,27))],'rail'),
  sampleFor(words('駅の巡回','Station circuit','えきの じゅんかい'),[s('cartSchedule',cell(30,0,27),literal([cell(30,0,27),cell(34,0,27)]),3),s('cartStart',cell(30,0,27))],'rail'),
  sampleFor(words('自動農場','Automatic farm','じどう のうじょう'),[test(q('ripe',cell(31,0,29)),[s('harvest',cell(31,0,29))])],'garden'),
  sampleFor(words('自動給餌','Automatic feeding','じどう きゅうじ'),[test(q('hunger','pet-lab'),[s('feed','pet-lab')])],'pets'),
  sampleFor(words('自動精錬','Automatic furnace','じどう せいれん'),[s('recipe',cell(31,0,28),'iron_ingot'),s('wait',5)],'store'),
  sampleFor(words('自動仕分け倉庫','Sorting warehouse','じどう しわけ そうこ'),[s('summon'),s('filter',cell(32,0,27),'cobble')],'store'),
  sampleFor(words('在庫管理','Inventory check','ざいこ チェック'),[test(q('less',q('inventory',cell(31,0,27),'cobble'),10),[s('message','Please refill the stock.')])],'store'),
  sampleFor(words('自動噴水','Automatic fountain','じどう ふんすい'),[s('pulse',cell(31,0,27),2,15,3)],'circuit'),
  sampleFor(words('魔晶のメロディ','Crystal melody','ましょうの メロディ'),[loop(2,s('sound',3),s('sound',7),s('sound',10),s('sound',15),s('wait',1))]),
  sampleFor(words('ゴールを探せ','Find the goal','ゴールを さがせ'),game(25,s('checkpoint',cell(30,0,28),'star'),s('goal',cell(32,0,28)))),
];
