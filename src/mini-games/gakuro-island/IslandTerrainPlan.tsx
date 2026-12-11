import {PathInlayToggle} from './PathInlayToggle';
import {findPathInlay} from './islandPathInlays';
import {OUTDOOR_FIXTURE_NAMES} from './IslandOutdoorPanel';
import type {IslandOutdoorFixtureId} from './islandOutdoorTopology';
import {useMemo,useState} from 'react';
import {getIslandForState,getTile,islandFacilityDoor,ISLAND_FACILITY_NAMES,type IslandState} from './engine';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandChannelTile,type WaterfallAction} from './islandChannel';
import {sameWaterfallPoint} from './islandWaterfall';
import {PATH_STYLES,PATH_STYLE_IDS,type PathStyle} from './islandPathCatalog';
import {stageTerrainPlan,terrainPlanOpPoints,type TerrainPlanHistory,type TerrainPlanOp} from './terrainPlanActions';
import {getTerrainPlanBridges,type TerrainPlanBridge} from './islandTerrainPlanBridges';
import {canPlanFacilities,listConstructionParcels} from './islandFacilityConstructionActions';
import {CONSTRUCTIBLE_FACILITIES} from './islandFacilityConstructionData';
import type {IslandFacilityId} from './islandDistrictLayout';
import {lodgeAreaAt} from './islandLodgePlacement';
import {surveyIslandLodgeMoves} from './islandLodgeMoveActions';
import {IslandTerrainPlanImpact} from './IslandTerrainPlanImpact';
import './islandPathPanel.css';

