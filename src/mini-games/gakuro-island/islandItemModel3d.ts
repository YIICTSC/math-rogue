import {buildFieldToolWaveEight} from './islandFieldToolWaveEight3d';
import {buildFieldToolWaveSeven} from './islandFieldToolWaveSeven3d';
import {buildFieldToolWaveSix} from './islandFieldToolWaveSix3d';
import {buildFieldToolWaveFive} from './islandFieldToolWaveFive3d';
import {buildIndoorFurniture,isIndoorFurniture} from './islandIndoorFurniture';
import {buildFieldToolWaveThree} from './islandFieldToolWaveThree3d';
import {buildFieldToolWaveFour} from './islandFieldToolWaveFour3d';
import {buildFieldToolWaveTwo} from './islandFieldToolWaveTwo3d';
import {isFieldTool,type FieldToolId} from './islandFieldToolCatalog';
import * as T from 'three';
import type {Item} from './engine';
import {CROP_CATALOG,CROP_IDS,DISH_CATALOG,type CropId,type DishId} from './farmCatalog';
import {FRUIT,FRUITS,type Fruit} from './orchardData';
import {FOSSIL_IDS,UNASSESSED_FOSSIL} from './fossilCatalog';
import {FISH_CATALOG,FISH_IDS} from './fishCatalog';
import {INSECTS,INSECT_IDS} from './insectCatalog';
import {SEA_CATALOG,SEA_IDS} from './seaCatalog';
import {buildFestivalFurniture,isFestivalFurniture} from './islandFestivalFurniture';
import {buildSmallSpecimen} from './museumHabitatModels';
import {makeIslandKitchenDish} from './islandKitchenDish3d';
import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';

const files:Partial<Record<Item,string>>={
 tomatoSalad:'cooking/dish-tomato-salad',carrotSoup:'cooking/dish-carrot-soup',watermelonSorbet:'cooking/dish-watermelon-sorbet',
 tomato:'farm/farm-tomato-ripe',carrot:'farm/farm-carrot-ripe',tomisatoWatermelon:'farm/farm-tomisato-watermelon-ripe',
 wateringCan:'farm/tool-round-watering-can',shovel:'fossils/tool-round-shovel',lantern:'outdoor/island-outdoor-round-lantern',
 bench:'outdoor/island-outdoor-cedar-bench',bed:'housing/island-home-round-bed',studyDesk:'housing/island-home-study-desk',
 snowflake:'winter-night/island-nature-snowflake-crystal','star-fragment':'winter-night/island-nature-star-fragment',
 seaStar:'museum/sea-life/seaStar',manilaClam:'museum/sea-life/manilaClam',scallop:'museum/sea-life/scallop',
 [UNASSESSED_FOSSIL]:'fossils/'+UNASSESSED_FOSSIL,
 ...Object.fromEntries(FOSSIL_IDS.map(id=>[id,'fossils/'+id])),
};
export const islandItemModelPath=(id:Item)=>Object.hasOwn(files,id)?'models/gakuro-island/'+files[id]+'.glb':undefined;

