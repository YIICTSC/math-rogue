import * as T from 'three';
import {COTTAGE_ROOF_COLOR} from './islandCottageExterior';
import type {LocalCottageMarker} from './islandVisitCottageProposal';

/** Each cabin fits well inside one reserved walk tile; no loading, texture, image, or resident geometry. */
export function createIslandCottageModels(scene:T.Scene,host:HTMLElement){
 const layer=new T.Group();layer.name='island-private-cottage-exteriors';scene.add(layer);
 const box=new T.BoxGeometry(1,1,1);
 const shape=new T.Shape();shape.moveTo(-.47,0);shape.lineTo(-.4,0);shape.lineTo(0,.34);shape.lineTo(.4,0);shape.lineTo(.47,0);shape.lineTo(0,.43);shape.closePath();
 const roof=new T.ExtrudeGeometry(shape,{depth:.89,bevelEnabled:false,steps:1});roof.translate(0,0,-.445);
 const mat=(color:string)=>new T.MeshStandardMaterial({color,roughness:.88});
 const wall=mat('#f4ddb0'),wood=mat('#775337'),stone=mat('#a8957c'),window=mat('#a4dfe0');
 const trim=mat('#ffeac5');
 const tiles={cedar:mat(COTTAGE_ROOF_COLOR.cedar),mint:mat(COTTAGE_ROOF_COLOR.mint),navy:mat(COTTAGE_ROOF_COLOR.navy)};
 let key='';
 function block(root:T.Group,m:T.Material,a:number,b:number,c:number,x:number,y:number,z:number){
  const mesh=new T.Mesh(box,m);mesh.scale.set(a,b,c);mesh.position.set(x,y,z);root.add(mesh);return mesh;
 }
 function update(markers:readonly LocalCottageMarker[]|undefined,baseHeight:(x:number,z:number)=>number){
  const next=markers?.map(p=>[p.x,p.z,p.style,baseHeight(p.x,p.z)].join(',')).join(';')??'';
  if(next===key)return;
  key=next;layer.clear();
  for(const p of markers??[]){
   const cabin=new T.Group();cabin.name='private-cottage-'+p.style;
   cabin.position.set(p.x,baseHeight(p.x,p.z),p.z);layer.add(cabin);
   block(cabin,stone,.83,.10,.74,0,.05,0);
   block(cabin,wall,.78,.54,.69,0,.31,0);
   block(cabin,wood,.81,.05,.71,0,.16,0);
   block(cabin,wood,.25,.4,.045,-.12,.29,.357);
   block(cabin,trim,.25,.033,.10,-.12,.10,.386);
   block(cabin,trim,.24,.23,.035,.215,.37,.356);
   block(cabin,window,.19,.17,.04,.215,.37,.364);
   block(cabin,trim,.019,.16,.047,.215,.37,.37);
   block(cabin,stone,.10,.22,.14,.235,.81,-.15);
   block(cabin,stone,.14,.04,.18,.235,.92,-.15);
   const lid=new T.Mesh(roof,tiles[p.style]);lid.position.y=.53;cabin.add(lid);
  }
  if(layer.children.length)host.dataset.islandPrivateCottageMeshes=String(layer.children.length);
  else delete host.dataset.islandPrivateCottageMeshes;
 }
 function dispose(){
  layer.removeFromParent();layer.clear();box.dispose();roof.dispose();
  for(const m of [wall,wood,stone,window,trim,...Object.values(tiles)])m.dispose();
  delete host.dataset.islandPrivateCottageMeshes;
 }
 return {update,dispose};
}
