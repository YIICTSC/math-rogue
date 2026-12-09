import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import * as THREE from 'three';
import {canWalk,SEASONS,WEATHER,startWalk,type Island,type Point} from './islandCreativeStudioData';
import {isStudioResident,nearestStudioResident,studioAtmosphere,STUDIO_PHASE_TEXT,STUDIO_RESIDENT_LABELS,type StudioResident} from './islandCreativeStudioAtmosphere';

import {createIslandIndoorAvatar} from './islandIndoorAvatar';
import {islandAvatar,type IslandAvatar} from './islandHeroes';
import {PLAZA_COLORS,type PlazaWalker} from './islandPlazaPresence';

const ground={water:'#4999a4',grass:'#81b46a',sand:'#e8c88a',path:'#bd8c65',hill:'#6e925f',bridge:'#a07150'};
const seasons={spring:'#8ab86b',summer:'#6da456',autumn:'#be985b',winter:'#dce6e3'};
const people={
 komugi:{coat:'#d88b50',face:'#f3cc99',ear:'#a65b3d',trim:'#ffefba'},
 yuzuha:{coat:'#e6c359',face:'#f9da91',ear:'#a8883d',trim:'#7ca965'},
 mameta:{coat:'#77a376',face:'#e6bf8f',ear:'#556c49',trim:'#e8ebab'},
 shion:{coat:'#977db3',face:'#efcef0',ear:'#76508d',trim:'#b8dfdf'},
};
const names={spring:['春','Spring','はる'],summer:['夏','Summer','なつ'],autumn:['秋','Autumn','あき'],winter:['冬','Winter','ふゆ'],
 clear:['晴れ','Clear','はれ'],rain:['雨','Rain','あめ'],snow:['雪','Snow','ゆき']} as const;