type Point=[number,number,number];
const leaf='#668843',wood='#a57249';
function shapeKit(){
 const root=new T.Group(),materials=new Map<string,T.MeshStandardMaterial>();
 const paint=(color:string)=>{
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
  return materials.get(color)!;
 };
 const mesh=(geometry:T.BufferGeometry,color:string,p:Point)=>{const m=new T.Mesh(geometry,paint(color));m.position.set(...p);root.add(m);return m;};
 const orb=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(new T.SphereGeometry(.5,12,8).scale(w,h,d),c,[x,y,z]);
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(new T.BoxGeometry(w,h,d),c,[x,y,z]);
 const cyl=(c:string,p:Point,a:number,b:number,h:number,sides=14)=>mesh(new T.CylinderGeometry(a,b,h,sides),c,p);
 const pole=(a:Point,b:Point,r:number,c:string)=>{
  const v=new T.Vector3(...a),u=new T.Vector3(...b),d=u.clone().sub(v),center=v.addScaledVector(d,.5);
  const m=cyl(c,[center.x,center.y,center.z],r,r,d.length(),8);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
 };
 const ring=(c:string,p:Point,r:number,t:number)=>mesh(new T.TorusGeometry(r,t,8,20),c,p);
 const bloom=(x:number,y:number,z:number,c:string,scale=1)=>{
  for(let i=0;i<5;i++){const a=i*Math.PI*.4;orb(c,x+.095*Math.cos(a)*scale,y+.095*Math.sin(a)*scale,z,.15*scale,.15*scale,.08*scale);}
  orb('#f5d36a',x,y,z+.045*scale,.10*scale,.10*scale,.065*scale);
 };
 return {root,mesh,orb,box,cyl,pole,ring,bloom};
}

function fruit(k:ReturnType<typeof shapeKit>,id:Fruit|'island-honey-apple'){
 const {orb,pole}=k;
 const tint=id==='island-honey-apple'?'#e7ab45':FRUIT[id].color;
 if(id==='pear'){orb(tint,0,.29,0,.54,.58,.52);orb(tint,0,.59,0,.34,.36,.33);}
 else{
  const shape=id==='orange'?[.65,.48,.60]:id==='peach'?[.62,.61,.59]:[.59,.57,.57];
  orb(tint,0,.33,0,shape[0],shape[1],shape[2]);
  if(id==='peach')orb('#e98c8b',.13,.32,.09,.46,.53,.45);
  if(id==='island-honey-apple')orb('#f4c95e',-.12,.35,.09,.37,.47,.38);
 }
 const y=id==='pear'?.73:.56;
 pole([0,y,0],[.06,y+.18,.012],.027,'#765339');
 orb(id==='orange'?'#659b4e':'#87a251',.10,y+.105,.03,.28,.065,.14).rotation.z=.22;
}

function crop(k:ReturnType<typeof shapeKit>,id:CropId){
 const {orb,cyl,pole}=k;
 const c=CROP_CATALOG[id].color;
 switch(id){
  case 'tomato':
   orb(c,0,.30,0,.66,.54,.61);
   for(let i=0;i<5;i++){const a=i*1.256;orb(leaf,.09*Math.cos(a),.55,.09*Math.sin(a),.20,.04,.075).rotation.y=-a;}
   return;
  case 'carrot':
   cyl(c,[0,.28,0],.17,.028,.49).rotation.z=.1;
   for(let i=-1;i<=1;i++)orb(leaf,.09*i,.61,.02,.095,.28,.06).rotation.z=-i*.49;return;
  case 'tomisatoWatermelon':
   orb(c,0,.33,0,.79,.62,.61);
   for(let i=0;i<6;i++){const a=i*Math.PI/3;orb('#316d4a',.351*Math.cos(a),.332,.257*Math.sin(a),.091,.54,.086).rotation.y=a;}
   return;
  case 'potato':
   orb(c,0,.25,0,.67,.46,.52).rotation.z=.24;
   for(const [x,y,z] of [[-.12,.36,.19],[.08,.21,.25],[.15,.39,.15]])orb('#795942',x,y,z,.056,.046,.028);return;
  case 'pumpkin':
   for(let i=0;i<10;i++){const a=i*Math.PI/5;orb(c,.12*Math.cos(a),.27,.12*Math.sin(a),.50,.49,.46);}
   pole([0,.46,0],[.045,.67,-.025],.063,'#657f46');return;
  case 'sweetCorn':{
   const core=cyl(c,[0,.35,0],.104,.126,.55);
   for(let j=0;j<7;j++)for(let i=0;i<8;i++){const a=i*Math.PI/4;orb(j%2?'#f3c05a':'#ffe386',.112*Math.cos(a),.135+j*.065,.112*Math.sin(a),.074,.068,.070);}
   for(const s of [-1,1])orb('#8fb661',s*.098,.24,.055,.165,.49,.13).rotation.z=-s*.27;
   core.rotation.y=.23;return;
  }
  case 'cabbage':
   orb('#aacc74',0,.30,0,.55,.52,.52);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const o=orb(i%2?c:'#679c59',.205*Math.cos(a),.277,.205*Math.sin(a),.41,.45,.15);o.rotation.set(.23*Math.sin(a),Math.PI/2-a,.27*Math.cos(a));}return;
  case 'strawberry':
   orb(c,0,.31,0,.53,.60,.50);orb('#ef5866',0,.16,0,.35,.26,.33);
   for(let j=0;j<5;j++)for(let i=0;i<5;i++){const a=(i+j*.38)*Math.PI*.4,r=.244*Math.sqrt(1-((-2+j)/3)**2);orb('#ffe2a1',r*Math.cos(a),.15+j*.078,r*Math.sin(a),.028,.047,.025);}
   for(let i=0;i<4;i++){const a=i*Math.PI/2;orb(leaf,.11*Math.cos(a),.575,.11*Math.sin(a),.22,.05,.092).rotation.y=-a;}return;
  case 'eggplant':
   orb(c,-.035,.30,0,.50,.60,.47).rotation.z=-.36;
   orb('#8c71ab',.065,.47,0,.35,.44,.36).rotation.z=-.44;
   orb(leaf,.142,.628,0,.23,.095,.23);pole([.147,.64,0],[.204,.77,.04],.028,'#5e7943');return;
 }
}