type Tool='pave'|'unpath'|'dig'|'fill'|'raise'|'lower'|'channel'|'unchannel'|'place'|'move-fixture'|'rotate'|'remove'|'fall-build'|'fall-remove'|'slope'|'stairs'|'unaccess';
type Cell={point:{x:number;z:number};tool:Tool;style:PathStyle;design?:string;fixture:IslandOutdoorFixtureId;uphill:Direction};
const advanced:readonly Tool[]=['fall-build','fall-remove','slope','stairs','unaccess'];
const directions=[
 {dx:0,dz:-1,labels:['北 ↑','North ↑','きた ↑']},
 {dx:1,dz:0,labels:['東 →','East →','ひがし →']},
 {dx:0,dz:1,labels:['南 ↓','South ↓','みなみ ↓']},
 {dx:-1,dz:0,labels:['西 ←','West ←','にし ←']},
] as const;
type Direction=(typeof directions)[number];
const key=({x,z}:Cell['point'])=>x+','+z;
const offsets=[-1,0,1].flatMap(z=>[-1,0,1].map(x=>({x,z})));
const tools:Record<Tool,readonly [string,string,string]>={
 pave:['道を敷く','Lay a path','みちを おく'],unpath:['道をはがす','Remove path','みちを はがす'],
 dig:['池を掘る','Dig a pond','いけを ほる'],fill:['池を埋める','Fill a pond','いけを うめる'],
 raise:['高台にする','Raise ground','たかく する'],lower:['平らに戻す','Level ground','たいらに する'],
 place:['屋外設備を置く','Place outdoor fixture','そとの どうぐを おく'],'move-fixture':['屋外設備を移す','Move outdoor fixture','そとの どうぐを うつす'],rotate:['屋外設備を回す','Rotate outdoor fixture','そとの どうぐを まわす'],remove:['屋外設備を撤去','Remove outdoor fixture','そとの どうぐを とりのぞく'],
 'fall-build':['滝を作る','Build waterfall','たきを つくる'],'fall-remove':['滝を撤去','Remove waterfall','たきを とりのぞく'],
 slope:['坂をかける','Build slope','さかを つくる'],stairs:['階段を作る','Build stairs','かいだんを つくる'],
 unaccess:['坂・階段を撤去','Remove slope or stairs','さか・かいだんを とりのぞく'],
 channel:['水路を掘る','Dig a channel','すいろを ほる'],unchannel:['水路を埋める','Fill the channel','すいろを うめる'],
};
export function islandTerrainPlanMessage(code:string,lang:0|1|2){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 if(code==='not-enough')return L('橋の木材・石・エネルギーが足りません。','Not enough wood, stone or energy for the bridge.','はしの もくざい・いし・エネルギーが たりないよ。');
 if(code==='not-at-bank'||code==='on-bridge')return L('渡る岸に立って橋を計画してください。','Stand on a riverbank to plan this bridge.','かわの きしに たって はしを きめよう。');
 if(code==='reserved'||code==='overlap')return L('橋の工事が既存の道や設備と重なります。','This bridge overlaps an existing path or fixture.','はしが みちや どうぐと かさなるよ。');
 if(code==='need-energy')return L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。');
 if(code==='no-material'||code==='need-material')return L('材料が足りません。','Not enough materials.','ざいりょうが たりないよ。');
 if(code==='energy-full'||code==='material-full')return L('返却するエネルギー・材料の空きがありません。','No room for the refund.','もどす エネルギーや ざいりょうの あきが ないよ。');
 if(code==='locked-style')return L('この舗装は暮らし相談で解放できます。','Unlock this paving at the guide hall.','この みちは くらしそうだんで つかえるよ。');
 if(code==='would-block')return L('通り道をふさぐため、この工事はできません。','This edit would block a route.','とおりみちが ふさがるから、ここでは こうじ できないよ。');
 if(code==='occupied')return L('このマスには建物や設備があります。','A building or fixture already occupies this tile.','この マスには たてものか どうぐが あるよ。');
 if(code==='design-limit')return L('使える柄は24種類までです。','Up to 24 different designs can be used.','がらは 24しゅるいまで つかえるよ。');
 if(code==='too-far')return L('工事するマスの近くへ移動してください。','Move closer to the tile.','こうじする マスの そばに いこう。');
 if(code==='unavailable'||code==='blocked')return L('宿の移設先や入口を確認してください。','Check the lodge site and its entrance.','やどを うつす ばしょと いりぐちを たしかめよう。');
 if(code==='history-conflict')return L('この場所が変わったため工事履歴を使えません。','The site has changed; this edit cannot be replayed.','ばしょが かわったから、きろくを つかえないよ。');
 if(code==='already-placed')return L('すでに坂か階段があります。','A slope or stairs already exists.','もう さかか かいだんが あるよ。');
 if(code==='not-found')return L('そのマスに坂や階段はありません。','There is no slope or stair on this tile.','この マスに さかや かいだんは ないよ。');
 if(code==='remove-fall-first')return L('先に水路の滝を撤去してください。','Remove the waterfall first.','さきに たきを とりのぞこう。');
 return L('この工事は安全にできません。場所と順番を見直してください。','This edit is not safe. Check the tiles and order.','あんぜんに こうじ できないよ。ばしょや じゅんばんを かえよう。');
}
type Props={state:IslandState;lang:0|1|2;design?:string;history:TerrainPlanHistory;blocked:boolean;notice:string;
 onApply:(ops:readonly TerrainPlanOp[]|'undo'|'redo')=>boolean;onStudy:()=>void;onBack:()=>void};