type AtmosphereEdit=Pick<Island,'season'|'weather'|'hour'>;
const h=(tile:Island['tiles'][number])=>tile.ground==='hill'?.5:tile.ground==='bridge'?.14:tile.ground==='water'?-.19:0;
const walking={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]} as const;
type Landmark=Point&Readonly<{label:string}>;
type Party={position:Point|null;walkers:readonly PlazaWalker[];step:(dx:number,dz:number)=>void;maxPeers?:number};
export default function IslandCreativeStudioPreview({island,lang,onBack,onAtmosphere,party,landmarks,avatar}:{island:Island;avatar?:IslandAvatar;lang:0|1|2;onBack:()=>void;onAtmosphere?:(changes:Partial<AtmosphereEdit>)=>void;party?:Party;landmarks?:readonly Landmark[]}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [soloPosition,setPosition]=useState(()=>startWalk(island)),[angle,setAngle]=useState(.56),[zoom,setZoom]=useState(2),[failed,setFailed]=useState(false);
 const position=party?party.position??undefined:soloPosition;
 const mood=studioAtmosphere(island.hour,island.weather);
 const near=nearestStudioResident(island,position);
 const host=useRef<HTMLDivElement>(null),redraw=useRef<(() => void)|undefined>(undefined),gesture=useRef<{id:number;start:number;angle:number}|undefined>(undefined);
 const pose=useRef({position,angle,zoom,avatar,remote:party?.walkers});pose.current={position,angle,zoom,avatar,remote:party?.walkers};
 const step=(dx:number,dz:number)=>{
  if(party){if(party.position)party.step(dx,dz);return;}
  setPosition(p=>{if(!p)return p;const next={x:p.x+dx,z:p.z+dz};return canWalk(island,next)?next:p;});
 };
 useEffect(()=>{
  const el=host.current!;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  const weather=studioAtmosphere(island.hour,island.weather),night=weather.phase==='night';
  const tone=(from:string,to:string)=>new THREE.Color(from).lerp(new THREE.Color(to),weather.mix);
  const background=tone(weather.from.sky,weather.to.sky).lerp(new THREE.Color(weather.rain?'#73869c':'#d0e5eb'),weather.moisture);
  renderer.setClearColor(background);
  renderer.domElement.dataset.workshopPhase=weather.phase;
  renderer.domElement.dataset.workshopWeather=island.weather;
  renderer.domElement.dataset.workshopSeason=island.season;
  renderer.domElement.dataset.workshopHour=String(island.hour);
  renderer.domElement.dataset.workshopWebgl='true';
  renderer.domElement.setAttribute('aria-label',L('自由開拓島の3Dプレビュー','3D preview of the workshop island','アトリエの しまの 3D'));
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,110);
  scene.fog=new THREE.FogExp2(background,weather.fog);
  const blend=(a:number,b:number)=>a+(b-a)*weather.mix;
  scene.add(new THREE.HemisphereLight(tone(weather.from.hemi,weather.to.hemi),'#777c70',
      blend(weather.from.hemiPower,weather.to.hemiPower)*(1-weather.moisture*.5)));
  const sun=new THREE.DirectionalLight(tone(weather.from.sun,weather.to.sun),blend(weather.from.sunPower,weather.to.sunPower)*(1-weather.moisture));
  sun.position.set(weather.sunX,weather.sunHeight,9);scene.add(sun);
  const accents:THREE.MeshBasicMaterial[]=[];
  const residents:{group:THREE.Group;y:number;index:number}[]=[];
  let residentCount=0;
  const lightAnchors:THREE.Vector3[]=[];
  const lights:THREE.PointLight[]=[];
  const lampGlow=weather.lamps?new THREE.MeshBasicMaterial({color:'#ffcf79'}):undefined;
  if(lampGlow)accents.push(lampGlow);
  const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(.5,10,8),roof=new THREE.ConeGeometry(.68,.52,4),cylinder=new THREE.CylinderGeometry(.13,.19,1,7);
  const geometry=[cube,sphere,roof,cylinder],materials=new Map<string,THREE.MeshStandardMaterial>();
  const material=(color:string)=>{let m=materials.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:1});materials.set(color,m);}return m;};
  const transforms=new Map<string,{shape:THREE.BufferGeometry;color:string;matrices:THREE.Matrix4[]}>();
  const pos=new THREE.Vector3(),scale=new THREE.Vector3(),rot=new THREE.Quaternion();
  function item(shape:THREE.BufferGeometry,color:string,x:number,y:number,z:number,w:number,H:number,d:number,heading=0){
   const key=shape.id+':'+color;
   let batch=transforms.get(key);if(!batch){batch={shape,color,matrices:[]};transforms.set(key,batch);}
   pos.set(x,y,z);scale.set(w,H,d);rot.setFromEuler(new THREE.Euler(0,heading,0));batch.matrices.push(new THREE.Matrix4().compose(pos,rot,scale));
  }
  const box=(color:string,x:number,y:number,z:number,w:number,H:number,d:number)=>item(cube,color,x,y,z,w,H,d);
  function resident(type:StudioResident,x:number,y:number,z:number,index:number){
   const palette=people[type];residentCount++;
   // Preserve a drawable island even when every editable cell is occupied.
   if(residents.length>=36){
    item(sphere,palette.coat,x,y+.26,z,.53,.55,.4);item(sphere,palette.face,x,y+.59,z,.49,.47,.43);
    item(sphere,palette.ear,x,y+.8,z,.38,.19,.35);return;
   }
   const group=new THREE.Group();
   const part=(shape:THREE.BufferGeometry,color:string,x:number,y:number,z:number,w:number,H:number,d:number)=>{
    const m=new THREE.Mesh(shape,material(color));m.position.set(x,y,z);m.scale.set(w,H,d);group.add(m);return m;
   };
   part(sphere,palette.coat,0,.26,0,.53,.55,.4);part(sphere,palette.face,0,.59,.015,.49,.47,.43);
   part(sphere,palette.trim,0,.35,.194,.26,.12,.061);
   for(const dx of [-.087,.087])part(sphere,'#443b4b',dx,.617,.21,.044,.055,.045);
   for(const dx of [-.13,.13])part(sphere,palette.ear,dx,.035,.035,.18,.13,.24);
   if(type==='komugi'){for(const dx of [-.18,.18])part(sphere,palette.ear,dx,.78,.018,.17,.21,.145);}
   if(type==='yuzuha'){part(sphere,palette.coat,0,.81,.01,.35,.17,.34);part(sphere,'#679866',.09,.92,.05,.22,.086,.13).rotation.z=.4;}
   if(type==='mameta'){part(sphere,palette.ear,0,.772,.02,.48,.19,.41);part(sphere,palette.trim,0,.754,.158,.43,.06,.19);}
   if(type==='shion'){for(const dx of [-.14,.14])part(sphere,palette.ear,dx,.82,.025,.12,.32,.13).rotation.z=dx*1.7;}
   group.position.set(x,y,z);group.rotation.y=.3+(index%5)*.19;scene.add(group);residents.push({group,y,index});
  }
  for(const [i,t] of island.tiles.entries()){
   const x=i%island.size,z=Math.floor(i/island.size),y=h(t);
   box(t.ground==='grass'?seasons[island.season]:ground[t.ground],x,(y-.45)/2,z,.994,.45+y,.994);
   if(t.ground==='bridge')for(let k=-2;k<=2;k++)box(k%2?'#b28359':'#99704e',x,y+.018,z+k*.19,.99,.044,.17);
   if(t.ground==='water'&&(x+z)%4===0)box(night?'#5f89a5':'#74b6b9',x+.1,y+.002,z-.15,.4,.012,.05);
   if(island.season==='winter'&&(t.ground==='grass'||t.ground==='hill')&&(i*31)%7<3){
    item(sphere,'#edf4f2',x-.2,y+.012,z+.17,.46,.032,.29);
   }
   if(t.prop==='house'||t.prop==='shop'||t.prop==='museum'){
    const walls=t.prop==='museum'?'#e6dbef':t.prop==='shop'?'#d5e7ce':'#f0dfbf',top=t.prop==='museum'?'#775b97':t.prop==='shop'?'#4d8b7b':'#bb6f58';
    box(walls,x,y+.34,z,.84,.68,.69);item(roof,top,x,y+.88,z,1.06,1,1.02,Math.PI/4);
    box('#4f4650',x,y+.21,z+.35,.21,.42,.03);
    if(t.prop!=='house'){
     box(top,x,y+.57,z+.37,.68,.085,.12);
     box('#a5d6db',x-.265,y+.38,z+.35,.15,.21,.031);
    }
   }else if(t.prop==='tree'){
    item(cylinder,'#855d45',x,y+.34,z,1,.68,1);
    item(sphere,'#4d8b5b',x,y+.87,z,.96,1,.96);item(sphere,'#88aa5b',x-.19,y+1.05,z,.65,.69,.68);
   }else if(t.prop==='bench'){
    box('#865d4a',x,y+.25,z,.78,.12,.42);box('#755247',x,y+.42,z-.15,.79,.24,.08);
    for(const dx of [-.27,.27])box('#48595a',x+dx,y+.105,z,.08,.21,.34);
   }else if(t.prop==='lamp'){
    item(cylinder,'#505b5f',x,y+.51,z,.5,1.02,.5);
    if(lampGlow){
     lightAnchors.push(new THREE.Vector3(x,y+.98,z));
    }else item(sphere,'#b8b5a4',x,y+1.03,z,.47,.46,.47);
   }else if(t.prop==='flowers'){
    for(const [i,dx] of [-.24,0,.24].entries()){
     item(cylinder,'#487b5d',x+dx,y+.12,z+(i%2)*.17,.42,.24,.42);
     item(sphere,['#dd7a8c','#e6b75c','#a883c4'][i],x+dx,y+.26,z+(i%2)*.17,.26,.22,.26);
    }
   }else if(isStudioResident(t.prop)){
    resident(t.prop,x,y,z,i);
   }
  }
  const meshes:THREE.InstancedMesh[]=[...transforms.values()].map(({shape,color,matrices})=>{
   const mesh=new THREE.InstancedMesh(shape,material(color),matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));scene.add(mesh);return mesh;
  });
  if(lampGlow&&lightAnchors.length){
   const glow=new THREE.InstancedMesh(sphere,lampGlow,lightAnchors.length);
   for(const [i,anchor] of lightAnchors.entries()){
    const bulb=anchor.clone();bulb.y+=.055;
    const matrix=new THREE.Matrix4().compose(bulb,new THREE.Quaternion(),new THREE.Vector3(.47,.46,.47));glow.setMatrixAt(i,matrix);
   }
   scene.add(glow);meshes.push(glow);
  }
  for(let i=0;i<Math.min(lightAnchors.length,6);i++){
   const fill=new THREE.PointLight('#ffc971',2,4,1.45);scene.add(fill);lights.push(fill);
  }
  let lightFocus='';
  renderer.domElement.dataset.workshopResidents=String(residentCount);
  renderer.domElement.dataset.workshopLamplights=String(lights.length);
  const precipitation=weather.rain||weather.snow;
  const amount=weather.rain?132:weather.snow?110:0;
  const weatherGeometry=new THREE.BufferGeometry(),values=new Float32Array(amount*(weather.rain?6:3));
  weatherGeometry.setAttribute('position',new THREE.BufferAttribute(values,3).setUsage(THREE.DynamicDrawUsage));
  const weatherMaterial=weather.rain?new THREE.LineBasicMaterial({color:'#c5e9fd',transparent:true,opacity:.74}):
   new THREE.PointsMaterial({color:'#fff9ed',transparent:true,opacity:.88,size:.13,sizeAttenuation:true});
  const particles=weather.rain?new THREE.LineSegments(weatherGeometry,weatherMaterial):new THREE.Points(weatherGeometry,weatherMaterial);
  particles.frustumCulled=false;
  if(precipitation)scene.add(particles);
  renderer.domElement.dataset.workshopPrecipitation=String(amount);
  const drawWeather=(seconds:number)=>{
   const span=island.size+2,range=5;
   for(let i=0;i<amount;i++){
    const index=i*(weather.rain?6:3);
    const x=(i*11.879)%span-1+(weather.snow?Math.sin(seconds+i)*.2:0);
    const z=(i*7.197)%span-1;
    const y=((i*2.717-seconds*(weather.rain?6.2:.78))%range+range)%range;
    values[index]=x;values[index+1]=y;values[index+2]=z;
    if(weather.rain){values[index+3]=x-.085;values[index+4]=y-.39;values[index+5]=z+.085;}
   }
   weatherGeometry.getAttribute('position').needsUpdate=true;
  };
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  renderer.domElement.dataset.workshopMotion=reduced.matches?'reduced':'normal';
  const walker=new THREE.Group();
  for(const [y,color,size] of [[.32,'#45ada1',[.5,.63,.41]],[.74,'#f9d5a9',[.55,.48,.5]],[.94,'#e8914d',[.57,.23,.51]]] as const){
   const mesh=new THREE.Mesh(sphere,material(color));mesh.position.y=y;mesh.scale.set(size[0],size[1],size[2]);walker.add(mesh);
  }
  scene.add(walker);
  let heroFrame=0,previous:Point|undefined,movingUntil=0,lastHeroFrame=0;
  const nativeWalker=new THREE.Group();nativeWalker.add(...walker.children.slice());walker.add(nativeWalker);
  const hero=createIslandIndoorAvatar(scheduleHero);walker.add(hero.root);
  function scheduleHero(){if(!heroFrame)heroFrame=requestAnimationFrame(()=>{heroFrame=0;render();});}
  const visiting=party?Array.from({length:party.maxPeers??PLAZA_COLORS.length},(_,i)=>{
   const color=PLAZA_COLORS[i%PLAZA_COLORS.length];
   const body=new THREE.Group();
   for(const [y,c,scale] of [[.32,color,[.46,.58,.38]],[.68,'#f3d9bd',[.46,.43,.43]],[.87,color,[.49,.22,.5]]] as const){
    const mesh=new THREE.Mesh(sphere,material(c));mesh.position.y=y;mesh.scale.set(scale[0],scale[1],scale[2]);body.add(mesh);
   }
   scene.add(body);body.visible=false;return body;
  }):[];
  const signs:(THREE.SpriteMaterial|THREE.CanvasTexture)[]=[];
  for(const mark of landmarks??[]){
   const canvas=document.createElement('canvas');canvas.width=384;canvas.height=104;
   const pen=canvas.getContext('2d');if(!pen)continue;
   pen.fillStyle='#315e50';pen.beginPath();pen.roundRect(6,6,372,92,26);pen.fill();
   pen.strokeStyle='#e3f1d2';pen.lineWidth=5;pen.stroke();
   pen.fillStyle='#fffceb';pen.font='bold 40px system-ui,sans-serif';pen.textAlign='center';pen.textBaseline='middle';
   pen.fillText(mark.label,192,52,348);
   const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
   const mat=new THREE.SpriteMaterial({map:texture,depthWrite:false});
   const sign=new THREE.Sprite(mat);sign.scale.set(2.22,.60,1);
   sign.position.set(mark.x,1.88,mark.z);scene.add(sign);signs.push(texture,mat);
  }
  let contextLost=false;
  const render=()=>{
   if(contextLost)return;
   const current=pose.current,w=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight);
   if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(w,height,false);
   camera.aspect=w/height;camera.updateProjectionMatrix();
   const center=(island.size-1)/2,p=current.position??{x:center,z:center},overview=current.zoom===2;
   const x=overview?center:p.x,z=overview?center:p.z,y=current.position?h(island.tiles[p.z*island.size+p.x]):0;
   if(lights.length&&lightFocus!==x+','+z){
    lightFocus=x+','+z;
    const order=[...lightAnchors].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
    lights.forEach((lamp,i)=>lamp.position.copy(order[i]));
   }
   const distance=overview?Math.max(13,island.size*.84)*Math.max(1,.78/camera.aspect):current.zoom===1?8:4.4;
   camera.position.set(x+Math.sin(current.angle)*distance,y+distance*(overview?1.02:.68),z+Math.cos(current.angle)*distance);
   camera.lookAt(x,y+(overview?0:.43),z);
   walker.visible=Boolean(current.position);if(current.position){
    const now=performance.now(),dx=previous?p.x-previous.x:0,dz=previous?p.z-previous.z:0;
    if(dx||dz){walker.rotation.y=Math.atan2(dx,dz);movingUntil=now+175;}
    const moving=now<movingUntil;previous=p;
    walker.position.set(p.x,y,p.z);renderer.domElement.dataset.workshopWalk=p.x+','+p.z;
    hero.set(current.avatar);hero.update(lastHeroFrame?(now-lastHeroFrame)/1000:0,moving,reduced.matches);lastHeroFrame=now;
    nativeWalker.visible=hero.style!=='model'&&hero.style!=='portrait';
    renderer.domElement.dataset.workshopAvatar=islandAvatar(current.avatar);
    renderer.domElement.dataset.workshopAvatarRender=hero.style;
    if(moving&&!reduced.matches)scheduleHero();
   }
   for(let i=0;i<visiting.length;i++){
    const m=visiting[i],other=current.remote?.[i];
    m.visible=Boolean(other);
    if(other){
     const level=h(island.tiles[other.z*island.size+other.x]);
     m.position.set(other.x,level,other.z);
     const color=material(PLAZA_COLORS[other.seat%PLAZA_COLORS.length]);
     (m.children[0] as THREE.Mesh).material=color;
     (m.children[2] as THREE.Mesh).material=color;
    }
   }
   renderer.domElement.dataset.workshopRemote=(current.remote??[]).map(w=>w.seat+':'+w.x+','+w.z).join(';');
   renderer.render(scene,camera);
  };
  let frame=0,last=-1000;
  const animate=(now:number)=>{
   frame=0;
   if(contextLost||document.hidden||reduced.matches||!el.isConnected)return;
   if(now-last>=42){
    last=now;const seconds=now/1000;drawWeather(seconds);
    for(const r of residents){
     r.group.position.y=r.y+Math.sin(seconds*2.5+r.index)*.035+.034;
     r.group.rotation.y=.48+Math.sin(seconds*.73+r.index)*.33;
    }
    render();
   }
   frame=requestAnimationFrame(animate);
  };
  const motion=()=>{
   if(frame)cancelAnimationFrame(frame);frame=0;
   renderer.domElement.dataset.workshopMotion=reduced.matches?'reduced':'normal';
   if(!contextLost&&!document.hidden&&!reduced.matches&&(precipitation||residents.length))frame=requestAnimationFrame(animate);
   else{
    drawWeather(0);for(const r of residents){r.group.position.y=r.y;r.group.rotation.y=.48;}render();
   }
  };
  redraw.current=render;const observer=new ResizeObserver(render);observer.observe(el);drawWeather(0);render();
  document.addEventListener('visibilitychange',motion);reduced.addEventListener('change',motion);motion();
  const loss=(e:Event)=>{e.preventDefault();contextLost=true;if(frame)cancelAnimationFrame(frame);frame=0;setFailed(true);};renderer.domElement.addEventListener('webglcontextlost',loss);
  return ()=>{redraw.current=undefined;observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',loss);renderer.domElement.remove();
   if(frame)cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',motion);reduced.removeEventListener('change',motion);
   weatherGeometry.dispose();weatherMaterial.dispose();accents.forEach(m=>m.dispose());
   cancelAnimationFrame(heroFrame);hero.dispose();meshes.forEach(m=>m.dispose());geometry.forEach(g=>g.dispose());signs.forEach(s=>s.dispose());materials.forEach(m=>m.dispose());renderer.dispose();};
 },[island,lang,Boolean(party),party?.maxPeers,landmarks]);
 useEffect(()=>redraw.current?.(),[position,angle,zoom,avatar,party?.walkers]);
 const key=(e:KeyboardEvent)=>{const d=walking[e.key as keyof typeof walking];if(!d||failed)return;e.preventDefault();e.stopPropagation();step(d[0],d[1]);setZoom(0);};
 return <div className="workshop-3d">
  <div className="workshop-3d-frame" ref={host} data-workshop-walker={position?position.x+','+position.z:undefined} tabIndex={0} onKeyDown={key}
   onPointerDown={e=>{if(e.button||failed)return;gesture.current={id:e.pointerId,start:e.clientX,angle};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.focus();}}
   onPointerMove={e=>{const g=gesture.current;if(g?.id===e.pointerId)setAngle(g.angle+(e.clientX-g.start)*.014);}}
   onPointerUp={()=>{gesture.current=undefined;}} onPointerCancel={()=>{gesture.current=undefined;}}>
   {failed&&<p role="status">{L('この端末では3D表示を利用できません。地図の編集は続けられます。','3D is unavailable. You can still edit the map.','3Dは つかえないよ。ちずの へんしゅうは できるよ。')}</p>}
  </div>
  <div className="workshop-buttons workshop-weather" data-workshop-atmosphere>
   <span><b>{STUDIO_PHASE_TEXT[mood.phase][lang]}</b> · {String(island.hour).padStart(2,'0')}:00 · {names[island.season][lang]} · {names[island.weather][lang]}</span>
   {onAtmosphere&&<>
    <label>{L('季節','Season','きせつ')}<select data-workshop-preview-season value={island.season} onChange={e=>{const season=SEASONS.find(s=>s===e.target.value);if(season)onAtmosphere({season});}}>{SEASONS.map(s=><option key={s} value={s}>{names[s][lang]}</option>)}</select></label>
    <label>{L('天気','Weather','てんき')}<select data-workshop-preview-weather value={island.weather} onChange={e=>{const weather=WEATHER.find(w=>w===e.target.value);if(weather)onAtmosphere({weather});}}>{WEATHER.map(w=><option key={w} value={w}>{names[w][lang]}</option>)}</select></label>
    <label>{L('時刻','Time','じこく')}<select data-workshop-preview-hour value={island.hour} onChange={e=>onAtmosphere({hour:Number(e.target.value)})}>{Array.from({length:24},(_,n)=><option key={n} value={n}>{String(n).padStart(2,'0')}:00</option>)}</select></label>
   </>}
  </div>
  {near&&<small className="workshop-resident-label" role="status" data-workshop-near-resident={near.type}>{L('近くの住人','Resident nearby','ちかくの じゅうにん')}：{STUDIO_RESIDENT_LABELS[near.type][lang]}</small>}
  <div className="workshop-buttons">
   <button data-workshop-plan onClick={onBack}>{L('編集地図へ','Back to plan','ちずに もどる')}</button>
   <button data-workshop-zoom disabled={failed} onClick={()=>setZoom(z=>(z+1)%3)}>{[L('近く','Near','ちかく'),L('遠く','Far','とおく'),L('全景','Overview','ぜんけい')][zoom]}</button>
   <button disabled={failed} onClick={()=>setAngle(a=>a+Math.PI/4)} aria-label={L('カメラを回す','Turn camera','カメラを まわす')}>↻</button>
   {!failed&&position&&Object.entries(walking).slice(0,4).map(([k,[x,z]],i)=><button key={k} data-workshop-step={k} onClick={()=>{step(x,z);setZoom(0);}} aria-label={k}>{['↑','↓','←','→'][i]}</button>)}
  </div>
  {!failed&&!position&&<p>{L('歩ける場所がありません。編集地図で陸や橋を作れます。','There is nowhere to walk. Add land or bridges on the plan.','あるける ばしょが ないよ。りくや はしを つくってね。')}</p>}
 </div>;
}
