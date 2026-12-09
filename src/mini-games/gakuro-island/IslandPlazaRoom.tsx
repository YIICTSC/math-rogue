import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {PLAZA_COLORS,type PlazaPresence} from './islandPlazaPresence';
import {ROOM_SIDE,type Facility} from './islandPlazaRoomState';

type Props={facility:Facility;presence:PlazaPresence;lang:0|1|2;step:(x:number,z:number)=>void;exit:()=>void};
const controls=[['↑',0,-1,'ArrowUp'],['←',-1,0,'ArrowLeft'],['↓',0,1,'ArrowDown'],['→',1,0,'ArrowRight']] as const;
export default function IslandPlazaRoom({facility,presence,lang,step,exit}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],museum=facility.kind==='museum';
 const host=useRef<HTMLDivElement|null>(null),draw=useRef<(()=>void)|null>(null),state=useRef(presence);
 state.current=presence;
 const [fallback,setFallback]=useState(false);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let r:THREE.WebGLRenderer;
  try{r=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{setFallback(true);return;}
  r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));
  el.appendChild(r.domElement);
  r.domElement.dataset.plazaInteriorWebgl=facility.kind;
  r.domElement.setAttribute('aria-label',museum?'Museum interior':'Shop interior');
  const scene=new THREE.Scene();scene.background=new THREE.Color(museum?'#dfe5ef':'#fae7d0');
  scene.add(new THREE.HemisphereLight('#fff2df','#685690',2));
  const light=new THREE.DirectionalLight('#fff9e9',2.25);light.position.set(4,9,5);scene.add(light);
  const camera=new THREE.OrthographicCamera(-5,5,5,-5,.05,90);
  camera.position.set(10,12,15);camera.lookAt(3,.2,3);
  const box=new THREE.BoxGeometry(),sphere=new THREE.SphereGeometry(.5,16,12),ring=new THREE.TorusGeometry(.28,.074,12,22);
  const mats=new Map<string,THREE.MeshStandardMaterial>();
  const material=(color:string)=>{let m=mats.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.86});mats.set(color,m);}return m;};
  function part(parent:THREE.Object3D,geo:THREE.BufferGeometry,shade:string,x:number,y:number,z:number,w:number,h:number,d:number){
   const m=new THREE.Mesh(geo,material(shade));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  const tile=(shade:string,x:number,y:number,z:number,w:number,h:number,d:number)=>part(scene,box,shade,x,y,z,w,h,d);
  const trim=museum?'#4f678c':'#8f5438';
  tile(trim,3,-.25,3,7.2,.35,7.2);
  tile(museum?'#b8cbe8':'#e1ba89',3,1.1,-.57,7.2,2.4,.18);
  tile(museum?'#bbc8e3':'#e9c89d',-.57,1.1,3,.18,2.4,7.2);
  tile(trim,3,2.32,-.61,7.2,.16,.23);tile(trim,-.61,2.32,3,.23,.16,7.2);
  for(let z=0;z<ROOM_SIDE;z++)for(let x=0;x<ROOM_SIDE;x++){
   const floor=museum?(z>=4&&x===3?'#b5a3cb':(x+z)%2?'#eadbce':'#e0d4ca'):(x+z)%2?'#d9ac77':'#e6bb85';
   tile(floor,x,-.044,z,.993,.09,.993);
  }
  for(const x of [1,3,5]){
   tile('#f8eddd',x,1.5,-.46,.82,.72,.04);
   tile(museum?'#8278aa':'#749676',x,1.5,-.426,.55,.49,.04);
  }
  if(museum){
   for(const x of [1,3,5]){
    tile('#626d9a',x,.32,2,.72,.64,.72);
    tile('#e2e7fc',x,.657,2,.77,.077,.77);
   }
   part(scene,ring,'#d5814b',1,.92,2,1.2,1.2,1.2);
   part(scene,ring,'#a55c38',1,.92,2.01,.68,.68,1);
   const fossil=part(scene,sphere,'#d6af70',3,1,2,.52,.77,.27);fossil.rotation.z=-.48;
   part(scene,sphere,'#845374',5,.97,2,.58,.57,.55);
   for(const x of [4.85,5.16])part(scene,sphere,'#c795b6',x,1.03,2.19,.22,.3,.16);
  }else{
   for(const x of [1,2,3,4,5]){
    tile('#af6d51',x,.36,1,.94,.72,.68);tile('#f4d7af',x,.77,1,.98,.12,.71);
    for(const dx of [-.22,.03,.24])part(scene,sphere,x%2?'#db805b':'#89a86b',x+dx,.94,.99,.22,.23,.23);
   }
   tile('#bc8060',1,.42,3,.85,.84,.78);tile('#efcd95',1,.85,3,.91,.095,.82);
   tile('#6c7288',1,.99,3,.43,.21,.25);
  }
  const people=PLAZA_COLORS.map(shade=>{
   const g=new THREE.Group();scene.add(g);
   part(g,sphere,shade,0,.3,0,.57,.62,.46);
   part(g,sphere,'#f7d9ad',0,.71,0,.52,.49,.49);
   part(g,sphere,shade,0,.91,0,.58,.21,.51);
   return g;
  });
  let lost=false;
  const repaint=()=>{
   if(lost)return;
   const width=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight),aspect=width/height;
   const frame=Math.max(4.6,4.3/aspect);
   camera.left=-frame*aspect;camera.right=frame*aspect;camera.top=frame;camera.bottom=-frame;camera.updateProjectionMatrix();
   r.setSize(width,height,false);
   const current=state.current;
   people.forEach((g,i)=>{
    const w=current.walkers[i];g.visible=Boolean(w);
    if(w){
     g.position.set(w.x,0,w.z);const color=material(PLAZA_COLORS[w.seat%PLAZA_COLORS.length]);
     (g.children[0] as THREE.Mesh).material=color;(g.children[2] as THREE.Mesh).material=color;
    }
   });
   r.domElement.dataset.plazaInteriorWalkers=current.walkers.map(w=>w.seat+':'+w.x+','+w.z).join(';');
   r.render(scene,camera);
  };
  const resize=new ResizeObserver(repaint);resize.observe(el);draw.current=repaint;repaint();
  const error=(e:Event)=>{e.preventDefault();lost=true;setFallback(true);};
  r.domElement.addEventListener('webglcontextlost',error);
  return ()=>{resize.disconnect();draw.current=null;r.domElement.removeEventListener('webglcontextlost',error);r.domElement.remove();
   for(const m of mats.values())m.dispose();box.dispose();sphere.dispose();ring.dispose();r.dispose();};
 },[facility.kind,museum]);
 useEffect(()=>draw.current?.(),[presence]);
 return <section data-plaza-interior={facility.kind} className="island-plaza-interior">
  <h4>{museum?L('広場の博物館','Plaza museum','ひろばの はくぶつかん'):L('広場の商店','Plaza shop','ひろばの しょうてん')}</h4>
  <p data-plaza-interior-count={presence.walkers.length}>{L('館内の仲間','Together inside','なかに いる なかま')} <strong>{presence.walkers.length}</strong></p>
  <div className="island-plaza-interior-canvas" ref={host} tabIndex={0} onKeyDown={e=>{
   const c=controls.find(x=>x[3]===e.key);if(c){e.preventDefault();e.stopPropagation();step(c[1],c[2]);}
  }}/>
  {fallback&&<p role="status">{L('この端末では施設の3D表示が使えません。','3D is unavailable on this device.','この たんまつでは 3Dを つかえません。')}</p>}
  <div className="island-visit-build-toolbar">
   {controls.map(([symbol,x,z,key])=><button type="button" key={key} data-plaza-room-step={key} aria-label={key} onClick={()=>step(x,z)}>{symbol}</button>)}
   <button type="button" data-plaza-room-exit onClick={exit}>{L('広場へ出る','Return to plaza','ひろばへ でる')}</button>
  </div>
 </section>;
}
