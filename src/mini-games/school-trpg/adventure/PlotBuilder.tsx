import {activeShopBuyer,pendingShop} from './homeShop';
import {lodgingVisitor,pendingLodging} from './homeLodging';
import {QuarterResidentSvg} from './quarterActors';
import {FieldPad} from './FieldPad';
import {yardWalkingViewBox} from './interiorCamera';
import {quarterHeroFacing,quarterHeroFrame,type QuarterHeroFacing} from './quarterHeroFacing';
import {FurnitureCatalog,FurniturePreview} from './FurnitureCatalog';
import {FurnitureDyeEditor} from './FurnitureDyeEditor';
import {furnitureDye,furnitureDyeSheet,furnitureDyeChoices} from './furnitureDye';
import {FurnitureAlignment} from './FurnitureAlignment';
import {CENTER,furnitureOffset,furniturePixelOffset} from './furnitureOffset';
import {HouseholdPanel} from './HouseholdPanel';
import {householdSpots} from './household';
import {addressKey,isNight} from './world';
import {yardLighting,isYardLantern} from './yardLighting';
import {YardLightingDefs,YardLanternAura,yardLightFilter} from './YardLightingArt';
import {PantryPanel} from './PantryPanel';
import {pantryCapacity} from './pantry';
import {CropPanel} from './CropPanel';
import {CropStageMarker} from './CropStageArt';
import {cropFacilities,cropCells,cropStage,PLANTER_PROP,BERRY_PROP} from './crops';
import {ArtisanPanel} from './ArtisanPanel';
import {HenYardActor} from './HenVisual';
import {yardHens} from './yardHens';
import {LivestockPanel} from './LivestockPanel';
import {NEST_PROP,FEED_PROP,henFacilities} from './livestock';
import {ApiaryPanel} from './ApiaryPanel';
import {yardHistoryStatus} from './yardHistory';
import {isApiaryProp,apiaryFacilities} from './apiary';
import {BundleOrder,CourierOrders} from './CourierOrders';
import {FacilityAccounts,StallSales} from './StallEconomy';
import {workshopYield,courierShifts,gardenFacilities,nextHarvest} from './life';
import React,{useState,useId,useEffect,useLayoutEffect,useRef} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {affordable} from './state';
import {GOOD_IDS,RECIPES,GOODS,type Goods,type Text} from './content';
import type {Garden,Adventure} from './state';
import type {Local,Send} from './ui';
import {props,propFor,wallFaceFor,structurePiece,pieceFlipped,roomBlueprint,roomBlueprintPreview,wallPerimeterPreview,floorAreaPreview,type FloorAreaIssue,finishPreview,type FinishTarget,furnitureMovePreview,yardSide,cellXY,cellAt,yardNeighbor,yardEdgeCount,YARD_EXPANSION_PRICE,LARGE_YARD_COST,nextEstateSide,ESTATE_EXPANSION_COST,canWalk,owner,spanOf,footprint,fits,costOf,resourceOf,frameOf,shapeOf,LIMIT,terrainLevel,terrainPreview,waterDepth,waterPreview,waterBank,canStand,stairPiece,stairDirection,edgeId,edgeGeometry,edgeSupport,wallAt,wallPosts,yardRooms,canEditEdgeWall,canReclaimPlot,roomKey,ROOM_USES,DEFAULT_ROOM,EDGE_DIRECTIONS,TERRAIN_STEP,type TerrainMode,type TerrainRadius,type WaterMode,type StairDirection,type EdgeDirection,type EdgeOperation,type EdgeWall,type RoomUse,type RoomRoof,type RoomSetting} from './plot';
import {WALL_DECOR,type WallDecorId} from './wallDecor';
import {WallDecorView} from './WallDecorView';
import {QuarterMaterialDefs,QuarterGroundTile,QuarterWaterTile,QuarterBridgePiece,QuarterConstructedPiece,QuarterEdgeWall,QuarterRoofTile,quarterFinishes} from './QuarterMaterials';

