import {IslandIndoorMarker} from './IslandIndoorMarker';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {Material,Texture,Object3D,WebGLRenderer} from 'three';
import type {LodgeRoomTheme} from './islandLodgeThemes';
import {assetUrl} from '../../utils/assetPaths';

import type {IslandPoint} from './engine';
import {LODGE_LOBBY_SEAT,LODGE_LOBBY_SPACING,LODGE_LOBBY_SOUVENIRS,lodgeLobbyWorld} from './islandLodgeLobby';

export type LodgeScene='reception'|'room'|'site';
const models={reception:'island-hotel-reception-counter.glb',room:'island-home-round-bed.glb',site:'island-hotel-seaside-inn.glb'} as const;

function Placeholder({scene,theme,avatar,lang}:{scene:LodgeScene;theme:LodgeRoomTheme;avatar?:unknown;lang:0|1|2}){
 const woodland=theme==='woodland';
 return <svg aria-hidden="true" viewBox="0 0 280 120" className="island-lodge-sketch">
  <rect width="280" height="120" fill="#dfe3cf"/><ellipse cx="141" cy="102" rx="108" ry="10" fill="#c1b89b"/>
  {scene==='reception'?<g>
   <rect x="62" y="53" width="156" height="48" rx="10" fill="#619c87" stroke="#3e6f60" strokeWidth="2"/>
   <path fill="#e8bc78" stroke="#aa8149" strokeWidth="2" d="M54 55 72 40h145l11 15v9H54z"/>
   <rect x="100" y="70" width="76" height="20" rx="6" fill="#eee2bb"/>
   <path stroke="#89663a" strokeWidth="2" fill="#e4b843" d="M173 49h27v5h-27zm5 0v-5q9-15 18 0v5z"/>
   <circle cx="187" cy="35" r="2.5" fill="#89663a"/>
  </g>:scene==='site'?<g data-island-lodge-sketch-prop="exterior">
   <rect x="58" y="58" width="166" height="45" rx="5" fill="#e8d8ac" stroke="#896746" strokeWidth="2"/>
   <path d="M50 63L96 28H183l53 35z" fill="#69937d" stroke="#47695b" strokeWidth="3"/>
   <rect x="121" y="68" width="38" height="35" rx="4" fill="#946440"/>
   <rect x="75" y="72" width="31" height="17" rx="3" fill="#b8d6d3" stroke="#926f4b" strokeWidth="2"/>
   <rect x="174" y="72" width="31" height="17" rx="3" fill="#b8d6d3" stroke="#926f4b" strokeWidth="2"/>
   <path d="M115 102h50l12 9h-74z" fill="#d2b483"/>
  </g>:<g>
   <ellipse cx="142" cy="101" rx="96" ry="10" fill={woodland?'#6c9e78':'#bd9271'}/>
   <rect x="64" y="34" width="96" height="60" rx="10" fill="#896443"/>
   <rect x="64" y="44" width="96" height="57" rx="13" fill="#deae69"/>
   <rect x="71" y="48" width="82" height="19" rx="7" fill="#faf2dc"/>
   <rect x="70" y="68" width="84" height="26" rx="8" fill="#77a98a"/>
   {woodland?<g data-island-lodge-sketch-prop="planter">
    <path fill="#b87453" d="M190 72h33l-5 24h-23z"/><rect x="189" y="70" width="35" height="6" rx="2" fill="#d49168"/>
    <path fill="none" stroke="#356858" strokeWidth="3" d="M207 71V37m0 17-9-9m9 9 8-11"/>
    <path fill="#58895d" d="M207 55q-20-2-19-20 18 1 19 20zm0 0q17-4 18-21-17 4-18 21zm0-13q-11-13 1-22 8 10-1 22z"/>
   </g>:<g data-island-lodge-sketch-prop="lamp">
    <path fill="#41726a" d="M192 88h28v10h-28zM203 52h6v38h-6z"/>
    <path fill="#ffe1a1" d="M193 56l7-22h13l7 22z"/>
   </g>}
  </g>}
  {scene!=='site'&&avatar&&<IslandIndoorMarker avatar={avatar} lang={lang} x={scene==='room'?163:159} z={95} scale={1.35}/>}
 </svg>;
}

