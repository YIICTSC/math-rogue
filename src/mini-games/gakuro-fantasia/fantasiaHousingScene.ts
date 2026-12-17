/** Original Heartland home. Scene and contact geometry share the same landmarks. */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {HEARTLAND_HOUSE,HOUSE_HALF_X as HALF_X,HOUSE_BACK as BACK,HOUSE_FRONT as FRONT} from './fantasiaHousingGeometry';
export * from './fantasiaHousingGeometry';

const plaster='#c0ab87',aged='#4c362e',trim='#6b4939',teal='#28626b',brass='#e5ae59',stone='#716861';
function batch(name:string){
 const pieces:T.BufferGeometry[]=[];
 const put=(geometry:T.BufferGeometry,tint:string)=>{
  const clean=geometry.index?geometry.toNonIndexed():geometry;
  if(clean!==geometry)geometry.dispose();
  clean.deleteAttribute('uv');
  const p=clean.getAttribute('position');
  const rgb=new Float32Array(p.count*3), c=new T.Color(tint);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  clean.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(clean);
 };
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,rz=0)=>
  put(new T.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),c);
 const lathe=(rt:number,rb:number,h:number,x:number,y:number,z:number,c:string,n=8)=>
  put(new T.CylinderGeometry(rt,rb,h,n).translate(x,y,z),c);
 function finish(){
  const group=new T.Group();group.name=name;
  const combined=mergeGeometries(pieces);
  for(const g of pieces)g.dispose();
  if(combined)group.add(new T.Mesh(combined,new T.MeshLambertMaterial({vertexColors:true})));
  return group;
 }
 return {put,box,lathe,finish};
}

export function createFantasiaHouseExterior(height:(x:number,z:number)=>number):T.Group{
 const {x,z,rx,rz}=HEARTLAND_HOUSE,base=height(x,z), b=batch('fantasia-heartland-house');
 const {box,lathe}=b;
 const w=rx*2-.24,d=rz*2-.22;
 box(w+.17,1.45,d+.12,0,-.17,0,stone);
 for(let i=0;i<10;i++)box(w*.1-.032,.33,.06,-w*.45+w*.1*i,.31,d/2+.067,i%3===0?'#8d8274':'#77726f');
 box(w,2.46,d,0,1.51,0,plaster);
 for(const xx of [-w/2+.045,w/2-.045])for(const zz of [-d/2+.035,d/2-.035])box(.19,2.48,.18,xx,1.48,zz,aged);
 box(w+.11,.16,d+.08,0,2.68,0,trim);
 const eave=2.73,ridge=4.31,run=rx+.26, rise=ridge-eave;
 const gable=new T.Shape();
 gable.moveTo(-w/2,eave);gable.lineTo(0,ridge);gable.lineTo(w/2,eave);gable.closePath();
 b.put(new T.ExtrudeGeometry(gable,{depth:d,bevelEnabled:false}).translate(0,0,-d/2),'#77604c');
 const slope=Math.hypot(run,rise),angle=Math.atan2(rise,run);
 for(const sign of [-1,1]){
  const xx=sign*run*.5, yy=eave+rise*.5;
  box(slope,.15,d+.48,xx,yy,0,teal,-sign*angle);
  for(let t=0;t<8;t++){
   const zz=-d*.5+t*d/7;
   box(slope,.045,.04,xx,yy+.081,zz,t%2?'#477e83':'#346f77',-sign*angle);
  }
  for(const end of [-1,1])box(slope,.23,.105,xx,yy,end*(d*.5+.235),aged,-sign*angle);
 }
 box(.23,.20,d+.59,0,ridge,0,'#3d5150');
 box(.59,1.22,.56,1.23,3.99,-.92,stone);
 box(.72,.16,.69,1.23,4.65,-.92,'#4a4847');
 const f=d/2+.055;
 box(1.17,2.40,.11,0,.96,f,aged);
 box(.85,2.12,.075,0,.95,f+.066,'#43737a');
 for(const xx of [-.29,-.12,.05,.22])box(.028,1.96,.035,xx,.95,f+.11,'#315e64');
 box(.093,.093,.079,.31,.90,f+.13,brass);
 box(.9,.14,.11,0,1.89,f+.09,'#91b1a3');
 for(const xx of [-1.62,1.62])for(const sign of [-1,1]){
  const zz=sign*f;
  box(1.08,.86,.14,xx,1.72,zz,trim);
  box(.87,.64,.15,xx,1.72,zz+sign*.015,'#edcb84');
  box(.06,.67,.17,xx,1.72,zz+sign*.033,aged);
  box(.94,.058,.17,xx,1.72,zz+sign*.033,aged);
  box(1.16,.11,.30,xx,1.25,zz+sign*.08,trim);
 }
 // A terrain-following threshold never hovers on the hillside.
 for(let i=0;i<4;i++){
  const zz=2.17+i*.22, yy=height(x,z+zz)-base;
  box(1.65-i*.14,.16,.26,0,yy+.045,zz,i%2?'#867c67':'#94866c');
 }
 for(const xx of [-.83,.83]){
  box(.11,.45,.1,xx,2.03,f+.15,aged);
  lathe(.17,.115,.29,xx,1.94,f+.24,brass,6);
  lathe(.13,.18,.10,xx,2.11,f+.24,aged,6);
 }
 const group=b.finish();group.position.set(x,base,z);return group;
}

