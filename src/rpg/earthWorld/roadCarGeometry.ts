import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EARTH_COUPE_AXLES,EARTH_COUPE_DIMENSIONS,EARTH_COUPE_WHEEL_RADIUS} from './roadVehicleDimensions';

type Point=readonly [number,number,number];
type Quad=readonly [Point,Point,Point,Point];
const paint='#ebeeef',highlight='#f6f7f8',edge='#c6cdd2',recess='#1d2833',glass='#263e50',glassTop='#5a7384';
const trim='#101a22',lens='#ddeefe',led='#f8fbff',rear='#a72538',tail='#df5157',alloy='#bdc9d1';
const {length,width,height}=EARTH_COUPE_DIMENSIONS;
const axleX=.749,tyreR=EARTH_COUPE_WHEEL_RADIUS;

function geometryBuilder(){
 const parts:T.BufferGeometry[]=[];
 function colour(original:T.BufferGeometry,hex:string){
  original.deleteAttribute('uv');
  const g=original.index?original.toNonIndexed():original;
  if(g!==original)original.dispose();
  const c=new T.Color(hex),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 }
 function face(points:Quad,n:Point,hex:string){
  const [a,b,c,d]=points,normal=new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...c).sub(new T.Vector3(...a)));
  if(normal.lengthSq()<1e-12)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute((normal.dot(new T.Vector3(...n))>=0?[a,b,c,a,c,d]:[a,c,b,a,d,c]).flat(),3));
  g.computeVertexNormals();colour(g,hex);
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,hex:string)=>colour(new T.BoxGeometry(w,h,d).translate(x,y,z),hex);
 function finish(){
  const out=mergeGeometries(parts)??undefined;
  parts.forEach(p=>p.dispose());out?.computeBoundingBox();out?.computeBoundingSphere();return out;
 }
 return {colour,face,box,finish};
}

const between=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

/** Original unbranded white sport coupé. Roof, shoulders, wheelbase and
 * ground clearance are distinct metric geometry, not a scaled toy mesh. */
