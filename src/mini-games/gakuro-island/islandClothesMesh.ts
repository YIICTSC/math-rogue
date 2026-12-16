import {BoxGeometry,CanvasTexture,ConeGeometry,DoubleSide,Group,SphereGeometry,TorusGeometry,Mesh,MeshBasicMaterial,MeshLambertMaterial,NearestFilter,PlaneGeometry,SRGBColorSpace} from 'three';
import {LOOKS,type Look} from './islandClothesData';
import {islandcraftLook} from './islandCraftLooks';
import {pathInlayCanvas} from './islandPathInlayCanvas';

/** Non-destructive accessories sit on the lower torso. The hero, scarf and rig stay intact. */
export function createClothesMesh(){
 const root=new Group(),geo=new BoxGeometry(1,1,1);
 let active:{id:Look;part:Group}|undefined;
 const mats=new Map<string,MeshLambertMaterial>();
 const oval=new SphereGeometry(.5,8,6),wedge=new ConeGeometry(.62,1,3),ring=new TorusGeometry(.38,.12,5,12);
 wedge.rotateY(Math.PI/6);
 function getLook(id:Look){
  const {tone,trim}=LOOKS[id],part=new Group();root.add(part);active={id,part};
  const add=(color:string,x:number,y:number,z:number,w:number,h:number,d:number,twist=0,shape='box')=>{
   let m=mats.get(color);if(!m){m=new MeshLambertMaterial({color});mats.set(color,m);}
   const o=new Mesh(shape==='oval'?oval:shape==='ring'?ring:shape==='wedge'?wedge:geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=twist;part.add(o);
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
  }else if(id==='pouch'){
   add('#745040',0,.496,.199,.419,.063,.063);
   add(tone,.112,.463,.253,.224,.143,.128,.13);
   add(trim,.122,.502,.323,.149,.033,.023,.13);
  }else{
   for(const [shape,c,x,y,z,w,h,d,twist] of islandcraftLook(id)?.parts??[])add(c==='tone'?tone:c==='trim'?trim:c,x,y,z,w,h,d,twist,shape);
  }
  return part;
 }
 const labelGeometry=new PlaneGeometry(1,1), canopyGeometry=new ConeGeometry(.56,.28,12,1,true);
 const labelMaterial=new MeshBasicMaterial({transparent:true,alphaTest:.15,depthWrite:false,toneMapped:false});
 const canopyMaterial=new MeshLambertMaterial({color:'#608ea6',side:DoubleSide});
 const label=new Mesh(labelGeometry,labelMaterial);label.name='My Design clothing';root.add(label);
 const umbrella=new Group();umbrella.name='My Design umbrella';root.add(umbrella);
 const canopy=new Mesh(canopyGeometry,canopyMaterial);canopy.position.set(.27,1.42,.09);umbrella.add(canopy);
 const handleMaterial=new MeshLambertMaterial({color:'#664438'});
 const pole=new Mesh(geo,handleMaterial);pole.scale.set(.026,.95,.026);pole.position.set(.27,.82,.09);umbrella.add(pole);
 const grip=new Mesh(geo,handleMaterial);grip.scale.set(.095,.035,.033);grip.position.set(.234,.352,.09);umbrella.add(grip);
 let garmentPixels:string|undefined,canopyPixels:string|undefined;
 const textureOf=(pixels:string|undefined,background?:string)=>{
  const ink=pixels?pathInlayCanvas(pixels):null;
  if(!ink)return null;
  let src=ink;
  if(background){
   src=document.createElement('canvas');src.width=src.height=ink.width;
   const ctx=src.getContext('2d');if(!ctx)return null;
   ctx.fillStyle=background;ctx.fillRect(0,0,src.width,src.height);ctx.drawImage(ink,0,0);
  }
  const t=new CanvasTexture(src);t.colorSpace=SRGBColorSpace;t.magFilter=NearestFilter;return t;
 };
 const show=(id:Look|undefined,pattern?:string,umbrellaOpen=false,umbrellaPattern?:string)=>{
  root.visible=!!id||umbrellaOpen;umbrella.visible=umbrellaOpen;
  if(pattern!==garmentPixels){
   garmentPixels=pattern;labelMaterial.map?.dispose();labelMaterial.map=textureOf(pattern);labelMaterial.needsUpdate=true;
  }
  if(umbrellaPattern!==canopyPixels){
   canopyPixels=umbrellaPattern;canopyMaterial.map?.dispose();canopyMaterial.map=textureOf(umbrellaPattern,'#f0dfb6');
   canopyMaterial.color.set(canopyMaterial.map?'#ffffff':'#608ea6');canopyMaterial.needsUpdate=true;
  }
  label.visible=!!id&&!!labelMaterial.map;
  if(id){
   const p=islandcraftLook(id)?[0,.477,.325,.13,.107,0]:id==='apron'?[0,.444,.275,.24,.18,0]:
     id==='satchel'?[-.149,.427,.326,.16,.105,-.10]:[.114,.46,.329,.14,.083,.13];
   label.position.set(p[0],p[1],p[2]);label.scale.set(p[3],p[4],1);label.rotation.z=p[5];
  }
  if(active?.id!==id){
   if(active){root.remove(active.part);active=undefined;}
   for(const m of mats.values())m.dispose();
   mats.clear();
   if(id)getLook(id);
  }
 };
 show(undefined);
 return {root,show,dispose(){
  geo.dispose();oval.dispose();wedge.dispose();ring.dispose();labelGeometry.dispose();canopyGeometry.dispose();
  labelMaterial.map?.dispose();canopyMaterial.map?.dispose();labelMaterial.dispose();canopyMaterial.dispose();handleMaterial.dispose();
  for(const m of mats.values())m.dispose();
 }};
}