export function createFantasiaHouseInterior():T.Group{
 const b=batch('fantasia-heartland-house-interior'),{box,lathe}=b;
 const span=HALF_X*2, length=FRONT-BACK, center=(FRONT+BACK)/2;
 const colors=['#8f6749','#a27d57','#967250','#aa855e','#997655'];
 for(let i=0;i<24;i++){
  const x=-HALF_X+(i+.5)*span/24;
  for(let j=0;j<4;j++){
   const seam=j%2&&i%2?.16:0;
   box(span/24-.018,.125,length/4-.028,x,-.064,BACK+(j+.5)*length/4+seam,colors[(i*11+j*2)%5]);
  }
 }
 box(span,.13,length,0,-.138,center,'#66492f');
 // Near wall stays low: movement is bounded, but a shoulder view can look in from the entrance.
 box(span+.22,3.28,.25,0,1.58,BACK-.12,plaster);
 for(const side of [-1,1]){
  box(.26,3.22,length+.26,side*(HALF_X+.11),1.59,center,plaster);
  box(.29,.17,length,side*(HALF_X+.09),.10,center,aged);
  box(.32,.22,length+.22,side*(HALF_X+.13),3.18,center,trim);
  box(span*.43,.25,.26,side*(span*.285),.105,FRONT+.09,trim);
  for(const zz of [BACK,-.05,FRONT])box(.24,3.15,.24,side*HALF_X,1.58,zz,trim);
 }
 box(span,.24,.28,0,3.21,BACK,aged);
 box(span,.18,.21,0,.10,BACK,aged);
 const rug='#2f6868';
 box(3.67,.02,4.3,0,.02,.76,'#513e32');
 box(3.45,.02,4.06,0,.032,.76,brass);
 box(3.25,.019,3.86,0,.042,.76,rug);
 for(const z of [-.74,.28,1.3,2.32])for(const x of [-1.04,0,1.04])
  box(.23,.018,.25,x,.055,z,'#cba960');
 // Back wall: bright contrasting windows frame the central hearth.
 for(const x of [-2.75,2.75]){
  box(1.57,1.28,.14,x,2.04,BACK+.151,aged);
  box(1.35,1.06,.15,x,2.04,BACK+.173,'#f1db9e');
  box(.053,1.06,.17,x,2.04,BACK+.201,trim);
  box(1.37,.058,.17,x,2.04,BACK+.201,trim);
  box(1.69,.13,.38,x,1.34,BACK+.21,trim);
 }
 box(2.08,.79,.64,.10,.36,-4.63,stone);
 box(.91,.55,.026,.10,.28,-4.30,'#302927');
 box(1.24,1.16,.42,.10,1.34,-4.87,stone);
 box(1.98,.18,.75,.10,.92,-4.61,aged);
 for(const x of [-.18,.10,.38])lathe(0,.17,.32,x,.22,-4.26,x===.10?'#ffbd63':'#e87e43',5);
 // Bed, woven cover, headboard and pillow.
 box(2.22,.48,2.78,-3.78,.24,-3.10,trim);
 box(2.03,.31,2.61,-3.78,.57,-3.12,'#d8c9a9');
 box(2.03,.09,1.74,-3.78,.744,-2.73,'#8f4e4b');
 box(1.88,.018,.15,-3.78,.80,-2.05,'#dbb986');
 box(1.61,.16,.46,-3.78,.79,-4.05,'#f1e2c9');
 box(2.26,.58,.14,-3.78,.80,-4.52,aged);
 // Obvious storage container, with metal binding, lock, and a readable clear space in front.
 box(1.37,.63,.96,3.72,.316,-2.70,aged);
 box(1.48,.19,1.04,3.72,.69,-2.70,teal);
 for(const x of [3.27,4.17]){
  box(.086,.60,.045,x,.335,-2.207,'#b69c67');
  box(.086,.035,1.045,x,.80,-2.70,'#b69c67');
 }
 box(.23,.29,.075,3.72,.48,-2.19,brass);
 box(.034,.075,.05,3.72,.488,-2.143,aged);
 // Workbench and pantry; furnishings leave the center and entrance route clear.
 box(1.17,.14,2.38,4.48,.89,.75,trim);
 for(const x of [4.03,4.94])for(const z of [-.24,1.77])box(.14,.79,.14,x,.40,z,aged);
 box(.63,.11,.42,4.50,1.01,.43,'#a9956b');
 lathe(.13,.19,.27,4.49,1.10,1.20,'#788852');
 box(.72,2.14,2.50,-4.64,1.07,.49,aged);
 for(const z of [-.02,.98]){
  box(.055,1.33,.92,-4.25,.82,z,'#835d42');
  box(.068,.14,.059,-4.206,.92,z,brass);
 }
 const group=b.finish();
 const light=new T.PointLight('#ffbb71',6,8,2);light.position.set(.10,1.1,-3.8);group.add(light);
 return group;
}
