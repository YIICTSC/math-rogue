import {useEffect,useRef,useState} from 'react';
import {BookOpen} from 'lucide-react';
import {assetUrl} from '../../utils/assetPaths';

const SHELF_PATH='models/gakuro-island/housing/island-home-komugi-bookshelf.glb';
const covers=['#4d81a6','#bd6157','#dfb65f','#54917f','#9b7db5'];

function BookshelfDrawing(){
 return <svg viewBox="0 0 128 106" aria-hidden="true" focusable="false">
  <rect x="17" y="85" width="13" height="10" rx="4" fill="#80512f"/>
  <rect x="96" y="85" width="13" height="10" rx="4" fill="#80512f"/>
  <rect x="14" y="15" width="100" height="75" rx="8" fill="#9c673c"/>
  {[0,1].map(row=>covers.map((_,i)=><g key={row+'-'+i}>
   <rect x={23+i*17} y={24+row*34+(i%3)*2} width="12" height={22-(i%3)*2} rx="2" fill={covers[(i+row)%covers.length]}/>
   <path d={'M '+(26+i*17)+' '+(41+row*34)+' h 6'} stroke="#f6df9d" strokeWidth="2" strokeLinecap="round"/>
  </g>))}
  <rect x="14" y="45" width="100" height="7" rx="3" fill="#d7a66c"/>
  <rect x="12" y="79" width="104" height="10" rx="5" fill="#e2b87c"/>
  <rect x="9" y="11" width="110" height="12" rx="6" fill="#e2b87c"/>
 </svg>;
}

export function IslandVillaBookshelf({lang,lowQuality}:{lang:0|1|2;lowQuality:boolean}){
 const [visual,setVisual]=useState<'waiting'|'webgl'|'grid'>(lowQuality?'grid':'waiting');
 const [inspecting,setInspecting]=useState(false);
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 useEffect(()=>{
  if(lowQuality){setVisual('grid');return;}
  const canvas=canvasRef.current;
  if(!canvas)return;
  setVisual('waiting');
  const abort=new AbortController();
  const cleanups:Array<()=>void>=[];
  const keep=(f:()=>void)=>abort.signal.aborted?f():cleanups.push(f);
  const fail=()=>{
   if(!abort.signal.aborted)setVisual('grid');
  };
  canvas.addEventListener('webglcontextlost',fail);
  keep(()=>canvas.removeEventListener('webglcontextlost',fail));
  void(async()=>{
   // Resolve compatibility before issuing the extra asset GET.
   const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
   if(!context){fail();return;}
   keep(()=>context.getExtension('WEBGL_lose_context')?.loseContext());
   const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
   if(abort.signal.aborted)return;
   const response=await fetch(assetUrl(SHELF_PATH),{signal:abort.signal});
   if(!response.ok)throw Error('Bookshelf asset unavailable');
   const bytes=await response.arrayBuffer();
   if(abort.signal.aborted)return;
   const {scene:model}=await new GLTFLoader().parseAsync(bytes,'');
   keep(()=>model.traverse(child=>{
    if(child instanceof T.Mesh){
     child.geometry.dispose();
     const materials=Array.isArray(child.material)?child.material:[child.material];
     for(const m of materials)m.dispose();
    }
   }));
   if(abort.signal.aborted)return;
   const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
   keep(()=>renderer.dispose());
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));
   renderer.setSize(156,120,false);
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=.91;
   const scene=new T.Scene();
   const camera=new T.OrthographicCamera(-.67,.67,.515,-.515,.01,15);
   camera.position.set(1.32,1.25,3.18);camera.lookAt(0,.35,0);
   scene.add(model,new T.HemisphereLight(0xfff2dd,0x96a79e,2.2));
   const light=new T.DirectionalLight(0xfff6e7,2.3);light.position.set(-3,5,4);scene.add(light);
   renderer.render(scene,camera);
   if(renderer.info.render.triangles===0||context.isContextLost()){fail();return;}
   setVisual('webgl');
  })().catch(fail);
  return()=>{abort.abort();for(const f of cleanups.reverse())f();};
 },[lowQuality]);
 const rendered=visual==='webgl'&&!lowQuality;
 return <aside className="island-villa-bookshelf" data-villa-bookshelf={rendered?'webgl':visual==='waiting'?'waiting':'grid'}>
  <div className="island-villa-bookshelf-picture" aria-hidden="true">
   {!rendered&&<BookshelfDrawing/>}
   {!lowQuality&&<canvas ref={canvasRef} hidden={!rendered} width={156} height={120}/>}
  </div>
  <div className="island-villa-bookshelf-content">
   <h4>{L('こむぎの本棚','Komugi’s bookshelf','こむぎの ほんだな')}</h4>
   <button type="button" data-villa-bookshelf-inspect aria-expanded={inspecting} onClick={()=>setInspecting(open=>!open)}><BookOpen size={17} aria-hidden="true"/>
    {inspecting?L('本を戻す','Put the book back','ほんを もどす'):L('本棚を調べる','Inspect bookshelf','ほんだなを しらべる')}
   </button>
   {inspecting&&<p role="status" data-villa-reading>{L('『島の小さなものがたり』を開いた。しおりには、こむぎが描いた葉っぱがはさんである。','You open “Small Tales of the Island.” A leaf drawn by Komugi marks the page.','「しまの ちいさな ものがたり」を ひらいた。しおりには、こむぎが かいた はっぱが はさんである。')}</p>}
  </div>
 </aside>;
}
