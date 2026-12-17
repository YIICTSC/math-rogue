import {useEffect,useRef,useState} from 'react';
import * as T from 'three';

const palettes={
 mint:{walls:0xf6e8c9,roof:0x378e79,trim:0xf8f2de,door:0x895a43},
 cedar:{walls:0xd7a079,roof:0x9e4c35,trim:0xffe6bf,door:0x6d4b39},
 navy:{walls:0xe3edf4,roof:0x314369,trim:0xf9e9bc,door:0x506377},
} as const;

export function IslandHousingPreview3d({style,label}:{style:keyof typeof palettes;label:string}){
 const host=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  const node=host.current;
  if(!node)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}
  catch{setFailed(true);return;}
  setFailed(false);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  node.appendChild(canvas);
  const scene=new T.Scene(), group=new T.Group();
  scene.add(group,new T.HemisphereLight(0xfff5df,0x95a69c,2));
  const sun=new T.DirectionalLight(0xffeacc,2.1);sun.position.set(3,8,6);scene.add(sun);
  const camera=new T.OrthographicCamera(-2.5,2.5,2.5,-2.5,.1,30);
  camera.position.set(5,3.25,6);camera.lookAt(0,1.25,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const p=palettes[style];
  const geometries:T.BufferGeometry[]=[];
  const materials=new Map<number,T.MeshStandardMaterial>();
  const add=(geo:T.BufferGeometry,color:number,x:number,y:number,z:number)=>{
   geometries.push(geo);
   let material=materials.get(color);
   if(!material){material=new T.MeshStandardMaterial({color,roughness:.88});materials.set(color,material);}
   const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);group.add(mesh);return mesh;
  };
  const box=(w:number,h:number,d:number,c:number,x:number,y:number,z:number)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
  add(new T.CylinderGeometry(1.88,1.72,.23,12),0x87b376,0,-.095,0);
  box(2.12,1.45,1.76,p.walls,0,.78,0);
  box(2.16,.14,1.8,p.trim,0,.14,0);
  const roof=new T.Shape();roof.moveTo(-1.26,0);roof.lineTo(0,.74);roof.lineTo(1.26,0);roof.closePath();
  add(new T.ExtrudeGeometry(roof,{depth:2.06,bevelEnabled:false}),p.roof,0,1.49,-1.03);
  box(.26,.66,.26,p.trim,.71,1.98,-.45);
  box(.34,.08,.33,p.roof,.71,2.34,-.45);
  box(.68,1.04,.07,p.trim,.27,.65,.91);
  box(.54,.95,.06,p.door,.27,.625,.964);
  add(new T.SphereGeometry(.038,8,6),0xffd589,.42,.58,1.006);
  box(.74,.10,.34,p.trim,.27,.105,1.05);
  const glass=(x:number,y:number,z:number,turn=false)=>{
   const glassParts=[
    box(.56,.58,.06,p.trim,0,0,0),box(.42,.42,.04,0x709cc0,0,0,.044),
    box(.035,.43,.023,p.trim,0,0,.071),box(.43,.035,.023,p.trim,0,0,.072),
    box(.64,.055,.15,p.trim,0,-.32,.04),
   ];
   for(const piece of glassParts){if(turn){const u=piece.position.x,v=piece.position.z;piece.position.x=v;piece.position.z=-u;piece.rotation.y=Math.PI/2;}piece.position.x+=x;piece.position.y+=y;piece.position.z+=z;}
  };
  glass(-.54,.91,.91);glass(1.068,.92,-.13,true);
  const fallback=()=>setFailed(true);
  canvas.addEventListener('webglcontextlost',fallback);
  const resize=new ResizeObserver(()=>{
   const w=node.clientWidth,h=node.clientHeight;
   if(!w||!h||renderer.getContext().isContextLost())return;
   const aspect=w/h,frame=2.08;
   camera.left=-frame*Math.max(1,aspect);camera.right=-camera.left;
   camera.top=frame*Math.max(1,1/aspect);camera.bottom=-camera.top;
   camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);
  });
  resize.observe(node);
  return()=>{
   resize.disconnect();canvas.removeEventListener('webglcontextlost',fallback);
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  };
 },[style]);
 return <figure aria-label={label} style={{margin:'.45rem auto',maxWidth:'16rem',width:'100%'}}>
  <div ref={host} data-island-housing-preview-3d={failed?undefined:style} style={{aspectRatio:'1.55',background:'linear-gradient(#d2ebef,#edf4df)',borderRadius:'.55rem'}}/>
  <figcaption>{label}{failed?' (3D unavailable)':''}</figcaption>
 </figure>;
}

export default IslandHousingPreview3d;
