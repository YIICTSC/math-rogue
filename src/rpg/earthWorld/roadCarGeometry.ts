import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type Point=readonly [number,number,number];
type Quad=readonly [Point,Point,Point,Point];
const palette={
 paint:'#bc382b',shoulder:'#df543e',edge:'#a92224',roof:'#ce4532',
 graphite:'#202934',rubber:'#20252c',charcoal:'#161d26',intake:'#111821',
 glass:'#28506a',sideGlass:'#304d61',reflection:'#4f7790',alloy:'#b0bbc5',satin:'#5e6b78',hub:'#3f4854',
 white:'#fbeac3',red:'#f64942',deepRed:'#882832',stripe:'#e7d6af',
};

/** Original micro rally crossover. Front −Z; ground Y=0. Deterministic geometry,
 * no textures/requests, one opaque vertex-colored mesh even on low graphics. */
export function createRoadCarGeometry():T.BufferGeometry|undefined{
 const parts:T.BufferGeometry[]=[];
 const colorize=(geometry:T.BufferGeometry,hex:string)=>{
  geometry.deleteAttribute('uv');
  const g=geometry.index?geometry.toNonIndexed():geometry;
  if(g!==geometry)geometry.dispose();
  const color=new T.Color(hex),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  parts.push(g);
 };
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{
  colorize(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
 };
 const face=(q:Quad,n:Point,color:string)=>{
  const [a,b,c,d]=q;
  const first=new T.Vector3(...b).sub(new T.Vector3(...a));
  const second=new T.Vector3(...c).sub(new T.Vector3(...a));
  const outward=first.cross(second).dot(new T.Vector3(...n))>=0;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute((outward?[a,b,c,a,c,d]:[a,c,b,a,d,c]).flat(),3));
  g.computeVertexNormals();
  colorize(g,color);
 };

 // Cross sections establish a narrow bumper, raised fender shoulders, raked
 // nose and short rear overhang instead of a single rectangular prism.
 const section=(z:number,b:number,low:number,shoulder:number,top:number):Point[]=>[
  [-b*.83,low,z],[-b,low+.065,z],[-b,shoulder,z],[-b*.77,top,z],
  [b*.77,top,z],[b,shoulder,z],[b,low+.065,z],[b*.83,low,z],
 ];
 const shell=[
  section(-.483,.29,.145,.252,.28),
  section(-.439,.355,.121,.305,.329),
  section(-.296,.382,.123,.335,.389),
  section(-.168,.356,.124,.337,.406),
  section(.14,.352,.123,.337,.404),
  section(.294,.383,.125,.338,.391),
  section(.439,.352,.126,.317,.356),
  section(.482,.307,.148,.28,.323),
 ];
 const normals:Point[]=[[-1,-1,0],[-1,0,0],[-1,1,0],[0,1,0],[1,1,0],[1,0,0],[1,-1,0],[0,-1,0]];
 const shellColors=[palette.graphite,palette.paint,palette.shoulder,palette.paint,palette.shoulder,palette.paint,palette.graphite,palette.graphite];
 for(let i=1;i<shell.length;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8;
  face([shell[i-1][j],shell[i-1][k],shell[i][k],shell[i][j]],normals[j],shellColors[j]);
 }
 for(const [ring,normal] of [[shell[0],[0,0,-1]],[shell[shell.length-1],[0,0,1]]] as const){
  for(let j=1;j<7;j+=2)face([ring[0],ring[j],ring[j+1],ring[j+2]],normal,palette.edge);
 }

 // A sculpted bonnet follows the section tops, so the rally stripes sit on
 // the paint rather than intersecting a straight plane above the curved hood.
 const hood=[[-.435,.334,.167],[-.296,.395,.181],[-.168,.411,.187]] as const;
 for(let i=1;i<hood.length;i++){
  const [z0,y0,w0]=hood[i-1],[z1,y1,w1]=hood[i];
  face([[-w0,y0,z0],[w0,y0,z0],[w1,y1,z1],[-w1,y1,z1]],[0,1,0],palette.shoulder);
  for(const x of [-.052,.052]){
   const lift=.00125;
   face([[x-.014,y0+lift,z0],[x+.014,y0+lift,z0],[x+.014,y1+lift,z1],[x-.014,y1+lift,z1]],[0,1,0],palette.stripe);
  }
 }
 box(0,.408,-.227,.134,.014,.06,palette.charcoal);
 box(0,.415,-.224,.112,.004,.022,palette.intake);

 const base:Quad=[[-.289,.374,-.196],[.289,.374,-.196],[.286,.361,.371],[-.286,.361,.371]];
 const top:Quad=[[-.219,.61,-.061],[.219,.61,-.061],[.225,.595,.235],[-.225,.595,.235]];
 const crown:Quad=[[-.186,.636,-.043],[.186,.636,-.043],[.19,.624,.222],[-.19,.624,.222]];
 const pane=(a:Point,b:Point,u:number):Point=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  const n:Point=([[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]] as const)[i];
  const q:Quad=[base[i],base[j],top[j],top[i]];
  face(q,n,palette.paint);
  const p=(u:number,v:number,offset=.0025):Point=>{
   const edge=pane(pane(q[0],q[1],u),pane(q[3],q[2],u),v);
   return [edge[0]+n[0]*offset,edge[1],edge[2]+n[2]*offset];
  };
  const glazing=(left:number,right:number,low:number,high:number,color:string,off?:number)=>
   face([p(left,low,off),p(right,low,off),p(right,high,off),p(left,high,off)],n,color);
  if(i%2){
   glazing(.09,.49,.166,.906,palette.sideGlass);
   glazing(.535,.902,.166,.906,palette.sideGlass);
   glazing(.1,.482,.83,.899,palette.reflection,.004);
   glazing(.545,.895,.83,.899,palette.reflection,.004);
  }else{
   glazing(.067,.933,.13,.91,palette.glass);
   glazing(.091,.909,.81,.902,palette.reflection,.004);
  }
  face([top[i],top[j],crown[j],crown[i]],[n[0],1,n[2]],palette.shoulder);
 }
 face(crown,[0,1,0],palette.roof);
 // Supple roof and twin rally stripes.
 for(const side of [-1,1]){
  const x=side*.052;
  face([[x-.014,.637,-.04],[x+.014,.637,-.04],[x+.014,.625,.209],[x-.014,.625,.209]],[0,1,0],palette.stripe);
 }

 // Black openings, divided grilles and lit lenses differentiate nose and tail.
 box(0,.226,-.486,.348,.071,.012,palette.graphite);
 box(0,.234,-.493,.298,.046,.009,palette.intake);
 for(const y of [.221,.234,.245])box(0,y,-.499,.297,.005,.003,palette.satin);
 box(0,.156,-.475,.43,.037,.034,palette.alloy);
 box(0,.185,.471,.447,.05,.039,palette.graphite);
 box(0,.167,.482,.334,.026,.018,palette.alloy);
 box(0,.249,.486,.117,.037,.008,palette.charcoal);
 box(0,.249,.491,.079,.020,.005,palette.alloy);
 box(0,.397,.387,.40,.023,.083,palette.graphite);
 for(const x of [-.147,.147])box(x,.378,.38,.039,.025,.029,palette.charcoal);
 for(const side of [-1,1]){
  const light=(a:number,b:number,y:number,z:number,n:-1|1,h:number,color:string)=>{
   face([[side*a,y,z],[side*b,y+.005,z],[side*(b-.005),y+h+.005,z],[side*a,y+h,z]],[0,0,n],color);
  };
  light(.166,.277,.256,-.484,-1,.025,palette.charcoal);
  light(.173,.27,.26,-.485,-1,.014,palette.white);
  light(.179,.295,.263,.483,1,.04,palette.deepRed);
  light(.186,.289,.279,.485,1,.017,palette.red);
  box(side*.236,.194,-.484,.058,.027,.017,palette.white);
  box(side*.24,.187,.49,.055,.026,.017,palette.deepRed);
  box(side*.188,.139,.487,.063,.029,.018,palette.satin);
  box(side*.363,.202,0,.026,.055,.337,palette.graphite);
  box(side*.363,.312,.087,.02,.016,.065,palette.satin);
  box(side*.301,.421,-.115,.048,.018,.035,palette.graphite);
  box(side*.329,.435,-.119,.052,.034,.065,palette.edge);
  box(side*.34,.434,-.087,.033,.021,.004,palette.satin);
 }

 // Rubber wraps real rounded 16-sided tires; outward-facing hubs use inset
 // openings and five sculpted spokes. Profile points run from inner to outer.
 const tyreProfile=[[.109,-.056],[.137,-.055],[.153,-.028],[.153,.027],[.14,.049],[.117,.056],[.104,.054]];
 for(const side of [-1,1])for(const z of [-.283,.285]){
  const wheelX=side*.413,y=.153;
  const wheel=new T.LatheGeometry(tyreProfile.map(([r,h])=>new T.Vector2(r,h)),16);
  wheel.rotateZ(-side*Math.PI/2).translate(wheelX,y,z);
  colorize(wheel,palette.rubber);
  const disc=(radius:number,width:number,x:number,c:string)=>{
   const g=new T.CylinderGeometry(radius,radius,width,16);
   colorize(g.rotateZ(Math.PI/2).translate(side*x,y,z),c);
  };
  disc(.119,.013,.464,palette.satin);
  disc(.103,.006,.474,palette.alloy);
  disc(.087,.004,.48,palette.hub);
  for(let i=0;i<5;i++){
   const angle=i*Math.PI*2/5;
   const spoke=new T.BoxGeometry(.005,.059,.016).translate(0,.05,0).rotateX(angle).translate(side*.483,y,z);
   colorize(spoke,palette.alloy);
  }
  disc(.031,.012,.486,palette.satin);
  disc(.016,.008,.494,palette.alloy);
 }
 const merged=mergeGeometries(parts)??undefined;
 parts.forEach(p=>p.dispose());
 merged?.computeBoundingBox();
 merged?.computeBoundingSphere();
 return merged;
}
