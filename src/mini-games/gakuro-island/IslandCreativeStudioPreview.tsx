import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import * as THREE from 'three';
import {canWalk,startWalk,type Island} from './islandCreativeStudioData';

const ground={water:'#4999a4',grass:'#81b46a',sand:'#e8c88a',path:'#bd8c65',hill:'#6e925f',bridge:'#a07150'};
const seasons={spring:'#8ab86b',summer:'#6da456',autumn:'#be985b',winter:'#dce6e3'};
const people={komugi:'#d88b50',yuzuha:'#e6c359',mameta:'#77a376',shion:'#977db3'};
const h=(tile:Island['tiles'][number])=>tile.ground==='hill'?.5:tile.ground==='bridge'?.14:tile.ground==='water'?-.19:0;
const walking={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]} as const;
export default function IslandCreativeStudioPreview({island,lang,onBack}:{island:Island;lang:0|1|2;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [position,setPosition]=useState(()=>startWalk(island)),[angle,setAngle]=useState(.56),[zoom,setZoom]=useState(2),[failed,setFailed]=useState(false);
 const host=useRef<HTMLDivElement>(null),redraw=useRef<(() => void)|undefined>(undefined),gesture=useRef<{id:number;start:number;angle:number}|undefined>(undefined);
 const pose=useRef({position,angle,zoom});pose.current={position,angle,zoom};
 const step=(dx:number,dz:number)=>setPosition(p=>{
   if(!p)return p;const next={x:p.x+dx,z:p.z+dz};return canWalk(island,next)?next:p;
 });
 useEffect(()=>{
  const el=host.current!;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  const dark=island.hour<6||island.hour>=19,background=dark?'#52617e':island.weather==='rain'?'#a4bbb8':'#cde3d9';
  renderer.setClearColor(background);
  renderer.domElement.dataset.workshopWebgl='true';
  renderer.domElement.setAttribute('aria-label',L('自由開拓島の3Dプレビュー','3D preview of the workshop island','アトリエの しまの 3D'));
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,110);
  scene.fog=new THREE.FogExp2(background,island.weather==='clear'?.011:.024);
  scene.add(new THREE.HemisphereLight(dark?'#c7d8ff':'#fff4df','#788063',dark?1.24:2.18));
  const sun=new THREE.DirectionalLight(dark?'#c2d4ff':'#ffe5b5',dark?.65:1.7);sun.position.set(-7,17,9);scene.add(sun);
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
  for(const [i,t] of island.tiles.entries()){
   const x=i%island.size,z=Math.floor(i/island.size),y=h(t);
   box(t.ground==='grass'?seasons[island.season]:ground[t.ground],x,(y-.45)/2,z,.994,.45+y,.994);
   if(t.ground==='bridge')for(let k=-2;k<=2;k++)box(k%2?'#b28359':'#99704e',x,y+.018,z+k*.19,.99,.044,.17);
   if(t.ground==='water'&&(x+z)%4===0)box('#74b6b9',x+.1,y+.002,z-.15,.4,.012,.05);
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
    item(cylinder,'#505b5f',x,y+.51,z,.5,1.02,.5);item(sphere,'#ffd36c',x,y+1.03,z,.47,.46,.47);
   }else if(t.prop==='flowers'){
    for(const [i,dx] of [-.24,0,.24].entries()){
     item(cylinder,'#487b5d',x+dx,y+.12,z+(i%2)*.17,.42,.24,.42);
     item(sphere,['#dd7a8c','#e6b75c','#a883c4'][i],x+dx,y+.26,z+(i%2)*.17,.26,.22,.26);
    }
   }else if(t.prop!=='none'){
    item(sphere,people[t.prop],x,y+.26,z,.5,.55,.4);item(sphere,'#f0d3ae',x,y+.58,z,.46,.44,.42);
   }
  }
  const meshes=[...transforms.values()].map(({shape,color,matrices})=>{
   const mesh=new THREE.InstancedMesh(shape,material(color),matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));scene.add(mesh);return mesh;
  });
  const walker=new THREE.Group();
  for(const [y,color,size] of [[.32,'#45ada1',[.5,.63,.41]],[.74,'#f9d5a9',[.55,.48,.5]],[.94,'#e8914d',[.57,.23,.51]]] as const){
   const mesh=new THREE.Mesh(sphere,material(color));mesh.position.y=y;mesh.scale.set(size[0],size[1],size[2]);walker.add(mesh);
  }
  scene.add(walker);
  const render=()=>{
   const current=pose.current,w=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight);
   if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(w,height,false);
   camera.aspect=w/height;camera.updateProjectionMatrix();
   const center=(island.size-1)/2,p=current.position??{x:center,z:center},overview=current.zoom===2;
   const x=overview?center:p.x,z=overview?center:p.z,y=current.position?h(island.tiles[p.z*island.size+p.x]):0;
   const distance=overview?Math.max(13,island.size*.84)*Math.max(1,.78/camera.aspect):current.zoom===1?8:4.4;
   camera.position.set(x+Math.sin(current.angle)*distance,y+distance*(overview?1.02:.68),z+Math.cos(current.angle)*distance);
   camera.lookAt(x,y+(overview?0:.43),z);
   walker.visible=Boolean(current.position);if(current.position){walker.position.set(p.x,y,p.z);renderer.domElement.dataset.workshopWalk=p.x+','+p.z;}
   renderer.render(scene,camera);
  };
  redraw.current=render;const observer=new ResizeObserver(render);observer.observe(el);render();
  const loss=(e:Event)=>{e.preventDefault();setFailed(true);};renderer.domElement.addEventListener('webglcontextlost',loss);
  return ()=>{redraw.current=undefined;observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',loss);renderer.domElement.remove();
   meshes.forEach(m=>m.dispose());geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();};
 },[island,lang]);
 useEffect(()=>redraw.current?.(),[position,angle,zoom]);
 const key=(e:KeyboardEvent)=>{const d=walking[e.key as keyof typeof walking];if(!d||failed)return;e.preventDefault();e.stopPropagation();step(d[0],d[1]);setZoom(0);};
 return <div className="workshop-3d">
  <div className="workshop-3d-frame" ref={host} tabIndex={0} onKeyDown={key}
   onPointerDown={e=>{if(e.button||failed)return;gesture.current={id:e.pointerId,start:e.clientX,angle};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.focus();}}
   onPointerMove={e=>{const g=gesture.current;if(g?.id===e.pointerId)setAngle(g.angle+(e.clientX-g.start)*.014);}}
   onPointerUp={()=>{gesture.current=undefined;}} onPointerCancel={()=>{gesture.current=undefined;}}>
   {failed&&<p role="status">{L('この端末では3D表示を利用できません。地図の編集は続けられます。','3D is unavailable. You can still edit the map.','3Dは つかえないよ。ちずの へんしゅうは できるよ。')}</p>}
  </div>
  <div className="workshop-buttons">
   <button data-workshop-plan onClick={onBack}>{L('編集地図へ','Back to plan','ちずに もどる')}</button>
   <button data-workshop-zoom disabled={failed} onClick={()=>setZoom(z=>(z+1)%3)}>{[L('近く','Near','ちかく'),L('遠く','Far','とおく'),L('全景','Overview','ぜんけい')][zoom]}</button>
   <button disabled={failed} onClick={()=>setAngle(a=>a+Math.PI/4)} aria-label={L('カメラを回す','Turn camera','カメラを まわす')}>↻</button>
   {!failed&&position&&Object.entries(walking).slice(0,4).map(([k,[x,z]],i)=><button key={k} data-workshop-step={k} onClick={()=>{step(x,z);setZoom(0);}} aria-label={k}>{['↑','↓','←','→'][i]}</button>)}
  </div>
  {!failed&&!position&&<p>{L('歩ける場所がありません。編集地図で陸や橋を作れます。','There is nowhere to walk. Add land or bridges on the plan.','あるける ばしょが ないよ。りくや はしを つくってね。')}</p>}
 </div>;
}
