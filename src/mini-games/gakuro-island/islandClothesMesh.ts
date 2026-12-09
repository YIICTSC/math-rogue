import {BoxGeometry,CanvasTexture,ConeGeometry,DoubleSide,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,NearestFilter,PlaneGeometry,SRGBColorSpace} from 'three';
import {LOOKS,LOOK_IDS,type Look} from './islandClothesData';
import {pathInlayCanvas} from './islandPathInlayCanvas';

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
   const p=id==='apron'?[0,.444,.275,.24,.18,0]:
     id==='satchel'?[-.149,.427,.326,.16,.105,-.10]:[.114,.46,.329,.14,.083,.13];
   label.position.set(p[0],p[1],p[2]);label.scale.set(p[3],p[4],1);label.rotation.z=p[5];
  }
  for(const [k,p] of groups)p.visible=k===id;
 };
 show(undefined);
 return {root,show,dispose(){
  geo.dispose();labelGeometry.dispose();canopyGeometry.dispose();
  labelMaterial.map?.dispose();canopyMaterial.map?.dispose();labelMaterial.dispose();canopyMaterial.dispose();handleMaterial.dispose();
  for(const m of mats.values())m.dispose();
 }};
}
