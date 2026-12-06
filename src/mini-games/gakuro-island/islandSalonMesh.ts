import {BoxGeometry,Group,Mesh,MeshLambertMaterial,TorusGeometry} from 'three';
import {HAIR_TONES,type HairLook} from './islandSalonData';

export function createSalonMesh(){
 const root=new Group(),clip=new Group(),bow=new Group(),band=new Group();
 root.add(clip,bow,band);
 const cube=new BoxGeometry(1,1,1),ring=new TorusGeometry(.235,.026,5,14,Math.PI).rotateX(Math.PI/2);
 const primary=new MeshLambertMaterial({color:'#f17a9b'}),tip=new MeshLambertMaterial({color:'#fff2a9'});
 const add=(parent:Group,m:MeshLambertMaterial,x:number,y:number,z:number,w:number,h:number,d:number,r=0)=>{
  const mesh=new Mesh(cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=r;parent.add(mesh);
 };
 // All shapes sit above or in front of the original head, not inside its texture.
 add(clip,primary,.17,1.082,.236,.191,.037,.054,-.22);
 add(clip,tip,.211,1.095,.267,.070,.070,.041,Math.PI/4);
 add(clip,tip,.211,1.095,.270,.098,.026,.036);
 add(clip,tip,.211,1.095,.270,.026,.098,.036);
 add(bow,primary,.131,1.140,.202,.127,.085,.078,-.36);
 add(bow,primary,.289,1.140,.202,.127,.085,.078,.36);
 add(bow,tip,.208,1.140,.245,.062,.081,.053);
 add(bow,primary,.181,1.072,.216,.055,.103,.044,-.29);
 add(bow,primary,.240,1.072,.216,.055,.103,.044,.29);
 const headband=new Mesh(ring,primary);headband.position.set(0,1.091,.009);headband.rotation.x=-.10;headband.scale.set(1.04,1,1.09);band.add(headband);
 add(band,tip,-.135,1.099,.204,.101,.041,.039,.21);
 const show=(look?:HairLook)=>{
  root.visible=!!look;
  clip.visible=look?.shape==='clip';bow.visible=look?.shape==='bow';band.visible=look?.shape==='band';
  if(look){const {hue,tip:c}=HAIR_TONES[look.tone];primary.color.set(hue);tip.color.set(c);}
 };
 show();
 return {root,show,dispose(){cube.dispose();ring.dispose();primary.dispose();tip.dispose();}};
}