export function IslandTerrainPlan({state,lang,design,history,blocked,notice,onApply,onStudy,onBack}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [fixture,setFixture]=useState<IslandOutdoorFixtureId>('outdoor-bench');
 const [direction,setDirection]=useState(0);
 const [bridge,setBridge]=useState<TerrainPlanBridge>();
 const bridges=useMemo(()=>getTerrainPlanBridges(state),[state]);
 const [fall,setFall]=useState<{point:Cell['point'];mode:WaterfallAction}>();
 const [tool,setTool]=useState<Tool>('pave'),[style,setStyle]=useState<PathStyle>('dirt'),[cells,setCells]=useState<Cell[]>([]),[fill,setFill]=useState(false);
 const [useDesign,setUseDesign]=useState(false);
 const [fixtureFrom,setFixtureFrom]=useState<Cell['point']>();
 const [fixtureTo,setFixtureTo]=useState<Cell['point']>();
 const canMoveFixtures=state.outdoorFixtures?.some(p=>Math.abs(p.x-state.position.x)+Math.abs(p.z-state.position.z)===1);
 const fixtureSource=fixtureFrom&&state.outdoorFixtures?.find(p=>key(p)===key(fixtureFrom));
 const clearFixtureMove=()=>{setFixtureFrom(undefined);setFixtureTo(undefined);};
 const [lodgeMove,setLodgeMove]=useState<Extract<TerrainPlanOp,{kind:'lodge-move'}>>();
 const lodge=useMemo(()=>state.lodgeConstruction?surveyIslandLodgeMoves(state):null,[state]);
 const [facilityId,setFacilityId]=useState<IslandFacilityId>();
 const [facilityMove,setFacilityMove]=useState<Extract<TerrainPlanOp,{kind:'facility-move'}>>();
 const movable=canPlanFacilities(state)?CONSTRUCTIBLE_FACILITIES.filter(id=>state.facilityConstruction?.lots[id]!==undefined):[];
 const chosenFacility=facilityId&&movable.some(id=>id===facilityId)?facilityId:movable[0];
 const facilityLots=chosenFacility?listConstructionParcels(state,chosenFacility):[];

 const ops=useMemo(()=>{
  const result:TerrainPlanOp[]=[],channel=cells.filter(c=>c.tool==='channel');
  for(const {point,tool,style,design,fixture,uphill} of cells){
   if(tool==='channel'){if(key(channel[0].point)===key(point))result.push({kind:'channel',mode:'dig',cells:channel.map(c=>c.point)});}
   else if(tool==='pave'||tool==='unpath')result.push({kind:'path',point,style:tool==='pave'?style:null,design});
   else if(tool==='dig'||tool==='fill')result.push({kind:'pond',point,mode:tool});
   else if(tool==='place')result.push({kind:'outdoor',mode:tool,point,fixture});
   else if(tool==='rotate'||tool==='remove')result.push({kind:'outdoor',mode:tool,point});
   else if(tool==='slope'||tool==='stairs')result.push({kind:'access',point,mode:tool,uphill:{dx:uphill.dx,dz:uphill.dz}});
   else if(tool==='unaccess')result.push({kind:'access',point,mode:tool});
   else if(tool==='raise'||tool==='lower')result.push({kind:'highland',point,mode:tool});
  }
  if(fill&&state.customChannel)result.unshift({kind:'channel',mode:'fill',cells:state.customChannel});
  if(fall){
   const edit={kind:'waterfall' as const,...fall};
   if(fall.mode==='fall-remove')result.unshift(edit);
   else result.push(edit);
  }
  if(bridge){
   const op={kind:'bridge' as const,mode:bridge.mode,start:bridge.start,end:bridge.end};
   if(bridge.mode==='bridge-remove')result.unshift(op);
   else result.push(op);
  }
  if(fixtureFrom&&fixtureTo)result.push({kind:'outdoor',mode:'move-fixture',point:fixtureFrom,destination:fixtureTo});
  if(facilityMove)result.push(facilityMove);
  if(lodgeMove)result.push(lodgeMove);
  return result;
 },[cells,fill,fall,bridge,facilityMove,lodgeMove,state.customChannel,fixtureFrom,fixtureTo]);
 const preview=useMemo(()=>ops.length?stageTerrainPlan(state,history,ops):null,[state,ops,history]);
 const blockedStep=preview?.failedStep!==undefined?ops[preview.failedStep]:undefined;
 const blockedTiles=new Set(blockedStep?terrainPlanOpPoints(blockedStep).map(key):[]);
 const ready=preview?.code==='ready',next=ready?preview.state:state;
 const tileWorld=getIslandForState(state);
 const describe=(s:IslandState,p:Cell['point'])=>{
  if(sameWaterfallPoint(s.customWaterfall,p))return L('石造りの滝','Stone waterfall','いしの たき');
  if(s.highlandRamp&&key(s.highlandRamp)===key(p))return s.highlandRamp.style==='stairs'?L('階段','Stairs','かいだん'):L('坂','Slope','さか');
  const fixture=s.outdoorFixtures?.find(f=>f.x===p.x&&f.z===p.z);
  if(fixture)return OUTDOOR_FIXTURE_NAMES[fixture.fixture][lang]+(fixture.rotation?' · '+fixture.rotation*90+'°':'');
  const path=s.customPaths[key(p)];
  if(path)return PATH_STYLES[path].names[lang]+(findPathInlay(s.pathInlays,key(p))?' · '+L('マイデザイン','My Design','まいでざいん'):'');
  if(isIslandChannelTile(s,p))return L('水路','Channel','すいろ');
  if(isIslandPondTile(s,p))return L('池','Pond','いけ');
  if(isIslandHighlandTile(s,p))return L('高台','Highland','たかだい');
  const tile=getTile(tileWorld,p.x,p.z);
  if(tile?.terrain==='grass')return L('草地','Grass','くさち');
  if(tile?.terrain==='river'||tile?.terrain==='sea')return L('水辺','Water','みずべ');
  return L('地面・設備','Ground or fixtures','じめん・どうぐ');
 };
 const charge=[{label:L('エネルギー','Energy','エネルギー'),count:state.energy-next.energy},
  {label:L('木材','Wood','もくざい'),count:state.inventory.wood-next.inventory.wood},
  {label:L('石','Stone','いし'),count:state.inventory.stone-next.inventory.stone}].filter(c=>c.count!==0);
 const reset=()=>{setCells([]);setFill(false);setFall(undefined);setBridge(undefined);setFacilityMove(undefined);setLodgeMove(undefined);clearFixtureMove();};
 const renderTool=(t:Tool)=><button key={t} type="button" data-terrain-tool={t} aria-pressed={t==='unchannel'?fill:tool===t}
  disabled={blocked||t==='unchannel'&&!state.customChannel||t==='move-fixture'&&!canMoveFixtures}
  onClick={()=>{setTool(t);if(t==='unchannel')setFill(v=>!v);}}>{tools[t][lang]}</button>;
 return <section className="island-path-stencil" data-island-terrain-plan>
  <p>{L('道・橋・水路・滝・高台・屋外設備・建物の移設をまとめて確認できます。確定するまでは島も持ち物も変わりません。',
   'Plan paths, bridges, water, highland access, fixtures and facility moves together. Nothing changes until you confirm.',
   'みち・みず・たき・たかだい・さか・そとの どうぐの こうじを えらぼう。きめるまで しまも もちものも そのままだよ。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('工事の種類','Edit tools','こうじの しゅるい')}>
   {(Object.keys(tools) as Tool[]).filter(t=>!advanced.includes(t)).map(renderTool)}
   {tool==='pave'&&<label>{L('舗装の素材','Paving style','みちの ざいりょう')} <select value={style} onChange={e=>setStyle(e.target.value as PathStyle)} data-terrain-paving>
    {PATH_STYLE_IDS.map(p=><option value={p} key={p}>{PATH_STYLES[p].names[lang]}</option>)}</select></label>}
   {tool==='place'&&<label>{L('屋外設備','Outdoor fixture','そとの どうぐ')} <select value={fixture} onChange={e=>setFixture(e.target.value as IslandOutdoorFixtureId)} data-terrain-fixture>
    {(Object.keys(OUTDOOR_FIXTURE_NAMES) as IslandOutdoorFixtureId[]).map(id=><option value={id} key={id}>{OUTDOOR_FIXTURE_NAMES[id][lang]}</option>)}</select></label>}
  </div>
  {tool==='pave'&&<PathInlayToggle pixels={design} enabled={useDesign} onChange={()=>setUseDesign(v=>!v)} lang={lang} blocked={blocked}/>}
  <details className="island-terrain-landmark-tools" data-terrain-advanced onToggle={e=>{if(!e.currentTarget.open&&advanced.includes(tool))setTool('pave');}}>
   <summary>{L('滝・坂・階段の工事','Waterfalls, slopes and stairs','たき・さか・かいだんの こうじ')}</summary>
   <div className="island-path-tools" role="group" aria-label={L('滝と高台への通路','Waterfall and highland tools','たきと たかだいの こうじ')}>
    {advanced.map(renderTool)}
    {(tool==='slope'||tool==='stairs')&&<label>{L('上る向き','Uphill direction','のぼる むき')} <select value={direction} data-terrain-uphill onChange={e=>setDirection(Number(e.target.value))}>
     {directions.map((d,i)=><option value={i} key={i}>{d.labels[lang]}</option>)}</select></label>}
   </div>
  </details>
  <details className="island-terrain-landmark-tools" data-terrain-bridges>
   <summary>{L('橋の工事（9マスの外まで）','Bridge work beyond the grid','はしの こうじ（9マスの そとまで）')}</summary>
   <p>{L('河岸に立ち、向こう岸までの区間を選びます。赤いマスと別の工事は重ねられません。',
    'Stand on the bank and choose the stretch to the other side. Keep other edits off the marked span.',
    'きしに たって、むこうぎしまで えらぼう。しるしの マスに べつの こうじは できないよ。')}</p>
   {bridges.length>0||bridge?<label className="island-terrain-bridge-picker">{L('橋の計画','Bridge plan','はしの けいかく')}
    <select data-terrain-bridge-select disabled={blocked} value={bridge?.key??''} onChange={e=>setBridge(bridges.find(b=>b.key===e.target.value))}>
     <option value="">{L('橋の工事なし','No bridge work','はしの こうじ なし')}</option>
     {bridge&&!bridges.some(b=>b.key===bridge.key)&&<option value={bridge.key}>{L('選んだ区間は再確認が必要','Resurvey the selected span','えらんだ ばしょを もういちど かくにん')}</option>}
     {bridges.map(b=><option key={b.key} value={b.key}>{(b.mode==='bridge-place'?L('橋をかける','Build','はしを かける'):L('橋を撤去','Remove','はしを とる'))+' · '+directions[b.direction].labels[lang]+' · '+b.water.length+L('マス',' tiles','マス')}</option>)}
    </select></label>:<p data-terrain-no-bridge>{L('この足場から工事できる橋はありません。','There are no bridge sites from this bank.','ここで こうじできる はしは ないよ。')}</p>}
   {bridge&&<div className="island-terrain-bridge-span" data-terrain-bridge-preview={bridge.mode}>
    <span>{L('こちら岸','Near bank','こっちの きし')} · {bridge.start.x+1}, {bridge.start.z+1}</span>
    <span className="island-terrain-bridge-water">{bridge.water.length}{L('マスの水面',' water tiles','マスの みず')}</span>
    <span>{L('向こう岸','Far bank','むこうの きし')} · {bridge.end.x+1}, {bridge.end.z+1}</span>
   </div>}
  </details>
  {(movable.length>0||facilityMove)&&<details className="island-terrain-landmark-tools" data-terrain-facility-move>
   <summary>{L('建物の移設を組み合わせる','Combine a facility move','たてものを うつす こうじ')}</summary>
   <p>{L('案内所のそばで、すでに区画に建てた施設を1つ移せます。中の記録は残ります。',
    'From beside Resident Services, move one facility already on a numbered plot without losing its records.',
    'あんないじょの そばで、くかくに たてた しせつを 1つ うつせるよ。なかの きろくは のこるよ。')}</p>
   <div className="island-path-tools">
    <label>{L('移す施設','Facility to move','うつす しせつ')} <select data-terrain-facility-select
     value={chosenFacility??''} disabled={blocked||!movable.length} onChange={e=>{setFacilityId(e.target.value as IslandFacilityId);setFacilityMove(undefined);}}>
     {!movable.length&&<option value="">{L('移設できる施設がありません','No facilities available','うつせる しせつが ないよ')}</option>}
     {movable.map(id=><option key={id} value={id}>{ISLAND_FACILITY_NAMES[id][lang]}</option>)}
    </select></label>
    <label>{L('移設先','Destination plot','うつす くかく')} <select data-terrain-facility-lot
     value={facilityMove?.to??''} disabled={blocked||!chosenFacility} onChange={e=>{
      const lot=e.target.value===''?undefined:facilityLots.find(x=>x.lot===Number(e.target.value));
      const from=chosenFacility?state.facilityConstruction?.lots[chosenFacility]:undefined;
      setFacilityMove(lot&&chosenFacility&&from!==undefined?{kind:'facility-move',id:chosenFacility,from,to:lot.lot,point:{x:lot.x,z:lot.z}}:undefined);
     }}>
     <option value="">{L('移設しない','No move','うつさない')}</option>
     {facilityLots.map(lot=><option key={lot.lot} value={lot.lot} disabled={Object.values(state.facilityConstruction?.lots??{}).includes(lot.lot)}>
      {L('区画','Plot','くかく')} {lot.lot+1} · {lot.x+1}, {lot.z+1}
     </option>)}
    </select></label>
   </div>
  </details>}
  {(lodge||lodgeMove)&&<details className="island-terrain-landmark-tools" data-terrain-lodge-move>
   <summary>{L('島の宿の移設を組み合わせる','Combine a lodge move','しまの やどを うつす こうじ')}</summary>
   <p>{L('宿泊やおみやげの記録はそのまま。新しい入口への通り道を残せる場所だけ選べます。',
    'Stay and souvenir records are kept. Pick a site with a clear route to its new entrance.',
    'やどや おみやげの きろくは そのまま。あたらしい いりぐちまで あるける ばしょを えらぼう。')}</p>
   <label>{L('宿の移設先','New lodge site','やどの あたらしい ばしょ')} <select data-terrain-lodge-destination
    value={lodgeMove?key(lodgeMove.point):''} disabled={blocked||!lodge?.choices.length} onChange={e=>{
     const choice=lodge?.choices.find(c=>key(c.origin)===e.target.value);
     setLodgeMove(lodge&&choice?{kind:'lodge-move',from:lodge.before.origin,point:choice.origin}:undefined);
    }}>
     <option value="">{L('移設しない','No move','うつさない')}</option>
     {lodge?.choices.map((c,i)=><option key={key(c.origin)} value={key(c.origin)}>{L('候補','Site','こうほ')} {i+1} · {c.origin.x+1}, {c.origin.z+1}</option>)}
   </select></label>
  </details>}
  {(tool==='fall-build'||tool==='fall-remove')&&<small>{L('隣の水路の端を選択。作るときは水路のあと、撤去するときは埋め立ての前になります。','Select a neighboring channel end. Build follows digging; removal comes before filling.','となりの すいろの はしを えらぼう。つくるときは すいろの あと、とりのぞくときは うめる まえ。')}</small>}
  {(tool==='stairs'||tool==='slope'||tool==='unaccess')&&<small>{L('足元の隣に作ります。上る側には高台が必要です。','Build beside your feet, with high ground beyond it.','あしもとの となりに つくるよ。のぼる さきには たかだいが いるよ。')}</small>}
  {tool==='move-fixture'&&<div className="island-path-tools" data-terrain-fixture-move>
   <small>{fixtureSource?
    L('移す先の空いたマスを選んでください。設備の向きや明かりはそのままです。','Choose an empty neighboring tile. The fixture keeps its direction and light.','うつす さきの あいている マスを えらぼう。むきや あかりは そのままだよ。'):
    L('足元の隣にある、移したい屋外設備を選んでください。','Select a fixture next to you to move it.','あしもとの となりの うつしたい どうぐを えらぼう。')}</small>
   {fixtureFrom&&<button type="button" disabled={blocked} onClick={clearFixtureMove}>{L('移設の選択をやめる','Clear fixture move','うつすのを やめる')}</button>}
  </div>}
  {tool==='channel'&&<small>{L('水路は、隣接するマスを端から順に選んでください。','Select neighboring channel tiles in order from one end.','すいろは はしから となりの マスを じゅんに えらぼう。')}</small>}
  <div className="island-path-stencil-body">
   <div className="island-path-stencil-tiles" role="group" aria-label={L('近くの9マス','Nine nearby tiles','ちかくの 9マス')}>
    {offsets.map(({x,z})=>{
     const p={x:state.position.x+x,z:state.position.z+z},id=key(p),here=!x&&!z,c=cells.find(t=>key(t.point)===id);
     const moveFrom=fixtureFrom&&key(fixtureFrom)===id,moveTo=fixtureTo&&key(fixtureTo)===id;
     const adjacent=Math.abs(x)+Math.abs(z)===1;
     const sourceHere=state.outdoorFixtures?.some(f=>key(f)===id);
     const before=describe(state,p),after=describe(next,p),pendingFill=fill&&isIslandChannelTile(state,p),hereFall=fall&&key(fall.point)===id?fall:undefined,edited=!!c||pendingFill||!!hereFall||!!moveFrom||!!moveTo;
     const change=ready&&before!==after?L('変更後：','After: ','こうじの あと：')+after:moveFrom?L('移設元','Move from','うつす もと'):moveTo?L('移設先','Move to','うつす さき'):hereFall?tools[hereFall.mode][lang]:c?tools[c.tool][lang]:pendingFill?tools.unchannel[lang]:'';
     const hasFixture=next.outdoorFixtures?.some(f=>key(f)===id);
     const isFall=sameWaterfallPoint(next.customWaterfall,p);
     const isAccess=next.highlandRamp&&key(next.highlandRamp)===id;
     const bridgeTile=bridge&&[bridge.start,...bridge.water,bridge.end].some(x=>key(x)===id);
     const color=bridgeTile?'#bf6760':isFall?'#2293b2':isAccess?'#bc8d5d':hasFixture?'#c58b56':after===PATH_STYLES[next.customPaths[id]]?.names[lang]?PATH_STYLES[next.customPaths[id]].color:
      isIslandPondTile(next,p)||isIslandChannelTile(next,p)?'#7acbe9':isIslandHighlandTile(next,p)?'#79a15c':here?'#f0bd6d':'#dce9c9';
     return <button key={id} type="button" data-path-stencil-cell={id} data-path-stencil-selected={edited} data-path-stencil-blocked={blockedTiles.has(id)} data-terrain-bridge-tile={bridgeTile?true:undefined} data-terrain-cell={`${x},${z}`} data-terrain-fixture-site={moveFrom?'from':moveTo?'to':undefined} aria-pressed={edited} disabled={blocked||here||tool==='unchannel'||tool==='move-fixture'&&(!adjacent||!fixtureSource&&!sourceHere)}
      aria-label={`${x}, ${z} · ${here?L('足元','You','あしもと'):before}${change?' · '+change:''}`}
      onClick={()=>{
       if(tool==='move-fixture'){
        if(moveFrom){clearFixtureMove();return;}
        if(sourceHere){setFixtureFrom(p);setFixtureTo(undefined);return;}
        if(fixtureSource)setFixtureTo(moveTo?undefined:p);
        return;
       }
       if(tool==='fall-build'||tool==='fall-remove'){setFall(old=>old&&key(old.point)===id&&old.mode===tool?undefined:{point:p,mode:tool});return;}
       setCells(old=>c?old.filter(t=>key(t.point)!==id):[...old,{point:p,tool,style,fixture,uphill:directions[direction]??directions[0],design:tool==='pave'&&useDesign?design:undefined}]);
      }}>
      <span className="island-path-stencil-swatch" style={{background:color}}/>
      <small>{here?L('足元','You','あしもと'):before}</small>
      {change&&<small>{ready&&before!==after?'→ '+after:change}</small>}
     </button>;
    })}
   </div>
   <div className="island-path-detail">
    <p role="status" data-terrain-state={preview?.code??'empty'}>{ready?
     L('通り道の確認済み。すべての工事を確定できます。','Access checked. The full plan can be applied.','とおりみちを かくにんしたよ。まとめて こうじ できるよ。'):
     preview?(preview.failedStep!==undefined?`${preview.failedStep+1}. `:'')+islandTerrainPlanMessage(preview.code,lang):
     L('工事の種類を選び、マスを押してください。','Pick a tool and a tile.','こうじと マスを えらぼう。')}</p>
    <ol>{ops.map((op,i)=>op.kind==='facility-move'?<li key={i} data-terrain-facility-summary>
     {ISLAND_FACILITY_NAMES[op.id][lang]} · {L('区画','Plot','くかく')} {op.from+1} → {op.to+1}
     {ready&&(()=>{const door=islandFacilityDoor(getIslandForState(next),op.id);return door?
      <small> · {L('新しい入口','New entrance','あたらしい いりぐち')} {door.x+1}, {door.z+1}</small>:null;})()}
    </li>:op.kind==='lodge-move'?<li key={i} data-terrain-lodge-summary>
     {L('島の宿','Island lodge','しまの やど')} · {op.from.x+1}, {op.from.z+1} → {op.point.x+1}, {op.point.z+1}
     <small> · {L('新しい入口','New entrance','あたらしい いりぐち')} {lodgeAreaAt(op.point).front.x+1}, {lodgeAreaAt(op.point).front.z+1}</small>
    </li>:op.kind==='bridge'?<li key={i}>{op.mode==='bridge-place'?L('橋をかける','Build bridge','はしを かける'):L('橋を撤去','Remove bridge','はしを とる')}{' · '+(op.start.x+1)+', '+(op.start.z+1)+' → '+(op.end.x+1)+', '+(op.end.z+1)}</li>:
     <li key={i}>{tools[op.kind==='path'?(op.style?'pave':'unpath'):op.kind==='channel'?(op.mode==='dig'?'channel':'unchannel'):op.mode][lang]}{
     op.kind==='channel'?` ×${op.cells.length}`:` · ${op.point.x+1}, ${op.point.z+1}`}{op.kind==='outdoor'&&op.mode==='move-fixture'?` → ${op.destination.x+1}, ${op.destination.z+1}`:''}{op.kind==='outdoor'&&op.mode==='place'?' · '+OUTDOOR_FIXTURE_NAMES[op.fixture][lang]:''}</li>)}</ol>
    {ready&&<small data-terrain-cost>{charge.map(({label,count})=>label+' '+(count>0?'−':'+')+Math.abs(count)).join(' · ')}</small>}
    <button type="button" data-terrain-apply disabled={blocked||!ready} onClick={()=>{if(onApply(ops))reset();}}>{L('工事をまとめて確定','Apply full plan','まとめて こうじする')}</button>
    <button type="button" data-terrain-clear disabled={blocked||!ops.length&&!fixtureFrom} onClick={reset}>{L('下書きを消す','Clear plan','したがきを けす')}</button>
    {preview?.code==='need-energy'&&<button type="button" onClick={onStudy}>{L('問題','Study','もんだい')}</button>}
   </div>
  </div>
  {ready&&<IslandTerrainPlanImpact before={state} after={next} lang={lang}/>}
  <div className="island-path-tools">
   <button type="button" data-terrain-undo disabled={blocked||!history.past.length} onClick={()=>{if(onApply('undo'))reset();}}>{L('工事一式を元に戻す','Undo full plan','こうじを まとめて もどす')}</button>
   <button type="button" data-terrain-redo disabled={blocked||!history.future.length} onClick={()=>{if(onApply('redo'))reset();}}>{L('工事一式をやり直す','Redo full plan','こうじを まとめて やりなおす')}</button>
   <button type="button" onClick={onBack}>{L('地図へ','Back to map','ちずへ')}</button>
  </div>
  {notice&&<p role="status" data-terrain-notice>{notice}</p>}
 </section>;
}
