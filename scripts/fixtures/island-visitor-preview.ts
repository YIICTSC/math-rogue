import * as T from 'three';
import {createIslandVisitorView} from '../../src/mini-games/gakuro-island/islandVisitorVisual3d';
import {drawIslandVisitor2d,islandVisitorIds,type IslandVisitorVisualPose} from '../../src/mini-games/gakuro-island/islandVisitorVisual';
const host=document.querySelector<HTMLElement>('#view')!;
const mode=new URL(location.href).searchParams.get('mode')??'normal';
const width=mode==='low'||mode==='2d'?360:720,height=mode==='low'||mode==='2d'?240:440;
let poses:readonly IslandVisitorVisualPose[]=islandVisitorIds.map((id,i)=>({id,position:{x:1+i*1.7,z:2},heading:i===0?.15:i===1?.3:-.28,moving:false}));
let render:(delta?:number)=>void;
let close:()=>void;
if(mode==='2d'){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;host.append(canvas);
 const ctx=canvas.getContext('2d')!,unit=56,top=12,left=16;
 render=()=>{
  ctx.fillStyle='#b6d6ab';ctx.fillRect(0,0,width,height);
  for(let z=0;z<4;z++)for(let x=0;x<6;x++){
   ctx.fillStyle=z===2?'#e2c58b':((x+z)%2?'#c2ddab':'#b4d19c');ctx.fillRect(left+x*unit,top+z*unit,unit-1,unit-1);
  }
  for(const p of poses)drawIslandVisitor2d(ctx,p,left,top,unit);
  host.dataset.actors=String(poses.length);
 };
 close=()=>canvas.remove();
}else{
 const renderer=new T.WebGLRenderer({antialias:mode==='normal'});renderer.setSize(width,height);host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.2,3.2,2.1,-2.1,.1,40);
 scene.background=new T.Color('#a4d2d0');
 camera.position.set(4.7,4.8,9);camera.lookAt(2.7,.42,2.2);
 scene.add(new T.HemisphereLight('#fff2d4','#d4d9bc',2.2));
 const key=new T.DirectionalLight('#fff0ce',1.7);key.position.set(-4,5,5);scene.add(key);
 const tile=new T.BoxGeometry(1,.10,1),colors=['#99c18c','#a4c990','#e3c492'].map(color=>new T.MeshLambertMaterial({color}));
 for(let z=0;z<5;z++)for(let x=0;x<6;x++){
  const p=new T.Mesh(tile,colors[z===2?2:(x+z)%2]);p.position.set(x,-.05,z);scene.add(p);
 }
 const view=createIslandVisitorView(scene,{lowQuality:mode==='low',groundY:(x,z)=>x>=0&&x<6&&z>=0&&z<5?0:undefined});
 const owned=new Set<T.BufferGeometry|T.Material>();
 let disposed=0;
 render=(delta=0)=>{
  view.update(poses,delta);renderer.render(scene,camera);
  const layer=scene.getObjectByName('island-visitors');
  host.dataset.actors=String(layer?.children.length??0);
  host.dataset.triangles=String(renderer.info.render.triangles);
  host.dataset.calls=String(renderer.info.render.calls);
  host.dataset.heading=String(layer?.getObjectByName('island-visitor-haru')?.rotation.y??'');
  host.dataset.haruX=String(layer?.getObjectByName('island-visitor-haru')?.position.x??'');
  const haru=layer?.getObjectByName('island-visitor-haru');
  host.dataset.stride=String(haru?.children[0]?.children[0]?.rotation.x??'');
  layer?.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const r of [o.geometry,o.material as T.Material])if(!owned.has(r)){
    owned.add(r);r.addEventListener('dispose',()=>{disposed++;});
   }
  });
  host.dataset.resources=String(owned.size);
 };
 close=()=>{
  view.dispose();view.dispose();view.update(poses,.05);
  host.dataset.actors=String(scene.getObjectByName('island-visitors')?.children.length??0);
  host.dataset.disposed=String(disposed);
  tile.dispose();colors.forEach(c=>c.dispose());renderer.dispose();renderer.domElement.remove();
 };
}
render();
document.querySelector('#turn')?.addEventListener('click',()=>{
 poses=poses.map(p=>p.id==='haru'?{...p,position:{x:1.65,z:2},heading:Math.PI/2,moving:true}:p);render(.065);
});
document.querySelector('#hide')?.addEventListener('click',()=>{poses=[];render();});
document.querySelector('#show')?.addEventListener('click',()=>{
 poses=[
  {id:'haru',position:{x:1,z:2},heading:0},{id:'haru',position:{x:3,z:2},heading:0},
  {id:'minamo',position:{x:12,z:2},heading:0},{id:'komore',position:{x:2,z:2},heading:NaN},
 ];
 if(mode==='2d')poses=poses.slice(0,1);
 render();
});
document.querySelector('#close')?.addEventListener('click',close,{once:true});