function supplies(k:ReturnType<typeof shapeKit>,id:Item){
 const {orb,box,cyl,pole,ring,mesh,bloom}=k;
 const bag=(tint:string,fill:string)=>{
  box('#dbbe90',0,.37,0,.48,.61,.20);box('#ead7b3',0,.662,0,.50,.041,.22);box(tint,0,.355,.106,.405,.265,.014);
  for(let i=0;i<7;i++){const a=i*2.4;orb(fill,.12*Math.cos(a),.355+.083*Math.sin(a),.128,.054,.076,.027).rotation.z=a;}
 };
 const bowl=(c:string,fill:string)=>{
  cyl(c,[0,.17,0],.34,.22,.22);cyl(fill,[0,.286,0],.295,.246,.03);ring(c,[0,.302,0],.309,.028).rotation.x=-Math.PI/2;
 };
 const bottle=(c:string,accent:string)=>{
  cyl(c,[0,.27,0],.17,.19,.43);cyl(c,[0,.505,0],.09,.17,.08);
  cyl(c,[0,.568,0],.085,.085,.08);cyl(accent,[0,.638,0],.113,.107,.06);
  box(accent,0,.29,.178,.195,.165,.019);
 };
 switch(id){
  case 'islandRice':bag('#8eb984','#fff5dc');return true;
  case 'wheatFlour':bag('#d7a15b','#f5e5b9');return true;
  case 'sweetRiceFlour':bag('#9baacf','#fff1dd');return true;
  case 'barleyTea':bag('#c47c49','#894a32');return true;
  case 'kinako':bowl('#b17a50','#deae67');orb('#e9bc78',0,.31,0,.43,.12,.42);return true;
  case 'misoPaste':bowl('#8c6756','#a46345');orb('#b67c52',.01,.32,0,.45,.10,.37);return true;
  case 'redBeanPaste':bowl('#b98e91','#814761');for(let i=0;i<5;i++)orb('#704054',.14*Math.sin(i*1.7),.33,.14*Math.cos(i*1.7),.15,.083,.13);return true;
  case 'kelpStock':bottle('#b28e59','#d9ddb2');return true;
  case 'gingerSoyGlaze':bottle('#854e3e','#e4ae70');return true;
  case 'islandMilk':
   box('#faf3d7',0,.283,0,.39,.53,.32);box('#94b6a9',0,.23,.166,.35,.17,.012);
   for(const s of [-1,1])box('#dce4cf',s*.087,.586,0,.224,.08,.32).rotation.z=s*-.27;
   box('#85a897',0,.637,0,.062,.028,.33);return true;
  case 'firmTofu':
   box('#d2b998',0,.076,0,.61,.07,.51);box('#fff1d2',0,.249,0,.48,.29,.40);
   for(const x of [-.13,0,.13])box('#eddfbc',x,.396,0,.012,.008,.39);return true;
  case 'freshGinger':
   for(const [x,y,z,w,h,d,a] of [[0,.23,0,.31,.43,.25,0],[-.15,.25,.02,.29,.31,.24,.8],[.15,.26,0,.31,.34,.23,-.90],[.19,.26,.14,.24,.20,.21,.5]])orb('#d3a66d',x,y,z,w,h,d).rotation.z=a;
   return true;
  case 'islandNoodles':
   box('#b9956e',0,.064,0,.62,.09,.44);
   for(let j=0;j<7;j++){const pts=Array.from({length:12},(_,i)=>new T.Vector3(-.25+i*.046,.15+.022*Math.sin(i+j),-.15+j*.05+.032*Math.sin(i*1.14+j)));
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),17,.022,6,false),'#eddbad',[0,0,0]);}return true;
  case 'chickenThigh':
   cyl('#9ba99e',[0,.06,0],.341,.31,.08).scale.z=.77;
   orb('#e4a48b',-.06,.18,.014,.51,.21,.30).rotation.y=.26;orb('#f0b69c',.037,.23,.04,.30,.17,.28).rotation.y=-.3;return true;
  case 'proofedDough':
   bowl('#ac9473','#ead7a9');orb('#f4d7a2',0,.37,.015,.55,.31,.5);for(let i=0;i<4;i++)orb('#eac58f',.085*i-.12,.508-i*.008,.04,.05,.015,.095);return true;
  case 'greenTeaLeaves':
   bowl('#a28464','#60794b');
   for(let i=0;i<9;i++){const a=i*2.4,r=.218*Math.sqrt((i+1)/9);orb(i%2?'#719a5b':'#486d40',r*Math.cos(a),.34,r*Math.sin(a),.19,.06,.077).rotation.y=a;}return true;
  case 'wood':{
   for(const [x,y,z,a] of [[-.13,.16,0,.24],[.13,.18,.01,-.24],[.015,.37,0,.08]]){
    const log=cyl('#946244',[x,y,z],.116,.128,.56,10);log.rotation.set(Math.PI/2,0,a);
    for(const end of [-1,1]){const face=cyl('#e1ad73',[x+end*.06*Math.sin(a),y,z+end*.284],.090,.09,.018,12);face.rotation.x=Math.PI/2;}
    const growth=ring('#bd8755',[x,y,z+.298],.062,.008);growth.scale.x=.82;
   }return true;
  }
  case 'stone':
   mesh(new T.IcosahedronGeometry(.31,0).scale(1.15,.71,1),'#9aa7a1',[-.07,.228,0]).rotation.set(.21,.76,.09);
   mesh(new T.IcosahedronGeometry(.19,0).scale(1,.68,1),'#7e9090',[.205,.129,.105]).rotation.y=.65;return true;
  case 'flower':case 'bouquet':case 'island-petal-cutting':
   for(const [i,x,y,z] of (id==='flower'?[[0,0,.68,.03]]:[[0,-.20,.64,-.06],[1,.18,.69,.03],[2,.0,.80,.08]])){
    pole([0,.045,0],[x,y,z],.021,leaf);orb('#80a65c',x*.5+.06,y*.46,z,.27,.07,.12).rotation.z=.35;
    bloom(x,y,z,id==='island-petal-cutting'?'#db91ac':['#ec8a9f','#aac1eb','#f8ba70'][i]);
   }
   if(id==='bouquet')orb('#d4ac7f',0,.194,0,.237,.29,.22);return true;
  case 'shell':case 'charm':
   orb('#d18d7e',0,.3,0,.69,.48,.22);
   for(let i=0;i<7;i++){const a=(i-3)*.29;orb(i%2?'#f8d3b3':'#eab197',.17*Math.sin(a),.29+.075*Math.cos(a),.074,.18,.31,.12).rotation.z=-a;}
   if(id==='charm'){ring('#c3a270',[0,.69,0],.184,.026);orb('#89c6bb',0,.27,.15,.14,.14,.125);}
   return true;
  case 'rod':{
   const curve=new T.CatmullRomCurve3([[-.28,.095,.06],[-.14,.4,.01],[.15,.70,-.04],[.39,.78,-.06]].map(p=>new T.Vector3(...p)));
   mesh(new T.TubeGeometry(curve,14,.024,8,false),'#8b664a',[0,0,0]);
   pole([-.33,.043,.07],[-.18,.28,.04],.048,'#3c7d70');
   pole([.39,.78,-.06],[.39,.22,-.06],.009,'#b7aa84');orb('#ee8269',.39,.22,-.06,.11,.14,.10);
   return true;
  }
  case 'net':
   pole([-.32,.05,.09],[.04,.47,0],.037,'#9c754f');ring('#518b74',[.14,.635,0],.233,.033);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;pole([.14+.222*Math.cos(a),.635+.222*Math.sin(a),0],[.12,.64,-.22],.008,'#c2d5ac');}
   return true;
  case 'diningTable':
   cyl('#ca9b69',[0,.555,0],.37,.37,.095);
   for(const x of [-.24,.24])for(const z of [-.19,.19])box(wood,x,.25,z,.068,.50,.068);
   cyl('#ecd2a0',[0,.613,0],.24,.24,.014).scale.z=.88;
   return true;
  case 'voyage-mushroom':
   for(const [x,h,s] of [[-.19,.32,.84],[.14,.49,1]]){cyl('#ead6ab',[x,h*.49,0],.061,.074,h);orb('#ae714d',x,h,0,.47*s,.24*s,.43*s);orb('#e2a263',x,h+.041,-.014,.38*s,.194*s,.36*s);}
   return true;
  case 'voyage-snow-glass':case 'voyage-tide-glass':case 'island-mica-flake':
   for(const [i,x] of [-.19,0,.19].entries())mesh(new T.OctahedronGeometry(.27).scale(.72,.7+i*.21,.59),
    id==='voyage-snow-glass'?['#a7cbd5','#d1e7e6','#8cb6c5'][i]:id==='voyage-tide-glass'?['#5ea69e','#81c2ab','#417e8c'][i]:['#a5a299','#d0c6a6','#8c817d'][i],[x,.25+i*.06,0]).rotation.set(.25,.5+i*.5,.21*i);
   return true;
  case 'island-cicada-shell':
   orb('#a0714b',0,.126,0,.31,.24,.56);orb('#b68a57',0,.169,-.21,.26,.19,.24);
   for(const s of [-1,1])for(let i=0;i<3;i++)pole([0,.133,-.18+i*.15],[s*.24,.052,-.10+i*.152],.014,'#80583d');return true;
  case 'survey-fossil':case 'survey-rune':case 'survey-star':case 'survey-maze':case 'survey-tide':
  case 'island-orchard-tag':case 'island-insect-tag':case 'island-flower-tag':case 'island-mineral-tag':
  case 'island-woodcap-sporeprint':case 'island-mushroom-tag':{
   const c={ 'survey-fossil':'#88695a','survey-rune':'#7f5a87','survey-star':'#486495','survey-maze':'#b47c3d','survey-tide':'#498c9d',
    'island-orchard-tag':'#82a65a','island-insect-tag':'#a1754f','island-flower-tag':'#ba6c83','island-mineral-tag':'#7b969d',
    'island-woodcap-sporeprint':'#9f694d','island-mushroom-tag':'#896868'}[id];
   box('#b39163',0,.43,0,.46,.67,.09);box('#f4e4ba',0,.431,.06,.391,.605,.039);
   box(c,0,.657,.084,.344,.062,.008);
   if(id==='survey-star')for(let i=0;i<5;i++)orb(c,.11*Math.cos(i*1.62),.432+.127*Math.sin(i*1.62),.088,.051,.06,.020);
   else if(id==='island-woodcap-sporeprint')for(let i=0;i<10;i++){const a=i*.628;box(c,.107*Math.cos(a),.421+.11*Math.sin(a),.085,.151,.017,.018).rotation.z=a;}
   else if(id==='island-flower-tag')bloom(0,.409,.091,c,.76);
   else for(let i=0;i<3;i++){const m=box(c,-.02+i*.01,.488-i*.077,.085,.239-i*.040,.032,.01);m.rotation.z=(id==='survey-rune'?.38:id==='survey-maze'?Math.PI/2:0)*(i%2?-.6:1);}
   box(c,-.041,.206,.086,.25,.015,.008);return true;
  }
  default:return false;
 }
}

