import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EARTH_BUGGY_AXLES,EARTH_BUGGY_DIMENSIONS,EARTH_BUGGY_DRIVER_SEAT,EARTH_BUGGY_LAMP,EARTH_BUGGY_WHEEL_RADIUS} from './roadVehicleDimensions';

type Vector=readonly [number,number,number];
const rubber='#262a29',dark='#223137',tube='#349e93',gold='#e8a829',steel='#94a4a2',teal='#215f5b',belt='#192228';
const wheelHalf=.119,wheelCentre=EARTH_BUGGY_DIMENSIONS.width/2-wheelHalf,tyre=EARTH_BUGGY_WHEEL_RADIUS;
function partsBuilder(){
 const parts:T.BufferGeometry[]=[];
 function paint(shape:T.BufferGeometry,hex:string){
  shape.deleteAttribute('uv');
  const g=shape.index?shape.toNonIndexed():shape;if(g!==shape)shape.dispose();
  const rgb=new Float32Array(g.attributes.position.count*3),color=new T.Color(hex);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
 const beam=(from:Vector,to:Vector,r:number,color:string)=>{
  const a=new T.Vector3(...from),b=new T.Vector3(...to),delta=b.clone().sub(a);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
  paint(new T.CylinderGeometry(r,r,delta.length(),8).applyQuaternion(q).translate(...a.lerp(b,.5).toArray()),color);
 };
 const finish=()=>{
  const g=mergeGeometries(parts)??undefined;parts.forEach(p=>p.dispose());
  g?.computeBoundingBox();g?.computeBoundingSphere();return g;
 };
 return {paint,box,beam,finish};
}

/** Original trail buggy in metre units, front -Z; two open, visible seats. */
export function createRoadBuggyBodyGeometry(){
 const {paint,box,beam,finish}=partsBuilder();
 const {length,height}=EARTH_BUGGY_DIMENSIONS,seat=EARTH_BUGGY_DRIVER_SEAT;
 const roof=height-.037;
 box(0,.425,0,1.17,.21,2.78,dark);
 box(0,.541,-.235,1.208,.062,.98,dark); // enclosed cockpit floor and footwell
 box(0,.515,-.78,1.19,.17,1.18,teal);
 box(0,.664,-1.14,1.09,.218,.60,gold);
 box(0,.834,-.858,1.168,.105,.33,gold);
 box(0,.63,1.064,1.19,.27,.655,gold);
 box(0,.78,.966,1.08,.084,.446,dark);
 box(0,.43,-length/2+.049,1.15,.14,.098,dark);
 box(0,.48,length/2-.042,1.15,.14,.084,dark);
 box(0,.684,-1.48,.44,.174,.044,belt);
 for(let i=0;i<4;i++)box(0,.625+i*.033,-1.51,.40,.012,.02,steel);
 box(0,.92,-.542,1.24,.12,.19,dark);
 box(0,.923,-.427,.22,.052,.049,steel);
 for(const side of [-1,1]){
  const x=side*.651,sx=side*seat.x;
  box(side*.554,.59,-.06,.18,.14,1.34,teal);
  // Front and rear mud guards sit over, rather than through, the wheels.
  for(const z of EARTH_BUGGY_AXLES){
   box(side*.646,.784,z,.28,.108,.72,gold);
   beam([side*.315,.44,z],[side*.617,.343,z],.025,steel);
   beam([side*.425,.751,z],[side*.643,.428,z],.057,dark);
   beam([side*.459,.685,z],[side*.626,.468,z],.066,steel);
  }
  // Cage and sloping braces leave a large open side window.
  beam([x,.658,-.782],[x*.90,1.613,-.39],.037,tube);
  beam([x,.651,.604],[x*.90,roof,.466],.037,tube);
  beam([x*.90,1.613,-.39],[x*.90,roof,.466],.037,tube);
  beam([x,.642,.991],[x*.90,roof,.466],.028,teal);
  beam([x,.666,-.66],[x,.666,.587],.03,teal);
  beam([x,.69,-.61],[x,.89,.004],.025,tube);
  beam([x,.89,.004],[x,.70,.574],.025,tube);
  // Seat foam and shoulder bolsters remain visible through the open sides.
  box(sx,.645,.157,.464,.138,.497,belt);
  box(sx,.722,.136,.367,.038,.411,teal);
  box(sx,.927,.438,.443,.487,.116,dark);
  box(sx,1.194,.447,.252,.135,.112,belt);
  box(sx-.161,.892,.385,.075,.345,.062,teal);
  box(sx+.161,.892,.385,.075,.345,.062,teal);
  box(side*.454,EARTH_BUGGY_LAMP.height,-EARTH_BUGGY_LAMP.front,.252,.100,.052,'#fff2c0');
  box(side*.439,.688,1.409,.214,.064,.05,'#ef6b51');
 }
 beam([-.586,roof,.466],[.586,roof,.466],.037,tube);
 beam([-.586,1.613,-.39],[.586,1.613,-.39],.037,tube);
 beam([-.586,roof,.466],[.586,1.613,-.39],.025,tube);
 beam([seat.x,.873,-.53],[seat.x,1.044,-.37],.026,steel);
 paint(new T.TorusGeometry(.142,.022,7,16).rotateX(-.46).translate(seat.x,1.043,-.366),belt);
 beam([seat.x-.131,1.043,-.366],[seat.x+.131,1.043,-.366],.013,steel);
 return finish();
}

export function createRoadBuggyWheelGeometry(){
 const {paint,box,finish}=partsBuilder();
 // Narrower shoulders, raised alternating lugs and contrasting hubs read from above.
 const r=tyre-.027;
 const profile=[[.211,-.106],[.279,-wheelHalf],[.313,-wheelHalf],[r,-.083],[r,.083],[.313,wheelHalf],[.279,wheelHalf],[.211,.106],[.211,-.106]];
 paint(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),20).rotateZ(-Math.PI/2),rubber);
 for(let i=0;i<16;i++){
  const k=i*Math.PI/8;
  for(const sign of [-1,1])
   paint(new T.BoxGeometry(.091,.025,.053).rotateY(sign*.28).translate(sign*.05,tyre-.0125,0).rotateX(k+sign*.07),i%2?'#303533':'#3b403b');
 }
 for(const x of [-.096,.096]){
  paint(new T.CylinderGeometry(.231,.231,.025,16).rotateZ(Math.PI/2).translate(x,0,0),steel);
  paint(new T.CylinderGeometry(.184,.184,.04,12).rotateZ(Math.PI/2).translate(x,0,0),dark);
  for(let i=0;i<6;i++){
   const k=i*Math.PI/3;
   paint(new T.BoxGeometry(.012,.132,.037).translate(x*1.15,.106,0).rotateX(k),'#9da8a1');
  }
 }
 box(0,0,0,.236,.124,.124,teal);
 return finish();
}

export function roadBuggyWheelPositions():Vector[]{
 return EARTH_BUGGY_AXLES.flatMap(z=>[-wheelCentre,wheelCentre].map(x=>[x,tyre,z] as const));
}

/** Metric static QA / preview, with the same parts as the live wheels. */
export function createRoadBuggyGeometry(){
 const body=createRoadBuggyBodyGeometry(),wheel=createRoadBuggyWheelGeometry();
 if(!body||!wheel){body?.dispose();wheel?.dispose();return undefined;}
 const sources=[body,...roadBuggyWheelPositions().map(pos=>wheel.clone().translate(...pos))];
 const geometry=mergeGeometries(sources)??undefined;
 sources.forEach(g=>g.dispose());wheel.dispose();
 geometry?.computeBoundingBox();geometry?.computeBoundingSphere();return geometry;
}
