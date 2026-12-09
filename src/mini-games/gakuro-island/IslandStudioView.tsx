import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {studioClimate} from './islandStudioClimate';
import {islandAvatar,islandHeroName,type IslandAvatar} from './islandHeroes';
import {loadStudioPortrait} from './islandStudioPortrait';
import type {StudioJob,StudioPlan,StudioVisit} from './islandDesignStudio.ts';
type View={plan:StudioPlan;job:StudioJob;inside:boolean;visit:StudioVisit|null;owner?:IndoorAppearanceOwner;avatar?:IslandAvatar;closeAvatar?:boolean;lang?:0|1|2};
const terrain=['#9cb982','#7bb48e','#be9f73','#e2edef'];
const building=['#f7d4a9','#c6dfed','#d5e4b3'],roof=['#ba665d','#6783a0','#6c8662'];
const lighting=['transparent','#f7b13d','#82aaf2'];
const walls=['#f0e0bc','#91ad99','#666a86'],floors=[['#cf9e6c','#e7bf89'],['#99b5ad','#ecdfc0'],['#a5b6be','#c9d1d1']];
const xyz=(tile:number)=>[tile%5-2,Math.floor(tile/5)-2];
const furnitureColor=(id:string)=>({bed:'#c6ede3',lamp:'#ffdb7e',bench:'#a87955',flower:'#dc90ab',bookcase:'#926746',rack:'#a985bc',rug:'#d38191',telescope:'#637ea5',desk:'#dca163',counter:'#70a6a0',table:'#c18858'}[id]??'#92755b');
export function IslandStudioView({lowQuality,...props}:View&{lowQuality:boolean}){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props),render=useRef<()=>void>(()=>{}),[ready,setReady]=useState(false);
 latest.current=props;
 const selected=islandAvatar(props.avatar),wantsPortrait=Boolean(props.visit)&&selected!=='islander'&&(lowQuality||!ready);
 const [flatPortrait,setFlatPortrait]=useState<{id:IslandAvatar;data:string}|null>(null);
 useEffect(()=>{
  if(!wantsPortrait)return;
  const abort=new AbortController();
  void loadStudioPortrait(selected,abort.signal).then(data=>{if(!abort.signal.aborted)setFlatPortrait(data?{id:selected,data}:null);});
  return()=>abort.abort();
 },[selected,wantsPortrait]);
 useEffect(()=>{
  const el=host.current;if(!el||lowQuality){setReady(false);return;}
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});}catch{return;}
  const screen=renderer.domElement;screen.setAttribute('aria-hidden','true');el.append(screen);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  const scene=new T.Scene(),group=new T.Group(),camera=new T.OrthographicCamera(-5,5,3,-3,.1,60),sun=new T.DirectionalLight('#fff1ce',2);
  scene.add(group,new T.HemisphereLight('#fff6db','#829a87',2),sun);sun.position.set(2,8,6);
  camera.position.set(8,8,10);camera.lookAt(0,.22,0);
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8),gable=new T.BufferGeometry(),mats=new Map<string,T.MeshLambertMaterial>();
  gable.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,0,1,-1,-1,0,1,1,0,1,0,1,1],3));
  gable.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);gable.computeVertexNormals();
  const form=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=box)=>{
   let material=mats.get(c);if(!material){material=new T.MeshLambertMaterial({color:c});mats.set(c,material);}
   const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);return mesh;
  };
  let rerender=false;
  const hero=createIslandIndoorAvatar(()=>{if(!rerender)render.current();},{height:1.12});scene.add(hero.root);
  function build(){
   rerender=true;
   const {plan:{options:o,pieces},job,inside,visit,avatar,owner,closeAvatar}=latest.current;
   const climate=studioClimate(o);
   group.clear();scene.background=new T.Color(climate.sky);sun.intensity=climate.brightness;
   sun.color.set(inside?['#fff1ce','#ffc06b','#a0cbfe'][o.light]:'#fff1ce');
   if(inside){
    for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)form(floors[o.floor][(x+z+4)%2],x,-.07,z,.98,.14,.98);
    form(walls[o.wall],0,.85,-2.5,5.2,1.7,.18);form(walls[o.wall],-2.5,.85,0,.18,1.7,5.2);
    // A little view through a real relief window; precipitation stays outside the walking grid.
    form('#655a48',.17,1.10,-2.39,1.34,.76,.04);
    form(climate.sky,.17,1.10,-2.357,1.22,.64,.022);
    form(climate.ground,.17,.858,-2.34,1.22,.15,.02);
    if(o.weather!==1)form(climate.sun,.57,1.29,-2.33,.16,.16,.024,ball);
    form('#8f755e',-.14,.96,-2.323,.044,.25,.024);
    form(climate.foliage,-.14,1.105,-2.318,.25,.26,.035,ball);
    if(o.site===2)form(climate.foliage,.30,1.024,-2.319,.17,.19,.025,ball);
    if(o.weather)for(let i=0;i<9;i++){
     form(climate.drops,-.35+i*.13,.97+((i*7)%4)*.11,-2.29,.014,o.weather===1?.09:.023,.012).rotation.z=-.27;
    }
    form('#ddc19b',.17,1.423,-2.282,1.31,.06,.06);
    form('#ddc19b',.17,.777,-2.282,1.31,.06,.06);
    form('#edd68c',0,.015,2,.79,.03,.79);
    for(const [id,n] of Object.entries(pieces)){
     const [x,z]=xyz(n),color=furnitureColor(id),part=(y:number,w:number,h:number,d:number)=>form(color,x,y,z,w,h,d);
     if(id==='rug')part(.022,.87,.04,.86);
     else if(id==='lamp'){form('#9a7557',x,.3,z,.11,.6,.11);form(color,x,.65,z,.43,.32,.42,ball);}
     else if(id==='flower'){form('#b97155',x,.15,z,.35,.28,.35);form('#78a65f',x,.35,z,.5,.32,.48,ball);form(color,x,.55,z,.36,.23,.34,ball);}
     else if(id==='bed'){form('#83a49a',x,.17,z,.84,.32,.84);part(.37,.83,.15,.83);form('#fff6de',x,.45,z-.23,.65,.14,.25,ball);}
     else if(id==='bookcase'||id==='rack'){part(.45,.80,.90,.35);form('#eddaa2',x,.61,z+.17,.64,.26,.09);form('#d6a597',x,.24,z+.17,.59,.15,.10);}
     else if(id==='telescope'){part(.28,.13,.56,.13);part(.63,.62,.2,.22).rotation.z=.31;}
     else {form('#8e654d',x,.2,z,.18,.38,.44);part(id==='bench'?.28:.47,.86,id==='counter'?.43:.13,.66);}
    }
   }else{
    form(terrain[o.season],0,-.17,0,6.4,.34,6);
    const trees=o.site===2?[[-2.65,-1.7],[2.6,-1.8],[-2.6,1.0]]:[[-2.55,-1.9]];
    for(const [x,z] of trees){form('#9a7459',x,.42,z,.19,.84,.19);form(['#e4a5bb','#70a579','#c48158','#b6d1db'][o.season],x,1.11,z,1.1,1.19,1.08,ball);}
    if(o.site===1)form('#83c7d4',2.65,.008,0,1.07,.035,5.9);
    form(building[o.exterior],0,.64,-.63,2.85,1.28,1.97);
    if(o.exterior===1){form(roof[1],0,1.38,-.63,3.13,.18,2.21);form(building[1],0,1.61,-.67,1.97,.39,1.54);form(roof[1],0,1.85,-.67,2.14,.17,1.77);}
    else form(roof[o.exterior],0,1.28,-.63,1.58,.78,1.12,gable);
    if(o.exterior===2)form('#917360',.83,1.63,-.93,.30,.9,.31);
    form('#8b6b53',0,.38,.39,.56,.76,.07);for(const x of [-.83,.83])form('#e5f3e6',x,.74,.4,.51,.41,.07);
    if(job==='clinic'){form('#f1faf1',0,1.03,.42,.55,.38,.06);form('#348c7c',0,1.03,.46,.34,.085,.025);form('#348c7c',0,1.03,.46,.085,.29,.025);}
    if(job==='school'){form('#465f54',0,1.04,.43,.54,.31,.06);form('#f0ecd4',0,1.03,.47,.29,.038,.018);}
    if(job==='cafe'||job==='diner'||job==='boutique')for(let i=0;i<7;i++)form(i%2?'#efdfaa':job==='cafe'?'#669b95':job==='diner'?'#c17277':'#9d87b7',(i-3)*.42,1.03,.62,.43,.12,.50).rotation.x=.14;
    if(o.garden===0)for(const x of [-1.7,-1.3,-.9])form('#d983a4',x,.20,1.66,.35,.32,.31,ball);
    if(o.garden===1)form('#84c7ce',0,.012,1.93,1.8,.09,.72,ball);
    if(o.garden===2)for(let i=0;i<4;i++)form('#c8b194',.03,.028,.65+i*.49,.54,.08,.48);
    if(o.weather)for(let i=0;i<21;i++)form(climate.drops,i*17%39/6-3,.31+i*23%29/7,i*37%35/6-3,.035,o.weather===1?.28:.065,.04).rotation.z=-.22;
   }
   hero.root.visible=Boolean(visit);
   if(visit){
    const [x,z]=xyz(visit.tile);hero.root.position.set(x,.03,z);hero.root.rotation.y=visit.facing;hero.setOwner(owner);hero.set(avatar);
    hero.update(0);
    el!.dataset.studioAvatar=String(islandAvatar(avatar));el!.dataset.studioAvatarRender=hero.style;
    if(hero.style!=='model'&&hero.style!=='portrait'){
     form('#478a7a',x,.25,z,.39,.43,.38,ball);form('#efc4a0',x,.57,z,.40,.40,.38,ball);form('#504041',x,.73,z,.40,.15,.37,ball);
    }
   }
   if(!visit){delete el!.dataset.studioAvatar;delete el!.dataset.studioAvatarRender;}
   const w=Math.max(1,el!.clientWidth),h=Math.max(1,el!.clientHeight);
   const close=Boolean(closeAvatar&&visit),span=close?Math.max(1.25,1.34*w/h):Math.max(3.7,3.10*w/h);
   if(close&&visit){
    const [x,z]=xyz(visit.tile);camera.position.set(x+3.7,3.2,z+5);camera.lookAt(x,.58,z);
   }else{camera.position.set(8,8,10);camera.lookAt(0,.22,0);}
   camera.left=-span;camera.right=span;camera.top=span*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.render(scene,camera);rerender=false;
  }
  const lost=(e:Event)=>{e.preventDefault();render.current=()=>{};setReady(false);};
  const restored=()=>{render.current=build;build();setReady(true);};
  screen.addEventListener('webglcontextlost',lost);screen.addEventListener('webglcontextrestored',restored);
  render.current=build;build();setReady(true);
  const observer=new ResizeObserver(()=>render.current());observer.observe(el);
  return()=>{observer.disconnect();render.current=()=>{};screen.removeEventListener('webglcontextlost',lost);screen.removeEventListener('webglcontextrestored',restored);hero.dispose();box.dispose();ball.dispose();gable.dispose();mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();screen.remove();};
 },[lowQuality]);
 useEffect(()=>render.current(),[props.plan,props.inside,props.job,props.visit,props.avatar,props.owner,props.closeAvatar]);
 const {inside,plan:{options:o,pieces},visit}=props,climate=studioClimate(o);
 const portrait=flatPortrait?.id===selected?flatPortrait.data:undefined;
 const name=selected==='islander'?undefined:islandHeroName(selected,props.lang??0);
 const px=visit?65+visit.tile%5*27:0,pz=visit?(inside?48:54)+Math.floor(visit.tile/5)*18:0;
 return <div ref={host} className="island-studio-view" data-studio-render={ready?'3d':'2d'} data-studio-weather={climate.precipitation} data-studio-season={o.season} data-studio-time={o.time} data-studio-site={o.site} data-studio-camera={props.closeAvatar&&ready?'hero':'room'}>{!ready&&
  <svg aria-hidden="true" viewBox="0 0 240 156" className="island-studio-flat">
   <rect width="240" height="156" rx="12" fill={inside?floors[o.floor][1]:climate.sky}/>
   {inside?<><path d="M35 126V34H205" stroke={walls[o.wall]} strokeWidth="15" fill="none"/><rect x="113" y="129" width="25" height="10" rx="3" fill="#e5d487"/>
    {Object.entries(pieces).map(([id,n])=><rect key={id} x={57+n%5*27} y={43+Math.floor(n/5)*18} rx="4" width="18" height="12" fill={furnitureColor(id)}/>)}
    <rect x="35" y="34" width="171" height="103" fill={lighting[o.light]} opacity=".22"/>
    <g data-studio-window><rect x="117" y="23" width="66" height="34" rx="3" fill={climate.sky} stroke="#c6a881" strokeWidth="3"/>
     <path d="M119 52h62" stroke={climate.ground} strokeWidth="7"/>
     {o.weather!==1&&<circle cx="170" cy="32" r="5" fill={climate.sun}/>}
     <path d="M133 53V39" stroke="#826952" strokeWidth="3"/><circle cx="133" cy="38" r="7" fill={climate.foliage}/>
     {o.site===2&&<circle cx="153" cy="43" r="5" fill={climate.foliage}/>}
     {o.weather!==0&&[123,130,139,147,156,165,174].map((x,i)=><path key={x} d={'M'+x+' '+(29+(i*7)%16)+'l-1 '+(o.weather===1?5:1)} stroke={climate.drops} strokeWidth="1.4"/>)}
    </g></>:
    <><ellipse cx="124" cy="130" rx="94" ry="15" fill={terrain[o.season]}/><rect x="69" y="63" width="108" height="63" rx="5" fill={building[o.exterior]}/>
     <path d={o.exterior===1?'M62 68V55h122v13z':'M56 68l67-44 66 44z'} fill={roof[o.exterior]}/><rect x="109" y="92" width="25" height="34" rx="3" fill="#896b53"/>
     {o.site===1&&<ellipse cx="194" cy="130" rx="28" ry="8" fill="#84bfce"/>}
     {o.site===2&&[48,191].map(x=><g key={x}><path d={'M'+x+' 121v-20'} stroke="#8b6e57" strokeWidth="5"/><circle cx={x} cy="99" r="14" fill={['#bb98a7','#719d71','#b98668','#afcbd1'][o.season]}/></g>)}
     {o.garden===1?<ellipse cx="61" cy="131" rx="19" ry="6" fill="#83bbc9"/>:<path d={o.garden===2?'M122 128v14':'M47 128h19'} stroke={o.garden===2?'#c9b79d':'#cd89a1'} strokeWidth="8"/>}
     {o.weather!==0&&[22,42,67,159,184,209].map((x,i)=><path key={x} d={'M'+x+' '+(24+i*4)+'l-2 '+(o.weather===1?7:2)} stroke={o.weather===1?'#85a9bd':'white'} strokeWidth="2"/>)}</>}
   {visit&&<g data-studio-flat-avatar={selected} data-studio-flat-avatar-render={portrait?'portrait':name?'named-marker':'native'}>
    <title>{name}</title><ellipse cx={px} cy={pz+3} rx="8" ry="3" fill="#285647" opacity=".35"/>
    {portrait?<image href={portrait} x={px-13} y={pz-36} width="26" height="38" preserveAspectRatio="xMidYMax meet"/>:
     <><circle cx={px} cy={pz-2} r={name?7:5} fill="#246759" stroke="white" strokeWidth="2"/>
      {name&&<text x={px} y={pz+.2} textAnchor="middle" fontSize="5.6" fontWeight={700} fill="white">{Array.from(name).slice(0,2).join('')}</text>}</>}
   </g>}
  </svg>}</div>;
}
