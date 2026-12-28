import type {Text} from './content';
import {CORE,FIXTURE_COST,FIXTURE_NAMES,MATERIALS,MATERIAL_NAMES,RESIDENT_IDS,canAfford,hasFixture,frontierCells,islandDay,residentRoutine,residentJobChoices,oneBlockTransition,walkRoute,milestones,freightCargo,stockLimit,type OneBlock,type IslandAction,type Tile,type ResidentId,type Stock} from './oneBlockState';
import {hasHome,roomForBed,islandNear} from './oneBlockArchitecture';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,TICKET_RECIPES,type TravelRegion} from './oneBlockExpedition';
import {travelTicketCost} from './oneBlockSurvey';
import {regionalOffer,residentRequest,marketKey,requestKey} from './oneBlockMarket';

export const JOURNEY: Text[]=[['星核から資材を採取','Gather from the star core','ほしの かくから ざいりょうを とる'],['足場を4マスに拡張','Expand to four tiles','あしばを 4マスに ひろげる'],['作業台を設置','Place a workbench','さぎょうだいを おく'],['収納箱を設置','Place a storage chest','しゅうのうばこを おく'],['菜園で初収穫','Harvest the first crop','さいえんで はつしゅうかく'],['住人の寝床を用意','Prepare a resident bed','じゅうにんの ねどこを つくる'],['最初の住人を迎える','Welcome your first resident','はじめの じゅうにんを むかえる'],['住人に仕事を依頼','Commission a resident','じゅうにんに しごとを たのむ'],['航路工房を建設','Build a navigation workshop','こうろ こうぼうを つくる'],['発着桟橋を建設','Build a landing pier','はっちゃくさんばしを つくる'],['地上から資材を持ち帰る','Bring home expedition cargo','ちじょうから ざいりょうを もってかえる'],['警戒灯を建設','Build a watch beacon','けいかいとうを つくる'],['星核を防衛','Defend the star core','ほしの かくを まもる'],['地上と初交易','Make your first trade','はじめての こうえき'],['住人へお届け','Deliver resident request','じゅうにんへ おとどけ'],['3地域と交易路開通','Connect all three regions','3ちいきと こうえき'],['囲いを建設','Build an enclosure edge','かこいを つくる'],['最初の住まいを指定','Designate a home','すまいを してい'],['共同のパン窯を建てる','Build a community oven','きょうどうの パンがまを つくる'],['住人へ保存食を届ける','Share baked provisions with a resident','じゅうにんに ほぞんしょくを わたす'],['堆肥箱を建てる','Build a compost bin','たいひばこを つくる'],['菜園に自家製の堆肥を使う','Fertilize a garden with homemade compost','たいひを さいえんで つかう'],['空の貨物便受付を建てる','Build a sky freight depot','そらの かもつびんを つくる'],['地上の貨物便を受け取る','Receive a ground shipment','ちじょうの かもつを うけとる']];

