import * as T from 'three';
import {MARSH_CAVERN_GATE,saltMarshHeight} from './fantasiaRegions';

/** Open tidal arch on the bend of the causeway. No solid plane across the trail. */
export function addTideCavernEntrance(scene:T.Scene){
 const arch=new T.Group();
 arch.name='tide-cavern-entrance';
 const {x,z}=MARSH_CAVERN_GATE;
 arch.position.set(x,saltMarshHeight(x,z),z);
 // Bisect the two approaches so the pearl reads equally well from both sides.
 arch.rotation.y=-1.065;
 scene.add(arch);
 const stone=new T.DodecahedronGeometry(1);
 const light=new T.OctahedronGeometry(1);
 const count=19, runes=17;
 const blocks=new T.InstancedMesh(stone,new T.MeshStandardMaterial({flatShading:true,roughness:.89}),count);
 const gems=new T.InstancedMesh(light,new T.MeshBasicMaterial({toneMapped:false}),runes+1);
 const pose=new T.Object3D();
 function place(batch:T.InstancedMesh,index:number,x:number,y:number,w:number,h:number,d:number,spin:number,color:string){
  pose.position.set(x,y,0);pose.scale.set(w,h,d);pose.rotation.set(0,.09*Math.sin(index*4),spin);
  pose.updateMatrix();batch.setMatrixAt(index,pose.matrix);batch.setColorAt(index,new T.Color(color));
 }
 for(let i=0;i<count;i++){
  const a=Math.PI*i/(count-1);
  const r=3.6+.09*Math.cos(6*a);
  place(blocks,i,r*Math.cos(a),.43+4.9*Math.sin(a),.74+.11*Math.cos(i*4),.77,.83,a,
   ['#254551','#477277','#527d77','#315464'][i%4]);
 }
 for(let i=0;i<runes;i++){
  const a=Math.PI*i/(runes-1);
  place(gems,i,2.95*Math.cos(a),.54+4.19*Math.sin(a),.125,i%4===0?.36:.2,.16,a-Math.PI/2,
   i%4===0?'#ffc96b':'#7bfff3');
 }
 place(gems,runes,0,4.08,.28,.46,.28,0,'#fff4b8');
 arch.add(blocks,gems);
 const glow=new T.MeshBasicMaterial({color:0x81fff2,toneMapped:false});
 const iris=new T.Mesh(new T.TorusGeometry(.54,.039,6,28),glow);
 iris.position.y=4.08;arch.add(iris);
 // The ring sits above the planks, below the traveler's feet visually.
 const seal=new T.Mesh(new T.RingGeometry(1.48,1.54,48),glow);
 seal.rotation.x=-Math.PI/2;seal.position.y=.066;arch.add(seal);
}
