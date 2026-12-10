import {useEffect,useRef} from 'react';
import {Group,BoxGeometry,HemisphereLight,DirectionalLight,Mesh,MeshLambertMaterial,OrthographicCamera,Scene,WebGLRenderer} from 'three';
import {createIslandIndoorAvatar,IslandIndoorPortrait,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {islandAvatar} from './islandHeroes';
import {IslandCraftLookIcon} from './IslandCraftLookIcon';
import type {Look} from './islandClothesData';

type Props={avatar:unknown;lang:0|1|2;owner:IndoorAppearanceOwner;look?:Look;pattern?:string;lowQuality?:boolean;name:string};
export function IslandWearPreview(props:Props){
 const {avatar,owner,look,lang,lowQuality,name}=props;
 const container=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const current=useRef(props),refresh=useRef<()=>void>(undefined);
 current.current=props;
 const hero=islandAvatar(avatar);
 const label=[['現在の服','Current outfit','いまの ふく'],['試着','Fitting preview','しちゃく']] as const;
 useEffect(()=>{
  const host=container.current,target=canvas.current;
  if(!host||!target||lowQuality||hero==='islander')return;
  let renderer:WebGLRenderer;
  try{renderer=new WebGLRenderer({canvas:target,antialias:true,alpha:true,powerPreference:'low-power'});}catch{return;}
  const scene=new Scene(),camera=new OrthographicCamera(-1.75,1.75,1.05,-1.05,.1,20);
  camera.position.set(0,1.45,5.6);camera.lookAt(0,.78,0);
  const key=new DirectionalLight('#fff2d6',2.1);key.position.set(2.8,3,4);
  scene.add(key,new HemisphereLight('#fff7e9','#ad9ea8',1.65));
  let frame=0,alive=true;
  const request=()=>{if(alive&&!frame)frame=requestAnimationFrame(draw);};
  const avatars=[createIslandIndoorAvatar(request,{fitModel:true,height:1.44}),createIslandIndoorAvatar(request,{fitModel:true,height:1.44})];
  const base=new BoxGeometry(.98,.065,.92),cream=new MeshLambertMaterial({color:'#b8a18c'});
  for(let i=0;i<2;i++){
   const spot=new Group(),floor=new Mesh(base,cream);
   spot.position.x=i===0?-.9:.9;floor.position.y=-.065;
   avatars[i].root.rotation.y=.24;
   spot.add(floor,avatars[i].root);scene.add(spot);avatars[i].set(hero);
  }
  let lastProps:Props|undefined;
  function draw(){
   frame=0;
   if(!alive||!host||!renderer)return;
   const p=current.current;
   if(lastProps!==p){
    lastProps=p;
    avatars[0].setOwner(p.owner);
    avatars[1].setOwner(p.look?{...p.owner,clothesWardrobe:{version:1,revision:0,owned:[p.look],wear:p.look}}:{...p.owner,clothesWardrobe:undefined});
   }
   avatars[1].setPreviewAppearance(p.look,p.owner.salonStyle?.look,p.pattern);
   const size=target?.getBoundingClientRect(),width=Math.round(size?.width??0),height=Math.round(size?.height??0);
   if(width<2||height<2)return;
   const halfHeight=Math.max(.99,1.45*height/width),halfWidth=halfHeight*width/height;
   camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));renderer.setSize(width,height,false);
   avatars.forEach(a=>a.update(0,false,true));
   renderer.render(scene,camera);
   host.dataset.clothesMirror=avatars.every(a=>a.style==='model')?'webgl':'fallback';
   if(host.dataset.clothesMirror==='webgl')host.dataset.clothesMirrorLook=p.look??'none';else delete host.dataset.clothesMirrorLook;
  }
  refresh.current=request;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(request):undefined;observer?.observe(host);
  const lost=(ev:Event)=>{ev.preventDefault();alive=false;host.dataset.clothesMirror='fallback';delete host.dataset.clothesMirrorLook;};
  target.addEventListener('webglcontextlost',lost);request();
  return()=>{alive=false;cancelAnimationFrame(frame);refresh.current=undefined;observer?.disconnect();target.removeEventListener('webglcontextlost',lost);
   avatars.forEach(a=>a.dispose());base.dispose();cream.dispose();renderer.dispose();renderer.forceContextLoss();
   delete host.dataset.clothesMirrorLook;host.dataset.clothesMirror='fallback';};
 },[hero,lowQuality]);
 useEffect(()=>{refresh.current?.();});
 return <section className="island-clothes-mirror" aria-label={name} ref={container} data-clothes-mirror="fallback" data-clothes-mirror-selection={look??'none'}>
  <div className="island-clothes-mirror-labels"><b>{label[0][lang]}</b><b>{label[1][lang]}</b></div>
  <div className="island-clothes-mirror-stage">
   <canvas ref={canvas} role="img" aria-label={name}/>
   <div className="island-clothes-mirror-fallback">
    {[owner.clothesWardrobe?.wear,look].map((item,i)=><div key={i}><IslandIndoorPortrait avatar={avatar} lang={lang}/>
     {item&&<IslandCraftLookIcon id={item}/>}</div>)}
   </div>
  </div>
 </section>;
}