export function createRoadCarBodyGeometry(){
 const {face,box,finish}=geometryBuilder();
 // Cross-sections run from the nose (-Z) to the hatch (+Z). The arches
 // follow the circular tires, leaving open space rather than drawing tires
 // over a solid side wall. The narrow central underbody stays at .16 m.
 const rings=[
  [-length/2,.50,.52,.55],[-1.99,.69,.56,.62],[-1.78,.795,.63,.72],[-1.58,.84,.68,.79],
  [-1.17,width/2,.76,.84],[-.82,.833,.79,.875],[-.50,.807,.80,.886],
  [.18,.795,.805,.883],[.78,.824,.811,.901],[1.22,width/2,.82,.92],
  [1.58,.839,.807,.891],[1.86,.767,.768,.85],[2.00,.688,.72,.79],[length/2,.585,.65,.72]
 ];
 for(const axle of EARTH_COUPE_AXLES)for(const offset of [-.346,-.31,-.24,-.12,0,.12,.24,.31,.346]){
  const z=axle+offset;
  const i=rings.findIndex(p=>p[0]>=z);
  if(i<=0||Math.abs(rings[i][0]-z)<1e-5)continue;
  const a=rings[i-1],b=rings[i],t=(z-a[0])/(b[0]-a[0]);
  rings.splice(i,0,[z,...a.slice(1).map((v,k)=>v+(b[k+1]-v)*t)]);
 }
 const sections=rings.map(([z,b,s,t])=>{
  const distance=Math.min(...EARTH_COUPE_AXLES.map(x=>Math.abs(x-z)));
  const arch=distance<.345?tyreR+Math.sqrt(.345**2-distance**2):.205;
  const outer=Math.min(s-.045,Math.max(.205,arch));
  return [[-b*.66,.16,z],[-b*.935,outer,z],[-b,s,z],[-b*.77,t,z],[b*.77,t,z],[b,s,z],[b*.935,outer,z],[b*.66,.16,z]] as Point[];
 });
 const normals:Point[]=[[-1,-1,0],[-1,0,0],[-1,1,0],[0,1,0],[1,1,0],[1,0,0],[1,-1,0],[0,-1,0]];
 const colour=[trim,paint,highlight,paint,highlight,paint,trim,recess];
 for(let i=1;i<sections.length;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8;face([sections[i-1][j],sections[i-1][k],sections[i][k],sections[i][j]],normals[j],colour[j]);
 }
 for(const [q,n] of [[sections[0],[0,0,-1]],[sections.at(-1)!,[0,0,1]]] as const)
  for(let j=1;j<7;j+=2)face([q[0],q[j],q[j+1],q[j+2]],n,edge);

 // Raked front windscreen, a short curved roof, sloping glazed rear hatch.
 const cabinBase:Quad=[[-.626,.853,-.81],[.626,.853,-.81],[.613,.875,1.65],[-.613,.875,1.65]];
 const cabinRoof:Quad=[[-.528,1.349,-.08],[.528,1.349,-.08],[.476,1.305,.93],[-.476,1.305,.93]];
 const crown:Quad=[[-.399,height,.05],[.399,height,.05],[.378,1.352,.803],[-.378,1.352,.803]];
 for(let i=0;i<4;i++){
  const j=(i+1)%4,n=([[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]] as const)[i];
  const panel:Quad=[cabinBase[i],cabinBase[j],cabinRoof[j],cabinRoof[i]];
  face(panel,n,paint);
  const p=(u:number,v:number,offset=.006):Point=>{
   const a=between(between(panel[0],panel[1],u),between(panel[3],panel[2],u),v);
   return [a[0]+n[0]*offset,a[1],a[2]+n[2]*offset];
  };
  const window=(a:number,b:number,low:number,high:number,c:string,d=.006)=>face([p(a,low,d),p(b,low,d),p(b,high,d),p(a,high,d)],n,c);
  if(i%2){
   const left=i===1?.06:.28,right=i===1?.72:.94;
   const rearLeft=i===1?.756:.07,rearRight=i===1?.935:.243;
   window(left,right,.12,.91,glass);
   window(rearLeft,rearRight,.14,.9,recess);
   window(left+.012,right-.012,.78,.889,glassTop,.009);
  }else{
   window(.061,.939,.08,.94,glass);
   window(.085,.915,.78,.917,glassTop,.009);
  }
  face([cabinRoof[i],cabinRoof[j],crown[j],crown[i]],[n[0],1,n[2]],highlight);
 }
 face(crown,[0,1,0],highlight);

 // Dark wedge-shaped front opening and thin bright outer headlamps.
 face([[-.46,.285,-2.0408],[.46,.285,-2.0408],[.50,.485,-2.0408],[-.50,.485,-2.0408]],[0,0,-1],trim);
 for(const y of [.32,.37,.42])box(0,y,-2.0409,.89,.006,.0004,'#364651');
 box(0,.205,-2.025,.91,.053,.021,recess);
 box(0,.588,-2.034,.30,.078,.011,'#f1f0e9');
 box(0,.392,2.031,.32,.104,.014,'#e3e5e6');
 box(0,.2,2.016,.81,.084,.029,trim);
 for(const sign of [-1,1]){
  const l0:Point=[sign*.408,.565,-2.034],l1:Point=[sign*.688,.60,-1.995],l2:Point=[sign*.79,.714,-1.70],l3:Point=[sign*.506,.666,-1.84];
  face([l0,l1,l2,l3],[sign*.25,.6,-1],recess);
  const inset=([x,y,z]:Point):Point=>[x*.981+sign*.007,y+.009,z-.004];
  face([inset(l0),inset(l1),inset(l2),inset(l3)],[sign*.25,.6,-1],lens);
  face([[sign*.485,.60,-2.001],[sign*.667,.626,-1.98],[sign*.744,.678,-1.785],[sign*.671,.66,-1.875]],[sign*.3,.6,-1],led);
  // Rear light shoulders follow the hatch and still read distinctly in orbit.
  face([[sign*.36,.622,2.035],[sign*.58,.631,2.035],[sign*.74,.758,1.865],[sign*.444,.741,1.91]],[sign*.22,.1,1],rear);
  face([[sign*.39,.662,2.036],[sign*.588,.667,2.036],[sign*.71,.733,1.906],[sign*.508,.716,1.942]],[sign*.22,.1,1],tail);
  box(sign*.711,.911,-.47,.14,.06,.131,trim);
  box(sign*.787,.949,-.46,.161,.099,.21,paint);
  box(sign*.78,.958,-.351,.106,.06,.009,glassTop);
  box(sign*.779,.755,.667,.024,.026,.129,'#9da7b0');
  box(sign*.709,.207,-.01,.18,.071,1.67,edge);
 }
 return finish();
}

/** A round, local-axis wheel. The same one is reused for all four corners. */
export function createRoadCarWheelGeometry(){
 const {colour,finish}=geometryBuilder();
 const profile=[[.191,-.086],[.253,-.093],[.286,-.079],[tyreR,-.044],[tyreR,.044],[.286,.079],[.253,.093],[.191,.086],[.191,-.086]];
 colour(new T.LatheGeometry(profile.map(([r,w])=>new T.Vector2(r,w)),16).rotateZ(-Math.PI/2),'#192028');
 const cylinder=(r:number,d:number,x:number,c:string,sides=16)=>colour(new T.CylinderGeometry(r,r,d,sides).rotateZ(Math.PI/2).translate(x,0,0),c);
 cylinder(.218,.166,0,'#4a5964');cylinder(.197,.174,.002,recess);cylinder(.063,.185,.003,'#627480');
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5;
  colour(new T.BoxGeometry(.19,.149,.033).translate(0,.133,0).rotateX(angle),alloy);
 }
 cylinder(.039,.194,0,'#aec0c9',12);
 return finish();
}

export function roadCarWheelPositions():Point[]{
 return EARTH_COUPE_AXLES.flatMap(z=>[-axleX,axleX].map(x=>[x,tyreR,z] as const));
}

/** Static visual QA can still inspect a single vertex-colour mesh. */
export function createRoadCarGeometry(){
 const body=createRoadCarBodyGeometry(),wheel=createRoadCarWheelGeometry();
 if(!body||!wheel){body?.dispose();wheel?.dispose();return undefined;}
 const parts=[body,...roadCarWheelPositions().map(p=>wheel.clone().translate(...p))];
 const out=mergeGeometries(parts)??undefined;
 parts.forEach(p=>p.dispose());wheel.dispose();
 out?.computeBoundingBox();out?.computeBoundingSphere();return out;
}
