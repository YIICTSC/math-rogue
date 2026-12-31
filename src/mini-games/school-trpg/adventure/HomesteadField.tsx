import React,{useId,useState,useEffect,useRef} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {FieldPad} from './FieldPad';
import {CityProp} from './CityArchitecture';
import {QuarterGroundTile,QuarterMaterialDefs,QuarterConstructedPiece,QuarterEdgeWall,QuarterRoofTile,quarterFinishes} from './QuarterMaterials';
import {quarterHeroFacing,quarterHeroFrame} from './quarterHeroFacing';
import {HOMESTEAD_SIDE,HOMESTEAD_FURNITURE,HOMESTEAD_MATERIALS,homesteadPlacement,homesteadRotation,HOMESTEAD_STAGES,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldCell,fieldXY,homesteadStep,homesteadReady,homesteadBedNearby,homesteadBuildAllowed,homesteadNearby,homesteadTaxDue,homesteadTaxRate,homesteadExpansion,homesteadNearbyStorage,homesteadStoredAt,homesteadStorageCanTransfer,homesteadCarried,homesteadNearbyKitchen,homesteadMealCount,homesteadMealCost,homesteadMealKnown,homesteadMealYield,homesteadCanMeal,HOMESTEAD_GARDEN_COST,HOMESTEAD_WATER_CAPACITY,homesteadGardenAt,homesteadGardenCanBuild,homesteadGardenCanFill,homesteadGardenCanSow,homesteadGardenCanWater,homesteadGardenCanHarvest,homesteadGardenCanRemove,homesteadNearbyGarden,type HomesteadMealId,type HomesteadStorageGood,type HomesteadStage,type HomesteadOp,type HomesteadAction} from './homestead';
import {yardSide,cellAt,cellXY,propFor,owner,spanOf,costOf,resourceOf,structurePiece,materialOf,canEditEdgeWall,canReclaimPlot,edgeGeometry,edgeSupport,wallAt,wallPosts,yardNeighbor,yardRooms,shapeOf,type EdgeWall,type EdgeDirection} from './plot';
import {dayAt,hourAt,isNight} from './world';
import type {Adventure} from './state';
import {GOODS,type Text} from './content';
import {art,type Local,type Send} from './ui';
import {mealArt,mealRecipe} from './provisions';
import {CropStageArt} from './CropStageArt';
import {CROP_TYPES,CROP_SPEC,cropHours,cropStage,type CropKind} from './crops';
import {HEN_PRICE} from './livestock';
import {HenYardActor,HenPortrait} from './HenVisual';
import {homesteadNearbyHens,homesteadCanHen,homesteadHenActors,homesteadHenFixtureLocked,homesteadFurnitureLayers} from './homestead';
import './homesteadField.css';

