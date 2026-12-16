import * as T from 'three';
import {isOriginalFish,isWave7Fish,isWave8Fish,isWave9Fish,isWave10Fish,isWave11Fish,isWave12Fish,isWave13Fish,isWave14Fish,isWave15Fish,isWave20Fish} from './fishCatalog';
import {buildWave7Fish} from './islandOriginalFishWave7Models';
import {buildWave8Fish} from './islandOriginalFishWave8Models';
import {buildWave9Fish} from './islandOriginalFishWave9Models';
import {buildWave10Fish} from './islandOriginalFishWave10Models';
import {buildWave11Fish} from './islandOriginalFishWave11Models';
import {buildWave20Fish} from './islandOriginalFishWave20Models';
import {buildWave15Fish} from './islandOriginalFishWave15Models';
import {buildWave14Fish} from './islandOriginalFishWave14Models';
import {buildWave13Fish} from './islandOriginalFishWave13Models';
import {buildWave12Fish} from './islandOriginalFishWave12Models';
import {buildOriginalFish} from './islandOriginalFishModels';
import {isOriginalSea,isSeaWave8,isSeaWave9,isSeaWave10,isSeaWave11} from './seaCatalog';
import {buildSeaWave10Specimen} from './islandSeaWave10Models';
import {buildSeaWave11Specimen} from './islandSeaWave11Models';
import {buildSeaWave9Specimen} from './islandSeaWave9Models';
import {buildSeaWave8Specimen} from './islandSeaWave8Models';
import {buildOriginalSeaSpecimen} from './islandOriginalSeaModels';
import {buildOriginalInsect} from './islandOriginalInsectModels';
import {isOriginalInsect} from './insectCatalog';
import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';

