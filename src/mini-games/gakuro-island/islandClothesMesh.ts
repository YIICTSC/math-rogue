import {BoxGeometry,Group,Mesh,MeshLambertMaterial} from 'three';
import {LOOKS,LOOK_IDS,type Look} from './islandClothesData';

/** Non-destructive accessories sit on the lower torso. The hero, scarf and rig stay intact. */
export function createClothesMesh(){
 const root=new Group(),geo=new BoxGeometry(1,1,1);
 const groups=new Map<Look,Group>(),mats=new Map<string,MeshLambertMaterial>();
 for(const id of LOOK_IDS){
  const {tone,trim}=LOOKS[id],part=new Group();root.add(part);groups.set(id,part);
  const add=(color:string,x:number,y:number,z:number,w:number,h:number,d:number,twist=0)=>{
   let m=mats.get(color);if(!m){m=new MeshLambertMaterial({color});mats.set(color,m);}
   const o=new Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=twist;part.add(o);
  };
  if(id==='satchel'){
   add('#77544b',-.013,.635,.213,.048,.36,.030,-.72);
   add(tone,-.142,.438,.222,.254,.183,.124,-.10);
   add(trim,-.141,.458,.288,.223,.064,.038,-.10);
   add('#fff4c0',-.131,.438,.312,.057,.050,.024);
  }else if(id==='apron'){
   add(trim,0,.553,.193,.407,.064,.064);
   add(tone,0,.424,.216,.372,.272,.061);
   add(trim,0,.388,.251,.191,.115,.033);
   add('#849357',0,.386,.272,.022,.051,.016,-.3);
  }else{
   add('#745040',0,.496,.199,.419,.063,.063);
   add(tone,.112,.463,.253,.224,.143,.128,.13);
   add(trim,.122,.502,.323,.149,.033,.023,.13);
  }
 }
 const show=(id:Look|undefined)=>{
  root.visible=!!id;
  for(const [k,p] of groups)p.visible=k===id;
 };
 show(undefined);
 return {root,show,dispose(){geo.dispose();for(const m of mats.values())m.dispose();}};
}