type SeasonalDisplay=Readonly<{id:string;color:string;accent:string}>;
export function IslandLodgeView({scene,theme,low,label,showGuestbook=false,postcardLabel,avatar,owner,lang=0,walk,fallback,concierge=false,seasonalDisplay=null}:{scene:LodgeScene;concierge?:boolean;seasonalDisplay?:SeasonalDisplay|null;avatar?:import("./islandHeroes").IslandAvatar;owner?:IndoorAppearanceOwner;lang?:0|1|2;theme:LodgeRoomTheme;low:boolean;label:string;showGuestbook?:boolean;postcardLabel?:string;walk?:IslandPoint;fallback?:ReactNode}){
 const walks=Boolean(walk);
 const liveWalk=useRef(walk);liveWalk.current=walk;
 const updateWalk=useRef<(()=>void)|null>(null);
 const scenery=useRef({concierge,seasonalDisplay});scenery.current={concierge,seasonalDisplay};
 const updateScenery=useRef<(()=>void)|null>(null);
 useEffect(()=>{updateScenery.current?.();},[concierge,seasonalDisplay?.id]);
 useEffect(()=>{updateWalk.current?.();},[walk]);
 const host=useRef<HTMLDivElement>(null);
 const latest=useRef(theme);latest.current=theme;
 const updateTheme=useRef<((theme:LodgeRoomTheme)=>void)|null>(null);
 useEffect(()=>{updateTheme.current?.(theme);},[theme]);
 const [visible,setVisible]=useState(false);
 const [postcardReady,setPostcardReady]=useState(false);
 const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
 useEffect(()=>{
  const el=host.current;if(!el||low)return;
  let intersecting=false;
  const sync=()=>setVisible(intersecting&&!document.hidden);
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(records=>{intersecting=Boolean(records[0]?.isIntersecting);sync();}):null;
  if(observer)observer.observe(el);else{intersecting=true;sync();}
  document.addEventListener('visibilitychange',sync);
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',sync);};
 },[low]);
 useEffect(()=>{
  const el=host.current;if(!el||low||!visible)return;
  const control=new AbortController();
  let renderer:WebGLRenderer|undefined,observer:ResizeObserver|undefined;
  let applyTheme:((theme:LodgeRoomTheme)=>void)|undefined;
  const disposables=new Set<{dispose():void}>();
  const release=()=>{
   observer?.disconnect();observer=undefined;
   if(updateTheme.current===applyTheme){updateTheme.current=null;delete el.dataset.islandLodgeRenderedTheme;}
   updateWalk.current=null;updateScenery.current=null;delete el.dataset.lodgeDecorVisual;delete el.dataset.lodgeStaffVisual;delete el.dataset.lodgeHeroStyle;delete el.dataset.lodgeHeroPose;
   for(const d of disposables)d.dispose();
   disposables.clear();
   if(renderer){delete el.dataset.islandLodgeGuestbookModel;delete el.dataset.islandLodgePostcardModel;renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();renderer=undefined;}
  };
  const fail=()=>{if(!control.signal.aborted){setStatus('fallback');setPostcardReady(false);}control.abort();release();};
  const lost=(e:Event)=>{e.preventDefault();fail();};
  setStatus('loading');
  setPostcardReady(false);
  void (async()=>{
   const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
   if(control.signal.aborted)return;
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
   renderer.setClearColor(0x000000,0);
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));
   renderer.domElement.setAttribute('aria-hidden','true');
   renderer.domElement.addEventListener('webglcontextlost',lost);
   const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,.53,-.53,.01,18);
   if(scene==='site'){camera.position.set(3.6,3.0,5.4);camera.lookAt(0,.86,0);}
   else if(walks){camera.position.set(3.65,6.5,9.2);camera.lookAt(0,.28,1.40);}
   else{camera.position.set(2.65,2.35,4);camera.lookAt(0,.48,0);}
   world.add(new T.HemisphereLight('#fff1de','#9eadb0',2.2));
   const key=new T.DirectionalLight('#fff4dc',2.15);key.position.set(3,5,4);world.add(key);
   const remember=(root:Object3D)=>root.traverse(o=>{
    if(o instanceof T.Mesh){
     disposables.add(o.geometry);
     for(const m of (Array.isArray(o.material)?o.material:[o.material]) as Material[]){
      disposables.add(m);
      for(const v of Object.values(m))if(v instanceof T.Texture)disposables.add(v as Texture);
     }
    }
   });
   const url=assetUrl('models/gakuro-island/housing/'+models[scene]);
   const res=await fetch(url,{signal:control.signal});
   if(!res.ok)throw Error('Model unavailable');
   const bytes=await res.arrayBuffer();if(control.signal.aborted)return;
   const model=await new GLTFLoader().parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
   remember(model.scene);
   if(control.signal.aborted){release();return;}
   world.add(model.scene);
   const piece=(geometry:InstanceType<typeof T.BoxGeometry>|InstanceType<typeof T.CylinderGeometry>|InstanceType<typeof T.SphereGeometry>,color:string,x:number,y:number,z:number,parent:Object3D=world)=>{
    const mat=new T.MeshStandardMaterial({color,roughness:.8});
    disposables.add(geometry);disposables.add(mat);
    const mesh=new T.Mesh(geometry,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
   };
   if(walks){
    piece(new T.BoxGeometry(5.10,.12,4.38),'#d2b08a',0,-.08,1.08);
    for(let i=0;i<8;i++)piece(new T.BoxGeometry(.63,.025,4.31),i%2?'#dcc29b':'#d2b78f',-2.20+i*.63,-.025,1.08);
    piece(new T.BoxGeometry(1.64,.018,2.7),'#78a298',0,-.003,2.19);
    piece(new T.BoxGeometry(5.12,1.66,.14),'#d0dcba',0,.80,-1.08);
    for(const x of [-2.48,2.48])piece(new T.BoxGeometry(.15,1.50,1.94),'#abc5af',x,.72,-.15);
    for(const x of [-1.66,1.66]){
     piece(new T.BoxGeometry(.92,.63,.08),'#ecd6a5',x,1.12,-.988);
     piece(new T.BoxGeometry(.76,.47,.09),'#76abae',x,1.12,-.937);
     piece(new T.BoxGeometry(.044,.49,.025),'#eddab3',x,1.12,-.87);
     piece(new T.BoxGeometry(.80,.047,.025),'#eddab3',x,1.12,-.87);
    }
    piece(new T.BoxGeometry(1.10,.29,.105),'#669383',0,1.35,-.994);
    for(const x of [-.28,0,.28])piece(new T.SphereGeometry(.064,10,8),'#f4d690',x,1.35,-.923);
    for(const x of [-.47,.47])piece(new T.BoxGeometry(.046,.045,.64),'#f1deae',x,.025,3.18);
    const [seatX,seatZ]=lodgeLobbyWorld(LODGE_LOBBY_SEAT);
    piece(new T.BoxGeometry(.62,.24,.54),'#a5724a',seatX,.17,seatZ);
    piece(new T.BoxGeometry(.62,.16,.54),'#829956',seatX,.36,seatZ);
    piece(new T.BoxGeometry(.62,.36,.11),'#8ba563',seatX,.46,seatZ-.24);
   }else piece(new T.BoxGeometry(3.25,.10,2.30),'#c6b391',0,-.07,0);
   const staff=new T.Group(),display=new T.Group();world.add(staff,display);
   let sky:InstanceType<typeof T.Color>|undefined,moon:InstanceType<typeof T.Color>|undefined;
   if(walks){
    staff.position.set(.40,0,-.53);
    piece(new T.SphereGeometry(.18,12,10),'#526b82',0,.88,0,staff);
    piece(new T.SphereGeometry(.13,12,10),'#e7b98d',0,1.14,.038,staff);
    piece(new T.SphereGeometry(.141,12,10),'#614d45',0,1.227,.011,staff);
    piece(new T.BoxGeometry(.15,.095,.022),'#edd6a7',0,.94,.159,staff);
    display.position.set(-.64,1.10,-.965);
    piece(new T.BoxGeometry(.65,.47,.12),'#785e40',0,0,0,display);
    sky=piece(new T.BoxGeometry(.53,.35,.032),'#d1e2cf',0,0,.076,display).material.color;
    moon=piece(new T.SphereGeometry(.077,12,8),'#e8dcb0',.112,.060,.102,display).material.color;
    piece(new T.BoxGeometry(.51,.073,.020),'#5f786b',0,-.123,.100,display);
   }
   const lamp=new T.Group(),plant=new T.Group();
   let tint:InstanceType<typeof T.Color>|undefined;
   if(scene==='room'){
    model.scene.position.set(-.36,0,-.39);
    world.add(lamp,plant);
    tint=piece(new T.BoxGeometry(1.80,.026,1.55),'#bd9271',-.25,.005,.22).material.color;
    // Compare the same room shell and bed. Only furniture accents change.
    piece(new T.BoxGeometry(.36,.12,.36),'#356858',.59,.06,.14,lamp);
    piece(new T.CylinderGeometry(.055,.07,.50,10),'#275247',.59,.28,.14,lamp);
    piece(new T.CylinderGeometry(.15,.25,.25,16),'#ffe8a4',.59,.61,.14,lamp);
    piece(new T.CylinderGeometry(.18,.125,.25,14),'#b87453',.59,.125,.14,plant);
    piece(new T.CylinderGeometry(.15,.15,.02,12),'#604738',.59,.257,.14,plant);
    piece(new T.CylinderGeometry(.018,.018,.37,8),'#356858',.59,.44,.14,plant);
    for(const [x,y,z,xScale,yScale,angle] of [
     [.48,.48,.14,.12,.07,-.62],[.69,.54,.14,.12,.07,.58],[.58,.64,.14,.077,.125,.18],
    ]){
     const leaf=piece(new T.SphereGeometry(1,10,8),'#58895d',x,y,z,plant);
     leaf.scale.set(xScale,yScale,.039);leaf.rotation.z=angle;
    }
   }
   let oldWidth=0,oldHeight=0;
   const draw=()=>{
    if(!renderer||control.signal.aborted)return;
    const width=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight),aspect=width/height;
    const half=walks?Math.max(2.70,2.88/aspect):scene==='site'?Math.max(1.27,2.28/aspect):Math.max(.80,1.62/aspect);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
    if(width!==oldWidth||height!==oldHeight){renderer.setSize(width,height,false);oldWidth=width;oldHeight=height;}
    renderer.render(world,camera);
   };
   if(walks){
    updateScenery.current=()=>{
     const {concierge:present,seasonalDisplay:shown}=scenery.current;
     staff.visible=present;display.visible=shown!==null;
     if(shown){sky?.set(shown.color);moon?.set(shown.accent);}
     el.dataset.lodgeStaffVisual=present?'present':'away';
     el.dataset.lodgeDecorVisual=shown?.id??'none';draw();
    };
    updateScenery.current();
   }
   if(scene!=='site'&&avatar){
    const hero=createIslandIndoorAvatar(()=>{
     if(walks&&!control.signal.aborted)el.dataset.lodgeHeroStyle=hero.style;
     draw();
    },{height:walks?.78:.57,units:walks?LODGE_LOBBY_SPACING:1,fitModel:!walks});
    if(walks){
     updateWalk.current=()=>{
      const p=liveWalk.current;if(!p)return;
      const [x,z]=lodgeLobbyWorld(p),dx=x-hero.root.position.x,dz=z-hero.root.position.z;
      if(hero.root.parent&&Math.hypot(dx,dz)>.001)hero.root.rotation.y=Math.atan2(dx,dz);
      hero.root.position.set(x,0,z);
      el.dataset.lodgeHeroPose=[hero.root.position.x,hero.root.position.z].map(n=>n.toFixed(3)).join(',');
      draw();
     };
     updateWalk.current();
    }else hero.root.position.set(scene==='room'?.29:.58,0,.60);
    world.add(hero.root);
    if(avatar==='islander'){
     piece(new T.SphereGeometry(.125,10,8),'#388272',0,.16,0,hero.root);
     piece(new T.SphereGeometry(.108,10,8),'#efba96',0,.36,0,hero.root);
    }
    disposables.add(hero);if(walks)hero.setOwner(owner);hero.set(avatar);
   }
   if(!renderer)return;
   el.appendChild(renderer.domElement);
   if(typeof ResizeObserver==='function'){observer=new ResizeObserver(draw);observer.observe(el);}
   if(scene==='room'){
    applyTheme=value=>{
     const woodland=value==='woodland';
     lamp.visible=!woodland;plant.visible=woodland;
     tint?.set(woodland?'#6c9e78':'#bd9271');
     el.dataset.islandLodgeRenderedTheme=value;
     draw();
    };
    updateTheme.current=applyTheme;
    applyTheme(latest.current);
   }else draw();
   setStatus('ready');
   // The real desk remains usable while the decorative model loads or fails.
   if(scene==='reception'&&showGuestbook)void (async()=>{
    const url=assetUrl('models/gakuro-island/housing/island-hotel-guestbook.glb');
    const response=await fetch(url,{signal:control.signal});
    if(!response.ok||control.signal.aborted)return;
    const bytes=await response.arrayBuffer();
    if(control.signal.aborted)return;
    const book=await new GLTFLoader().parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
    remember(book.scene);
    if(control.signal.aborted){release();return;}
    // Counter-local tabletop Y and clearance validated against the existing mesh.
    book.scene.position.set(-.25,.877,.065);
    model.scene.add(book.scene);
    draw();
    el.dataset.islandLodgeGuestbookModel='ready';
   })().catch(()=>{/* Optional decoration: keep the original counter and bell. */});
   if(scene==='reception'&&postcardLabel&&!document.hidden)void (async()=>{
    const url=assetUrl('models/gakuro-island/housing/island-seaside-postcard-display.glb');
    const response=await fetch(url,{signal:control.signal});
    if(!response.ok||control.signal.aborted)return;
    const bytes=await response.arrayBuffer();
    if(control.signal.aborted)return;
    const postcard=await new GLTFLoader().parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
    remember(postcard.scene);
    if(control.signal.aborted){release();return;}

    // The freestanding souvenir shelf is in front of the left edge of the desk.
    // Surface .78 × .46, top .56; GLB origin sits on the surface (not the floor).
    const shelf=new T.Group();
    if(walks){const [x,z]=lodgeLobbyWorld(LODGE_LOBBY_SOUVENIRS);shelf.position.set(x,0,z);}
    else shelf.position.set(-1.10,0,.67);
    const surface=piece(new T.BoxGeometry(.78,.065,.46),'#b8794e',0,.5275,0,shelf);
    piece(new T.BoxGeometry(.70,.09,.39),'#ab6d47',0,.045,0,shelf);
    piece(new T.BoxGeometry(.60,.41,.34),'#63958a',0,.285,0,shelf);
    piece(new T.BoxGeometry(.48,.30,.018),'#83ad98',0,.293,.175,shelf);
    postcard.scene.position.set(0,surface.position.y+.0325,0);
    shelf.add(postcard.scene);
    world.add(shelf);
    if(!walks)camera.lookAt(-.24,.48,0);
    draw();
    el.dataset.islandLodgePostcardModel='ready';
    setPostcardReady(true);
   })().catch(()=>{/* Never replace the desk, bell, or guestbook on a souvenir error. */});
  })().catch(fail);
  return()=>{control.abort();release();};
 },[scene,visible,low,showGuestbook,postcardLabel,avatar,owner,walks]);
 const mode=low?'low':!visible?'hidden':status;
 return <div className={'island-lodge-stage'+(walks?' island-lodge-stage-walk':'')} ref={host} role="img" aria-label={mode==='ready'&&postcardReady&&postcardLabel?label+' / '+postcardLabel:label} data-island-lodge-model={mode} data-island-lodge-scene={scene}>
  {mode!=='ready'&&(fallback??<Placeholder scene={scene} theme={theme} avatar={avatar} lang={lang}/>)}
 </div>;
}