type SmallSpecimen={root:T.Group;wings:readonly T.Group[];fronds:readonly T.Group[];tail?:T.Group};
export function buildSmallSpecimen(id:ExhibitId,room:MuseumRoom,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material):SmallSpecimen{
 if(room==='fish'&&isOriginalFish(id)){
  if(isWave20Fish(id))return buildWave20Fish(id,color,own,paint);
  if(isWave15Fish(id))return buildWave15Fish(id,color,own,paint);
  if(isWave14Fish(id))return buildWave14Fish(id,color,own,paint);
  if(isWave13Fish(id))return buildWave13Fish(id,color,own,paint);
  if(isWave12Fish(id))return buildWave12Fish(id,color,own,paint);
  if(isWave11Fish(id))return buildWave11Fish(id,color,own,paint);
  if(isWave10Fish(id))return buildWave10Fish(id,color,own,paint);
  if(isWave9Fish(id))return buildWave9Fish(id,color,own,paint);
  if(isWave8Fish(id))return buildWave8Fish(id,color,own,paint);
  return isWave7Fish(id)?buildWave7Fish(id,color,own,paint):buildOriginalFish(id,color,own,paint);
 }
 if(room==='insect'&&isOriginalInsect(id))return buildOriginalInsect(id,color,own,paint);
 if(room==='sea'&&isSeaWave11(id))return buildSeaWave11Specimen(id,color,own,paint);
 if(room==='sea'&&isSeaWave10(id))return buildSeaWave10Specimen(id,color,own,paint);
 if(room==='sea'&&isSeaWave9(id))return buildSeaWave9Specimen(id,color,own,paint);
 if(room==='sea'&&isSeaWave8(id))return buildSeaWave8Specimen(id,color,own,paint);
 if(room==='sea'&&isOriginalSea(id))return buildOriginalSeaSpecimen(id,color,own,paint);
 const root=new T.Group(), wings:T.Group[]=[],fronds:T.Group[]=[];
 let tail:T.Group|undefined;
 const sphere=own(new T.SphereGeometry(1,10,7)),cone=own(new T.ConeGeometry(1,1,6)),rod=own(new T.CylinderGeometry(1,1,1,5));
 const blob=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,part:T.Object3D=root,geo:T.BufferGeometry=sphere)=>{
  const m=new T.Mesh(geo,paint(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);part.add(m);return m;
 };
 const plate=(c:string,points:readonly (readonly [number,number])[],parent:T.Object3D=root,z=0)=>{
  const shape=new T.Shape();
  points.forEach(([x,y],i)=>i===0?shape.moveTo(x,y):shape.lineTo(x,y));shape.closePath();
  const mesh=new T.Mesh(own(new T.ExtrudeGeometry(shape,{depth:.004,bevelThickness:.003,bevelSize:.003,bevelSegments:1,steps:1,curveSegments:3})),paint(c));
  mesh.position.z=z;parent.add(mesh);return mesh;
 };
 const segment=(c:string,a:T.Vector3,b:T.Vector3,width:number)=>{
  const d=b.clone().sub(a),m=blob(c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,d.length(),width,root,rod);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 };
 const eyes=(x:number,y:number,d:number)=>{for(const side of [-1,1]){
  blob('#f4cf81',x,y,d*side,.018,.019,.008);blob('#22353a',x+.003,y+.001,(d+.006)*side,.010,.012,.006);
 }};
 if(room==='fish'&&id==='islandEel'){
  const curve=new T.CatmullRomCurve3([new T.Vector3(-.23,-.015,.035),new T.Vector3(-.14,.009,-.038),new T.Vector3(-.04,.015,-.025),new T.Vector3(.08,.018,.021),new T.Vector3(.16,.017,0)]);
  const tube=own(new T.TubeGeometry(curve,19,.034,8,false)),positions=tube.getAttribute('position');
  for(let i=0;i<=19;i++){const p=curve.getPointAt(i/19),radius=.25+.75*i/19;
   for(let j=0;j<=8;j++){const k=i*9+j;positions.setXYZ(k,p.x+(positions.getX(k)-p.x)*radius,p.y+(positions.getY(k)-p.y)*radius,p.z+(positions.getZ(k)-p.z)*radius);}
  }
  tube.computeVertexNormals();blob(color,0,0,0,1,1,1,root,tube);
  blob('#a7a66c',.105,-.002,.019,.057,.020,.029);
  blob(color,.158,.019,0,.055,.035,.044);eyes(.177,.036,.031);
  tail=new T.Group();tail.position.set(-.224,-.015,.035);root.add(tail);
  plate('#94a278',[[.024,.006],[-.066,.025],[-.049,-.014],[.015,-.006]],tail);
 }else if(room==='fish'&&id==='islandSeahorse'){
  const curve=new T.CatmullRomCurve3(Array.from({length:16},(_,i)=>{
   const a=-.4+i*.37,r=.067-i*.0032;return new T.Vector3(-.043+r*Math.cos(a),-.078-r*Math.sin(a),0);
  }));
  blob('#b57842',0,0,0,1,1,1,root,own(new T.TubeGeometry(curve,22,.010,7,false)));
  blob(color,-.009,.014,0,.042,.081,.026).rotation.z=-.20;
  blob('#edbf79',.016,.038,0,.036,.054,.025).rotation.z=-.15;
  blob(color,.005,.09,0,.040,.037,.027).rotation.z=-.55;
  blob(color,.057,.074,0,.042,.016,.017).rotation.z=-.21;
  eyes(.024,.101,.021);
  for(let i=0;i<5;i++){const rib=blob('#f4c878',.022,.051-i*.018,.006,.029,.005,.024);rib.rotation.z=.08;}
  plate('#bd8657',[[-.031,.039],[-.091,.025],[-.085,-.031],[-.033,-.018]]);
 }else if(room==='fish'&&id==='islandCatfish'){
  blob(color,-.02,.002,0,.143,.046,.054);
  blob(color,.085,.005,0,.076,.049,.072);
  blob('#b8a879',.069,-.031,0,.091,.020,.055);
  eyes(.113,.023,.058);
  for(const side of [-1,1])for(let k=0;k<2;k++){
   const a=new T.Vector3(.122,-.016-.012*k,side*.053),b=new T.Vector3(.168,.001-.028*k,side*.097),c=new T.Vector3(.148,-.009-.036*k,side*(.146-.023*k));
   segment('#493d38',a,b,.004);segment('#493d38',b,c,.003);
  }
  tail=new T.Group();tail.position.x=-.127;root.add(tail);
  plate('#5d6655',[[.009,0],[-.078,.064],[-.055,.006],[-.086,-.054],[-.023,-.026]],tail);
  plate('#88866a',[[.033,.034],[-.043,.078],[-.065,.028]]);
 }else if(room==='fish'&&id==='islandFlyingFish'){
  blob(color,0,.01,0,.147,.051,.042);
  blob('#e1d7b5',.022,-.016,0,.116,.025,.041);eyes(.114,.025,.036);
  for(const side of [-1,1]){
   const fin=plate('#729baa',[[.084,.002],[-.046,.165],[-.156,.091],[-.102,.040],[-.020,.019]]);
   fin.rotation.x=side*Math.PI*.46;
   for(const y of [.06,.10,.138]){
    segment('#537a85',new T.Vector3(.065,.004,side*.01),new T.Vector3(-.067-y*.37,y*.22,side*y),.0026);
   }
  }
  tail=new T.Group();tail.position.x=-.121;root.add(tail);
  plate('#537686',[[.018,0],[-.076,.057],[-.049,.003],[-.112,-.092],[-.03,-.026]],tail);
 }else if(room==='fish'&&(id==='islandKoi'||id==='islandRedSeaBream')){
  const bream=id==='islandRedSeaBream',h=bream?.102:.078;
  blob(color,0,0,0,.141,h,bream?.037:.064);
  blob(bream?'#edab91':'#dcc18b',.013,-h*.39,0,.112,h*.53,bream?.039:.060);
  eyes(.104,.029,bream?.033:.053);
  tail=new T.Group();tail.position.x=-.118;root.add(tail);
  plate(bream?'#ad554e':'#866344',[[.021,0],[-.077,.075],[-.045,.004],[-.076,-.064],[-.027,-.025]],tail);
  if(bream){
   const spikes:[number,number][]=[];
   for(let i=0;i<6;i++)spikes.push([.076-i*.027,.153-i*.008],[.061-i*.027,.101-i*.004]);
   plate('#bc5953',[[.082,.074],...spikes,[-.083,.061]]);
   plate('#c46d60',[[.036,-.039],[-.071,-.115],[-.083,-.056]]);
  }else{
   plate('#72583b',[[.077,.064],[.021,.132],[-.089,.113],[-.109,.052]]);
   for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<5;i++){
    const x=-.082+i*.033+(row%2)*.014,y=.034-row*.024,z=.059*Math.sqrt(1-(x/.15)**2);
    const scale=blob('#a97a47',x,y,side*z,.016,.011,.007);scale.rotation.z=.32;
   }
  }
 }else if(room==='fish'){
  const skinny=id==='dojo'?1.36:id==='medaka'?.81:1,h=id==='hirame'?.04:id==='dojo'?.045:.071;
  blob(color,0,0,0,.13*skinny,h,.06);
  tail=new T.Group();tail.position.x=-.106*skinny;root.add(tail);
  blob(color,-.042*skinny,0,0,.064,.112,.036,tail,cone).rotation.z=-Math.PI/2;
  blob('#f6e0b4',.023,-h*.45,0,.092*skinny,h*.45,.056);
  for(const side of [-1,1]){
   blob('#263737',.085*skinny,id==='hirame'?.026:.022,side*.047,.014,.014,.014);
   if(id==='saba'||id==='ayu'||id==='aji'||id==='suzuki')blob(id==='saba'?'#3a7385':'#cfceb1',0,.018,side*.049,.096*skinny,.008,.012);
   if(id==='saba'||id==='hirame')for(let i=0;i<4;i++)blob(id==='saba'?'#315c70':'#887157',(i-1.5)*.041,.036,side*.041,.008,.016,.007);
  }
  const fin=blob(color,-.015,h*.79,.006,.055,.073,.023,root,cone);fin.rotation.z=.35;
 }else if(room==='insect'){
  if(id==='butterfly'||id==='swallowtail'||id==='cicada'){
   blob('#4b4037',0,.022,0,.024,.027,.092);
   for(const side of [-1,1]){
    const w=new T.Group();w.position.set(0,.034,0);root.add(w);wings.push(w);
    blob(color,side*.079,0,-.022,.09,.021,.081,w);blob(id==='swallowtail'?'#a46647':color,side*.064,0,.054,.061,.018,.055,w);
   }
  }else{
   const squat=id==='pillbug'||id==='ladybird';blob(color,0,.035,0,squat?.073:.052,.05,.113);
   blob('#554437',0,.041,-.092,.042,.033,.05);
   for(const side of [-1,1])for(let l=0;l<3;l++){
    const limb=blob('#51483f',side*.071,.027,(l-1)*.069,.008,.074,.009,root,rod);limb.rotation.z=side*(id==='mantis'?-.70:1.28);
   }
   if(id==='ladybird')for(const [a,b] of [[-.036,-.047],[.032,-.034],[-.029,.041],[.035,.042]])blob('#463c37',a,.078,b,.016,.01,.019);
   if(id==='beetle'||id==='mantis')blob(color,0,.079,-.11,.02,.081,.017,root,cone).rotation.x=-.58;
  }
 }else if(id==='seaStar'){
  blob(color,0,.024,0,.073,.025,.073);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;blob(color,.082*Math.sin(a),.022,.082*Math.cos(a),.033,.017,.083).rotation.y=a;}
 }else if(id==='octopus'){
  blob(color,0,.108,0,.075,.085,.071);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;blob(color,.071*Math.sin(a),.028,.071*Math.cos(a),.029,.025,.07).rotation.y=a;}
  for(const x of [-.031,.031])blob('#4b3540',x,.115,.063,.014,.015,.012);
 }else if(id==='seaLettuce'){
  for(let i=0;i<4;i++){
   const stalk=new T.Group();stalk.position.set((i-1.5)*.025,.015,(i%2)*.035);root.add(stalk);fronds.push(stalk);
   blob(color,0,.065,0,.043,.075,.019,stalk).rotation.z=(i-1.5)*.38;
  }
 }else if(id==='seaUrchin'){
  blob(color,0,.054,0,.077,.059,.074);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const spike=blob(color,.072*Math.sin(a),.072,.072*Math.cos(a),.018,.087,.018,root,cone);spike.rotation.set(.67*Math.cos(a),0,-.67*Math.sin(a));}
 }else{
  const slug=id==='seaCucumber';
  blob(color,0,.046,0,slug?.13:.09,slug?.041:.065,slug?.046:.081);
  if(!slug)for(let i=0;i<4;i++)blob('#fcdfbb',(i-1.5)*.027,.093,.018,.013,.016,.045);
 }
 return {root,wings,tail,fronds};
}