type Copy={name:Text;help:Text;site?:keyof typeof HOMESTEAD_SITES;op?:HomesteadOp;action?:Text};
const stages:Record<HomesteadStage,Copy>={
 walk:{name:['目覚めの原野','Awakening meadow','めざめの はらっぱ'],help:['ここはあなたの未来の拠点。十字キーで一歩進もう。','This meadow will become your home. Take a step.','ここが きょてんに なるよ。いっぽ すすもう。']},
 gather:{name:['木材と食材を集める','Gather timber and food','もくざいと しょくざいを あつめる'],help:['木4本、木苺とキノコを採れる場所へ歩き、近くで採集しよう。','Walk to four trees, berries and mushrooms, and gather nearby.','きを4ほん、きいちご、きのこを あつめよう。']},
 camp:{name:['野営の準備','Set up camp','やえいの じゅんび'],help:['焚き火の印まで歩き、木材1個で野営を始めよう。','Reach the camp marker and start a fire with one timber.','たきびの しるしで、もくざい1こを つかおう。'],site:'camp',op:'camp',action:['焚き火を作る（木材1）','Make campfire (1 timber)','たきびを つくる（もくざい1）']},
 cook:{name:['食材を料理する','Cook a camp meal','りょうりを する'],help:['採った木苺1・キノコ1と薪1で温かな食事を作って食べよう。','Cook and eat one berry, one mushroom and one timber for fuel.','きいちご1、きのこ1、まき1で りょうり。'],site:'camp',op:'cook',action:['焚き火で料理する','Cook a warm meal','たきびで りょうり']},
 bedroll:{name:['寝床の確保','Prepare a bedroll','ねどこを つくる'],help:['寝床の印へ歩き、木材1個で簡易の寝床を作ろう。','Reach the sleeping spot and make a bedroll with one timber.','ねどこの しるしで もくざい1こを つかおう。'],site:'bedroll',op:'bedroll',action:['簡易寝床を作る（木材1）','Make bedroll (1 timber)','ねどこを つくる（もくざい1）']},
 rest:{name:['寝床で休む','Rest at your bedroll','ねどこで やすむ'],help:['寝床で6時間休もう。時間も実際に進むよ。','Rest six game hours. The world clock advances.','6じかん やすもう。じかんが すすむよ。'],site:'bedroll',op:'rest',action:['6時間休む','Rest 6 hours','6じかん やすむ']},
 combat:{name:['野外で戦闘を学ぶ','Practice field combat','せんとうを まなぶ'],help:['敵の気配へ近づき、実際の戦術戦闘を練習しよう。','Approach the creature and practice real combat.','てきの そばで せんとうを れんしゅう。'],site:'foe',op:'combat',action:['戦闘の練習を始める','Start combat practice','せんとうの れんしゅう']},
 floor:{name:['自宅の床を建てる','Lay a house floor','いえの ゆかを つくる'],help:['建築の印へ歩き、木材4個で2×2の床を作ろう。','Reach the building marker and lay a 2×2 floor.','もくざい4こで 2×2 の ゆかを つくる。'],site:'build',op:'floor',action:['2×2の床を張る（木材4）','Lay 2×2 floor (4 timber)','ゆかを はる（もくざい4）']},
 walls:{name:['壁を囲い屋根を作る','Enclose the first room','かべと やねを つくる'],help:['木材8個で8辺の壁を建てると、部屋に屋根ができます。','Build eight wooden walls; the enclosed room gains a roof.','もくざい8こで かべを たてると やねが できる。'],site:'build',op:'walls',action:['壁を囲む（木材8）','Enclose room (8 timber)','かべを たてる（もくざい8）']},
 door:{name:['玄関を取り付ける','Install the entrance','とびらを つける'],help:['南の壁に開く扉を取り付け、出入りできる家にしよう。','Turn the south wall into an open entrance.','みなみの かべに とびらを つけよう。'],site:'build',op:'door',action:['玄関を作る（木材1）','Install door (1 timber)','とびらを つける（もくざい1）']},
 furnish:{name:['寝台を置いて完成','Furnish your new home','ベッドを おく'],help:['本物の寝台を置くと、自分の家が完成。あとから自由に建築できます。','Place a bed. Your home is ready, and can be freely rebuilt later.','ベッドを おくと いえが かんせい。'],site:'build',op:'furnish',action:['寝台を置く（木材3）','Place bed (3 timber)','ベッドを おく（もくざい3）']},
 deed:{name:['土地の利権を得る','Receive your deed','とちの けんりを える'],help:['目印の測量杭へ行こう。開拓地の利権証を受け取り、面積に応じた税が発生します。','Visit the survey post to receive your deed. Land tax depends on plot size.','そくりょうぐいで とちの けんりを もらう。'],site:'post',op:'deed',action:['開拓地の利権証を受け取る','Accept settlement deed','とちの けんりを もらう']},
 tax:{name:['最初の土地税を納める','Pay the first land tax','さいしょの ぜいを おさめる'],help:['初回2 G。以降7日ごとに納税します。未納でも拠点へ戻れます。足りなければ余った木材を売れます。拡張前に納税しましょう。','First payment is 2 G, then every seven days. You retain access even with arrears. Sell spare timber if short; pay before expanding.','はじめは2G。7にちごとに ぜいを おさめる。'],site:'post',op:'tax',action:['土地税を納める（2 G）','Pay land tax (2 G)','とちぜいを おさめる（2 G）']},
 exit:{name:['町へ旅立つ','Head to town','まちへ いく'],help:['家を残して街道の印まで歩こう。町の門からいつでも拠点に帰れます。','Walk to the road marker. The town gate leads back here whenever you wish.','いえを のこし、かいどうへ すすもう。'],site:'road',op:'exit',action:['町へ進む','Enter town','まちへ すすむ']},
 complete:{name:['開拓者の拠点','Your homestead','じぶんの きょてん'],help:['採集・農業・料理・休息・建築を続けよう。測量杭で拡張、街道から町へ。','Gather, farm, cook, rest and build. Expand at the survey post or return to town by the road.','あつめる・はたけ・りょうり・やすむ・けんちくで ひろげよう。']},
};
const resourceName:Record<string,Text>={wood:['木材','Timber','もくざい'],fruit:['木苺','Berries','きいちご'],mushroom:['キノコ','Mushrooms','きのこ']};
const resourceSprite={wood:10000256,fruit:10000076,mushroom:10000292};
const siteNames:Record<keyof typeof HOMESTEAD_SITES,Text>={camp:['焚き火','Campfire','たきび'],bedroll:['寝床','Bedroll','ねどこ'],foe:['敵の気配','Creature','てき'],build:['建築','Building site','けんちく'],post:['測量杭・利権窓口','Survey post','そくりょうぐい'],road:['町への街道','Town road','かいどう'],spring:['泉','Spring','いずみ']};
const diamond='M0 -20 40 0 0 20 -40 0Z',pos=(c:number)=>{const p=fieldXY(c);return {x:(p.x-p.y)*40,y:(p.x+p.y)*20}};
const fieldDistance=(a:number,b:number)=>{const p=fieldXY(a),q=fieldXY(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
const adjacent=(a:number,b:number)=>fieldDistance(a,b)<=1;
const Ground=React.memo(QuarterGroundTile);
// Atlas cells have different transparent foot margins in each growth row.
// Keep their visible root at the center of the soil tile, not in mid-air.
const cropFootY=[-45,-43,-40] as const;
const finishes:Text[]=[['木材','Timber','もくざい'],['石材','Stone','いし'],['レンガ','Brick','レンガ']];
const storageName=(g:HomesteadStorageGood):Text=>{
 if(g==='mushroom')return resourceName.mushroom;
 const names:Partial<Record<HomesteadStorageGood,Text>>={herb:['薬草','Herbs','やくそう'],timber:['木材','Timber','もくざい'],ore:['鉱石','Ore','こうせき'],fish:['魚','Fish','さかな'],honey:['蜂蜜','Honey','はちみつ'],thread:['魔糸','Moonthread','まいと'],seed:['野菜の種','Seeds','やさいの たね'],tonic:['回復薬','Tonic','かいふくやく'],lantern:['灯油','Lamp oil','とうゆ'],ration:['温かな弁当','Hot meal','あたたかな べんとう'],relic:['遺物片','Relic shard','いぶつへん']};
 return names[g]??GOODS[g].name;
};
const mealName=(id:HomesteadMealId):Text=>id==='meadow-ration'?['野の食材のお弁当','Meadow packed meal','のの しょくざいの おべんとう']:id==='ration'?storageName('ration'):mealRecipe(id).name;
const mealBenefit=(id:HomesteadMealId):Text=>id==='meadow-ration'||id==='ration'?['持ち歩ける食事。HP・集中を回復し、疲労を軽くする。','Portable food restores HP and Focus and eases fatigue.','もちあるける しょくじ。たいりょく・しゅうちゅう・つかれを かいふく。']:mealRecipe(id).benefit;
const mealArtPath=(id:HomesteadMealId)=>id==='ration'||id==='meadow-ration'?null:art('expedition/'+mealArt(id));
const supplyText={timber:['木材','timber','もくざい'],ore:['鉱石','ore','こうせき'],relic:['遺物','relic','いぶつ']} satisfies Record<string,Text>;

export function HomesteadField({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const h=s.homestead!,phase=h.stage,copy=stages[phase],free=phase==='complete',side=yardSide(h.yard.plot),debt=homesteadTaxDue(s),expansion=homesteadExpansion(h);
 const [material,setMaterial]=useState(0),[furniture,setFurniture]=useState(32),[facing,setFacing]=useState(0);
 const [overview,setOverview]=useState(false),[build,setBuild]=useState(false),[selected,setSelected]=useState<number|null>(null),[edge,setEdge]=useState<EdgeDirection>(5);
 const [kitchenCell,setKitchenCell]=useState<number|null>(null),[mealChoice,setMealChoice]=useState<HomesteadMealId>('meadow-ration');
 const [henCell,setHenCell]=useState<number|null>(null);
 const henOptions=free?homesteadNearbyHens(s):[],hen=henOptions.find(v=>v.cell===henCell),birds=homesteadHenActors(h);
 const openHen=(cell:number)=>{if(!henOptions.some(v=>v.cell===cell))return;setBuild(false);setStorageCell(null);setKitchenCell(null);setGardenCell(null);setHenCell(henCell===cell?null:cell);};
 const [gardenCell,setGardenCell]=useState<number|null>(null),[cropChoice,setCropChoice]=useState<CropKind>('grain');
 const gardenOptions=free?homesteadNearbyGarden(s):[],garden=gardenOptions.find(v=>v.cell===gardenCell);
 const openGarden=(cell:number)=>{if(!gardenOptions.some(v=>v.cell===cell))return;setBuild(false);setStorageCell(null);setKitchenCell(null);setHenCell(null);setGardenCell(gardenCell===cell?null:cell);};
 const [storageCell,setStorageCell]=useState<number|null>(null),[storageGood,setStorageGood]=useState<HomesteadStorageGood>('timber'),[storageAmount,setStorageAmount]=useState(1);
 const storageOptions=free?homesteadNearbyStorage(s):[],cabinet=storageOptions.find(v=>v.cell===storageCell);
 const kitchens=free?homesteadNearbyKitchen(s):[],kitchen=kitchens.find(v=>v.cell===kitchenCell);
 const menu=kitchen?.meals.filter(id=>kitchen.kind!=='table'||id==='ration'||homesteadMealCount(s,id)>0)??[];
 const meal=menu.includes(mealChoice)?mealChoice:menu[0]??'ration',mealImage=mealArtPath(meal);
 const openKitchen=(cell:number)=>{const v=kitchens.find(x=>x.cell===cell);if(!v)return;setBuild(false);setStorageCell(null);setGardenCell(null);setHenCell(null);setKitchenCell(kitchenCell===cell?null:cell);setMealChoice(v.meals.find(id=>homesteadCanMeal(s,v.cell,v.piece,id,v.kind==='table'))??v.meals[0]);};
 const good=cabinet?.allowed.includes(storageGood)?storageGood:cabinet?.allowed[0]??'timber';
 const openStorage=(cell:number)=>{const v=storageOptions.find(x=>x.cell===cell);if(!v)return;setBuild(false);setKitchenCell(null);setGardenCell(null);setHenCell(null);setStorageCell(storageCell===cell?null:cell);setStorageGood(v.allowed.find(g=>(v.stock[g]??0)>0)??v.allowed.find(g=>homesteadCarried(s,g)>0)??v.allowed[0]);setStorageAmount(1)};
 const target=copy.site?HOMESTEAD_SITES[copy.site]:undefined,nearby=phase==='walk'||phase==='combat'?[]:homesteadNearby(s),hero=pos(h.cell);
 const [x,y]=[hero.x,hero.y];const uid='homestead-'+useId().replace(/[^a-z0-9]/gi,'');
 const buildCells=Array.from({length:HOMESTEAD_SIDE**2},(_,c)=>c).filter(c=>adjacent(c,h.cell));
 const rooms=yardRooms(h.yard),selectedCell=selected??h.cell,selectedXY=fieldXY(selectedCell),selectedPlot=cellAt(selectedXY.x,selectedXY.y,side);
 const floorPiece=structurePiece(material,0),wallPiece=structurePiece(material,1),furniturePiece=furniture+facing,anchor=owner(h.yard.plot,selectedPlot),installed=h.yard.plot?.[anchor]?.at(-1);
 const price=(n:number)=>costOf(n)+' '+t(supplyText[resourceOf(n)]);
 const op=(operation:HomesteadOp,opts:Partial<HomesteadAction>={})=>send({type:'homestead',operation,revision:s.revision,...opts});
 const panelRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(panelRef.current)panelRef.current.scrollTop=0},[cabinet?.cell,kitchen?.cell,garden?.cell,hen?.cell]);
 const boardRef=useRef<HTMLDivElement>(null),[board,setBoard]=useState({width:660,height:420});
 useEffect(()=>{const element=boardRef.current;if(!element)return;const measure=()=>{const r=element.getBoundingClientRect();if(r.width&&r.height)setBoard(old=>old.width===r.width&&old.height===r.height?old:{width:r.width,height:r.height})};measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect()},[]);
 const portrait=board.height>board.width,w=portrait?Math.min(400,Math.max(330,board.width*.88)):Math.min(720,Math.max(350,board.width/.92)),height=Math.max(260,w*board.height/board.width);
 // Short landscape has a focused HUD on the lower half; keep the selected
 // plot in the visible upper band without changing normal walking cameras.
 const gardenFocus=(garden||hen)&&!portrait&&board.height<=260?pos(garden?.cell??hen!.anchor):null;
 const cameraX=gardenFocus?.x??x,cameraY=gardenFocus?.y??y;
 const top=Math.max(-60,cameraY-height*(gardenFocus ? .25 : portrait ? .42 : .47));
 const view=overview?'-640 -110 1280 730':`${cameraX-w/2} ${top} ${w} ${height}`;
 const furnitureLayers=homesteadFurnitureLayers(h);
 const tiles=Array.from({length:HOMESTEAD_SIDE**2},(_,i)=>i).sort((a,b)=>pos(a).y-pos(b).y);
 const show=tiles.filter(c=>overview||Math.abs(pos(c).x-cameraX)<w/2+130&&pos(c).y>top-150&&pos(c).y<top+height+150);
 const select=(c:number)=>{if(free&&build&&adjacent(h.cell,c))setSelected(c);else if(free&&homesteadGardenAt(h,c))openGarden(c);};
 const near=(k:keyof typeof HOMESTEAD_SITES)=>adjacent(h.cell,HOMESTEAD_SITES[k]);
 const restricted=(operation:HomesteadOp)=>!homesteadBuildAllowed(h,selectedCell,operation,edge);
 const basic=(operation:HomesteadOp,label:Text,disabled=false,opts:Partial<HomesteadAction>={})=><button type="button" data-homestead-op={operation} disabled={disabled} className="sa-primary" onClick={()=>op(operation,opts)}>{t(label)}</button>;
 const actionDisabled=target!==undefined&&!(phase==='exit'?h.cell===target:adjacent(h.cell,target))||phase==='camp'&&s.goods.timber<1||phase==='cook'&&(!s.goods.berry||!h.mushrooms||!s.goods.timber)||phase==='bedroll'&&s.goods.timber<1||phase==='floor'&&s.goods.timber<4||phase==='walls'&&s.goods.timber<8||phase==='door'&&s.goods.timber<1||phase==='furnish'&&s.goods.timber<3||phase==='tax'&&s.gold<debt;
 const targetDist=target===undefined?null:Math.abs(fieldXY(h.cell).x-fieldXY(target).x)+Math.abs(fieldXY(h.cell).y-fieldXY(target).y);
 return <section className="sa-tutorial-clearing sa-homestead" data-homestead-stage={phase} data-homestead-position={h.cell} data-homestead-yard={side}>
  <div ref={boardRef} className="sa-tutorial-board sa-homestead-board">
   <svg viewBox={view} preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(['開拓の原野','Homestead meadow','かいたくの はらっぱ'])} data-homestead-map>
    <QuarterMaterialDefs prefix={uid}/>
    <rect x="-2200" y="-1200" width="4400" height="2800" fill={isNight(s.time)?'#294344':'#5d8253'}/>
    {show.map(c=>{const p=pos(c),v=fieldXY(c),owned=v.x<side&&v.y<side,local=cellAt(v.x,v.y,side),floor=h.yard.plot?.[local]?.find(n=>shapeOf(n)===0),road=v.y===3&&v.x>=5,bed=homesteadGardenAt(h,c);
      return <g key={c} transform={`translate(${p.x} ${p.y})`} data-homestead-tile={c} onClick={()=>select(c)} style={free&&(build&&adjacent(h.cell,c)||gardenOptions.some(v=>v.cell===c))?{cursor:'pointer'}:undefined}>
       <Ground prefix={uid} variation={c%61} material={road||bed?'soil':'grass'}/>
       {bed&&<g data-homestead-garden-bed={c} pointerEvents="none"><path d="M-35 0 0-17 35 0 0 17Z" fill={bed.crop?.watered?'#483e31b8':'#65523bb8'} stroke="#c6a879" strokeWidth="2"/><path d="M-25-5 8 11 M-15-10 18 6 M-5-15 28 1" fill="none" stroke="#302517" strokeWidth="2" opacity=".7"/></g>}
       {owned&&<g pointerEvents="none"><path d={diamond} fill="#e9d8a018" stroke="#e6cb83" strokeOpacity=".28" strokeWidth=".9"/><path d={[v.x===0?'M-40 0 0-20':'',v.y===0?'M0-20 40 0':'',v.x===side-1?'M40 0 0 20':'',v.y===side-1?'M0 20-40 0':''].join(' ')} fill="none" stroke="#e4d39a" strokeWidth="2" strokeDasharray="6 3"/></g>}
       {floor!==undefined&&<QuarterConstructedPiece prefix={uid} material={quarterFinishes[materialOf(floor)]} shape={0}/>}
       {rooms.some(r=>r.cells.includes(local)&&r.roofHeight!==null)&&<path transform="translate(0 -5)" d={diamond} fill="#e8d7ad18" stroke="#d5a66d" strokeOpacity=".45"/>}
       {(target===c||free&&build&&selectedCell===c||cabinet?.cell===c||kitchen?.anchor===c||garden?.cell===c||hen?.anchor===c)&&<path d={diamond} fill="#fff1a82e" stroke="#fef19f" strokeWidth="2.5" strokeDasharray="5 2"/>}
      </g>})}
    {show.map(c=>{const p=pos(c),v=fieldXY(c),local=cellAt(v.x,v.y,side),resource=HOMESTEAD_RESOURCES.find(r=>r.cell===c),site=(Object.keys(HOMESTEAD_SITES) as (keyof typeof HOMESTEAD_SITES)[]).find(k=>HOMESTEAD_SITES[k]===c);
      const relevant=resource&&(phase==='gather'&&fieldDistance(h.cell,c)<=3||free&&adjacent(h.cell,c)&&homesteadReady(s,resource)),siteVisible=site&&!(site==='foe'&&phase!=='combat');
      const wallEntries=Object.entries(h.yard.walls??{}).filter(([id])=>{const g=edgeGeometry(Number(id),side);return g&&(g.front===local||g.front===null&&g.back===local)});const bed=homesteadGardenAt(h,c);
      const drawWall=([id,w]:[string,EdgeWall])=>{const g=edgeGeometry(Number(id),side)!;const dx=40*(g.x-g.y-v.x+v.y)+(g.horizontal?40:-40),dy=20*(g.x+g.y-v.x-v.y)-20-(edgeSupport(h.yard,Number(id))??0);const [postStart,postEnd]=wallPosts(h.yard,Number(id));return <g key={id} data-homestead-wall={id} transform={`translate(${dx} ${dy})`} opacity={!overview&&rooms.some(r=>r.boundary.includes(Number(id))&&!r.cells.includes(g.front??-1))?.36:1}><QuarterEdgeWall prefix={uid} material={quarterFinishes[w.material]} kind={w.kind} open={w.kind==='door'&&w.open} flip={!g.horizontal} postStart={postStart} postEnd={postEnd}/></g>};
      return <g key={c} transform={`translate(${p.x} ${p.y})`}>
       {wallEntries.filter(([id])=>edgeGeometry(Number(id),side)!.front===local).map(drawWall)}
       {resource&&(homesteadReady(s,resource)?<CityProp id={resource.kind==='wood'&&resource.id.startsWith('pine')?10000252:resourceSprite[resource.kind]} size={resource.kind==='wood'?125:76}/>:resource.kind==='wood'?<g><ellipse rx="13" ry="6" fill="#674b31"/><ellipse cy="-5" rx="10" ry="5" fill="#b49360"/></g>:null)}
       {!resource&&!site&&!bed&&v.y!==3&&!h.yard.plot?.[local]?.length&&c!==h.cell&&((v.x*19+v.y*11)%9===2)&&<CityProp id={c%2?10000260:10000264} size={35}/>}
       {siteVisible&&<g>
        {site==='camp'&&h.campfire&&<g><ellipse rx="16" ry="8" fill="#4e4c39" stroke="#baa991" strokeDasharray="3 2"/><path d="M0 2Q-23-3-6-24Q-5-13 2-38Q25-5 0 2Z" fill="#ef7c36"/><path d="M0 0Q-8-6 2-20Q12-5 0 0" fill="#ffd76a"/></g>}
        {site==='bedroll'&&h.bedroll&&<g><path d="M-23 0-5-11 24 2 7 12Z" fill="#a1b8b5" stroke="#4d6864"/><path d="M-15 -5-6-10 3-6-6 0Z" fill="#e9d6b0"/></g>}
        {site==='spring'&&<g><ellipse rx="27" ry="12" fill="#4e807b" stroke="#b9e1d2"/><ellipse rx="19" ry="8" fill="#7ac9b9" opacity=".8"/><path d="M-11 0Q0-6 11 0" stroke="#e9fcf4" fill="none"/></g>}
        {site==='post'&&<CityProp id={10000272} size={80}/>}
        {site==='road'&&<g stroke="#e8e9bc" strokeWidth="4" strokeLinecap="round"><path d="M-12 5 16-9m-11 0 11 0-5 9" fill="none"/></g>}
        {site==='foe'&&<g><ellipse rx="20" ry="9" fill="#303c26"/><text y="-8" textAnchor="middle" fontWeight="900" fontSize="29" fill="#ffe4a4">!</text></g>}
       </g>}
       {bed?.crop&&<g pointerEvents="none" data-homestead-crop={bed.crop.kind} data-homestead-crop-cell={c} data-homestead-crop-stage={cropStage(bed.crop,s.time)}><CropStageArt kind={bed.crop.kind} stage={cropStage(bed.crop,s.time)} x={-28} y={cropFootY[cropStage(bed.crop,s.time)]} size={56}/>{cropStage(bed.crop,s.time)===2&&<g transform="translate(0 -45)"><circle r="7" fill="#f3d88a" stroke="#39522c"/><path d="M-3 0 -1 3 4 -3" stroke="#3a5026" strokeWidth="1.5" fill="none"/></g>}</g>}
       {furnitureLayers.filter(layer=>layer.depthCell===c).map(({cell:anchor,piece:item})=>{const prop=propFor(item)!,origin=pos(anchor),[w,h]=spanOf(item),nearStore=storageOptions.find(v=>v.cell===anchor),nearKitchen=kitchens.find(v=>v.anchor===anchor);return <g key={anchor} data-homestead-furniture={item} data-homestead-furniture-anchor={anchor} data-homestead-furniture-depth={c} transform={'translate('+(origin.x-p.x)+' '+(origin.y-p.y)+')'}><CityProp id={prop.id} dir={item-prop.id} size={prop.size} offsetX={20*(w-h)} offsetY={10*(w+h-2)-5}/>{nearStore&&!build&&<g pointerEvents="none" transform="translate(0 -63)"><rect x="-23" width="46" y="-10" height="14" rx="5" fill="#173b34e6" stroke="#d3bc77" strokeWidth=".6"/><text textAnchor="middle" y="0" fontSize="9" fill="#ffe9a7" fontWeight="700">{nearStore.count}/{nearStore.capacity}</text></g>}{nearKitchen&&!build&&<g pointerEvents="none" transform="translate(0 -63)"><rect x="-27" width="54" y="-10" height="14" rx="5" fill="#173b34e6" stroke="#d3bc77" strokeWidth=".6"/><text textAnchor="middle" y="0" fontSize="9" fill="#ffe9a7" fontWeight="700">{t(nearKitchen.kind==='table'?['食事','Eat','たべる']:['料理','Cook','りょうり'])}</text></g>}</g>})}
       {((resource&&relevant&&homesteadReady(s,resource))||siteVisible&&(target===c||site==='spring'&&adjacent(h.cell,c)||free&&(site==='post'||site==='road'||adjacent(h.cell,c)&&(site==='camp'||site==='bedroll'))))&&<g pointerEvents="none"><rect x="-45" y={resource?.kind==='wood'?-114:-46} width="90" height="15" rx="4" fill="#173b34db"/><text textAnchor="middle" y={resource?.kind==='wood'?-103:-35} fill="#f8edc1" fontSize="11" fontWeight="700">{resource?t(resourceName[resource.kind]):t(siteNames[site!])}</text></g>}
       {birds.filter(b=>b.cell===c).map(b=><HenYardActor key={b.cell} hen={b}/>)}
       {c===h.cell&&<g><ellipse rx="18" ry="9" fill="#fbe6a5" stroke="#394e37" strokeWidth="1.6"/><svg data-homestead-hero x="-40" y="-78" width="80" height="80" viewBox={quarterHeroFrame(quarterHeroFacing(h.direction))} overflow="hidden"><image width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/></svg></g>}
       {wallEntries.filter(([id])=>edgeGeometry(Number(id),side)!.front===null).map(drawWall)}
      </g>})}
    {overview&&rooms.map((r,i)=>r.roofHeight!==null&&<g key={i} opacity=".94" pointerEvents="none">{r.cells.map(c=>{const v=cellXY(c),p=pos(fieldCell(v.x,v.y));return <g key={c} transform={`translate(${p.x} ${p.y-r.roofHeight!})`}><QuarterRoofTile prefix={uid} material={quarterFinishes[r.material]} bank={([-1,-5,1,5] as EdgeDirection[]).map(d=>!r.cells.includes(yardNeighbor(c,d,side)))}/></g>})}</g>)}
    {!overview&&henOptions.map(v=>{const p=pos(v.anchor);return <rect key={v.anchor} data-homestead-hen-object={v.cell} x={p.x-12} y={p.y-46} width="36" height="34" fill="transparent" pointerEvents="all" style={{cursor:'pointer'}} onClick={()=>build?select(v.cell):openHen(v.cell)}/>})}
    {!overview&&gardenOptions.map(v=>{const p=pos(v.cell);return <path key={v.cell} data-homestead-garden-object={v.cell} d={diamond} transform={`translate(${p.x} ${p.y})`} fill="transparent" pointerEvents="all" style={{cursor:'pointer'}} onClick={()=>build?select(v.cell):openGarden(v.cell)}/>})}
    {!overview&&storageOptions.map(v=>{const p=pos(v.cell);return <rect key={v.cell} data-homestead-storage-object={v.cell} x={p.x-12} y={p.y-46} width="36" height="34" fill="transparent" pointerEvents="all" style={{cursor:'pointer'}} onClick={()=>build?select(v.cell):openStorage(v.cell)}/>})}
    {!overview&&kitchens.map(v=>{const p=pos(v.anchor);return <rect key={v.anchor} data-homestead-kitchen-object={v.cell} x={p.x-12} y={p.y-46} width="36" height="34" fill="transparent" pointerEvents="all" style={{cursor:'pointer'}} onClick={()=>build?select(v.cell):openKitchen(v.cell)}/>})}

   </svg>
   <div className="sa-homestead-top"><div className="sa-homestead-label"><b>{t(copy.name)}</b><small>{free?t(['開拓地','Homestead','かいたくち']):`${HOMESTEAD_STAGES.indexOf(phase)+1}/14`} · {h.deedDay?t(['所有地','Owned','しょゆうち']):t(['仮区画','Provisional plot','かりくかく'])} {side}×{side} · {dayAt(s.time)}d {hourAt(s.time)}:00</small></div><button type="button" data-homestead-overview aria-pressed={overview} onClick={()=>setOverview(!overview)}>{overview?t(['追従','Follow','ついじゅう']):t(['全景','Overview','ぜんけい'])}</button></div>
  </div>
  <div className="sa-tutorial-hud sa-homestead-hud">
   <FieldPad t={t} tag="homestead-move" can={d=>homesteadStep(h,d)>=0} move={direction=>{setSelected(null);setStorageCell(null);setKitchenCell(null);setGardenCell(null);setHenCell(null);op('step',{direction})}}/>
   <div ref={panelRef} className={'sa-tutorial-instruction sa-homestead-panel'+(cabinet?' sa-homestead-storage-open':kitchen?' sa-homestead-kitchen-open':garden?' sa-homestead-garden-open':hen?' sa-homestead-hen-open':'')}>
    <div className="sa-homestead-stock"><span>{t(['木材','Timber','もくざい'])} {s.goods.timber}</span>{free&&<span>{t(['鉱石','Ore','こうせき'])} {s.goods.ore}</span>}<span>{t(['木苺','Berries','きいちご'])} {s.goods.berry}</span><span>{t(['キノコ','Mushrooms','きのこ'])} {h.mushrooms}</span><span>{s.gold} G</span></div>
    <p role="status">{t(copy.help)} {targetDist!==null&&targetDist>1&&<b data-homestead-distance>{fieldXY(target!).x},{fieldXY(target!).y} · {targetDist}{t(['歩',' steps','ほ'])}</b>}{phase==='gather'&&<b data-homestead-gather-progress> {t(['採集','Gathered','あつめた'])}: {Math.min(20,h.woodGathered)}/20 · {Math.min(2,h.fruitGathered)}/2 · {Math.min(2,h.mushroomGathered)}/2</b>}</p>
    <div className="sa-homestead-actions">
     {nearby.map(r=><button key={r.id} data-homestead-harvest={r.id} type="button" onClick={()=>op('harvest',{resource:r.id})}>{t(resourceName[r.kind])} +{r.kind==='wood'?5:2} {t(['採集','Gather','あつめる'])}</button>)}
     {near('spring')&&basic('water',['泉の水を飲む','Drink spring water','いずみの みずを のむ'])}
     {free&&near('spring')&&basic('garden-fill',[`畑の水を汲む · ${h.gardenWater??0}/${HOMESTEAD_WATER_CAPACITY}`,`Fill garden water · ${h.gardenWater??0}/${HOMESTEAD_WATER_CAPACITY}`,`はたけの みずを くむ · ${h.gardenWater??0}/${HOMESTEAD_WATER_CAPACITY}`],!homesteadGardenCanFill(s))}
     {copy.op&&copy.action&&basic(copy.op,copy.op==='tax'?[`土地税を納める（${debt} G）`,`Pay land tax (${debt} G)`,`とちぜいを おさめる（${debt} G）`]:copy.action,actionDisabled,copy.op==='tax'?{quote:debt}:{})}
     {(phase==='tax'||free)&&near('post')&&basic('sell-timber',['余分な木材3個を売る（+3 G）','Sell 3 spare timber (+3 G)','もくざい3こを うる（+3 G）'],s.goods.timber<3)}
     {free&&<>{near('camp')&&basic('cook',['野営の料理（木苺1・キノコ1・木材1）','Camp meal (1 berry, mushroom and timber)','たきびで りょうり'],!s.goods.berry||!h.mushrooms||!s.goods.timber)}
      {homesteadBedNearby(h)&&basic('rest',['近くの寝床で休む','Rest at nearby bed','ねどこで やすむ'])}
      {near('road')&&basic('exit',['町へ戻る','Return to town','まちへ もどる'],h.cell!==HOMESTEAD_SITES.road)}
      <button type="button" data-homestead-build aria-expanded={build} onClick={()=>{setBuild(!build);setStorageCell(null);setKitchenCell(null);setGardenCell(null);setHenCell(null);setSelected(h.cell)}}>{t(['自由建築','Free building','じゆう けんちく'])}</button>
      {storageOptions.map(v=><button type="button" key={v.cell} data-homestead-storage-open={v.cell} aria-expanded={cabinet?.cell===v.cell} onClick={()=>openStorage(v.cell)}>{t(v.prop.name)} · {t(['保管','Storage','ほかん'])} {v.count}/{v.capacity}</button>)}
      {kitchens.map(v=><button type="button" key={v.anchor} data-homestead-kitchen-open={v.cell} aria-expanded={kitchen?.cell===v.cell} onClick={()=>openKitchen(v.cell)}>{t(v.prop.name)} · {t(v.kind==='table'?['食事','Eat','たべる']:['料理','Cook','りょうり'])}</button>)}
      {henOptions.map(v=><button key={v.anchor} type="button" data-homestead-hen-open={v.cell} aria-expanded={hen?.cell===v.cell} onClick={()=>openHen(v.cell)}>{t(v.kind==='feed'?['養鶏・エサ台','Poultry · Feed trough','ようけい・えさだい']:['養鶏・巣箱','Poultry · Nest box','ようけい・すばこ'])} {v.hens?.count??0}/{v.facilities.capacity}{v.hens?.cycle&&v.remaining===0?' ✓':''}</button>)}
      {hen&&<section data-homestead-hen-panel={hen.cell} aria-label={t(['拠点の養鶏','Homestead poultry','きょてんの ようけい'])}>
       <header><div><strong>{t(hen.kind==='feed'?['エサ台','Feed trough','えさだい']:['巣箱','Nest box','すばこ'])} · {hen.hens?.count??0}/{hen.facilities.capacity}</strong><small>{t(['穀物','Grain','こくもつ'])} {s.goods.grain} · {t(['卵','Eggs','たまご'])} {s.goods.egg} · {s.gold} G</small></div><button type="button" data-homestead-hen-close onClick={()=>setHenCell(null)} aria-label={t(['閉じる','Close','とじる'])}>×</button></header>
       <div className="sa-homestead-hen-info">{hen.hens&&<div className="sa-homestead-hen-birds">{Array.from({length:hen.hens.count},(_,i)=><HenPortrait key={i} i={i}/>)}<span>{t(['快適度','Comfort','かいてきど'])} {hen.comfort}/3</span></div>}
       {!hen.facilities.capacity?<small>{t(['巣箱とエサ台が両方必要です。','Build both a nest box and feed trough.','すばこと えさだいの りょうほうが いるよ。'])}</small>:hen.hens?.cycle?<><b data-homestead-hen-remaining>{hen.remaining?t(['卵まで','Until eggs','たまごまで'])+' '+hen.remaining+'h':t(['卵が集められます！','Eggs are ready!','たまごが とれるよ！'])} · +{hen.hens.cycle.eggs}</b><progress max={hen.hens.cycle.ready-hen.hens.cared} value={hen.hens.cycle.ready-hen.hens.cared-hen.remaining}/></>:hen.plan?<small>{t(['次の給餌から','Next feed','つぎの えさから'])} {hen.plan.hours}h · +{hen.plan.eggs} {t(['卵','eggs','たまご'])}</small>:<small>{t(['エサ台から鶏を迎えよう。','Adopt hens at the feed trough.','えさだいで にわとりを むかえよう。'])}</small>}</div>
       <div className="sa-homestead-hen-actions">{hen.kind==='feed'?<>{basic('hen-adopt',['鶏を迎える · '+HEN_PRICE+' G','Adopt hen · '+HEN_PRICE+' G','にわとりを むかえる · '+HEN_PRICE+' G'],!homesteadCanHen(s,hen.cell,hen.piece,'hen-adopt'),{cell:hen.cell,expected:hen.piece})}{basic('hen-feed',['給餌 · 穀物'+(hen.hens?.count??0)+' · 1h','Feed · '+(hen.hens?.count??0)+' grain · 1h','えさを あげる · '+(hen.hens?.count??0)+' · 1h'],!homesteadCanHen(s,hen.cell,hen.piece,'hen-feed'),{cell:hen.cell,expected:hen.piece})}</>:basic('hen-collect',['卵を集める +'+(hen.hens?.cycle?.eggs??0)+' · 1h','Collect eggs +'+(hen.hens?.cycle?.eggs??0)+' · 1h','たまごを とる +'+(hen.hens?.cycle?.eggs??0)+' · 1h'],!homesteadCanHen(s,hen.cell,hen.piece,'hen-collect',hen.hens?.cared),{cell:hen.cell,expected:hen.piece,henCycle:hen.hens?.cared})}</div>
      </section>}
      {gardenOptions.map(v=><button type="button" key={v.cell} data-homestead-garden-open={v.cell} aria-expanded={garden?.cell===v.cell} onClick={()=>openGarden(v.cell)}>{t(['畑','Garden bed','はたけ'])} {fieldXY(v.cell).x},{fieldXY(v.cell).y} · {v.crop?t(CROP_SPEC[v.crop.kind].name):t(['空き','Empty','あき'])}{v.crop&&v.remaining===0?' ✓':''}</button>)}
      {garden&&<section data-homestead-garden-panel={garden.cell} aria-label={t(['拠点の畑','Homestead garden','きょてんの はたけ'])}>
       <header><div><strong>{t(['畑','Garden bed','はたけ'])} {fieldXY(garden.cell).x},{fieldXY(garden.cell).y}</strong><small>{t(['種','Seeds','たね'])} {s.goods.seed} · {t(['水','Water','みず'])} {h.gardenWater??0}/{HOMESTEAD_WATER_CAPACITY}</small></div><button type="button" data-homestead-garden-close onClick={()=>setGardenCell(null)} aria-label={t(['閉じる','Close','とじる'])}>×</button></header>
       {!garden.crop?<><label>{t(['作物','Crop','さくもつ'])}<select data-homestead-crop-choice value={cropChoice} onChange={e=>setCropChoice(e.target.value as CropKind)}>{CROP_TYPES.map(kind=><option key={kind} value={kind}>{t(CROP_SPEC[kind].name)}</option>)}</select></label>
        <div className="sa-homestead-garden-info"><span>{t(['育成','Growth','そだつ'])} {cropHours(cropChoice,s.time)}h · {t(['基本収穫','Base harvest','とれる かず'])} +{CROP_SPEC[cropChoice].base}</span><small>{t(['種1個を使用。旅の間も育ちます。','Uses one seed. Grows even while travelling.','たね1こ。たびの あいだも そだつよ。'])}</small></div>
        {basic('garden-sow',['種をまく · 1h','Sow seed · 1h','たねを まく · 1h'],!homesteadGardenCanSow(s,garden.cell,cropChoice),{cell:garden.cell,crop:cropChoice})}</>:<>
        <div className="sa-homestead-garden-crop"><svg viewBox="0 0 54 54" aria-hidden="true"><CropStageArt kind={garden.crop.kind} stage={garden.stage!}/></svg><div><b>{t(CROP_SPEC[garden.crop.kind].name)}</b><span data-homestead-garden-remaining>{garden.remaining?t(['収穫まで','Until harvest','しゅうかくまで'])+' '+garden.remaining+'h':t(['収穫できます！','Ready to harvest!','とれるよ！'])}</span><progress value={garden.crop.ready-garden.crop.started-garden.remaining} max={garden.crop.ready-garden.crop.started} aria-label={t(['成長','Growth','せいちょう'])}/><small>{t(['収穫量','Harvest yield','とれる かず'])} +{garden.yield} · {garden.crop.watered?t(['水やり済','Watered','みずやり ずみ']):t(['水やり前','Not watered','みずやり まえ'])}</small></div></div>
        <div className="sa-homestead-garden-actions">{garden.remaining>0?basic('garden-water',['水をやる · 1h','Water · 1h','みずを やる · 1h'],!homesteadGardenCanWater(s,garden.cell,garden.crop.started),{cell:garden.cell,plantedAt:garden.crop.started}):basic('garden-harvest',[`収穫する +${garden.yield} · 1h`,`Harvest +${garden.yield} · 1h`,`しゅうかく +${garden.yield} · 1h`],!homesteadGardenCanHarvest(s,garden.cell,garden.crop.started),{cell:garden.cell,plantedAt:garden.crop.started})}
        {garden.remaining>0&&!garden.crop.watered&&!h.gardenWater&&<small>{t(['泉で畑用の水を汲もう。水やりで収穫量＋1。','Fill water at the spring. Watering adds one crop.','いずみで みずを くもう。みずやりで ＋1。'])}</small>}</div></>}
      </section>}
      {kitchen&&<section data-homestead-kitchen-panel aria-label={t(['自宅の料理と食事','Homestead cooking and dining','いえの りょうりと しょくじ'])}>
       <header><div><strong>{t(kitchen.prop.name)}</strong><small>{t(kitchen.kind==='table'?['食べる料理を選ぼう。','Choose a carried meal.','たべる りょうりを えらぼう。']:['手持ちの食材と薪で調理。食事はあとから。','Use carried ingredients and fuel; eat later.','てもちの しょくざいと まきで りょうり。'])}</small></div><button type="button" data-homestead-kitchen-close onClick={()=>setKitchenCell(null)} aria-label={t(['閉じる','Close','とじる'])}>×</button></header>
       <label>{t(['料理','Meal','りょうり'])}<select data-homestead-meal-choice value={meal} onChange={e=>setMealChoice(e.target.value as HomesteadMealId)}>{menu.map(id=><option key={id} value={id}>{t(mealName(id))} ({homesteadMealCount(s,id)}){kitchen.kind!=='table'&&!homesteadMealKnown(s,id)?' 🔒':''}</option>)}</select></label>
       <div data-homestead-meal-detail className="sa-homestead-meal-detail">{mealImage&&<img src={mealImage} alt="" loading="lazy"/>}<div><b>{t(mealName(meal))}</b><small>{t(mealBenefit(meal))}{meal!=='ration'&&meal!=='meadow-ration'?' · '+mealRecipe(meal).hours+'h':''}</small><span>{t(['所持数','Carried portions','てもちの しょくすう'])} <b data-homestead-meal-count>{homesteadMealCount(s,meal)}</b></span></div></div>
       {kitchen.kind!=='table'&&<div data-homestead-meal-cost className="sa-homestead-meal-cost">{Object.entries(homesteadMealCost(meal)).map(([g,n])=><span key={g} data-meal-good={g} data-sufficient={homesteadCarried(s,g as HomesteadStorageGood)>=n!}>{t(storageName(g as HomesteadStorageGood))} {homesteadCarried(s,g as HomesteadStorageGood)}/{n}</span>)}</div>}
       {kitchen.kind!=='table'&&!homesteadMealKnown(s,meal)&&<small data-homestead-meal-locked>{t(['まだ知らない郷土料理です。現地で学んでから作れます。','Learn this regional recipe before preparing it.','まだ しらない ちいきの りょうり。げんちで まなぼう。'])}</small>}
       {basic(kitchen.kind==='table'?'table-meal':'prepare-meal',kitchen.kind==='table'?['食卓で食べる','Eat at the table','しょくたくで たべる']:[`料理する · 1h · +${homesteadMealYield(s,meal)}食`,`Prepare · 1h · +${homesteadMealYield(s,meal)}`,`りょうりする · 1h · +${homesteadMealYield(s,meal)}しょく`],!homesteadCanMeal(s,kitchen.cell,kitchen.piece,meal,kitchen.kind==='table'),{cell:kitchen.cell,expected:kitchen.piece,meal})}
      </section>}
      {cabinet&&<section data-homestead-storage-panel aria-label={t(['拠点の保管','Homestead storage','きょてんの ほかん'])}>
       <header><div><strong>{t(cabinet.prop.name)}</strong><small data-homestead-storage-count>{t(['保管','Storage','ほかん'])} {cabinet.count}/{cabinet.capacity}</small></div><button type="button" data-homestead-storage-close onClick={()=>setStorageCell(null)} aria-label={t(['閉じる','Close','とじる'])}>×</button></header>
       <small>{t(['家具ごとに保管します。町の資材庫とは別です。','Each furnishing has its own storage, separate from the town.','かぐ ごとに ほかんするよ。まちの しざいことは べつだよ。'])}</small>
       <progress value={cabinet.count} max={cabinet.capacity} aria-label={t(['保管量','Stored amount','ほかんりょう'])}/>
       <label>{t(['品物','Item','しなもの'])}<select data-homestead-storage-good value={good} onChange={e=>{setStorageGood(e.target.value as HomesteadStorageGood);setStorageAmount(1)}}>{cabinet.allowed.map(g=><option value={g} key={g}>{t(storageName(g))} ({homesteadCarried(s,g)} / {cabinet.stock[g]??0})</option>)}</select></label>
       <div className="sa-homestead-storage-amounts"><span>{t(['手持ち','Carried','てもち'])} <b data-homestead-storage-carried>{homesteadCarried(s,good)}</b></span><span>{t(['家具内','Stored','かぐの なか'])} <b data-homestead-storage-stored>{cabinet.stock[good]??0}</b></span></div>
       <label>{t(['数量','Quantity','かず'])}<select data-homestead-storage-amount value={storageAmount} onChange={e=>setStorageAmount(Number(e.target.value))}>{Array.from({length:cabinet.capacity},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
       <div className="sa-homestead-storage-buttons">
        {basic('storage-deposit',[storageAmount+' 個預ける','Deposit ×'+storageAmount,storageAmount+' こ あずける'],!homesteadStorageCanTransfer(s,cabinet.cell,cabinet.piece,good,storageAmount,true),{cell:cabinet.cell,expected:cabinet.piece,good,amount:storageAmount})}
        {basic('storage-withdraw',[storageAmount+' 個取り出す','Withdraw ×'+storageAmount,storageAmount+' こ とりだす'],!homesteadStorageCanTransfer(s,cabinet.cell,cabinet.piece,good,storageAmount,false),{cell:cabinet.cell,expected:cabinet.piece,good,amount:storageAmount})}
       </div>
       {cabinet.count>0?<small>{t(['保管中：','Stored: ','ほかんちゅう：'])} {cabinet.allowed.filter(g=>cabinet.stock[g]).map(g=>t(storageName(g))+' ×'+cabinet.stock[g]).join(' · ')}</small>:<small>{t(['まだ何も預けていません。','Nothing stored yet.','まだ なにも あずけて いないよ。'])}</small>}
      </section>}
      <details className="sa-homestead-deed"><summary>{t(['土地利権・税','Deed and land tax','とちと ぜい'])} · {debt} G</summary>
       <p>{t(['納税予定日','Next payment day','つぎの ぜい'])} {h.taxNextDay} · {t(['7日ごと','Every 7 days','7にちごと'])} {homesteadTaxRate(h)} G · {t(['累計','Total paid','おさめた ぜい'])} {h.taxPaid} G</p>
       {basic('tax',[debt+' G を納税','Pay '+debt+' G in tax',debt+' G を おさめる'],!near('post')||!debt||s.gold<debt,{quote:debt})}
       {expansion&&basic('expand',[`${expansion.side}×${expansion.side} に拡張（${expansion.gold} G・木材${expansion.timber}）`,`Expand to ${expansion.side}×${expansion.side} (${expansion.gold} G, ${expansion.timber} timber)`,`${expansion.side}×${expansion.side} に ひろげる`],!near('post')||!!debt||s.gold<expansion.gold||s.goods.timber<expansion.timber,{target:expansion.side,quote:expansion.gold})}
       {!near('post')&&<small>{t(['測量杭の近くで手続きできます。','Visit the survey post in person.','そくりょうぐいの となりで てつづき。'])}</small>}
      </details>
      {build&&<section data-homestead-build-panel><label>{t(['建てる場所','Build target','たてる ばしょ'])} {selectedXY.x},{selectedXY.y}<select value={selectedCell} onChange={e=>setSelected(Number(e.target.value))}>{buildCells.map(c=><option key={c} value={c}>{fieldXY(c).x},{fieldXY(c).y}</option>)}</select></label>
       {selectedPlot<0?<small>{t(['未取得の土地です。測量杭で拡張できます。','Unowned land. Expand at the survey post.','まだ じぶんの とちでは ありません。'])}</small>:restricted('lay-floor')?<small>{t(['採集地や生活設備を残す区画です。','This tile preserves a resource or field service.','しげんや せつびを のこす ばしょ。'])}</small>:null}
       <small>{t(['畑は隣の空いた土に作ります。種は市場などで手に入れよう。','Use free soil beside you for a garden bed. Buy seeds at the market.','となりの あいた つちに はたけを つくる。たねは いちばなどで。'])}</small>
       {basic('garden-build',[`畑を作る · 木材${HOMESTEAD_GARDEN_COST}`,`Prepare garden bed · ${HOMESTEAD_GARDEN_COST} timber`,`はたけを つくる · もくざい${HOMESTEAD_GARDEN_COST}`],!homesteadGardenCanBuild(s,selectedCell),{cell:selectedCell})}
       {homesteadGardenAt(h,selectedCell)&&<>{basic('garden-remove',['畑を片付ける','Remove garden bed','はたけを かたづける'],!homesteadGardenCanRemove(s,selectedCell),{cell:selectedCell})}{homesteadGardenAt(h,selectedCell)?.crop&&<small data-homestead-growing-bed>{t(['収穫してから畑を片付けられます。','Harvest the crop before removing its bed.','とってから はたけを かたづけられるよ。'])}</small>}</>}
       {basic('lay-bed',['寝台（木材3）','Bed (3 timber)','ベッド（もくざい3）'],!homesteadPlacement(s,selectedCell,10000184),{cell:selectedCell})}
       <label>{t(['床・壁の素材','Floor and wall finish','ゆかと かべの そざい'])}<select data-homestead-material value={material} onChange={e=>setMaterial(Number(e.target.value))}>{HOMESTEAD_MATERIALS.map(m=><option key={m} value={m}>{t(finishes[m])}</option>)}</select></label>
       {basic(material===0?'lay-floor':'place-piece',['床を張る · '+price(floorPiece),'Lay floor · '+price(floorPiece),'ゆかを はる · '+price(floorPiece)],!homesteadPlacement(s,selectedCell,floorPiece),{cell:selectedCell,piece:floorPiece})}
       <small>{t(['家具には敷いた床と空きが必要です。向きを選ぶと、複数マス家具の占有範囲も変わります。','Furniture needs a floor and free space. Facing changes the footprint of large furnishings.','かぐには ゆかと あきが いるよ。むきで おおきな かぐの ひろさも かわるよ。'])}</small><label>{t(['家具','Furniture','かぐ'])}<select data-homestead-furniture-choice value={furniture} onChange={e=>setFurniture(Number(e.target.value))}>{HOMESTEAD_FURNITURE.map(id=><option key={id} value={id}>{t(propFor(id)!.name)}</option>)}</select></label>
       <label>{t(['家具の向き','Furniture facing','かぐの むき'])}<select data-homestead-facing value={facing} onChange={e=>setFacing(Number(e.target.value))}>{['↘','↙','↖','↗'].map((d,i)=><option key={i} value={i}>{d}</option>)}</select></label>
       <button type="button" data-homestead-op="place-furniture" className="sa-primary" disabled={!homesteadPlacement(s,selectedCell,furniturePiece)} onClick={()=>op('place-piece',{cell:selectedCell,piece:furniturePiece})}>{t(['家具を置く','Place furniture','かぐを おく'])} · {price(furniturePiece)}</button>
       {installed!==undefined&&propFor(installed)&&basic('rotate-piece',['選んだ家具を回転','Rotate selected furniture','かぐを かいてん'],!homesteadRotation(s,selectedCell,facing,installed),{cell:selectedCell,expected:installed,direction:facing})}
       {homesteadHenFixtureLocked(h,selectedCell)&&<small data-homestead-hen-protected>{t(['鶏がいる設備は撤去できません。','Occupied poultry fixtures cannot be removed.','にわとりが いる かぐは とれないよ。'])}</small>}{basic('remove-piece',['上の部材を撤去','Remove top piece','うえの ぶざいを とる'],selectedPlot<0||homesteadHenFixtureLocked(h,selectedCell)||!!homesteadStoredAt(h,selectedCell)||!canReclaimPlot(h.yard,s.goods,selectedPlot),{cell:selectedCell})}
       {homesteadStoredAt(h,selectedCell)>0&&<small data-homestead-filled-furniture>{t(['保管した品物を全て取り出してから撤去できます。','Empty this furnishing before removing it.','あずけた しなものを ぜんぶ とりだしてから とれるよ。'])}</small>}
       <label>{t(['壁の方向','Wall direction','かべの むき'])}<select value={edge} onChange={e=>setEdge(Number(e.target.value) as EdgeDirection)}>{[-5,1,5,-1].map((d,i)=><option key={d} value={d}>{['↑','→','↓','←'][i]}</option>)}</select></label>
       {<button type="button" data-homestead-op="wall-place" className="sa-primary" disabled={restricted('wall-place')||selectedPlot<0||!canEditEdgeWall(h.yard,s.goods,selectedPlot,edge,'place',material)} onClick={()=>op('wall-place',{cell:selectedCell,edge,material})}>{t(['壁を建てる','Build wall','かべを たてる'])} · {price(wallPiece)}</button>}
       {basic('wall-door',['扉にする（木材1）','Convert to door (1 timber)','とびらに する'],selectedPlot<0||wallAt(h.yard.walls,selectedPlot,edge,side)?.kind!=='wall'||!s.goods.timber,{cell:selectedCell,edge})}
       {basic('wall-toggle',['扉を開閉','Toggle door','とびらを あけしめ'],selectedPlot<0||wallAt(h.yard.walls,selectedPlot,edge,side)?.kind!=='door',{cell:selectedCell,edge})}
       {basic('wall-remove',['壁を撤去','Remove wall','かべを とる'],selectedPlot<0||!wallAt(h.yard.walls,selectedPlot,edge,side),{cell:selectedCell,edge})}
      </section>}
     </>}
    </div>
   </div>
  </div>
 </section>
}
