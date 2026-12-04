import * as T from 'three';
import {createIslandLodgeWorldVisual} from '../../src/mini-games/gakuro-island/islandLodgeWorldVisual';

const site={origin:{x:11,z:8},facing:'south'} as const,next={origin:{x:14,z:10},facing:'south'} as const;
const normal={visible:true,quality:'normal'} as const;
const low={visible:true,quality:'low'} as const;
const hidden={visible:false,quality:'normal'} as const;
const fixtures={site,next,normal,low,hidden};
const scene=new T.Scene();
scene.background=new T.Color('#eaf2eb');
scene.add(new T.HemisphereLight(0xfff2dd,0x9bb0a3,2.1));
const sun=new T.DirectionalLight(0xffeacb,2.48);sun.position.set(9,5,12);scene.add(sun);
const fill=new T.DirectionalLight(0xc5dafe,.9);fill.position.set(15,3,4);scene.add(fill);
const canvas=document.createElement('canvas');document.body.append(canvas);
const context=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true});
if(!context)throw Error('Fixture WebGL2 unavailable');
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.91;
const view=()=>{
 const camera=new T.OrthographicCamera(-1.82,1.82,1.34,-1.34,.01,30);
 camera.position.set(12.85,2.18,14.5);camera.lookAt(12,.68,8.5);
 renderer.setSize(530,390);renderer.render(scene,camera);
 const pixels=new Uint8Array(530*390*4);
 context.readPixels(0,0,530,390,context.RGBA,context.UNSIGNED_BYTE,pixels);
 let ink=0,hash=0;
 for(let i=0;i<pixels.length;i+=4){
  if(Math.abs(pixels[i]-pixels[0])+Math.abs(pixels[i+1]-pixels[1])+Math.abs(pixels[i+2]-pixels[2])>14){
   ink++;hash=(Math.imul(31,hash)+pixels[i]+(pixels[i+1]<<8)+(pixels[i+2]<<16))|0;
  }
 }
 return {ink,hash,triangles:renderer.info.render.triangles,webgl2:context instanceof WebGL2RenderingContext,url:location.pathname};
};
const make=(props?:'sign'|'sign-and-planter')=>{
 const visual=createIslandLodgeWorldVisual({props,onChange:view});scene.add(visual.root);return visual;
};
function deferred(){
 const waiting:Array<{url:string;signal:AbortSignal;resolve:(o:T.Object3D)=>void}>=[];
 const visual=createIslandLodgeWorldVisual({loadModel:(url,signal)=>new Promise(resolve=>waiting.push({url,signal,resolve}))});
 scene.add(visual.root);
 return {waiting,visual};
}
function mock() {
 const m=new T.Group(),mat=new T.MeshStandardMaterial(),geo=new T.BoxGeometry(2,1,1.99);
 let materials=0,geometries=0;
 mat.addEventListener('dispose',()=>{materials++});
 geo.addEventListener('dispose',()=>{geometries++});
 const x=new T.Mesh(geo,mat);x.position.y=.5;m.add(x);
 for(const [name,pz] of [['socket_entrance',.94],['socket_walkway',.994]] as const){
  const mark=new T.Object3D();mark.name=name;mark.position.z=pz;m.add(mark);
 }
 return {model:m,disposed:()=>({materials,geometries})};
}
function inspect(v:ReturnType<typeof createIslandLodgeWorldVisual>){
 const point=v.root.getObjectByName('socket_entrance')?.getWorldPosition(new T.Vector3());
 return {status:v.status(),visible:v.root.visible,coords:v.root.position.toArray(),children:v.root.children.map(c=>[c.name,...c.position.toArray(),c.scale.x]),door:point?.toArray()??null};
}
Object.assign(globalThis,{qa:{make,view,fixtures,deferred,mock,inspect}});
