import * as T from 'three';

type OutcomeRoute = 'bell'|'light';

/** Persistent visual reward. Uses only decorative geometry atop existing landmarks. */
export function addMarshQuestOutcome(scene:T.Scene,route:OutcomeRoute,height:(x:number,z:number)=>number):void {
 const name='fantasia-marsh-quest-outcome';
 if(scene.getObjectByName(name))return;
 const group=new T.Group();
 group.name=name;
 const frame=new T.MeshStandardMaterial({color:route==='bell'?'#a87437':'#265a58',roughness:.72,flatShading:true});
 const light=new T.MeshBasicMaterial({color:route==='bell'?'#ffbd5d':'#74ffe5'});
 function put(geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);return mesh;
 }
 if(route==='bell'){
  // Lanterns are bracketed to the two existing southern tower legs.
  for(const x of [-2,2]){
   const z=-8.55,y=height(x,z)+1.82;
   put(new T.BoxGeometry(.12,.12,.68),frame,x,y+.42,z-.17);
   put(new T.CylinderGeometry(.12,.34,.24,6),frame,x,y+.26,z);
   put(new T.CylinderGeometry(.23,.23,.095,6),frame,x,y-.31,z);
   put(new T.OctahedronGeometry(.25),light,x,y-.02,z).scale.y=1.45;
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4;
    put(new T.BoxGeometry(.033,.5,.033),frame,x+Math.cos(a)*.23,y-.025,z+Math.sin(a)*.23);
   }
  }
 }else{
  // An elevated harbor beacon mounted above the existing outer pier post.
  const x=-35,z=-23,y=height(x,z)+6.35;
  put(new T.CylinderGeometry(.28,.42,.45,6),frame,x,y-.96,z);
  put(new T.OctahedronGeometry(.65),light,x,y,z).scale.y=1.35;
  put(new T.TorusGeometry(.72,.043,7,22),light,x,y,z).rotation.x=Math.PI/2;
  put(new T.TorusGeometry(.91,.032,7,24),light,x,y-.32,z).rotation.x=Math.PI/2;
  put(new T.ConeGeometry(.34,.29,6),frame,x,y+1.02,z);
 }
 scene.add(group);
}