export type GuideTab='actions'|'stock'|'residents'|'market'|'build'|'goals';
export type GuideRoute={tab:GuideTab;selector:string;cell?:string;walk?:boolean;exact?:boolean;choose?:string;edgeDirection?:0|1|2|3;edgeKind?:'fence'|'stone'|'door';floor?:Tile['surface']};
type Check={label:Text;actual:number;target:number};
export type Goal={id:number;label:Text;done:boolean;ready:boolean;checks:Check[];route?:GuideRoute;hint:Text};
const wording=(ja:string,en:string,kana:string):Text=>[ja,en,kana];
const actions=(name:string,cell?:string,walk=false):GuideRoute=>({tab:'actions',selector:'[data-ob-action='+name+']',cell,walk});
const facility=(s:OneBlock,fixture:Tile['fixture'])=>Object.entries(s.tiles).find(([,t])=>t.fixture===fixture)?.[0];
const situated=(s:OneBlock,cell:string)=>islandNear(s,s.player,cell)?s:oneBlockTransition(s,{type:'approach',cell});
const readyAt=(s:OneBlock,cell:string,a:IslandAction)=>{const nearby=situated(s,cell);return oneBlockTransition(nearby,a)!==nearby;};
const check=(label:Text,actual:number,target:number):Check=>({label,actual,target});
const yes=(label:Text,value:boolean)=>check(label,Number(value),1);
const tiles=(s:OneBlock)=>Object.keys(s.tiles).length;
const tileCheck=(s:OneBlock,n:number)=>check(wording('足場','Tiles','あしば'),tiles(s),n);
const cropCheck=(s:OneBlock,n:number)=>check(wording('収穫回数','Harvests','しゅうかく'),s.crops,n);
const workerCount=(s:OneBlock)=>Object.values(s.residents).reduce((n,r)=>n+r.workCount,0);
const workerCheck=(s:OneBlock)=>check(wording('住人の仕事','Resident jobs','じゅうにんの しごと'),workerCount(s),1);
const homeCheck=(s:OneBlock)=>yes(wording('絆3以上の住人の住まい','Home of resident with bond 3+','きずな3の すまい'),Object.values(s.residents).some(r=>r.joinedAt!==undefined&&r.trust>=3&&hasHome(s,r.bed)));
const knownCheck=(s:OneBlock,r:TravelRegion)=>yes(TRAVEL_ROUTES[r].name,s.market.known.includes(r));
const fixtureCheck=(s:OneBlock,f:NonNullable<Tile['fixture']>)=>yes(FIXTURE_NAMES[f],hasFixture(s,f));
const materialChecks=(s:OneBlock,cost:Partial<Stock>)=>MATERIALS.filter(k=>cost[k]).map(k=>check(MATERIAL_NAMES[k],s.stock[k],cost[k]!));
const checksPass=(checks:Check[])=>checks.every(c=>c.actual>=c.target);
function gather(s:OneBlock):GuideRoute{return s.energy?actions('gather',CORE,true):actions('rest');}
function expand(s:OneBlock):GuideRoute{
 const surface=s.stock.soil?'soil':'plank';const material=surface==='soil'?'soil':'plank';
 if(!s.stock[material])return gather(s);
 for(const cell of frontierCells(s)){
   const nearby=situated(s,cell);
   if(oneBlockTransition(nearby,{type:'floor',cell,surface})!==nearby)return {...actions('expand',cell,true),floor:surface};
 }
 return gather(s);
}
function placement(s:OneBlock,f:NonNullable<Tile['fixture']>):string|undefined{
 return Object.keys(s.tiles).find(cell=>cell!==CORE&&!s.tiles[cell].fixture&&(islandNear(s,s.player,cell)||walkRoute(s,cell,true)!==null)&&readyAt(s,cell,{type:'fixture',cell,fixture:f}));
}
function materialRoute(s:OneBlock,cost:Partial<Stock>):GuideRoute{
 if(s.stock.plank<(cost.plank??0)){
   const bench=facility(s,'workbench');if(bench&&s.stock.wood)return actions('planks',bench,true);
 }
 return gather(s);
}
function build(s:OneBlock,f:NonNullable<Tile['fixture']>,gates:Check[],fallback:GuideRoute):Pick<Goal,'checks'|'ready'|'route'|'hint'>{
 const requirements=[...gates,...materialChecks(s,FIXTURE_COST[f])],canPlace=checksPass(requirements)?placement(s,f):undefined;
 return {checks:requirements,ready:canPlace!==undefined,route:canPlace?actions(f,canPlace,true):!checksPass(gates)?fallback:!canAfford(s,FIXTURE_COST[f])?materialRoute(s,FIXTURE_COST[f]):expand(s),
 hint:canPlace?wording('空き足場を選び、施設を設置できます。','A suitable platform is ready for construction.','あきあしばに しせつを つくれる。'):wording('不足条件を整えるため、次の作業場所へ移動できます。','Go to the next task to satisfy the missing requirements.','たりない じょうけんを そろえよう。')};
}
function residentRoute(s:OneBlock,id:ResidentId,selector?:string):GuideRoute{
 const routine=residentRoutine(s,id);
 return {tab:'residents',cell:routine?.position,walk:true,selector:selector??'[data-ob-resident-card='+id+']'};
}
function cropRoute(s:OneBlock):Pick<Goal,'checks'|'ready'|'route'|'hint'>{
 const gardens=Object.entries(s.tiles).filter(([,tile])=>tile.fixture==='garden');
 const ripe=gardens.find(([,tile])=>tile.readyAt!==undefined&&tile.readyAt<=s.time);
 if(ripe)return {checks:[cropCheck(s,1)],ready:true,route:actions('harvest',ripe[0],true),hint:wording('作物が実りました。収穫できます。','The crop is ripe; harvest it.','さくもつが みのった。')};
 const empty=gardens.find(([,tile])=>tile.readyAt===undefined);
 if(empty&&s.stock.seed)return {checks:[check(MATERIAL_NAMES.seed,s.stock.seed,1)],ready:true,route:actions('plant',empty[0],true),hint:wording('空き菜園に種をまきましょう。','Plant a seed in the empty garden.','さいえんに たねを まこう。')};
 const next=gardens.map(([,tile])=>tile.readyAt).filter((n):n is number=>n!==undefined).sort((a,b)=>a-b)[0];
 if(next!==undefined)return {checks:[{label:wording('成長まで（時間）','Hours to mature','そだつまで'),actual:0,target:Math.max(0,next-s.time)}],ready:false,route:actions('rest'),hint:wording('成長を待つ間に休息や別の作業を。','Rest or do another task while the crop grows.','やすんで さくもつを まとう。')};
 if(gardens.length)return {checks:[check(MATERIAL_NAMES.seed,s.stock.seed,1)],ready:false,route:gather(s),hint:wording('種を採取しましょう。','Gather seeds.','たねを とろう。')};
 return build(s,'garden',[fixtureCheck(s,'workbench')],expand(s));
}
function firstEdge(s:OneBlock):GuideRoute{
 const bench=facility(s,'workbench');
 if(!bench)return expand(s);
 for(const cell of Object.keys(s.tiles))for(const direction of [0,1,2,3] as const)for(const kind of ['fence','stone'] as const){
  if(readyAt(s,cell,{type:'build-edge',cell,direction,kind}))return {tab:'build',cell,walk:true,edgeDirection:direction,edgeKind:kind,selector:'[data-ob-edge-place]'};
 }
 return s.stock.wood&&s.stock.plank<2?actions('planks',bench,true):gather(s);
}
function housing(s:OneBlock):GuideRoute{
 const bed=Object.values(s.residents).find(r=>r.joinedAt!==undefined&&!hasHome(s,r.bed))?.bed??facility(s,'bed');
 return bed?{tab:'build',cell:bed,walk:true,selector:roomForBed(s,bed)?'[data-ob-home-designate]':'[data-ob-home-card]'}:firstEdge(s);
}
function trip(s:OneBlock,region:TravelRegion):Pick<Goal,'checks'|'ready'|'route'|'hint'>{
 const dock=facility(s,'dock'),shop=facility(s,'skyshop'),cost=travelTicketCost(s,region);
 const needs=[fixtureCheck(s,'skyshop'),fixtureCheck(s,'dock'),check(wording('航路券','Tickets','こうろけん'),s.tickets,cost),check(wording('体力','Energy','たいりょく'),s.energy,1)];
 if(dock&&shop&&s.tickets>=cost&&s.energy)return {checks:needs,ready:true,route:{tab:'actions',cell:dock,walk:true,choose:'[data-ob-region='+region+']',selector:'[data-ob-depart]'},hint:wording('出発して資材を回収し、島へ戻りましょう。','Depart, collect supplies and return home.','しゅっぱつして ざいりょうを とろう。')};
 if(shop&&s.tickets<cost){
  const material=(Object.keys(TICKET_RECIPES) as (keyof typeof TICKET_RECIPES)[]).find(k=>s.stock[k]>=TICKET_RECIPES[k]);
  return {checks:needs,ready:!!material,route:material?{tab:'actions',cell:shop,walk:true,selector:'[data-ob-ticket='+material+']'}:gather(s),hint:wording('航路工房で余った資材を券に交換。','Recycle surplus materials into tickets at the workshop.','こうぼうで ざいりょうを けんに かえよう。')};
 }
 return {checks:needs,ready:false,route:!s.energy?actions('rest'):!shop?build(s,'skyshop',[tileCheck(s,12),cropCheck(s,1),workerCheck(s)],tiles(s)<12?expand(s):{tab:'residents',selector:'.ob-residents'}).route:build(s,'dock',[tileCheck(s,14),fixtureCheck(s,'skyshop')],expand(s)).route,hint:wording('航路工房と桟橋を建設して出発の準備。','Prepare the workshop and pier for departure.','こうぼうと さんばしを つくろう。')};
}
function trade(s:OneBlock):Pick<Goal,'checks'|'ready'|'route'|'hint'>{
 const region=s.market.known[0];
 if(!region)return trip(s,'grove');
 const dock=facility(s,'dock');
 const slots=([0,1] as const).map(slot=>({slot,offer:regionalOffer(region,slot,islandDay(s))}));
 const offer=slots.find(x=>s.market.uses[marketKey(region,x.slot)]!==islandDay(s)&&s.stock[x.offer.give]>=x.offer.cost)??slots[0];
 return {checks:[knownCheck(s,region),check(MATERIAL_NAMES[offer.offer.give],s.stock[offer.offer.give],offer.offer.cost)],ready:!!dock&&readyAt(s,dock,{type:'market-trade',region,slot:offer.slot}),
 route:dock?{tab:'market',cell:dock,walk:true,choose:'[data-ob-market-region='+region+']',selector:'[data-ob-market-buy='+offer.slot+']'}:undefined,hint:wording('桟橋の商人と資材を交換できます。','Exchange materials with the pier merchant.','しょうにんと ざいりょうを こうかん。')};
}
export const GUIDE_PHASES=[
 {id:'start',label:wording('島のはじまり','Starting out','しまの はじまり'),goals:[0,1,2,3,4]},
 {id:'people',label:wording('住人と住まい','Residents & homes','じゅうにんと すまい'),goals:[5,6,7,16,17]},
 {id:'routes',label:wording('空の航路','Sky routes','そらの こうろ'),goals:[8,9,10,13,14,15]},
 {id:'defense',label:wording('島の防衛','Island defense','しまの ぼうえい'),goals:[11,12]},
 {id:'industry',label:wording('生産と物流','Production & freight','せいさんと かもつ'),goals:[18,19,20,21,22,23]},
] as const;
export function islandGuide(s:OneBlock):Goal[]{
 const progress=milestones(s);
 const all:Goal[]=[];
 const previous=(id:number)=>all.find(g=>g.id===id)?.route;
 function add(id:number,data:Pick<Goal,'checks'|'ready'|'route'|'hint'>){all.push({id,label:JOURNEY[id],done:progress[id],...data,ready:!progress[id]&&data.ready});}
 const done=(id:number,calc:()=>Pick<Goal,'checks'|'ready'|'route'|'hint'>)=>add(id,progress[id]?{checks:[],ready:false,hint:wording('達成済み','Completed','たっせいずみ')}:calc());
 done(0,()=>({checks:[check(wording('体力','Energy','たいりょく'),s.energy,1)],ready:!!s.energy,route:gather(s),hint:wording('星核を調べて最初の資材を受け取ろう。','Gather your first materials at the core.','ほしの かくで ざいりょうを とろう。')}));
 done(1,()=>({checks:[tileCheck(s,4)],ready:expand(s).selector.includes('=expand'),route:expand(s),hint:wording('空いている隣の区画に足場を広げます。','Extend the island into an adjoining empty tile.','あきくかくに あしばを つくろう。')}));
 done(2,()=>build(s,'workbench',[tileCheck(s,4)],expand(s)));
 done(3,()=>build(s,'chest',[fixtureCheck(s,'workbench')],previous(2)??expand(s)));
 done(4,()=>!hasFixture(s,'workbench')?{...cropRoute(s),route:previous(2)??expand(s)}:cropRoute(s));
 done(5,()=>build(s,'bed',[tileCheck(s,8),cropCheck(s,1),fixtureCheck(s,'workbench')],tiles(s)<8?expand(s):cropRoute(s).route??expand(s)));
 const id=RESIDENT_IDS.find(k=>s.residents[k]?.joinedAt===undefined&&!!s.residents[k]);
 const joined=RESIDENT_IDS.find(k=>s.residents[k]?.joinedAt!==undefined);
 done(6,()=>({checks:[fixtureCheck(s,'bed')],ready:!!id&&!!residentRoutine(s,id)?.present,route:id?residentRoutine(s,id)?.present?residentRoute(s,id,'[data-ob-invite='+id+']'):actions('rest'):previous(5)??expand(s),hint:wording('昼間に訪ねて移住へ招待しましょう。','Meet the visitor during the day and invite them.','ひるに あいにいって しょうたい。')}));
 done(7,()=>{
  const r=joined?s.residents[joined]:undefined,routine=joined?residentRoutine(s,joined):null,jobs=joined?residentJobChoices(s,joined):[];
  const job=jobs[0],ready=!!r&&r.trust>=3&&!!routine?.working&&!!job&&!!s.stock.grain&&r.workDay!==islandDay(s);
  return {checks:[check(wording('絆','Bond','きずな'),r?.trust??0,3),check(MATERIAL_NAMES.grain,s.stock.grain,1)],ready,route:joined?r&&r.trust<3?residentRoute(s,joined):!s.stock.grain?cropRoute(s).route:!routine?.working||r?.workDay===islandDay(s)?actions('rest'):job?residentRoute(s,joined,'[data-ob-job='+joined+'-'+job.job+']'):cropRoute(s).route:previous(6)??{tab:'residents',selector:'.ob-residents'},hint:wording('絆3以上、8～12時・13～17時に穀物で仕事を頼めます。','Bond 3+, grain, and working hours 8–12 or 13–17.','きずな3、こくもつ、しごとの じかん。')};
 });
 done(8,()=>build(s,'skyshop',[tileCheck(s,12),cropCheck(s,1),workerCheck(s)],tiles(s)<12?expand(s):previous(7)??{tab:'residents',selector:'.ob-residents'}));
 done(9,()=>build(s,'dock',[tileCheck(s,14),fixtureCheck(s,'skyshop')],!hasFixture(s,'skyshop')?previous(8)??expand(s):expand(s)));
 done(10,()=>trip(s,'grove'));
 done(11,()=>build(s,'lookout',[tileCheck(s,14),check(wording('遠征成功','Successful trips','えんせい'),s.successfulTrips,1)],trip(s,'grove').route??expand(s)));
 done(12,()=>{
  const core=s.player===CORE?s:oneBlockTransition(s,{type:'walk',cell:CORE}),ready=oneBlockTransition(core,{type:'defense-start'})!==core;
  return {checks:[fixtureCheck(s,'lookout'),check(wording('体力','Energy','たいりょく'),s.energy,3),check(wording('防衛再挑戦の日','Next defense day','ぼうえいの ひ'),islandDay(s),s.defenseNextDay)],ready,route:!hasFixture(s,'lookout')?previous(11)??expand(s):s.energy<3||islandDay(s)<s.defenseNextDay?actions('rest'):ready?{tab:'actions',cell:CORE,walk:true,exact:true,selector:'[data-ob-defense-start]'}:expand(s),hint:wording('星核で警戒灯の防衛戦を始めます。','Start the beacon defense at the core.','ほしの かくで ぼうえいせん。')};
 });
 done(13,()=>trade(s));
 done(14,()=>{
  const request=joined?residentRequest(s,joined):null,r=joined?s.residents[joined]:undefined;
  return {checks:[check(wording('交易地域','Trade regions','こうえき ちいき'),s.market.known.length,1),check(wording('絆','Bond','きずな'),r?.trust??0,2),...(request?[check(MATERIAL_NAMES[request.give],s.stock[request.give],request.cost)]:[])],ready:!!request&&!!joined&&!!residentRoutine(s,joined)?.present&&(r?.trust??0)>=2&&s.stock[request.give]>=request.cost&&s.market.uses[requestKey(joined)]!==islandDay(s),
  route:joined&&request?residentRoutine(s,joined)?.present?residentRoute(s,joined,'[data-ob-market-request='+joined+']'):actions('rest'):trip(s,'grove').route,hint:wording('住人の依頼へ資材を届け、航路券を受け取ります。','Deliver the requested materials to earn tickets.','ざいりょうを とどけて けんを もらおう。')};
 });
 done(15,()=>{const next=trip(s,TRAVEL_REGIONS.find(r=>!s.market.known.includes(r))??'grove');return {...next,checks:[check(wording('交易地域','Trade regions','こうえき ちいき'),s.market.known.length,3),...next.checks]};});
 done(16,()=>({checks:[fixtureCheck(s,'workbench'),yes(wording('板材2または石材2','2 boards or 2 stone','いた2 または いし2'),s.stock.plank>=2||s.stock.stone>=2)],ready:firstEdge(s).tab==='build',route:hasFixture(s,'workbench')?firstEdge(s):previous(2)??expand(s),hint:wording('建築で足場の辺を選び囲いを置けます。','Choose a platform edge in Build and place an enclosure.','けんちくで かこいを つくろう。')}));
 done(17,()=>{
  const bed=facility(s,'bed');
  return {checks:[fixtureCheck(s,'bed'),yes(wording('扉と囲いのある部屋','Enclosed room with door','とびらと かこいの へや'),!!bed&&!!roomForBed(s,bed))],ready:!!bed&&!!roomForBed(s,bed),route:bed?housing(s):previous(5)??expand(s),hint:wording('囲い・扉・寝床のある部屋を住まいに指定します。','Designate an enclosed room with a doorway and bed.','ねどこ・とびら・かこいで すまいに する。')};
 });
 done(18,()=>build(s,'oven',[knownCheck(s,'coast'),homeCheck(s),cropCheck(s,1)],!s.market.known.includes('coast')?trip(s,'coast').route??housing(s):housing(s)));
 done(19,()=>{
  const oven=facility(s,'oven'),provisions=s.provisions?.stored??0;
  const candidates=RESIDENT_IDS.flatMap(id=>residentJobChoices(s,id).map(job=>({id,job}))).filter(({id,job})=>{const routine=residentRoutine(s,id);return !!routine&&readyAt(s,routine.position,{type:'commission',id,job:job.job,cell:job.cell,provision:true});});
  const candidate=candidates[0],canBake=!!oven&&readyAt(s,oven,{type:'bake-provisions'});
  return {checks:[fixtureCheck(s,'oven'),check(wording('保存食','Provisions','ほぞんしょく'),provisions,1),...(provisions?[]:materialChecks(s,{grain:2,wood:1}))],
  ready:!!oven&&(provisions?!!candidate:canBake),route:oven?(!provisions?canBake?actions('bake-provisions',oven,true):materialRoute(s,{grain:2,wood:1}):candidate?residentRoute(s,candidate.id,'[data-ob-provision-job='+candidate.id+'-'+candidate.job.job+']'):joined&&s.residents[joined]!.trust<3?residentRoute(s,joined):actions('rest')):previous(18)??housing(s),
  hint:wording('パン窯で保存食を焼き、勤務中の住人へ仕事のお礼に。','Bake provisions and pay a working resident for a job.','ほぞんしょくを やいて しごとの おれいに。')};
 });
 done(20,()=>build(s,'composter',[knownCheck(s,'grove'),cropCheck(s,3),yes(wording('コハルの住まい','Koharu’s home','コハルの すまい'),!!s.residents.koharu&&hasHome(s,s.residents.koharu.bed)),check(wording('コハルの仕事','Koharu jobs','コハルの しごと'),s.residents.koharu?.workCount??0,1)],!s.market.known.includes('grove')?trip(s,'grove').route??housing(s):s.crops<3?cropRoute(s).route??housing(s):housing(s)));
 done(21,()=>{
  const bin=facility(s,'composter'),c=s.compost,garden=Object.entries(s.tiles).find(([,v])=>v.fixture==='garden'&&v.readyAt===undefined&&!v.fertilized)?.[0];
  const cooked=!!c?.stored,aging=c?.readyAt!==undefined,ready=!!bin&&(cooked?!!garden:aging?c!.readyAt!<=s.time:(c?.residue??0)>=3&&!!s.stock.soil);
  return {checks:[fixtureCheck(s,'composter'),...(cooked?[check(wording('空き菜園','Empty gardens','あき さいえん'),garden?1:0,1)]:aging?[check(wording('熟成まで（時間）','Hours to mature','たいひが できるまで'),0,Math.max(0,c!.readyAt!-s.time))]:[check(wording('収穫くず','Residue','しゅうかくくず'),c?.residue??0,3),check(MATERIAL_NAMES.soil,s.stock.soil,1)])],ready,
  route:bin?(cooked?garden?actions('fertilize',garden,true):cropRoute(s).route:aging?c!.readyAt!<=s.time?actions('collect-compost',bin,true):actions('rest'):(c?.residue??0)>=3&&s.stock.soil?actions('start-compost',bin,true):(c?.residue??0)<3?cropRoute(s).route:gather(s)):previous(20)??cropRoute(s).route,
  hint:wording('収穫くずを熟成させ、空き菜園に堆肥を使いましょう。','Mature crop residue and apply compost to an empty garden.','くずから たいひを つくって さいえんへ。')};
 });
 done(22,()=>build(s,'freightpost',[tileCheck(s,20),fixtureCheck(s,'oven'),homeCheck(s),check(wording('防衛勝利','Defense wins','ぼうえい'),s.defenseWins,1),check(wording('交易','Trades','こうえき'),s.market.trades,1)],tiles(s)<20?expand(s):!hasFixture(s,'oven')?previous(18)??housing(s):!s.defenseWins?previous(12)??housing(s):trade(s).route??housing(s)));
 done(23,()=>{
  const depot=facility(s,'freightpost'),f=s.freight,region=s.market.known[0],requirements=[fixtureCheck(s,'freightpost'),check(wording('保存食','Provisions','ほぞんしょく'),s.provisions?.stored??0,1),check(wording('航路券','Tickets','こうろけん'),s.tickets,1),check(MATERIAL_NAMES.plank,s.stock.plank,1)];
  const oven=facility(s,'oven'),pending=f?.pending;
  const cargo=pending?freightCargo(pending.region,pending.loads):{};
  const room=MATERIALS.filter(k=>cargo[k]).map(k=>check(MATERIAL_NAMES[k],stockLimit(s)-s.stock[k],cargo[k]!));
  const arrived=!!pending&&pending.readyAt<=s.time,full=arrived&&!checksPass(room);
  return {checks:pending?(arrived?room:[check(wording('到着まで（時間）','Hours until arrival','とうちゃくまで'),0,Math.max(0,pending.readyAt-s.time))]):requirements,ready:!!depot&&(pending?readyAt(s,depot,{type:'freight-collect'}):!!region&&readyAt(s,depot,{type:'freight-send',region})),
  route:depot?pending?full?{tab:'stock',selector:'.ob-inventory'}:arrived?actions('freight-collect',depot,true):actions('rest'):!s.provisions?.stored&&oven?actions('bake-provisions',oven,true):!s.tickets?trip(s,region??'grove').route:!s.stock.plank?materialRoute(s,{plank:1}):{tab:'actions',cell:depot,walk:true,selector:'[data-ob-freight-send='+region+']'}:previous(22)??expand(s),
  hint:full?wording('保管に空きが必要です。貨物は失われません。','Make space in storage; the cargo will not be lost.','もちものに あきを つくろう。かもつは なくならない。'):wording('受付で貨物便を送り、到着後に受け取ります。','Dispatch at the depot and collect cargo after arrival.','かもつびんを おくって ついたら うけとろう。')};
 });
 return all.sort((a,b)=>a.id-b.id);
}
export function priorityGoals(goals:Goal[]):Goal[]{
 const unfinished=goals.filter(g=>!g.done&&g.route);
 return [...unfinished.filter(g=>g.ready),...unfinished.filter(g=>!g.ready)].slice(0,3);
}
