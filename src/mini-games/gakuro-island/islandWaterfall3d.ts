import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandWaterfallView} from './islandWaterfall';

type OwnGeometry=<G extends T.BufferGeometry>(g:G)=>G;
type OwnMaterial=<M extends T.Material>(m:M)=>M;

/** A compact recirculating stone cascade. Everything stays within the already
 * non-walkable channel tile; no invisible scenery hitboxes or new terrain. */
export function makeIslandWaterfall(view:IslandWaterfallView,waterY:number,low:boolean,own:OwnGeometry,paint:OwnMaterial){
 const group=new T.Group();
 group.position.set(view.x,waterY,view.z);group.rotation.y=Math.atan2(view.dx,view.dz);
 const stone=paint(new T.MeshStandardMaterial({color:'#6c8181',roughness:.93}));
 const dark=paint(new T.MeshStandardMaterial({color:'#53676d',roughness:.93}));
 const moss=paint(new T.MeshStandardMaterial({color:'#7eac79',roughness:.9}));
 const box=(sx:number,sy:number,sz:number,x:number,y:number,z:number,mat:T.Material)=>{
  const geom=own(new RoundedBoxGeometry(sx,sy,sz,low?1:2,Math.min(.072,sx/4,sy/4,sz/4)));
  const mesh=new T.Mesh(geom,mat);mesh.position.set(x,y,z);group.add(mesh);
 };
 box(.82,.56,.34,0,.25,-.29,stone);
 box(.74,.16,.20,0,.53,-.18,dark);
 box(.22,.13,.20,-.26,.56,-.24,moss);
 box(.19,.13,.19,.28,.50,-.25,moss);
 box(.69,.16,.20,0,.064,.13,dark);
 const sheet=own(new T.BufferGeometry());
 sheet.setAttribute('position',new T.Float32BufferAttribute([-.25,.61,-.22,.25,.61,-.22,-.29,.015,.19,.29,.015,.19],3));
 sheet.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));sheet.setIndex([0,2,1,1,2,3]);
 const water=paint(new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock:{value:0},low:{value:low?1:0}},
  vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`
   varying vec2 v; uniform float clock; uniform float low;
   void main(){
    float stripes=.5+.5*sin(v.x*38.+sin(v.y*16.+clock*3.)*.65);
    float crest=pow(max(0.,sin(v.y*(23.-8.*low)+clock*7.+v.x*11.)),11.);
    float splash=pow(1.-v.y,9.);
    vec3 col=mix(vec3(.13,.58,.68),vec3(.84,.99,.97),stripes*.23+crest*.24+splash*.43);
    gl_FragColor=vec4(col,.91);
    #include <colorspace_fragment>
   }`}));
 const stream=new T.Mesh(sheet,water);stream.renderOrder=3;group.add(stream);
 const foam=paint(new T.MeshBasicMaterial({color:'#e0fff6',transparent:true,opacity:.74,depthWrite:false}));
 const foamGeometry=own(new T.CircleGeometry(1,low?9:16).rotateX(-Math.PI/2));
 const dots=[];
 for(let i=0;i<(low?3:5);i++){
  const dot=new T.Mesh(foamGeometry,foam);dot.position.set((i%3-1)*.16,.022,-.005+.063*i);
  dot.scale.set(.07,.035,.045);dot.renderOrder=4;group.add(dot);dots.push(dot);
 }
 return {group,update:(clock:number)=>{
  water.uniforms.clock.value=clock;
  for(let i=0;i<dots.length;i++){
   const phase=(.5+.5*Math.sin(clock*4+i*2));
   dots[i].scale.set(.043+phase*.039,1,.026+phase*.024);
  }
 }};
}