const materials:Text[]=[['木材','Timber','もくざい'],['石材','Stone','いし'],['レンガ','Brick','れんが'],['青磁','Celadon','せいじ'],['漆喰','Lime plaster','しっくい'],['青石','Blue slate','あおいし'],['竹','Bamboo','たけ'],['陶モザイク','Terra mosaic','とうモザイク']];
const shapes:Text[]=[['床','Floor','ゆか'],['壁','Wall','かべ'],['土台','Platform','どだい'],['階段','Stairs','かいだん']];
const rise=[5,42,21,21];
const historyNames={'yard-dye':['家具の彩色','Furniture finish','かぐの いろ'],'yard-wall-decor':['壁面装飾','Wall art','かべかざり'],'yard-room-blueprint':['部屋の複製','Stamp room','へやの ふくせい'],'yard-wall-perimeter':['囲い壁','Wall perimeter','かこい かべ'],'yard-floor-area':['範囲床張り','Lay floor area','はんいの ゆか'],plot:['建築','Build','けんちく'],terrain:['整地','Terrain','せいち'],water:['水辺','Water','みずべ'],'edge-wall':['壁・扉','Walls & doors','かべ・とびら'],'yard-room':['部屋設定','Room settings','へやせってい'],'yard-move':['家具移動','Move furniture','かぐの いどう'],'yard-finish':['素材の変更','Refinish','そざいの へんこう'],'yard-offset':['家具の微調整','Fine-tune furniture','かぐの ちょうせい']} satisfies Record<string,Text>;
const areaReasons:Record<FloorAreaIssue,Text>={
 invalid:['構造を維持できません','Existing structure would be invalid','たてものが こわれるよ'],
 occupied:['建築・家具がある区画を含んでいます','Includes buildings or furniture','たてものや かぐが あるよ'],
 water:['水辺の区画を含んでいます','Includes water','みずが あるよ'],
 uneven:['地面の高さが揃っていません','Ground heights differ','じめんの たかさが ちがうよ'],
 wall:['壁や扉に接する区画を含んでいます','Includes plots touching walls or doors','かべや とびらに つながっているよ'],
 materials:['材料が足りません','Not enough materials','ざいりょうが たりないよ'],
};
const roomUses:Record<RoomUse,Text>={living:['居間','Living room','いま'],workshop:['工房','Workshop','こうぼう'],storage:['収納室','Storage room','しゅうのうしつ'],guest:['客室','Guest room','きゃくしつ'],garden:['庭の部屋','Garden room','にわの へや'],study:['書斎','Study','しょさい'],dining:['食堂','Dining room','しょくどう'],greenhouse:['温室','Greenhouse','おんしつ'],shop:['商店','Shop','おみせ']};
function RoomEditor({id,settings,t,send}:{id:string;settings:RoomSetting;t:Local;send:Send}){
 const [name,setName]=useState(settings.name),[purpose,setPurpose]=useState<RoomUse>(settings.purpose),[roof,setRoof]=useState<RoomRoof>(settings.roof);
 useEffect(()=>{setName(settings.name);setPurpose(settings.purpose);setRoof(settings.roof);},[id,settings.name,settings.purpose,settings.roof]);
 const changed=name.trim()!==settings.name||purpose!==settings.purpose||roof!==settings.roof;
 return <details data-yard-room-settings="" style={{margin:'6px 0'}}>
  <summary>{t(['部屋の設定','Room settings','へやの せってい'])} · {settings.name||t(roomUses[settings.purpose])}</summary>
  <div className="sa-inline" style={{marginTop:5}}>
   <label style={{display:'grid',gap:3,minWidth:0}}>{t(['部屋の名前','Room name','へやの なまえ'])}<input data-room-name="" value={name} onChange={e=>setName(e.target.value)} maxLength={24} style={{width:200,maxWidth:'100%'}}/></label>
   <label style={{display:'grid',gap:3,minWidth:0}}>{t(['用途','Room purpose','へやの つかいみち'])}<select data-room-purpose="" value={purpose} onChange={e=>setPurpose(e.target.value as RoomUse)}>{ROOM_USES.map(use=><option key={use} value={use}>{t(roomUses[use])}</option>)}</select></label>
   <label style={{display:'grid',gap:3,minWidth:0}}>{t(['屋根の素材','Roof finish','やねの そざい'])}<select data-room-roof="" value={roof} onChange={e=>setRoof(e.target.value==='auto'?'auto':Number(e.target.value) as RoomRoof)}><option value="auto">{t(['壁に合わせる','Match walls','かべと おなじ'])}</option>{materials.map((m,i)=><option key={i} value={i}>{t(m)}</option>)}</select></label>
   {purpose==='greenhouse'&&<small style={{flexBasis:'100%'}}>{t(['温室は外向きの窓、閉じた扉、屋根と水場が必要です。霜の週の栽培が8時間早くなります。','A greenhouse needs an exterior window, closed doors, roof and water source. Frost-week crops grow 8 hours sooner.','おんしつは そとの まど、しまった とびら、やねと みずばが ひつよう。しもの しゅうは 8じかん はやく そだつよ。'])}</small>}
   {purpose==='shop'&&<small style={{flexBasis:'100%'}}>{t(['商店は仕上げた床と入口扉、通路に面した陳列棚が必要です。陶器棚・パン陳列台・魚販売台・受付カウンターが利用できます。','A shop needs finished flooring, an entrance door and an accessible display. Use a pottery shelf, bread shelf, fish counter or reception counter.','おみせには ゆか・とびら・つうろに むいた たなが ひつよう。うつわだな・ぱんだな・さかなだい・うけつけが つかえるよ。'])}</small>}
   <button type="button" data-room-save="" disabled={!changed} onClick={()=>send({type:'yard-room',room:id,name,purpose,roof})}>{t(['部屋設定を保存','Save room settings','へやの せっていを きめる'])}</button>
   <small style={{flexBasis:'100%'}}>{t(['用途を決めて家具を置くと住まいでの暮らしや収納に役立ちます。部屋の境界が変わると設定は解除されます。','Purpose and suitable furniture enable household life and storage. Changing the room boundaries resets its settings.','へやの つかいみちと かぐで くらしや しゅうのうに やくだつよ。さかいが かわると せっていは もどるよ。'])}</small>
  </div>
 </details>;
}
export function PlotBuilder({home,s,t,send}:{home:Garden;s:Adventure;t:Local;send:Send}){
 const showPantry=pantryCapacity(home);
 const side=yardSide(home.plot),center=side*40+10,bottom=side*40+242;
 const estateSide=nextEstateSide(side),estateCost=estateSide===undefined?undefined:ESTATE_EXPANSION_COST[estateSide];
 const {tray,stall,recipes}=gardenFacilities(s);
 const plantedCells=cropCells(home);
 const gardenCropFacilities=cropFacilities(home);
 const showCrops=gardenCropFacilities.beds.length>0||gardenCropFacilities.berries.length>0||!!home.crops?.length||!!Object.keys(home.seedBank??{}).length||Object.values(home.roomSettings??{}).some(r=>r.purpose==='greenhouse');
 const editHistory=yardHistoryStatus(s);
 const shifts=recipes.length?courierShifts(s):[];
 const ripe=nextHarvest(s);
 const [walker,walk]=useState<number|null>(null);
 const [walkFace,faceWalk]=useState<QuarterHeroFacing>(1);
 const [confirmExpand,requestExpand]=useState(false);
 const [zoom,setZoom]=useState(false);
 const [selectedCell,select]=useState(12),cell=selectedCell<side**2?selectedCell:12;
 const boardScroll=useRef<HTMLDivElement>(null),walkMap=useRef<SVGSVGElement>(null);
 const [walkCamera,setWalkCamera]=useState<string|undefined>();
 // The larger estate can be panned without making the main page wider.
 // Focus the current plot on zoom and keep the walker in view on a step.
 useEffect(()=>{
  const board=boardScroll.current;
  if(walker!==null||!zoom||side<9||!board)return;
  const tile=board.querySelector('[data-plot="'+cell+'"]');
  if(!tile)return;
  const a=board.getBoundingClientRect(),b=tile.getBoundingClientRect();
  board.scrollLeft+=(b.left+b.width/2)-(a.left+a.width/2);
  board.scrollTop+=(b.top+b.height/2)-(a.top+a.height/2);
  // The nested city-property scroll can clip the yard even after its own
  // scroll centers a cell. Reveal that cell in the visible panel as well.
  if(side>=11)tile.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 },[zoom,side,cell,walker]);
 const [mat,material]=useState(0);
 const [part,shape]=useState(1);
 const [flip,turn]=useState(false);
 const [stairFacing,turnStair]=useState(0);
 const stairFacings:readonly StairDirection[]=[-5,-1,5,1];
 const [preview,show]=useState(true);
 const [object,choose]=useState<number|null>(null);
 const [catalogOpen,setCatalogOpen]=useState(false);
 const [dir,rotate]=useState(0);
 const [editor,setEditor]=useState<'build'|'terrain'|'water'|'edge'|'move'|'finish'|'area'|'perimeter'|'blueprint'>('build');
 const [draft,setDraft]=useState<{source:number;piece:number;direction:number;revision:number}|null>(null);
 const [areaStart,setAreaStart]=useState<number|null>(null);
 const [blueprintSource,setBlueprintSource]=useState<string|null>(null);
 const [blueprintPlaced,setBlueprintPlaced]=useState(false);
 useEffect(()=>setBlueprintPlaced(false),[cell,editor,blueprintSource]);
 const homeAddress=addressKey(s.location);
 useEffect(()=>{setAreaStart(null);setBlueprintSource(null);requestExpand(false);setZoom(false);select(12);walk(null);},[s.id,homeAddress]);
 const laying=editor==='area',enclosing=editor==='perimeter',stamping=editor==='blueprint';
 const moving=editor==='move'&&draft!==null;
 const grading=editor==='terrain',watering=editor==='water',edging=editor==='edge',finishing=editor==='finish',shaping=grading||watering||edging||moving||finishing||laying||enclosing||stamping;
 const [finishKind,setFinishKind]=useState<'piece'|'edge'>('piece');
 const [finishLayer,setFinishLayer]=useState(0);
 const cancelMove=()=>{setDraft(null);setEditor('build');show(false);};
 useEffect(()=>{if(draft&&draft.revision!==s.revision)cancelMove();},[draft,s.revision]);
 const switchEditor=(mode:'build'|'terrain'|'water'|'edge'|'finish'|'area'|'perimeter'|'blueprint')=>{if(draft)show(false);setDraft(null);setAreaStart(null);setEditor(mode);};
 const [edgeDirection,setEdgeDirection]=useState<EdgeDirection>(-5);
 const [lightView,setLightView]=useState<'auto'|'day'|'night'>('auto');
 const night=lightView==='auto'?isNight(s.time):lightView==='night';
 const illumination=yardLighting(home);
 const [roofView,setRoofView]=useState<'hidden'|'transparent'|'solid'>('transparent');
 const [brush,setBrush]=useState<TerrainRadius>(0);
 const [gradeMode,setGradeMode]=useState<TerrainMode>('raise');
 const [waterMode,setWaterMode]=useState<WaterMode>('fill');
 const [historyReview,setHistoryReview]=useState(false);
 // Show the confirmed restored state, not a ghost of the next brush/placement,
 // until the player chooses to resume previewing or changes an editor control.
 useEffect(()=>setHistoryReview(false),[cell,editor,brush,gradeMode,waterMode,edgeDirection,mat,part,flip,stairFacing,object,dir,preview,finishKind,finishLayer,areaStart,blueprintSource]);
 useEffect(()=>{if(!editHistory.undo&&!editHistory.redo)setHistoryReview(false);},[editHistory.undo,editHistory.redo]);
 const applyEdit:Send=action=>{const applied=send(action);if(applied)setHistoryReview(false);return applied;};
 const historyStep=(type:'yard-undo'|'yard-redo')=>{if(send({type,revision:s.revision}))setHistoryReview(true);};
 const uid='yard'+useId().replace(/[^a-zA-Z0-9]/g,'');
 const area=laying&&areaStart!==null?floorAreaPreview(home,s.goods,areaStart,cell,mat):null;
 const areaVisible=!historyReview&&area;
 const perimeter=enclosing&&areaStart!==null?wallPerimeterPreview(home,s.goods,areaStart,cell,mat):null;
 const blueprint=stamping&&blueprintSource?roomBlueprintPreview(home,s.goods,blueprintSource,cell):null;
 const areaTarget=(i:number)=>areaVisible&&areaVisible.cells.includes(i);
 const grade=grading?terrainPreview(home,cell,brush,gradeMode):null;
 const liquid=watering?waterPreview(home,cell,brush,waterMode):null;
 const ground=historyReview?home.terrain:grade?.next??home.terrain;
 const water=historyReview?home.water:liquid?.next??home.water;
 const survey=grade?.changed??liquid?.changed??[];
 const visibleSurvey=historyReview?[]:survey;
 const lodgingGuest=lodgingVisitor(home,s.location,s.time);
 const shopper=activeShopBuyer(s,s.time),stock=pendingShop(home);
 const householdPlots=new Set(walker===null?[]:householdSpots(home).map(p=>p.cell));
 const rooms=yardRooms(home),selectedRoom=rooms.find(room=>room.cells.includes(cell)),walkRoom=walker===null?undefined:rooms.find(room=>room.cells.includes(walker));
 const copyable=stamping&&selectedRoom?roomBlueprint(home,roomKey(selectedRoom)):null;
 const selectedSetting=selectedRoom?home.roomSettings?.[roomKey(selectedRoom)]??DEFAULT_ROOM:undefined;
 const selectedEdge=edgeId(cell,edgeDirection,side),selectedWall=home.walls?.[selectedEdge];
 const selectedFace=wallFaceFor(home,cell,edgeDirection),selectedArt=selectedFace?home.wallDecor?.[selectedEdge]?.[selectedFace]:undefined;
 const finishStack=home.plot?.[cell]??[];
 const finishTarget:FinishTarget=finishKind==='piece'?{kind:'piece',cell,layer:finishLayer,expected:finishStack[finishLayer]??-1}:{kind:'edge',edge:selectedEdge,expected:selectedWall?.material??-1};
 const finish=finishing?finishPreview(home,s.goods,finishTarget,mat):null;
 const finishDrawing=!historyReview?finish:null;
 const wallPiece=structurePiece(mat,1),wallResource=resourceOf(wallPiece);
 const edgeCan=(operation:EdgeOperation)=>canEditEdgeWall(home,s.goods,cell,edgeDirection,operation,mat);
 const edgeSend=(operation:EdgeOperation)=>applyEdit({type:'edge-wall',cell,direction:edgeDirection,operation,material:mat});
 const wallEntries:{id:number;wall:EdgeWall;ghost:boolean}[]=Object.entries(finishDrawing?.home.walls??home.walls??{}).map(([id,wall])=>({id:Number(id),wall,ghost:false}));
 if(edging&&!historyReview&&!selectedWall&&edgeCan('place'))wallEntries.push({id:selectedEdge,wall:{kind:'wall',material:mat},ghost:true});
 function edgeDraw(id:number,wall:EdgeWall,ghost:boolean,i:number){
  const g=edgeGeometry(id,side)!;
  const base=edgeSupport(home,id);
  if(base===null)return null;
  const [p1,p2]=wallPosts(finishDrawing?.home??home,id);
  const c=cellXY(i);
  const x=40*(g.x-g.y-c.x+c.y)+(g.horizontal?40:-40);
  const y=20*(g.x+g.y-c.x-c.y)-20-base+groundAt(i);
  const visibleRoom=walkRoom??(roofView!=='solid'?selectedRoom:undefined);
  const cutaway=!ghost&&visibleRoom?.boundary.includes(id)&&!visibleRoom.cells.includes(g.front??-1);
  // The near face is ordinarily visible. A selected inside face is shown
  // while editing, or the actual room-facing face in a cutaway view.
  const visibleFace=edging&&id===selectedEdge&&selectedFace?selectedFace:
    visibleRoom?.cells.includes(g.back??-1)&&!visibleRoom.cells.includes(g.front??-1)?'back':g.front!==null?'front':'back';
  const wallArt=ghost?undefined:home.wallDecor?.[id]?.[visibleFace];
  return <React.Fragment key={id}><g data-edge-wall={ghost?undefined:id} data-edge-ghost={ghost?id:undefined} data-edge-kind={wall.kind}
   data-finish-preview={finishDrawing&&finishKind==='edge'&&id===selectedEdge?'edge':undefined} data-edge-material-value={wall.material} data-edge-open={wall.kind==='door'?String(wall.open):undefined} data-edge-posts={p1+','+p2} opacity={ghost?.55:cutaway?wall.kind==='door'&&wall.open?.56:.27:1}
   transform={`translate(${x} ${y})`}>
    <QuarterEdgeWall prefix={uid} material={quarterFinishes[wall.material]} kind={wall.kind} open={wall.kind==='door'&&wall.open}
     flip={!g.horizontal} postStart={p1} postEnd={p2}/>
  </g>{wallArt&&<g transform={`translate(${x} ${y})`} opacity={cutaway?.85:1}><WallDecorView art={wallArt} face={visibleFace} horizontal={g.horizontal}/></g>}</React.Fragment>;
 }
 const edgeSegment=(id:number)=>{
  const g=edgeGeometry(id,side)!;
  const h=edgeSupport(home,id)??Math.max(...[g.back,g.front].filter((c):c is number=>c!==null).map(groundAt));
  const x=center+40*(g.x-g.y),y=216+20*(g.x+g.y)-h;
  return `M${x} ${y}l${g.horizontal?40:-40} 20`;
 };
 const pickEdge=(id:number)=>{
  const g=edgeGeometry(id,side)!;
  select(g.front??g.back!);setEdgeDirection(g.horizontal?(g.front!==null?-5:5):(g.front!==null?-1:1));
 };
 const groundAt=(i:number)=>terrainLevel(ground,i)*TERRAIN_STEP;
 const neighbor=(i:number,delta:number)=>{
  const j=yardNeighbor(i,delta,side);
  return j<0?null:j;
 };
 const exposed=(i:number,delta:number)=>{
  const j=neighbor(i,delta);
  return Math.max(0,groundAt(i)-(j===null?-10:groundAt(j)));
 };
 function joint(i:number,n:number,base:number,side:number){
  const j=neighbor(i,side*(pieceFlipped(n)?5:1));
  if(j===null)return false;
  let h=groundAt(j);
  return (finishDrawing?.home.plot?.[j]??home.plot?.[j]??[]).some(piece=>{
   const joins=piece===n&&h===base;
   h+=rise[shapeOf(piece)]??0;
   return joins;
  });
 }

 const piece=object!==null?object+dir:part===3?stairPiece(mat,stairFacings[stairFacing]):structurePiece(mat,part,flip);
 const anchor=owner(home.plot,cell);
 const top=home.plot?.[anchor>=0?anchor:cell]??[];
 const resource=resourceOf(piece);
 const cost=costOf(piece);
 const ok=fits(home.plot,cell,piece,home.terrain,home.water,home.walls);
 const reclaim=canReclaimPlot(home,s.goods,cell);
 const can=ok&&s.goods[resource]>=cost;
 const selectedFurniture=anchor>=0?propFor(top.at(-1)??-1):undefined;
 const moveProp=moving&&draft?propFor(draft.piece):undefined;
 const movePiece=moveProp&&draft?moveProp.id+draft.direction:null;
 const sourceCells=moving&&draft?footprint(draft.source,draft.piece,side):[];
 const targetCells=moving&&movePiece!==null?footprint(cell,movePiece,side):[];
 const unchangedMove=!!(moving&&draft&&cell===draft.source&&movePiece===draft.piece);
 const relocation=moving&&draft&&draft.revision===s.revision?furnitureMovePreview(home,draft.source,cell,draft.direction,draft.piece):null;
 const beginMove=()=>{
  if(!selectedFurniture||anchor<0)return;
  const old=top.at(-1)!;
  setDraft({source:anchor,piece:old,direction:old-selectedFurniture.id,revision:s.revision});
  requestExpand(false);setEditor('move');select(anchor);
 };
 const confirmMove=()=>{
  if(!draft||!relocation)return;
  if(applyEdit({type:'yard-move',source:draft.source,target:cell,direction:draft.direction,piece:draft.piece,revision:draft.revision})){
   cancelMove();
  }
 };
 const renderItems=(i:number)=>{
  const stack=finishDrawing?.home.plot?.[i]??home.plot?.[i]??[];
  const items=stack.map((n,j)=>({n,ghost:false,source:!!(relocation&&i===relocation.source&&j===stack.length-1)}));
  if(relocation&&relocation.source===relocation.target&&i===cell)items.pop();
  if(relocation&&i===cell)items.push({n:relocation.piece,ghost:true,source:false});
  else if(areaVisible&&!areaVisible.issue&&areaTarget(i))items.push({n:areaVisible.piece,ghost:true,source:false});
  else if(!historyReview&&!shaping&&walker===null&&i===cell&&preview&&ok)items.push({n:piece,ghost:true,source:false});
  return items;
 };
 const hens=yardHens(home,walker!==null?[walker]:relocation?targetCells:!historyReview&&!shaping&&preview&&ok?footprint(cell,piece,side):[]);
 const selectedXY=cellXY(cell);
 const slots=Array.from({length:side**2},(_,i)=>({i,...cellXY(i)})).sort((a,b)=>a.x+a.y-b.x-b.y);
 const minY=Math.min(180,...wallEntries.map(({id})=>{const g=edgeGeometry(id,side)!;return 216+20*(g.x+g.y)-(edgeSupport(home,id)??0)-55;}),...rooms.flatMap(room=>room.roofHeight===null||roofView==='hidden'?[]:room.cells.map(i=>216+20*(cellXY(i).x+cellXY(i).y)-room.roofHeight!-12)),...slots.map(({i,x,y})=>{
  const items=renderItems(i);
  const top=items.reduce((n,{n:p})=>n+(propFor(p)?.size??rise[shapeOf(p)]??0),0);
  return 236+20*(x+y)-groundAt(i)-top-30;
 }));
 // Test walking is a full-width field with a local camera; building retains
 // the overview and optional large-estate editing zoom.
 useLayoutEffect(()=>{
  if(walker===null){setWalkCamera(undefined);return}
  const map=walkMap.current;if(!map)return;
  const update=()=>{
   const actor=map.querySelector<SVGSVGElement>('[data-yard-hero-face]'),tile=actor?.parentElement;
   const offset=tile instanceof SVGGraphicsElement?tile.transform.baseVal.consolidate()?.matrix:undefined;
   if(!actor||!offset)return;
   const point={x:offset.e+actor.x.baseVal.value+30,y:offset.f+actor.y.baseVal.value+52};
   const m=map.getScreenCTM(),b=actor.getBoundingClientRect();
   const bounds=m&&m.a>0&&m.d>0?{left:(b.left-m.e)/m.a,right:(b.right-m.e)/m.a,top:(b.top-m.f)/m.d,bottom:(b.bottom-m.f)/m.d}:undefined;
   setWalkCamera(yardWalkingViewBox(map.clientWidth,map.clientHeight,point,bounds));
  };
  update();const observer=new ResizeObserver(update);observer.observe(map);
  return ()=>observer.disconnect();
 },[walker,walkFace,side,home]);
 return <section className="sa-build-yard" data-yard-walking={walker!==null?"true":undefined} style={{width:'100%',minWidth:0,boxSizing:'border-box'}}>
 <h3>{t(['立体建築','Build in layers','たてものづくり'])} · {selectedXY.x+1},{selectedXY.y+1} · {top.length}/{LIMIT}{waterDepth(home.water,cell)>0&&<> · {t(['水深','Depth','ふかさ'])} {waterDepth(home.water,cell)}</>}{selectedRoom&&<> · {t(['屋内','Indoors','おくない'])}{selectedSetting&&<> · {selectedSetting.name||t(roomUses[selectedSetting.purpose])}</>}</>}</h3>
 {stock&&<small data-shop-building="" className="sa-gold" style={{display:'block'}}>{t(['陳列中の店舗：棚・入口と床を保ってください。店を閉じると建替え可能になります。','Stocked shop: preserve the shelf, entrance and floor. Close the shop before remodeling.','おみせに しなものが あるよ。たな・いりぐち・ゆかを まもろう。しめたあとに たてかえられるよ。'])}</small>}
 {pendingLodging(home)&&<small data-lodging-building="" className="sa-gold" style={{display:'block'}}>{t(['旅人宿の予約中：客室の寝台・通路・床と予約した照明を保ちましょう。建替えは宿帳で会計・取消の後に。','A stay is reserved: keep its bed, path, floor and booked lighting intact. Settle or cancel before remodeling.','やどの よやくちゅう：ベッド・つうろ・ゆか・あかりを まもろう。かいけいか とりけしの あとに たてかえよう。'])}</small>}
 {walker===null&&<div className="sa-inline sa-yard-modes" data-yard-mode-bar="" role="group" aria-label={t(['建築モード','Building modes','けんちく モード'])}>
 <button type="button" aria-pressed={!shaping} onClick={()=>switchEditor('build')}>{t(['建築','Build','けんちく'])}</button>
 <button type="button" data-yard-blueprint-mode="" aria-pressed={stamping} onClick={()=>switchEditor('blueprint')}>{t(['部屋の複製','Room blueprint','へやの ふくせい'])}</button>
 <button type="button" data-yard-perimeter-mode="" aria-pressed={enclosing} onClick={()=>switchEditor('perimeter')}>{t(['囲い壁','Wall perimeter','かこい かべ'])}</button>
 <button type="button" data-yard-area-mode="" aria-pressed={laying} onClick={()=>switchEditor('area')}>{t(['範囲床張り','Lay floor area','はんいの ゆか'])}</button>
 <button type="button" aria-pressed={grading} data-grade-mode="" onClick={()=>switchEditor('terrain')}>{t(['整地','Grade terrain','せいち'])}</button>
 <button type="button" aria-pressed={watering} data-water-mode="" onClick={()=>switchEditor('water')}>{t(['水辺','Water','みずべ'])}</button>
 <button type="button" aria-pressed={edging} data-edge-mode="" onClick={()=>switchEditor('edge')}>{t(['壁・扉','Walls & doors','かべ・とびら'])}</button>
 <button type="button" aria-pressed={finishing} data-finish-mode="" onClick={()=>switchEditor('finish')}>{t(['素材の変更','Refinish','そざいの へんこう'])}</button>
 </div>}
 <div className="sa-yard-workspace" data-yard-workspace="">
 <div className="sa-yard-board-pane" data-yard-board-pane="">
 <div data-yard-size={side} className="sa-inline" style={{justifyContent:'space-between',display:walker!==null?'none':undefined}}>
 <strong>{t(['建築用地','Building land','けんちく ようち'])} · {side}×{side} ({side**2})</strong>
 {side===5&&walker===null&&!moving&&!confirmExpand&&<button type="button" data-yard-expand="" onClick={()=>requestExpand(true)}>{t(['隣の土地を購入 · 7×7','Buy adjoining land · 7×7','となりの とちを かう · 7×7'])} · {YARD_EXPANSION_PRICE} G</button>}
 {side===7&&walker===null&&!moving&&!confirmExpand&&<button type="button" data-yard-expand-large="" onClick={()=>requestExpand(true)}>{t(['広い用地へ拡張 · 9×9','Expand to 9×9','ひろい とちに ひろげる · 9×9'])} · {LARGE_YARD_COST.gold} G</button>}
 {estateSide!==undefined&&estateCost&&walker===null&&!moving&&!confirmExpand&&<button type="button" data-yard-estate-expand={estateSide} onClick={()=>requestExpand(true)}>{t([`用地を${estateSide}×${estateSide}へ拡張`,`Expand land to ${estateSide}×${estateSide}`,`${estateSide}×${estateSide}に ひろげる`])} · {estateCost.gold} G</button>}
 {side===15&&<small>{t(['最大区画まで拡張済み','Maximum estate size','いちばん ひろい とち'])}</small>}
 {side===7&&<button type="button" data-yard-zoom="" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?t(['全体を見る','Fit whole yard','ぜんたいを みる']):t(['拡大して建てる','Zoom for building','おおきく して つくる'])}</button>}
 </div>
 {side===5&&walker===null&&!moving&&confirmExpand&&<div className="sa-inline" data-yard-expand-confirm="" style={{margin:'4px 0',padding:8,border:'1px solid #afaa72',borderRadius:6}}>
  <p style={{flexBasis:'100%',margin:0}}>{t(['東と南へ24区画を追加し、7×7へ拡張します。現在の建築、地形、水辺、部屋は残ります。購入は一度きりで取り消せません。','Add 24 adjoining plots east and south. Buildings, terrain, water and rooms remain. This one-time purchase cannot be undone.','ひがしと みなみに24マス ひろげよう。いまの たてもの、じめん、みずべ、へやは そのまま。かうと もどせないよ。'])}</p>
  <button type="button" data-yard-expand-buy="" disabled={s.gold<YARD_EXPANSION_PRICE} onClick={()=>{if(send({type:'yard-expand'})){requestExpand(false);setHistoryReview(false);show(false);}}}>{t(['購入を確定','Confirm purchase','こうにゅう する'])} · {s.gold}/{YARD_EXPANSION_PRICE} G</button>
  <button type="button" onClick={()=>requestExpand(false)}>{t(['やめる','Cancel','やめる'])}</button>
 </div>}
 {side===7&&walker===null&&!moving&&confirmExpand&&<div className="sa-inline" data-yard-expand-large-confirm="" style={{margin:'4px 0',padding:8,border:'1px solid #afaa72',borderRadius:6}}>
  <p style={{flexBasis:'100%',margin:0}}>{t(['東と南へ32区画を追加し、9×9へ拡張します。整備費として木材と鉱石も必要です。現在の建築・地形・水辺・部屋を残して施工し、この拡張は取り消せません。','Prepare 32 adjoining plots east and south, expanding to 9×9. Timber and ore are required for construction. Existing buildings, terrain, water and rooms remain. This expansion cannot be undone.','ひがしと みなみに32マス ひろげよう。もくざいと こうせきも ひつようだよ。いまの たてもの、じめん、みずべ、へやは そのまま。この こうじは もどせないよ。'])}</p>
  <small data-yard-large-price="" style={{flexBasis:'100%'}}>{s.gold}/{LARGE_YARD_COST.gold} G · {t(GOODS.timber.name)} {s.goods.timber}/{LARGE_YARD_COST.timber} · {t(GOODS.ore.name)} {s.goods.ore}/{LARGE_YARD_COST.ore}</small>
  <button type="button" data-yard-expand-large-buy="" disabled={s.gold<LARGE_YARD_COST.gold||s.goods.timber<LARGE_YARD_COST.timber||s.goods.ore<LARGE_YARD_COST.ore} onClick={()=>{if(send({type:'yard-expand-large',revision:s.revision})){requestExpand(false);setHistoryReview(false);show(false);setZoom(false);setAreaStart(null);}}}>{t(['整備と購入を確定','Confirm land preparation','こうじと こうにゅうを きめる'])}</button>
  <button type="button" data-yard-expand-large-cancel="" onClick={()=>requestExpand(false)}>{t(['やめる','Cancel','やめる'])}</button>
 </div>}

 {estateSide!==undefined&&estateCost&&walker===null&&!moving&&confirmExpand&&<div className="sa-inline" data-yard-estate-confirm={estateSide} style={{margin:'4px 0',padding:8,border:'1px solid #afaa72',borderRadius:6}}>
  <p style={{flexBasis:'100%',margin:0}}>{t([`東と南へ${estateSide**2-side**2}区画を追加し、${estateSide}×${estateSide}へ拡張します。建築・地形・水辺・部屋はそのまま残ります。購入は取り消せません。`,`Add ${estateSide**2-side**2} adjoining plots east and south to expand to ${estateSide}×${estateSide}. Buildings, terrain, water and rooms stay intact. This purchase cannot be undone.`,`ひがしと みなみに${estateSide**2-side**2}マス ひろげて${estateSide}×${estateSide}に するよ。たてもの、じめん、みずべ、へやは そのまま。かうと もどせないよ。`])}</p>
  <small data-yard-estate-price="" style={{flexBasis:'100%'}}>{s.gold}/{estateCost.gold} G · {t(GOODS.timber.name)} {s.goods.timber}/{estateCost.timber} · {t(GOODS.ore.name)} {s.goods.ore}/{estateCost.ore}</small>
  <button type="button" data-yard-estate-buy={estateSide} disabled={s.gold<estateCost.gold||s.goods.timber<estateCost.timber||s.goods.ore<estateCost.ore} onClick={()=>{if(send({type:'yard-expand-estate',target:estateSide,revision:s.revision})){requestExpand(false);setHistoryReview(false);show(false);setZoom(false);setAreaStart(null);}}}>{t(['整備と購入を確定','Confirm land preparation','こうじと こうにゅうを きめる'])}</button>
  <button type="button" data-yard-estate-cancel="" onClick={()=>requestExpand(false)}>{t(['やめる','Cancel','やめる'])}</button>
 </div>}
 {side>=9&&walker===null&&<div data-yard-large-view-tools="" className="sa-inline" style={{justifyContent:'space-between',padding:'5px 8px'}}>
 <button type="button" data-yard-zoom="" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?t(['全体を見る','Fit whole yard','ぜんたいを みる']):t(['拡大して建てる','Zoom for building','おおきく して つくる'])}</button>
 <small>{zoom?t(['地図をスクロールして区画を選べます。','Pan the yard to select plots.','ちずを うごかして えらぼう。']):t([`${side**2}区画の全景 · 細かな操作は拡大`,`${side**2}-plot overview · Zoom for precise edits`,`${side**2}マスの ぜんけい。おおきくして えらぼう。`])}</small>
 {side>=11&&<div className="sa-inline" data-yard-coordinate-picker="" style={{flexBasis:'100%',gap:6}}>
  <label style={{display:'flex',alignItems:'center',gap:4}}>{t(['東西','Column','よこ'])}<select style={{minHeight:36,minWidth:54}} data-yard-coordinate="x" value={selectedXY.x} aria-label={t(['東西の区画','Plot column','よこの マス'])} onChange={e=>{select(cellAt(Number(e.target.value),selectedXY.y,side));setZoom(true);}}>{Array.from({length:side},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
  <label style={{display:'flex',alignItems:'center',gap:4}}>{t(['南北','Row','たて'])}<select style={{minHeight:36,minWidth:54}} data-yard-coordinate="y" value={selectedXY.y} aria-label={t(['南北の区画','Plot row','たての マス'])} onChange={e=>{select(cellAt(selectedXY.x,Number(e.target.value),side));setZoom(true);}}>{Array.from({length:side},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
  <small>{t(['座標を選ぶと拡大表示で移動します。','Choose coordinates to focus the zoomed yard.','マスを えらぶと おおきく みえるよ。'])}</small>
 </div>}
 </div>}
 <div ref={boardScroll} style={{overflow:walker!==null?'hidden':'auto',maxHeight:zoom&&walker===null?'min(72dvh, 560px)':undefined}} data-yard-scroll="">
 <svg ref={walkMap} viewBox={walker!==null&&walkCamera?walkCamera:`0 ${minY} ${center*2} ${bottom-minY}`} data-yard-view="" data-yard-camera={walker!==null?"focus":"overview"} data-yard-night={String(night)} className="sa-yard-board-svg" style={{background:night?'#111b2b':undefined,display:'block',minWidth:zoom&&walker===null?(side>=9?side*100+60:740):0,width:'100%',maxHeight:zoom||walker!==null?undefined:510}}>
 <QuarterMaterialDefs prefix={uid}/>
 {night&&<YardLightingDefs prefix={uid}/>}
 {slots.map(({i,x,y})=>{
   const items=renderItems(i);
   const gy=groundAt(i),depth=waterDepth(water,i);
   let h=0;
   return <g key={i} data-terrain-level={terrainLevel(ground,i)} data-ground-cell={i} data-yard-light-level={night?illumination.strength[i]:undefined} filter={night?yardLightFilter(uid,illumination.strength[i]):undefined} transform={`translate(${center+40*(x-y)} ${236+20*(x+y)-gy})`}>
     {depth>0?<QuarterWaterTile prefix={uid} depth={depth} bank={[-1,-5,1,5].map(d=>waterBank(ground,water,i,d,side))}
       neighborDepths={[-1,-5,1,5].map(d=>{const n=neighbor(i,d);return n===null?0:waterDepth(water,n);})} depthLeft={exposed(i,5)} depthRight={exposed(i,1)}/>:<QuarterGroundTile prefix={uid} depthLeft={exposed(i,5)} depthRight={exposed(i,1)} variation={i}/>}
     {wallEntries.filter(({id})=>edgeGeometry(id,side)!.front===i).map(({id,wall,ghost})=>edgeDraw(id,wall,ghost,i))}
     {items.map(({n,ghost,source},j)=>{
       const f=frameOf(n),k=shapeOf(n),base=h;
       const prop=propFor(n);
       if(prop){
         const d=prop.order?.[n-prop.id]??n-prop.id;
         const [w,h]=spanOf(n);
         const [ax,ay]=prop.anchorByDirection?.[d]??prop.anchor??[0.5,1-14/prop.size];
         const offset=ghost?(relocation?furnitureOffset(home,relocation.source):CENTER):furnitureOffset(home,i);
         const dye=ghost?(relocation?furnitureDye(home,relocation.source):null):furnitureDye(home,i);
         const [ox,oy]=furniturePixelOffset(offset);
         return <React.Fragment key={j}><svg data-frame={n} data-furniture-dye={dye??'original'} data-furniture-offset={offset.join(',')} data-yard-move-source={source?i:undefined} data-yard-move-ghost={relocation&&ghost?i:undefined} opacity={source?0.25:ghost?(relocation?0.72:0.55):1}
           x={20*(w-h)-prop.size*ax+ox} y={10*(w+h-2)-base-prop.size*ay+oy} width={prop.size} height={prop.size}
           viewBox={`${d%2} ${Math.floor(d/2)} 1 1`} overflow="hidden">
           <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/'+furnitureDyeSheet(n,dye)+'.webp')}/>
         </svg>{night&&!ghost&&!source&&isYardLantern(n)&&<g transform={`translate(${ox} ${oy})`}><YardLanternAura prefix={uid} frame={d} size={prop.size} anchorY={ay} base={base}/></g>}</React.Fragment>
       }
       h+=rise[k];
       return <g key={j} data-piece={n} data-finish-preview={finishDrawing&&finishKind==='piece'&&i===cell&&j===finishLayer?'piece':undefined} opacity={ghost?0.55:1} transform={`translate(0 ${-base})`}>
        {depth>0&&base===0&&(k===2||k===0)?<QuarterBridgePiece prefix={uid} material={quarterFinishes[Math.floor(f/4)]} high={k===2}/>:
        <QuarterConstructedPiece prefix={uid} material={quarterFinishes[Math.floor(f/4)]} shape={k} flip={k===3?Math.abs(stairDirection(n))===1:pieceFlipped(n)} stairReverse={k===3&&stairDirection(n)>0}
         joinStart={k===1&&joint(i,n,gy+base,-1)} joinEnd={k===1&&joint(i,n,gy+base,1)}/>}
       </g>
     })}
     {hens.filter(hen=>hen.cell===i).map(hen=><HenYardActor key={'hen'+hen.cell} hen={hen}/>)}
     {plantedCells.has(i)&&<CropStageMarker kind={plantedCells.get(i)!.kind} stage={cropStage(plantedCells.get(i)!,s.time)} height={h}/>}
     {stock?.counter===i&&<g data-shop-stock={stock.quantity} transform={`translate(0 ${-h-52})`} pointerEvents="none"><rect x={-19} y={-13} width={38} height={15} rx={5} stroke="#e6ca88" fill="#283b31"/><text x={0} y={-2} textAnchor="middle" fontSize={10} fill="#ffe6a1">{'×'+stock.quantity}</text></g>}
     {shopper?.spot.cell===i&&<g data-shop-buyer={shopper.buyer.id} transform={`translate(${walker===i?14:0} ${-h})`} pointerEvents="none"><ellipse rx={15} ry={5} fill="#15282091"/><QuarterResidentSvg role={shopper.buyer.role} residentId={shopper.buyer.id} direction={0} carrier={52}/><text x={0} y={-51} textAnchor="middle" fontSize={10} stroke="#102221" strokeWidth={2.5} paintOrder="stroke" fill="#ffe6a1">{t(shopper.buyer.name)}</text></g>}
     {lodgingGuest?.spot.cell===i&&<g data-lodging-visitor={lodgingGuest.guest.id} transform={`translate(${walker===i?14:0} ${-h})`} pointerEvents="none"><ellipse rx={15} ry={5} fill="#15282091"/><QuarterResidentSvg role={lodgingGuest.guest.resident.role} residentId={lodgingGuest.guest.id} direction={0} carrier={52}/><text x={0} y={-51} textAnchor="middle" fontSize={10} stroke="#102221" strokeWidth={2.5} paintOrder="stroke" fill="#ffe6a1">{t(lodgingGuest.guest.resident.name)}</text></g>}
     {walker===i&&<svg data-yard-hero-face={walkFace} x={-30} y={-h-52} width={60} height={60} viewBox={quarterHeroFrame(walkFace)} overflow="hidden">
       <image href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')} width={2} height={2}/>
     </svg>}
     {wallEntries.filter(({id})=>{const g=edgeGeometry(id,side)!;return g.front===null&&g.back===i;}).map(({id,wall,ghost})=>edgeDraw(id,wall,ghost,i))}
   </g>
 })}
 {roofView!=='hidden'&&rooms.map((room,k)=>{
 const chosen=home.roomSettings?.[roomKey(room)]?.roof??'auto',finish=chosen==='auto'?(finishDrawing?yardRooms(finishDrawing.home).find(r=>roomKey(r)===roomKey(room))?.material??room.material:room.material):chosen;
 return room.roofHeight!==null&&<g key={'roof'+k} data-yard-roof={k} data-roof-material={finish} filter={night?yardLightFilter(uid,0):undefined}
  opacity={roofView==='solid'&&!walkRoom?.cells.some(c=>room.cells.includes(c))?1:.32} pointerEvents="none">
  {room.cells.map(i=><g key={i} data-roof-cell={i} transform={`translate(${center+40*(cellXY(i).x-cellXY(i).y)} ${236+20*(cellXY(i).x+cellXY(i).y)-room.roofHeight!})`}>
   <QuarterRoofTile prefix={uid} material={quarterFinishes[finish]} bank={[-1,-5,1,5].map(d=>{const n=neighbor(i,d);return n===null||!room.cells.includes(n);})}/>
  </g>)}
 </g>;})}

 {slots.map(({i,x,y})=><polygon key={i} data-plot={i} data-yard-indoor={rooms.some(room=>room.cells.includes(i))?'true':undefined} role="button" tabIndex={0} aria-label={t(['区画','Plot','くかく'])+' '+(x+1)+','+(y+1)}
  transform={`translate(${center+40*(x-y)} ${236+20*(x+y)-groundAt(i)})`} points="-40,0 0,-20 40,0 0,20"
  data-household-plot={householdPlots.has(i)?'true':undefined}
  data-blueprint-plot={blueprint&&!blueprintPlaced&&!historyReview&&blueprint.cells.includes(i)?blueprint.blocked.includes(i)?'blocked':blueprint.issue?'invalid':'valid':undefined}
  data-area-preview={areaTarget(i)?areaVisible&&areaVisible.issues.has(i)?'blocked':areaVisible&&areaVisible.issue?'invalid':'valid':undefined}
  data-terrain-preview={grading&&visibleSurvey.includes(i)?'change':undefined}
  data-water-preview={watering&&visibleSurvey.includes(i)?'change':undefined}
  data-yard-move-origin={moving&&sourceCells.includes(i)?'true':undefined}
  data-yard-move-target={moving&&(targetCells.includes(i)||i===cell)?relocation?'valid':unchangedMove?'same':'invalid':undefined}
  fill={blueprint&&!blueprintPlaced&&!historyReview&&blueprint.cells.includes(i)?blueprint.blocked.includes(i)?'#ee786f65':blueprint.issue?'#e8c86a36':'#65d6c443':areaTarget(i)?areaVisible&&areaVisible.issues.has(i)?'#ee786f65':areaVisible&&areaVisible.issue?'#e8c86a36':'#65d6c443':moving?(targetCells.includes(i)||i===cell)?relocation?'#65d6c443':unchangedMove?'#e8c86a36':'#ee786f44':sourceCells.includes(i)?'#f2cf7234':'transparent':householdPlots.has(i)?'#f9d76b40':visibleSurvey.includes(i)?watering?'#a2e7ef36':'#d6ed8f38':'transparent'}
  stroke={areaTarget(i)?i===areaStart?'#ffdc74':areaVisible&&areaVisible.issues.has(i)?'#ff9089':areaVisible&&areaVisible.issue?'#e8c86a':'#81ebd7':moving?(targetCells.includes(i)||i===cell)?relocation?'#81ebd7':unchangedMove?'#ffdc74':'#ff9089':sourceCells.includes(i)?'#ffdc74':'transparent':i===cell||!shaping&&walker===null&&!historyReview&&preview&&footprint(cell,piece,side).includes(i)?'#ffdc74':householdPlots.has(i)?'#f9d76b':visibleSurvey.includes(i)?watering?'#a2e7ef':'#d6ed8f':'transparent'} strokeWidth={i===cell?2:1.5}
  onClick={()=>walker===null&&select(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(walker===null)select(i)}}}/>)}
 {blueprint&&!blueprintPlaced&&!historyReview&&blueprint.edges.map(id=><path key={'blueprint-'+id} data-blueprint-edge={id} d={edgeSegment(id)}
 stroke={blueprint.blockedEdges.includes(id)?'#ff827e':blueprint.issue?'#e9bb75':'#8ce6d7'} strokeWidth={4} fill="none" pointerEvents="none"/>)}
 {perimeter&&!historyReview&&perimeter.edges.map(id=><path key={'wall-perimeter-'+id} d={edgeSegment(id)} data-perimeter-edge={id}
  data-perimeter-state={perimeter.blocked.includes(id)?'blocked':perimeter.existing.includes(id)?'existing':perimeter.issue?'invalid':'valid'}
  stroke={perimeter.blocked.includes(id)?'#ff827e':perimeter.existing.includes(id)?'#a8a8a8':perimeter.issue?'#e9bb75':'#8ce6d7'}
  strokeWidth={4} strokeDasharray={perimeter.existing.includes(id)?'6 3':undefined} fill="none" pointerEvents="none"/>)}
 {(edging||finishing&&finishKind==='edge')&&Array.from({length:yardEdgeCount(side)},(_,id)=><g key={id}>
  <path d={edgeSegment(id)} stroke={id===selectedEdge?selectedWall||edgeCan('place')?'#ffdc74':'#e89483':'#b6c8bd'} strokeOpacity={id===selectedEdge?1:.40} strokeWidth={id===selectedEdge?3:1} fill="none" pointerEvents="none"/>
  <path d={edgeSegment(id)} data-edge-hit={id} role="button" tabIndex={0} aria-label={t(['境界','Edge','さかい'])+' '+(id+1)}
   fill="none" stroke="transparent" strokeWidth="12" style={{cursor:'pointer'}} onClick={()=>pickEdge(id)}
   onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickEdge(id)}}}/>
 </g>)}
 </svg></div>
 </div>

 {walker!==null&&<FieldPad t={t} tag="yard-walk" index={d=>[-5,1,5,-1][d]}
   can={d=>{const next=yardNeighbor(walker,[-5,1,5,-1][d],side);return next>=0&&canWalk(home.plot,walker,next,home.terrain,home.water,home.walls)}}
   move={d=>{const next=yardNeighbor(walker,[-5,1,5,-1][d],side);faceWalk(quarterHeroFacing(d));select(next);walk(next)}}/>}
 <div className="sa-yard-tools" data-yard-tools="">
 {walker!==null&&<>
 <button type="button" disabled={shaping||walker===null&&!canStand(home.plot,cell,home.water)} onClick={()=>walk(walker===null?cell:null)}>{walker===null?t(['ここから試し歩き','Test walk here','ためしあるき']):t(['建築に戻る','Resume building','けんちくに もどる'])}</button>
 </>}

 {walker!==null&&<div className="sa-inline" style={{minHeight:44}}>
 {!EDGE_DIRECTIONS.some(direction=>wallAt(home.walls,walker,direction,side)?.kind==='door')&&<small>{t(['近くに扉はありません。','No nearby door.','ちかくに とびらは ないよ。'])}</small>}
 {EDGE_DIRECTIONS.map((direction,i)=>{
  const wall=wallAt(home.walls,walker,direction,side);
  return wall?.kind==='door'&&<button type="button" key={direction} data-door-toggle={edgeId(walker,direction,side)}
   onClick={()=>send({type:'edge-wall',cell:walker,direction,operation:'toggle'})}>{wall.open?t(['扉を閉じる','Close door','とびらを しめる']):t(['扉を開く','Open door','とびらを あける'])} · {['↗','↖','↙','↘'][i]}</button>;
 })}
 </div>}
 {stamping&&<div className="sa-inline" data-blueprint-controls="" role="group" aria-label={t(['部屋の複製','Room blueprint','へやの ふくせい'])} style={{padding:8,border:'1px solid #729b9a',borderRadius:7,background:'#223f40'}}>
 <strong style={{flexBasis:'100%'}}>{t(['建築済みの部屋を型にする','Copy a built room as a blueprint','できた へやを かたに する'])}</strong>
 <button type="button" data-blueprint-capture="" disabled={!copyable} onClick={()=>selectedRoom&&setBlueprintSource(roomKey(selectedRoom))}>{t(['選択中の部屋を記録','Capture selected room','えらんだ へやを きろく'])}</button>
 {blueprintSource&&<button data-blueprint-clear="" type="button" onClick={()=>setBlueprintSource(null)}>{t(['型を解除','Clear blueprint','かたを けす'])}</button>}
 {blueprint&&<><span data-blueprint-dimensions="">{blueprint.template.width}×{blueprint.template.height} · {t(['床','Floors','ゆか'])} {blueprint.template.floors.filter(n=>n!==null).length} / {t(['壁・開口','Edges','かべ'])} {blueprint.template.walls.length}</span>
 <small data-blueprint-cost="" style={{flexBasis:'100%'}}>{t(['必要な材料','Required','ひつような ざいりょう'])} {(['timber','ore','relic'] as const).map(g=>t(GOODS[g].name)+' '+blueprint.cost[g]+' / '+s.goods[g]).join(' · ')}</small></>}
 <button type="button" data-blueprint-apply="" disabled={!blueprint||!!blueprint.issue||historyReview} onClick={()=>{if(blueprintSource&&applyEdit({type:'yard-room-blueprint',source:blueprintSource,target:cell,revision:s.revision}))setBlueprintPlaced(true);}}>{t(['複製を施工','Build copy','ふくせいを つくる'])}</button>
 <button type="button" data-blueprint-cancel="" onClick={()=>switchEditor('build')}>{t(['やめる','Cancel','やめる'])}</button>
 <small data-blueprint-status="" role="status" style={{flexBasis:'100%'}}>{blueprintPlaced?t(['部屋を施工しました。次の空き地を選ぶと同じ型を使えます。','Room built. Select another empty location to reuse the blueprint.','へやが できたよ。つぎの あきちでも おなじ かたを つかえるよ。']):blueprint?.issue==='materials'?t(areaReasons.materials):blueprint?.issue==='bounds'?t(['敷地の外に出ています。','Outside the yard.','にわから はみだしているよ。']):blueprint?.issue==='blocked'||blueprint?.issue==='invalid'?t(['空き地・高さ・水・既設の壁を確認してください。','Check empty space, height, water and existing walls.','あきち・たかさ・みず・ある かべを たしかめよう。']):t(['同じ高さの屋根付き長方形を記録し、別の空き地で施工。床・壁・扉・窓・屋根素材のみ複製し、家具や部屋用途・持ち物は複製しません。','Capture a roofed level rectangle, then choose empty land. Copies floors, walls, doors, windows and roof finish, not furniture, room purpose or belongings.','おなじ たかさの やねつき しかくを きろくし、べつの あきちに つくろう。ゆか・かべ・とびら・まど・やねだけ。かぐ・つかいみち・もちものは うつさないよ。'])}</small>
 </div>}
 {enclosing&&<div className="sa-inline" data-perimeter-controls="" role="group" aria-label={t(['囲い壁','Wall perimeter','かこい かべ'])} style={{padding:8,border:'1px solid #729b9a',borderRadius:7,background:'#223f40'}}>
 <strong style={{flexBasis:'100%'}}>{t(['長方形を壁で囲む','Enclose a rectangle with walls','しかくを かべで かこむ'])}</strong>
 <button type="button" data-perimeter-start="" onClick={()=>setAreaStart(cell)}>{t(['ここを始点にする','Set first corner here','ここを はじめに する'])} · {selectedXY.x+1},{selectedXY.y+1}</button>
 {perimeter&&<span data-perimeter-dimensions="">{perimeter.width}×{perimeter.height} · {t(['新設','New','あたらしい'])} {perimeter.added.length} / {t(['既設','Existing','ある かべ'])} {perimeter.existing.length}</span>}
 {materials.map((name,i)=><button type="button" key={i} data-perimeter-material={i} aria-pressed={mat===i} onClick={()=>material(i)}>{t(name)}</button>)}
 {perimeter&&<small data-perimeter-cost={perimeter.cost} style={{flexBasis:'100%'}}>{t(['必要な材料','Required','ひつような ざいりょう'])} {t(GOODS[perimeter.resource].name)} {perimeter.cost} / {s.goods[perimeter.resource]}</small>}
 <button type="button" data-perimeter-apply="" disabled={!perimeter||!!perimeter.issue||historyReview} onClick={()=>{if(areaStart!==null&&applyEdit({type:'yard-wall-perimeter',from:areaStart,to:cell,material:mat,revision:s.revision}))setAreaStart(null);}}>{t(['まとめて確定','Confirm perimeter','まとめて きめる'])}</button>
 <button type="button" data-perimeter-cancel="" onClick={()=>switchEditor('build')}>{t(['やめる','Cancel','やめる'])}</button>
 <small data-perimeter-status="" role="status" style={{flexBasis:'100%'}}>{perimeter?.issue==='blocked'?t(['赤い辺は設置できません。高低差・水・家具を確認してください。','Red edges are blocked. Check height, water and furniture.','あかい さかいは つくれないよ。たかさ・みず・かぐを たしかめよう。']):perimeter?.issue==='materials'?t(areaReasons.materials):perimeter?.issue==='complete'?t(['すべて囲い済みです。','Already enclosed.','ぜんぶ かこまれているよ。']):t(['対角を選びます。既設の扉・窓・壁はそのまま。新設壁を一括施工した後、壁・扉編集で入口を作れます。','Choose opposite corners. Existing walls, doors and windows stay unchanged. Fit an entrance in the wall editor after building.','ななめの はしを えらぼう。ある かべ・まど・とびらは そのまま。あとで とびらを つけよう。'])}</small>
 </div>}
 {laying&&<div className="sa-inline" data-floor-area-controls="" role="group" aria-label={t(['範囲床張り','Lay floor area','はんいの ゆか'])} style={{padding:8,border:'1px solid #729b9a',borderRadius:7,background:'#223f40'}}>
 <strong style={{flexBasis:'100%'}}>{t(['長方形の床をまとめて張る','Lay a rectangular floor in one edit','しかくい ゆかを まとめて おく'])}</strong>
 <button type="button" data-area-start="" onClick={()=>setAreaStart(cell)}>{t(['ここを始点にする','Set first corner here','ここを はじめに する'])} · {selectedXY.x+1},{selectedXY.y+1}</button>
 {areaStart!==null&&<span data-area-dimensions="">{t(['始点','First corner','はじめ'])} {cellXY(areaStart).x+1},{cellXY(areaStart).y+1} · {area?area.width+'×'+area.height+' · '+area.cells.length:'—'}</span>}
 {materials.map((name,i)=><button type="button" key={i} data-area-material={i} aria-pressed={mat===i} onClick={()=>material(i)}>{t(name)}</button>)}
 {area&&<small data-area-cost="" style={{flexBasis:'100%'}}>{t(['必要な材料','Required','ひつような ざいりょう'])} {t(GOODS[area.resource].name)} {area.cost} / {s.goods[area.resource]}</small>}
 <button type="button" data-area-apply="" disabled={!area||!!area.issue||historyReview} onClick={()=>{if(areaStart!==null&&applyEdit({type:'yard-floor-area',from:areaStart,to:cell,material:mat,revision:s.revision}))setAreaStart(null);}}>{t(['まとめて確定','Confirm entire floor','まとめて きめる'])}</button>
 <button type="button" data-area-cancel="" onClick={()=>switchEditor('build')}>{t(['やめる','Cancel','やめる'])}</button>
 <small data-area-status="" role="status" style={{flexBasis:'100%'}}>{areaStart===null?t(['地面を選び、始点を設定。対角の区画を選びましょう。','Select a plot, set the first corner, then choose the opposite corner.','はじめの マスを きめて、ななめの はしを えらぼう。']):!area?t(areaReasons.invalid):area.issue?t(areaReasons[area.issue]):t(['範囲全体を一度に設置します。取り消しも一度です。','Lay the whole area at once. Undo also takes one step.','まとめて おくよ。いちどで もとにも もどせるよ。'])}</small>
 </div>}
 {finishing&&<div className="sa-inline" data-finish-controls="" style={{padding:8,border:'1px solid #729b9a',borderRadius:7,background:'#223f40'}}>
 <strong>{t(['形を変えずに素材を交換','Replace material without changing shape','かたちは そのまま そざいを かえる'])}</strong>
 <button type="button" data-finish-kind="piece" aria-pressed={finishKind==='piece'} onClick={()=>setFinishKind('piece')}>{t(['床・積層建築','Floor / stacked structure','ゆか・つみかさね'])}</button>
 <button type="button" data-finish-kind="edge" aria-pressed={finishKind==='edge'} onClick={()=>setFinishKind('edge')}>{t(['境界の壁・扉','Edge wall / door','さかいの かべ・とびら'])}</button>
 {finishKind==='edge'?EDGE_DIRECTIONS.map((direction,i)=><button key={direction} type="button" data-finish-direction={direction} aria-pressed={edgeDirection===direction} onClick={()=>setEdgeDirection(direction)}>{['↗','↖','↙','↘'][i]}</button>):
 finishStack.map((n,i)=>shapeOf(n)<4&&<button type="button" key={i} data-finish-layer={i} aria-pressed={finishLayer===i} onClick={()=>setFinishLayer(i)}>{i+1} · {t(shapes[shapeOf(n)])} · {t(materials[Math.floor(frameOf(n)/4)])}</button>)}
 {materials.map((name,i)=><button key={i} type="button" data-finish-material={i} aria-pressed={mat===i} onClick={()=>material(i)}>{t(name)}</button>)}
 {finish&&<small data-finish-cost="" style={{flexBasis:'100%'}}>{t(['交換に使う','Use','つかう'])} {t(GOODS[finish.pay].name)} ×{finish.charge} / {t(['旧素材を回収','Recover old','ふるい そざいを もどす'])} {t(GOODS[finish.recover].name)} ×{finish.refund}</small>}
 <button type="button" data-finish-apply="" disabled={!finish||historyReview} onClick={()=>applyEdit({type:'yard-finish',target:finishTarget,material:mat,revision:s.revision})}>{t(['素材を確定','Confirm finish','そざいを きめる'])}</button>
 <button type="button" data-finish-cancel="" onClick={()=>{switchEditor('build');show(false);}}>{t(['交換をやめる','Cancel refinish','へんこうを やめる'])}</button>
 <small style={{flexBasis:'100%'}}>{finish?t(['新素材のプレビュー中。家具、階段の向き、扉の開閉はそのまま。','Previewing new material. Furniture, stair direction and door state remain unchanged.','みほんを ひょうじ。かぐ・かいだんの むき・とびらは そのまま。']):t(['交換できる層か壁と、異なる素材を選び、材料を確認してください。','Select an existing layer or wall, a different material and sufficient supplies.','かえられる ばしょと ちがう そざいを えらぼう。'])}</small>
 </div>}
 {moving&&draft&&moveProp&&<div className="sa-inline" data-yard-move-panel="" role="group" aria-label={t(['家具の移動と回転','Move and rotate furniture','かぐの いどうと かいてん'])}
  style={{padding:8,border:'1px solid #729b9a',borderRadius:7,background:'#223f40'}}>
  <strong style={{flexBasis:'100%'}}>{t(moveProp.name)} · {cellXY(draft.source).x+1},{cellXY(draft.source).y+1} → {selectedXY.x+1},{selectedXY.y+1}</strong>
  <button type="button" data-yard-move-turn={draft.direction} onClick={()=>setDraft({...draft,direction:(draft.direction+1)%4})}>{t(['向きを変える','Rotate furniture','むきを かえる'])} · {['↘','↙','↖','↗'][draft.direction]}</button>
  <button type="button" data-yard-move-apply="" disabled={!relocation} onClick={confirmMove}>{t(['この場所に確定','Confirm relocation','ここに きめる'])} · {t(['材料消費なし','No material cost','ざいりょう なし'])}</button>
  <button type="button" data-yard-move-cancel="" onClick={cancelMove}>{t(['移動をやめる','Cancel movement','いどうを やめる'])}</button>
  <small style={{flexBasis:'100%'}}>{unchangedMove?t(['置き場所か向きを変えてください。','Choose a new plot or direction.','ばしょか むきを かえよう。']):relocation?t(['青緑の範囲へ移動できます。確定までは元の家具が残ります。','The teal footprint is valid. The original remains until confirmed.','あおみどりの ばしょに おけるよ。きめるまでは もとの かぐが のこるよ。']):t(['赤い範囲には移動できません。空き地、同じ高さの支え、壁や水を確認しましょう。','The red footprint cannot be used. Check free space, level supports, walls and water.','あかい ばしょには おけないよ。あきち、たかさ、かべ、みずを みよう。'])}</small>
 </div>}
 {!shaping&&walker===null&&selectedRoom&&selectedSetting&&<RoomEditor key={roomKey(selectedRoom)} id={roomKey(selectedRoom)} settings={selectedSetting} t={t} send={applyEdit}/>}
 {grading&&<div className="sa-inline" role="group" aria-label={t(['整地ブラシ','Terrain brush','せいち ブラシ'])} data-terrain-controls="">
 <strong>{t(['地面の高さ','Ground height','じめんの たかさ'])} {terrainLevel(home.terrain,cell)}{grade&&terrainLevel(ground,cell)!==terrainLevel(home.terrain,cell)?' → '+terrainLevel(ground,cell):''}</strong>
 <span>{t(['範囲','Size','はんい'])}</span>
 {([0,1,2] as const).map(r=><button key={r} type="button" data-grade-radius={r} aria-pressed={brush===r} onClick={()=>setBrush(r)}>{r*2+1}×{r*2+1}</button>)}
 {([['raise',['上げる','Raise','あげる']],['lower',['下げる','Lower','さげる']],['level',['平らにする','Level here','そろえる']]] as const).map(([mode,name])=><button key={mode} type="button" aria-pressed={gradeMode===mode} data-grade-operation={mode} onClick={()=>setGradeMode(mode)}>{t([...name] as Text)}</button>)}
 <button type="button" data-grade-apply="" disabled={!survey.length} onClick={()=>applyEdit({type:'terrain',cell,radius:brush,mode:gradeMode})}>{t(['整地する','Apply terrain','せいちする'])} · {survey.length}</button>
 <button type="button" onClick={()=>switchEditor('build')}>{t(['プレビューをやめる','Cancel preview','みほんを やめる'])}</button>
 <small style={{flexBasis:'100%'}}>{t(['範囲内の空き地を整地します。家具や建物は動かず、高さが1段違う場所は階段で接続できます。','Grade empty plots in the brush. Furniture stays in place; stairs connect a single level of height difference.','あきちを せいちするよ。かぐや たてものは うごかず、かいだんで ひとだん のぼれるよ。'])}</small>
 </div>}
 {watering&&<div className="sa-inline" role="group" aria-label={t(['水辺ブラシ','Water brush','みずべ ブラシ'])} data-water-controls="">
 <strong>{t(['水深','Water depth','みずの ふかさ'])} {waterDepth(home.water,cell)}{liquid&&waterDepth(water,cell)!==waterDepth(home.water,cell)?' → '+waterDepth(water,cell):''}</strong>
 <span>{t(['範囲','Size','はんい'])}</span>
 {([0,1,2] as const).map(r=><button key={r} type="button" data-water-radius={r} aria-pressed={brush===r} onClick={()=>setBrush(r)}>{r*2+1}×{r*2+1}</button>)}
 {([['fill',['注ぐ','Pour','みずを いれる']],['drain',['水量を減らす','Drain one level','みずを へらす']],['dry',['水を抜く','Dry out','みずを ぬく']]] as const).map(([mode,name])=><button key={mode} type="button" aria-pressed={waterMode===mode} data-water-operation={mode} onClick={()=>setWaterMode(mode)}>{t([...name] as Text)}</button>)}
 <button type="button" data-water-apply="" disabled={!survey.length} onClick={()=>applyEdit({type:'water',cell,radius:brush,mode:waterMode})}>{t(['水辺を調整する','Apply water','みずべを ととのえる'])} · {survey.length}</button>
 <button type="button" onClick={()=>switchEditor('build')}>{t(['プレビューをやめる','Cancel preview','みほんを やめる'])}</button>
 <small style={{flexBasis:'100%'}}>{t(['水深0〜3。水には入れません。浅瀬は床、深い水には土台を置いて橋をつくり、岸から階段でつないでください。家具や建物のある区画は保護されます。','Depth 0–3. Water blocks walking. Use a floor on shallow water, platforms for deep bridges, and stairs on the banks. Occupied plots are protected.','みずの ふかさは0〜3。みずには はいれないよ。あさい みずには ゆか、ふかい みずには どだいを おき、きしから かいだんで つなごう。'])}</small>
 </div>}
 {edging&&<div className="sa-inline" role="group" aria-label={t(['壁と扉の編集','Wall and door editing','かべと とびら'])} data-edge-controls="">
 <strong>{selectedWall?t(selectedWall.kind==='door'?selectedWall.open?['扉（開）','Open door','あいた とびら']:['扉（閉）','Closed door','しまった とびら']:selectedWall.kind==='window'?['窓','Window','まど']:['壁','Wall','かべ']):t(['空いている辺','Empty edge','あいている へん'])}</strong>
 {EDGE_DIRECTIONS.map((direction,i)=><button key={direction} type="button" data-edge-direction={direction} aria-pressed={edgeDirection===direction}
  onClick={()=>setEdgeDirection(direction)}>{['↗','↖','↙','↘'][i]}</button>)}
 <span>{t(['素材','Material','そざい'])}</span>
 {materials.map((name,i)=><button key={i} type="button" data-edge-material={i} aria-pressed={mat===i} onClick={()=>material(i)}>{t(name)}</button>)}
 {([['place',['壁を置く','Place wall','かべを おく']],['door',['扉をつける','Fit door','とびらを つける']],['window',['窓をつける','Fit window','まどを つける']],['plain',['壁に戻す','Restore wall','かべに もどす']],['toggle',selectedWall?.kind==='door'&&selectedWall.open?['扉を閉じる','Close door','とびらを しめる']:['扉を開く','Open door','とびらを あける']],['remove',['壁を回収','Reclaim wall','かべを はずす']]] as const).map(([operation,name])=>
  <button type="button" key={operation} data-edge-operation={operation} disabled={!edgeCan(operation)} onClick={()=>edgeSend(operation)}>{t([...name] as Text)}</button>)}
 {selectedWall?.kind==='wall'&&selectedFace&&<details data-wall-decor-panel="" style={{flexBasis:'100%',minWidth:0,border:'1px solid #729b9a',borderRadius:7,padding:6}}>
 <summary>{t(['壁面装飾','Wall art','かべかざり'])} · {selectedArt?t(WALL_DECOR[selectedArt].name):t(['空き','Empty','あき'])}</summary>
 <small data-wall-decor-side={selectedFace} style={{display:'block'}}>{t(['選択した区画側に設置。反対側は隣の区画から選択できます。','Mount on the selected plot side. Select the adjoining plot for the opposite face.','えらんだ マスの かわに かざるよ。はんたいは となりの マスから えらぼう。'])}</small>
 {selectedArt?<button type="button" data-wall-decor-remove="" onClick={()=>applyEdit({type:'yard-wall-decor',cell,direction:edgeDirection,art:null,revision:s.revision})}>{t(['装飾を回収','Reclaim wall art','かざりを はずす'])} · {t(GOODS[WALL_DECOR[selectedArt].resource].name)} +{WALL_DECOR[selectedArt].cost}</button>:
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,120px),1fr))',gap:4,marginTop:6}}>
  {(Object.keys(WALL_DECOR) as WallDecorId[]).map(id=>{const art=WALL_DECOR[id];return <button key={id} type="button" data-wall-decor-place={id} disabled={s.goods[art.resource]<art.cost}
  onClick={()=>applyEdit({type:'yard-wall-decor',cell,direction:edgeDirection,art:id,revision:s.revision})} style={{display:'grid',gap:4,justifyItems:'center',whiteSpace:'normal'}}>
  <img src={assetUrl('sprites/'+art.art)} alt="" style={{width:'100%',maxWidth:100,height:42,objectFit:'contain'}} loading="lazy"/>
  <small>{t(art.name)} · {t(GOODS[art.resource].name)} {art.cost}</small></button>})}
 </div>}
 </details>}
 {home.wallDecor?.[selectedEdge]&&<small data-wall-decor-block="" style={{flexBasis:'100%'}}>{t(['壁を撤去・扉や窓に変更する前に、両面の装飾を回収してください。','Reclaim artwork from both sides before removing or converting this wall.','かべを はずす・とびらや まどに する まえに、りょうめんの かざりを はずそう。'])}</small>}
 <small style={{flexBasis:'100%'}}>{t(['壁の材料','Wall materials','かべの ざいりょう'])} · {t(GOODS[wallResource].name)} {s.goods[wallResource]}/{costOf(wallPiece)} · {t(['扉：木材1／窓：鉱石1','Door: 1 timber / Window: 1 ore','とびら：もくざい1／まど：こうせき1'])}</small>
 <small style={{flexBasis:'100%'}}>{t(['マスの境界に壁を置き、扉や窓を取り付けます。閉じた囲いは部屋になり、扉を開けて通れます。高さの異なる場所や家具を貫く辺には置けません。','Build walls along tile borders and fit doors or windows. Enclosures become rooms; open doors let you pass. Uneven supporting ground or furniture crossing the edge prevents construction.','マスの さかいに かべを おき、とびらや まどを つけよう。かこむと へやになるよ。'])}</small>
 </div>}
 {!shaping&&walker===null&&<>
 <div className="sa-inline sa-yard-primary" data-yard-primary="">
 <button type="button" disabled={walker!==null||!can} onClick={()=>applyEdit({type:'plot',cell,piece})}>{t(['設置','Place','おく'])} · {t(GOODS[resource].name)} {s.goods[resource]}/{cost}</button>
 <button type="button" disabled={walker!==null||!reclaim} onClick={()=>applyEdit({type:'plot',cell,piece:null})}>{t(['最上段を回収','Reclaim top','うえを はずす'])}</button>
 </div>
 <div className="sa-inline">{materials.map((name,i)=><button type="button" key={i} data-build-material={i} aria-pressed={object===null&&mat===i} onClick={()=>{choose(null);material(i)}}>{t(name)}</button>)}</div>
 <div className="sa-inline">{shapes.map((name,i)=><button type="button" key={i} data-build-shape={i} aria-pressed={object===null&&part===i} onClick={()=>{choose(null);shape(i)}}>{t(name)}</button>)}</div>
 <div className="sa-inline" style={{flexWrap:'wrap'}}>
 <button type="button" data-open-furniture-catalog="" style={{minHeight:42,borderColor:'#d9c18b',fontWeight:700}} onClick={()=>setCatalogOpen(true)}>{t(['家具カタログから選ぶ','Browse furniture catalog','かぐ カタログで えらぶ'])} · {props.length}</button>
 {object!==null&&<span data-selected-furniture={object} style={{display:'inline-flex',alignItems:'center',gap:5,maxWidth:'100%',minWidth:0}}>
 <span style={{display:'inline-block',width:44,height:44,flex:'none'}}><FurniturePreview id={object} dir={dir}/></span>
 <small>{t(propFor(object)!.name)}<br/>{t(GOODS[resourceOf(object+dir)].name)} {costOf(object+dir)} · {spanOf(object+dir).join('×')}</small>
 </span>}
 </div>
 {catalogOpen&&<FurnitureCatalog s={s} t={t} selected={object} dir={dir} choose={(id,facing)=>{choose(id);rotate(facing);show(true);setCatalogOpen(false)}} close={()=>setCatalogOpen(false)}/>}
 <div className="sa-inline">{props.slice(0,3).map(p=><button type="button" key={p.id} data-object={p.id} aria-pressed={object===p.id} onClick={()=>choose(p.id)}>{t(p.name)}</button>)}
 <select aria-label={t(['家具と装飾','Furniture and decor','かぐと かざり'])} value={object!==null&&object>43?object:''} onChange={e=>choose(Number(e.target.value)||null)} style={{maxWidth:'100%',color:'#232729',background:'#fff',minHeight:40}}>
 <option value="">{t(['家具と装飾','Furniture and decor','かぐと かざり'])}</option>
 {props.slice(3).map(p=><option key={p.id} value={p.id}>{t(p.name)} · {p.span?.join('×')}</option>)}
 </select>
 {(object===NEST_PROP||object===FEED_PROP)&&<small>{t(['巣箱とエサ台で鶏を飼えます。','Nest boxes and a feed rack let you raise hens.','すばこと えさだいで にわとりを そだてられるよ。'])}</small>}
 {(object===PLANTER_PROP||object===BERRY_PROP)&&<small>{t(['季節の菜園の栽培場所です。','A seasonal crop bed.','きせつの さくもつを そだてる ばしょ。'])}</small>}
 {isApiaryProp(object)&&<small>{t(['設置すると養蜂を始められます。','Place to start beekeeping.','おくと はちみつを そだてられるよ。'])}</small>}
 {object!==null&&<button type="button" data-turn={dir} onClick={()=>rotate((dir+1)%4)}>{t(['回転','Rotate','かいてん'])} · {['↘','↙','↖','↗'][dir]}</button>}</div>
 </>}
 {!shaping&&walker===null&&<div className="sa-inline">
 {object===null&&part===3?<button type="button" data-stair-direction={stairFacings[stairFacing]} onClick={()=>turnStair((stairFacing+1)%4)}>{t(['階段の上り方向','Stair ascent','かいだんの むき'])} · {['↗','↖','↙','↘'][stairFacing]}</button>:
 <button type="button" disabled={object!==null} aria-pressed={flip} onClick={()=>turn(!flip)}>{t(['反転','Mirror','はんてん'])}</button>}
 <button type="button" aria-pressed={preview} onClick={()=>show(!preview)}>{t(['プレビュー','Preview','みほん'])}</button>
 {selectedFurniture&&furnitureDyeChoices(top.at(-1)!).length>0&&<FurnitureDyeEditor key={anchor+':'+top.at(-1)} s={s} home={home} anchor={anchor} piece={top.at(-1)!} t={t} send={applyEdit}/>}
 {selectedFurniture&&<FurnitureAlignment key={anchor} s={s} home={home} anchor={anchor} piece={top.at(-1)!} t={t} send={applyEdit}/>}
 {selectedFurniture&&<button type="button" data-yard-move-start="" onClick={beginMove}>{t(['家具を移動・回転','Move / rotate furniture','かぐを いどう・かいてん'])}</button>}
 </div>}
 {walker===null&&<div className="sa-inline" data-yard-history="">
 <button type="button" data-yard-undo="" disabled={moving||!editHistory.undo} onClick={()=>historyStep('yard-undo')}>{t(['取り消し','Undo edit','もとに もどす'])}{editHistory.undoKind&&<> · {t(historyNames[editHistory.undoKind])}</>} · {editHistory.undo}</button>
 <button type="button" data-yard-redo="" disabled={moving||!editHistory.redo} onClick={()=>historyStep('yard-redo')}>{t(['やり直し','Redo edit','やりなおす'])}{editHistory.redoKind&&<> · {t(historyNames[editHistory.redoKind])}</>} · {editHistory.redo}</button>
 {historyReview&&<button type="button" data-yard-resume-preview="" onClick={()=>setHistoryReview(false)}>{t(['プレビューを再開','Resume preview','みほんを さいかい'])}</button>}
 <small style={{flexBasis:'100%'}}>{t(['建築・整地・水辺・壁・部屋設定・素材変更の確定操作を20回まで戻せます。取引や移動など別の行動、終了・再開で履歴は消えます。','Undo up to 20 confirmed building, terrain, water, wall, room or finish edits. Other actions, travel or reopening the game clear the edit history.','けんちくなどの きめた そうさを20かいまで もどせるよ。とりひきや いどう、ゲームを とじると きろくは きえるよ。'])}</small>
 </div>}
 {walker===null&&<>
 <button type="button" disabled={shaping||walker===null&&!canStand(home.plot,cell,home.water)} onClick={()=>walk(walker===null?cell:null)}>{walker===null?t(['ここから試し歩き','Test walk here','ためしあるき']):t(['建築に戻る','Resume building','けんちくに もどる'])}</button>
 </>}
 <small role="status">{historyReview&&walker===null?t(['履歴を反映しました。現在の建築を表示しています。','Edit history applied; showing the confirmed layout.','きろくを もどした いまの かたちを うつしているよ。']):walker!==null?t(['方向ボタンで移動。近くの扉は開け閉めできます。','Use the direction buttons. Doors nearby can be opened or closed.','ほうこう ボタンで いどうし、とびらを あけしめ しよう。']):moving?t(['家具の移動は確定するまで建築や材料に影響しません。','Moving furniture does not change buildings or materials until confirmed.','かぐの いどうを きめるまでは そのままだよ。']):laying?t(['水や壁のない同じ高さの空き地に床を張れます。','Lay flooring on dry, level, empty ground away from walls.','みずや かべが ない おなじ たかさの あきちに ゆかを おこう。']):finishing?t(['素材と交換対象を選んでください。','Choose a finish and target.','そざいと ばしょを えらぼう。']):edging?t(['境界を選び、壁や扉を編集します。','Choose an edge, then edit its wall or door.','さかいを えらび、かべや とびらを つくろう。']):watering?t(['水量のプレビューを確認し、適用します。','Preview the new water level, then apply.','みずの みほんを みて きめよう。']):grading?t(['空き地を選び、整地のプレビューを確認して適用。','Choose empty ground, preview the brush, then apply.','あきちを えらび、みほんを みて せいちしよう。']):!ok&&waterDepth(home.water,cell)>0&&!top.length?t(['浅瀬には床、深い水には土台を先に置きましょう。','Use a floor on shallows or place a platform first in deeper water.','あさい みずには ゆか、ふかい みずには さきに どだいを おこう。']):!ok?t(['上限または支えが不適切です。土台の上に積めます。','Height or support limit. Stack on platforms.','どだいの うえに おこう']):!can?t(['材料不足','Missing materials','ざいりょうが たりません']):t(['地面を選んで設置。回収すると材料が戻ります。','Select a plot and place. Reclaim returns materials.','ばしょを えらんで おこう'])}</small>
 </div>
 </div>
 <section className="sa-yard-secondary" data-yard-secondary="" aria-label={t(['用地・暮らし','Yard life','にわの くらし'])}>
 <h4>{t(['見え方・暮らし','View & household','みえかた・くらし'])}</h4>
 <HouseholdPanel s={s} home={home} walker={walker} t={t} send={send}/>
 {!!rooms.length&&<div className="sa-inline" data-yard-rooms={rooms.length}>
 <strong>{t(['屋内','Rooms','へや'])} {rooms.length}</strong>
 {(['hidden','transparent','solid'] as const).map((mode,i)=><button type="button" data-yard-roof-mode={mode} key={mode} aria-pressed={roofView===mode}
  onClick={()=>setRoofView(mode)}>{t(([['屋根なし','No roof','やねなし'],['半透明の屋根','Transparent roof','すける やね'],['屋根を表示','Show roof','やねを みる']] as const)[i])}</button>)}
 {roofView==='solid'&&<small>{t(['屋内では屋根を半透明にします。','The roof fades while inside.','へやの なかでは やねが すけるよ。'])}</small>}
 {rooms.some(room=>room.roofHeight===null)&&<small>{t(['高さがそろった部屋に屋根を表示できます。','Roofs appear on rooms with level supporting surfaces.','たかさが そろう へやに やねが つくよ。'])}</small>}
 </div>}
 <div className="sa-inline" role="group" aria-label={t(['庭の照明','Yard lighting','にわの あかり'])} data-yard-light-controls="">
 <strong>{t(['照明','Lighting','あかり'])} · {night?t(['夜','Night','よる']):t(['昼','Day','ひる'])}</strong>
 {(['auto','day','night'] as const).map((mode,i)=><button type="button" key={mode} data-yard-light-mode={mode} aria-pressed={lightView===mode} onClick={()=>setLightView(mode)}>{t(([['現在時刻','Current time','いまの じこく'],['昼の見本','Day preview','ひるの みほん'],['夜の見本','Night preview','よるの みほん']] as Text[])[i])}</button>)}
 <small data-yard-light-summary="">{t(['設置済みの街灯','Placed lanterns','おいた がいとう'])} {illumination.lanterns.length}{night&&<> · {t(['照明範囲','Lit plots','あかるい マス'])} {illumination.strength.filter(n=>n>0).length}/{side**2}</>}</small>
 </div>
 {!shaping&&walker===null&&<>
 {(tray||stall||recipes.length>0||apiaryFacilities(home).hive||home.apiary||henFacilities(home).nests>0||henFacilities(home).rack||home.hens||home.artisanOrder||showCrops||showPantry.capacity>0||showPantry.count>0)&&walker===null&&<div className="sa-inline" data-garden-services="">
 <strong>{t(GOODS.grain.name)} ×{s.goods.grain} · {s.gold} G</strong>
 {recipes.map(recipe=>{
  const cost:Partial<Goods>=RECIPES[recipe].cost;
  const ready=affordable(s,cost);
  return <details key={recipe} data-work-order={recipe}>
   <summary>{t(GOODS[recipe].name)} ×{workshopYield(s,recipe)} · {GOOD_IDS.filter(id=>cost[id]).map(id=>t(GOODS[id].name)+' '+s.goods[id]+'/'+cost[id]).join(' · ')}</summary>
   <div className="sa-inline">
    <button type="button" disabled={!ready} onClick={()=>send({type:'craft',recipe})}>{t(['自分で作る','Make it myself','じぶんで つくる'])} · 1h · +5 XP</button>
    <small>{t(['加工を頼む（庭・養蜂・養鶏の収穫・配達・販売と合わせて1人1日1回）','Ask a friend (one job per day including garden/bee/hen harvests, deliveries and sales)','かこうを たのむ（にわ・はちみつ・たまごの しゅうかく・はいたつ・はんばいと あわせて ひとり いちにち いっかい）'])}</small>
    {!shifts.length&&<span>{t(['町に残る友達が必要です。','Befriend a local who stays in town.','まちに のこる ともだちが ひつようです。'])}</span>}
    {shifts.map(({person,time})=><button type="button" data-craft-worker={person.id} key={person.id} disabled={!ready||s.gold<1||time!==s.time} onClick={()=>send({type:'craft',recipe,worker:person.id})}>
     {t(person.name)} · {time===s.time?'1 G · 0h':'+'+(time-s.time)+'h'}
    </button>)}
   </div>
  </details>;
 })}
 {tray&&<>
 <span>{t(['育苗トレー · 収穫時に穀物＋1／区画','Seedling tray · +1 grain per plot at harvest','なえどこ · ひとくかく ごとに こくもつ＋1'])}</span>
 <button type="button" data-sow="" disabled={!s.goods.seed||home.planted.length>=home.level*2} onClick={()=>send({type:'build',mode:'plant'})}>{t(['種まき','Sow','たねまき'])} · {s.goods.seed}</button>
 <button type="button" data-reap="" disabled={!ripe} onClick={()=>send({type:'build',mode:'harvest'})}>{t(['収穫','Harvest','しゅうかく'])} · {ripe}</button>
 {ripe>0&&<details data-harvest-jobs="">
  <summary>{t(['収穫を頼む','Request harvest','しゅうかくを たのむ'])} · 1 G · 0h</summary>
  <small>{t(['勤務中の友達に依頼。養蜂・養鶏・加工・配達・販売と合わせて1人1日1回。経験値は自分で収穫した時のみ。','Ask a friend on duty. One job per day including beekeeping, poultry, production, deliveries and sales. Only harvesting yourself earns XP.','はたらく ともだちに たのもう。はちみつ・たまご・かこう・はいたつ・はんばいと あわせて ひとり いちにち いっかい。けいけんちは じぶんで とった ときだけ。'])}</small>
  {courierShifts(s).map(({person,time})=><button type="button" key={person.id} data-harvest-worker={person.id} disabled={time!==s.time||s.gold<1} onClick={()=>send({type:'build',mode:'harvest',worker:person.id})}>
   {t(person.name)} · {time===s.time?ripe:'+'+(time-s.time)+'h'}
  </button>)}
 </details>}
 {home.planted.length>0&&!ripe&&<small>{t(['収穫まで','Until harvest','しゅうかくまで'])} {Math.min(...home.planted)-s.time}h</small>}
 </>}
 {(showPantry.capacity>0||showPantry.count>0)&&<PantryPanel s={s} home={home} t={t} send={send}/>}
 {showCrops&&<CropPanel s={s} home={home} t={t} send={send}/>}
 {(apiaryFacilities(home).hive||home.apiary)&&<ApiaryPanel s={s} home={home} t={t} send={send}/>}
 {(henFacilities(home).nests>0||henFacilities(home).rack||home.hens)&&<LivestockPanel s={s} home={home} t={t} send={send}/>}
 {(recipes.length>0||home.artisanOrder)&&<ArtisanPanel s={s} home={home} t={t} send={send}/>}
 {stall&&<StallSales s={s} t={t} send={send}/>}
 {stall&&<><CourierOrders s={s} send={send} t={t}/><BundleOrder s={s} send={send} t={t} atStall/></>}
 </div>}
 {(tray||stall||recipes.length>0||apiaryFacilities(home).hive||home.apiary||henFacilities(home).nests>0||henFacilities(home).rack||home.hens||home.artisanOrder||showCrops||Object.keys(s.facilityLedger??{}).length>0)&&walker===null&&<div className="sa-inline" data-accounts-panel="">
  <FacilityAccounts s={s} t={t}/>
 </div>}</>}
 </section>
 </section>
}
