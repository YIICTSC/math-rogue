import {useEffect,useRef} from 'react';
import {AmbientLight,BoxGeometry,CapsuleGeometry,CylinderGeometry,DirectionalLight,Group,Mesh,MeshStandardMaterial,OrthographicCamera,Scene,SphereGeometry,TorusGeometry,WebGLRenderer,type BufferGeometry} from 'three';
import type {InstrumentId} from './islandInstruments';

function buildInstrument(id:InstrumentId,color:string) {
 const model=new Group();
 const hue=(hex:string)=>new MeshStandardMaterial({color:hex,roughness:.6});
 const m=hue(color),wood=hue('#bc7d49'),dark=hue('#46313b'),gold=hue('#f5be61'),metal=hue('#b9ced3'),cream=hue('#fbdfa7'),white=hue('#fff4dc');
 const materials=[m,wood,dark,gold,metal,cream,white],geometries:BufferGeometry[]=[];
 const part=(geometry:BufferGeometry,material:MeshStandardMaterial,x=0,y=0,z=0)=>{geometries.push(geometry);const mesh=new Mesh(geometry,material);mesh.position.set(x,y,z);model.add(mesh);return mesh;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat=m)=>part(new BoxGeometry(w,h,d),mat,x,y,z);
 const ball=(x:number,y:number,z:number,a:number,b:number,c:number,mat=m)=>{const mesh=part(new SphereGeometry(1,24,12),mat,x,y,z);mesh.scale.set(a,b,c);return mesh;};
 const drum=(x:number,y:number,z:number,r:number,h:number,mat=m,r2=r)=>part(new CylinderGeometry(r,r2,h,28),mat,x,y,z);
 const bar=(a:[number,number,number],b:[number,number,number],width:number,mat=m)=>{
  const [x,y,z]=a,[u,v,w]=b;
  const mesh=box((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(u-x,v-y,w-z),width,width,mat);
  mesh.rotation.z=Math.atan2(v-y,u-x);
 };
 if(id==='kalimba'){
  const body=box(0,.24,0,1.25,.36,1.6);body.rotation.z=.03;
  drum(0,.43,.29,.22,.017,dark);
  box(0,.43,-.51,1.04,.1,.13,wood);
  for(let i=0;i<8;i++)box((i-3.5)*.128,.497,-.11+Math.abs(3-i)*-.04,.077,.043,.92-Math.abs(3-i)*.1,metal);
 }else if(id==='marimba'||id==='glockenspiel'){
  const steel=id==='glockenspiel';
  box(0,.18,0,2.2,.24,1.32,steel?dark:m);
  for(let i=0;i<8;i++){
   const x=(i-3.5)*.256;
   if(!steel)drum(x,.1,.04,.104,.51-i*.036,metal);
   box(x,.4,0,.212,.14,1.3-i*.091,steel?metal:(i%2?wood:m));
   drum(x,.482,.18,.024,.027,dark);
  }
  for(const z of [.71,.83]){box(0,.54,z,1.08,.03,.032,wood);ball(.58,.56,z,.105,.085,.085,steel?cream:gold);}
 }else if(id==='ocarina'){
  ball(-.12,.45,0,.96,.39,.63);
  const tip=part(new CapsuleGeometry(.22,.64,8,12),m,.42,.39,.46);tip.rotation.z=-1.03;tip.rotation.x=.6;
  for(let i=0;i<6;i++){
   const x=(i%3-1)*.34,z=i<3?-.18:.18;
   drum(x-.24,.82-Math.abs(x)*.2,z,.078,.035,dark);
  }
 }else if(id==='handpan'){
  ball(0,.47,0,1.14,.38,1.05);
  const rim=part(new TorusGeometry(1.04,.033,10,34),dark,0,.43,0);rim.rotation.x=Math.PI/2;
  drum(0,.86,0,.235,.03,metal);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ball(Math.sin(a)*.7,.745,Math.cos(a)*.65,.165,.048,.15,metal);}
 }else if(id==='harp'){
  box(0,.11,0,1.56,.13,.56,dark);
  bar([-.77,.19,0],[-.77,1.73,0],.19,m);
  bar([-.79,1.73,0],[-.13,1.7,0],.17,m);
  bar([-.15,1.7,0],[.79,1.17,0],.17,m);
  bar([.79,1.17,0],[.46,.19,0],.19,m);
  for(let i=0;i<9;i++){const x=(i-4)*.128;bar([x,.21,0],[x,1.63-Math.max(0,x+.08)*.58,0],.012,i%3===0?m:gold);}
 }else if(id==='accordion'){
  box(0,.62,0,1.03,1.14,.59,dark);
  for(let i=0;i<9;i++)box((i-4)*.114,.62,0,.048,1.18,.64,m);
  box(-.82,.62,0,.55,1.24,.69,m);box(.83,.62,0,.57,1.24,.69,m);
  box(-.8,.63,.35,.33,.99,.11,white);
  for(let i=0;i<8;i++)box(-.8,.21+i*.117,.418,.32,.016,.016,dark);
  for(let i=0;i<5;i++)if(i!==2)box(-.88,.31+i*.166,.433,.19,.063,.042,dark);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)ball(.75+j*.16,.35+i*.17,.364,.04,.04,.04,cream);
 }else if(id==='pluck'){
  ball(-.54,.48,0,.52,.14,.61);ball(-.08,.48,0,.44,.13,.44);box(.56,.55,0,1.28,.135,.21,wood);
  drum(-.17,.615,0,.135,.021,dark);box(-.67,.64,0,.114,.052,.3,dark);
  box(1.16,.55,0,.39,.18,.24,dark);
  for(let i=0;i<4;i++)box(.19,.659,(i-1.5)*.048,1.7,.011,.012,cream);
  for(let i=0;i<6;i++)box(.19+i*.132,.645,0,.014,.009,.205,metal);
 }else{
  const taiko=id==='taiko';
  drum(0,taiko?.54:.31,0,taiko?.77:.86,taiko?.78:.24,m);
  drum(0,taiko?.96:.465,0,taiko?.79:.88,.09,cream);
  for(let i=0;i<14;i++){
   const a=i*Math.PI*2/14,x=Math.sin(a),z=Math.cos(a);
   if(taiko)ball(x*.773,.75,z*.773,.05,.054,.05,dark);
   else{const j=drum(x*.86,.31,z*.86,.12,.026,gold);j.rotation.x=Math.PI/2;j.rotation.y=-a;}
  }
  if(taiko)for(const z of [-.78,.78]){
   const stick=box(-.05,1.04,z,.77,.045,.05,wood);stick.rotation.y=.32;
  }
 }
 return {model,dispose:()=>{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

export function IslandInstrumentModel({id,color,lang,title}:{id:InstrumentId;color:string;lang:0|1|2;title:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const shell=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const target=canvas.current,container=shell.current;if(!target||!container)return;
  let renderer:WebGLRenderer;
  try{renderer=new WebGLRenderer({canvas:target,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
  const {model,dispose}=buildInstrument(id,color),scene=new Scene();
  const camera=new OrthographicCamera(-1.65,1.65,1.3,-1.3,.1,25);
  camera.position.set(2.8,2.9,4.7);camera.lookAt(0,.65,0);
  const key=new DirectionalLight('#fff0ce',2.8);key.position.set(3,5,3);
  const fill=new DirectionalLight('#a2d7ff',1.3);fill.position.set(-3,2,-2);
  scene.add(model,key,fill,new AmbientLight('#f5e6fb',1.65));
  const draw=()=>{const width=container.clientWidth,height=container.clientHeight;if(!width||!height)return;
   const size=Math.max(1,width/height),vertical=size>1.7?1.22:1.45;
   camera.left=-vertical*size;camera.right=vertical*size;camera.top=vertical;camera.bottom=-vertical;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(width,height,false);renderer.render(scene,camera);container.dataset.instrument3d='true';
  };
  const lost=()=>{container.dataset.instrument3d="fallback";};target.addEventListener("webglcontextlost",lost);
  draw();const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):undefined;observer?.observe(container);
  return()=>{observer?.disconnect();target.removeEventListener("webglcontextlost",lost);dispose();renderer.forceContextLoss();renderer.dispose();};
 },[id,color]);
 return <div className="island-instrument-stage" ref={shell} data-instrument3d="fallback">
  <canvas key={id} ref={canvas} role="img" aria-label={title+['の3Dモデル',' 3D model','の 3Dモデル'][lang]}/>
  <span aria-hidden="true">♪</span>
 </div>;
}