export type IslandItemShapeKit=ReturnType<typeof shapeKit>;

/** Returns only real island meshes; unknown / unsupported IDs have no placeholder geometry. */
function fieldInstrument(k:ReturnType<typeof shapeKit>,id:FieldToolId){
 const brass='#d9ae5c', gold='#fff0b4', midnight='#253d52', mint='#b8e1cb';
 switch(id){
  case 'fieldCompass':
   k.cyl(brass,[0,.48,0],.29,.29,.12,24).rotation.x=Math.PI/2;
   k.ring(gold,[0,.48,.072],.253,.026);
   k.cyl(midnight,[0,.48,.065],.241,.241,.028,24).rotation.x=Math.PI/2;
   for(let i=0;i<8;i++){const a=i*Math.PI/4;k.box(mint,.202*Math.sin(a),.48+.202*Math.cos(a),.086,.025,.044,.014).rotation.z=-a;}
   k.pole([-.086,.371,.101],[.102,.604,.101],.025,'#fa6b52');k.orb(gold,0,.48,.11,.066,.066,.046);
   k.ring(brass,[0,.807,0],.072,.026);break;
  case 'fieldTape':
   k.cyl('#d79139',[0,.43,0],.258,.258,.19,12).rotation.x=Math.PI/2;
   k.cyl(midnight,[0,.43,.109],.169,.169,.033,12).rotation.x=Math.PI/2;
   k.ring(brass,[0,.43,.135],.116,.018);
   k.box(gold,.35,.245,.01,.34,.108,.046);for(let i=0;i<5;i++)k.box(midnight,.218+i*.055,.264,.038,.01,.037,.009);
   k.box('#918881',.525,.253,.009,.036,.17,.081);break;
  case 'fieldBarometer':
   k.box('#975932',0,.47,0,.42,.64,.14);k.box(brass,0,.47,.075,.378,.58,.037);
   k.cyl('#f3ead4',[0,.547,.106],.155,.155,.026,24).rotation.x=Math.PI/2;
   k.ring(midnight,[0,.547,.13],.133,.013);k.pole([0,.547,.144],[.071,.603,.144],.018,'#bf523a');
   k.box('#81adab',0,.316,.105,.171,.076,.043);k.ring(brass,[0,.83,0],.056,.018);break;
  case 'fieldSounder':
   k.pole([-.165,.22,0],[.135,.725,0],.032,brass);
   k.pole([.013,.521,0],[.169,.782,0],.062,midnight);
   k.box('#3f8782',-.192,.187,.003,.144,.154,.09).rotation.z=-.5;
   for(let i=0;i<4;i++)k.box(mint,-.133+i*.036,.279+i*.06,.032,.074,.013,.014).rotation.z=-.5;
   k.ring(gold,[.196,.825,0],.054,.02);break;
  case 'fieldSoilMeter':
   k.box('#487652',0,.625,0,.342,.304,.131);
   k.box(mint,0,.636,.074,.271,.209,.033);
   for(let i=0;i<3;i++)k.box(midnight,-.068+i*.068,.616+i*.019,.099,.041,.07+i*.039,.015);
   for(const x of [-.07,.07])k.pole([x,.488,0],[x,.176,0],.025,brass);
   k.box(midnight,0,.795,0,.175,.056,.089);break;
 }
}

export function createIslandItemModel(id:Item):T.Object3D|undefined{
 if(Object.hasOwn(DISH_CATALOG,id))return makeIslandKitchenDish(id as DishId);
 const k=shapeKit();
 if(isFieldTool(id)){if(!buildFieldToolWaveTwo(k,id)&&!buildFieldToolWaveThree(k,id)&&!buildFieldToolWaveFour(k,id)&&!buildFieldToolWaveFive(k,id)&&!buildFieldToolWaveSix(k,id)&&!buildFieldToolWaveSeven(k,id)&&!buildFieldToolWaveEight(k,id))fieldInstrument(k,id);return k.root;}
 if(isFestivalFurniture(id)){buildFestivalFurniture(id,k.box,k.orb);return k.root;}
 if(isIndoorFurniture(id)){buildIndoorFurniture(id,k.box,k.orb);return k.root;}
 const c=CROP_IDS.find(c=>id===c||CROP_CATALOG[c].seedItem===id);
 if(c){
  if(c===id)crop(k,c);
  else{
   k.box('#d6b892',0,.342,0,.51,.59,.16);k.box('#eee1c1',0,.652,0,.51,.038,.18);
   k.box(CROP_CATALOG[c].color,0,.402,.087,.38,.27,.028);
   for(const [x,y] of [[-.071,.39],[.053,.45],[.08,.321]])k.orb('#fff1ab',x,y,.107,.087,.094,.029).rotation.z=x*3;
  }return k.root;
 }
 const f=FRUITS.find(f=>id===f||FRUIT[f].sapling===id);
 if(f){
  if(id===f)fruit(k,f);
  else{
   k.cyl('#a97851',[0,.15,0],.23,.17,.25);k.cyl('#795f4b',[0,.286,0],.19,.18,.047);
   k.pole([0,.3,0],[.035,.77,-.027],.027,'#776047');
   for(const [i,s] of [-1,1,-1,1].entries()){const y=.42+i*.103;k.pole([.025,y,0],[s*.18,y+.105,.06],.015,leaf);k.orb(i%2?'#8ab661':'#688c48',s*.16,y+.1,.04,.26,.104,.16).rotation.z=s*.43;}
   k.orb(FRUIT[f].color,.052,.693,.08,.131,.104,.141);
  }return k.root;
 }
 if(id==='island-honey-apple'){fruit(k,id);return k.root;}
 function specimen(type:MuseumRoom,color:string){
  const materials=new Map<string,T.Material>(),unused=new Set<T.BufferGeometry>();
  const {root}=buildSmallSpecimen(id as ExhibitId,type,color,g=>{unused.add(g);return g;},c=>{
   if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));
   return materials.get(c)!;
  });
  root.traverse(o=>{if(o instanceof T.Mesh)unused.delete(o.geometry);});for(const g of unused)g.dispose();
  return root;
 }
 const fish=FISH_IDS.find(x=>x===id);if(fish)return specimen('fish',FISH_CATALOG[fish].color);
 const bug=INSECT_IDS.find(x=>x===id);if(bug)return specimen('insect',INSECTS[bug].color);
 const sea=SEA_IDS.find(x=>x===id);if(sea)return specimen('sea',SEA_CATALOG[sea].color);
 return supplies(k,id)?k.root:undefined;
}
