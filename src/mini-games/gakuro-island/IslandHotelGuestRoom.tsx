import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint} from './engine';
import {HOTEL_GUESTS,HOTEL_THEMES,type HotelStay,type HotelTheme} from './islandHotelData';

const dirs:Record<string,readonly[number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
const palette={sea:['#d8c5a4','#a8d7cf','#429398','#78c8d1'],wood:['#bd946d','#d7ce9d','#778c50','#a2b47b'],star:['#a497b7','#b0a1c3','#655b96','#383450']} as const;
const start={x:2,z:3};
const targets=[{x:0,z:0},{x:4,z:0},{x:4,z:3}];
const walkable=({x,z}:IslandPoint)=>x>=0&&x<=4&&z>=0&&z<=3&&!targets.some(p=>p.x===x&&p.z===z);

export function IslandHotelGuestRoom({avatar,owner,theme,stay,lang,paused,lowQuality,onBack}:{avatar:unknown;owner?:IndoorAppearanceOwner;theme:HotelTheme;stay?:HotelStay;lang:0|1|2;paused:boolean;lowQuality?:boolean;onBack:()=>void}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const host=useRef<HTMLDivElement>(null),stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const pose=useRef({point:start,heading:Math.PI,moving:false}),draw=useRef<(dt:number)=>void>(undefined);
 const [point,P]=useState<IslandPoint>(start),[mode,M]=useState('map'),[hero,H]=useState('native'),[note,N]=useState<string>();
 const near=targets.findIndex(p=>Math.hypot(point.x-p.x,point.z-p.z)<=1.15);
 const guest=stay&&HOTEL_GUESTS[stay.guest];
 const actions=[L('ベッドを見る','Look at bed','ベッドを みる'),L('窓の景色を見る','Look out window','まどの けしきを みる'),
  guest?L('お客さまと話す','Talk to guest','おきゃくさんと はなす'):L('案内帳を見る','Read the welcome book','あんないちょうを みる')];
 const look=()=>{if(!paused&&near>=0)N([
  L('ふかふかのベッドで旅の疲れを休められそう。','A soft bed to rest after a day out.','ふかふかの ベッドで ひとやすみ できそう。'),
  theme==='sea'?L('窓の向こうに波がきらめく。','Waves shimmer beyond the window.','まどの むこうで なみが きらめく。'):theme==='wood'?L('窓の向こうに木々が揺れる。','Nearby trees sway beyond the window.','まどの むこうで きが ゆれる。'):L('窓から星がよく見える。','Stars are bright through this window.','まどから ほしが よくみえる。'),
  guest?stay?.stars===5?L('ぴったりの部屋だったよ、ありがとう！','This room is just right. Thank you!','ぴったりの へやだよ。ありがとう！'):L('案内ありがとう、ここでひと休みするよ。','Thanks for showing me in. I’ll rest here.','あんない ありがとう。ここで ひとやすみ するよ。'):L('お客さまを迎える準備ができた。','The welcome book is ready for guests.','おきゃくさんを むかえる じゅんびが できたよ。'),
 ][near]);};
 useEffect(()=>{N(undefined);},[near]);
 useEffect(()=>{
  const root=host.current;if(!root)return;
  let gl:T.WebGLRenderer;
  try{gl=new T.WebGLRenderer({antialias:!lowQuality,powerPreference:'low-power'});}catch{return;}
  const canvas=gl.domElement;canvas.setAttribute('aria-hidden','true');root.appendChild(canvas);
  gl.setPixelRatio(Math.min(window.devicePixelRatio||1,lowQuality?1:1.45));
  const scene=new T.Scene();scene.background=new T.Color('#f4ecdc');
  const light=new T.DirectionalLight('#fff6dd',2.45);light.position.set(1,6,4);
  scene.add(new T.HemisphereLight('#ffffff','#a7977d',2.1),light);
  const [floor,wall,rug,view]=palette[theme];
  const materials=new Map<string,T.MeshStandardMaterial>(),geometries:T.BufferGeometry[]=[];
  function mesh(g:T.BufferGeometry,c:string,x:number,y:number,z:number){
   const material=materials.get(c)??new T.MeshStandardMaterial({color:c,roughness:.78});materials.set(c,material);
   geometries.push(g);const o=new T.Mesh(g,material);o.position.set(x,y,z);scene.add(o);return o;
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
  const orb=(x:number,y:number,z:number,r:number,c:string)=>mesh(new T.SphereGeometry(r,12,8),c,x,y,z);
  box(2,-.07,1.5,5.22,.14,4.2,floor);box(2,.83,-.6,5.22,1.66,.16,wall);box(-.59,.59,1.5,.14,1.18,4.2,wall);
  box(2,.015,1.5,2.3,.024,1.53,rug);box(2,.02,3.20,.66,.024,.75,'#d4a860');
  for(let i=0;i<5;i++)box(1.29+i*.35,.034,1.5,.14,.009,.14,'#ffedc2').rotation.y=Math.PI/4;
  box(0,.16,.04,.89,.32,1.01,'#825f50');box(0,.39,.04,.86,.16,1,'#f8eecf');box(0,.465,.15,.87,.06,.69,rug);box(0,.49,-.24,.60,.11,.24,'#fff7d8');
  box(3.89,1.02,-.48,1.2,.75,.075,'#74635c');box(3.89,1.02,-.42,1.07,.65,.035,view);
  box(3.89,1.02,-.391,.03,.68,.03,'#fff0cd');
  if(theme==='sea')for(let i=0;i<3;i++)box(3.89,.85+i*.105,-.386,.92,.018,.014,'#dcf3ee');
  if(theme==='wood')for(let i=0;i<3;i++){box(3.54+i*.33,.88,-.39,.04,.34,.02,'#6a5541');orb(3.54+i*.33,1.13,-.39,.13,'#466d42').scale.z=.08;}
  if(theme==='star')for(const [x,y] of [[3.6,1.23],[3.77,.93],[4,1.24],[4.18,1.02],[4.26,.84]])box(x,y,-.385,.055,.052,.013,'#ffe5a2').rotation.z=.8;
  box(.70,.25,.0,.27,.50,.27,'#976950');orb(.70,.59,0,.14,theme==='wood'?'#5b894f':'#ffdd93');
  box(4,.12,3,.61,.24,.51,'#8d6b58');
  if(guest){const coat=HOTEL_THEMES[guest.theme].color;
   orb(4,.45,3,.21,coat).scale.set(.9,1.22,.82);orb(4,.79,3,.194,'#e9b38c');
   for(const x of [3.865,4.135])orb(x,.94,3,.079,coat);
   for(const x of [3.94,4.06])orb(x,.815,3.179,.021,'#332f2a');
  }else box(4,.27,3,.31,.06,.21,'#ead6a4');
  const camera=new T.OrthographicCamera(-4,4,2.55,-2.55,.05,40);camera.position.set(3.21,7.5,9.9);camera.lookAt(2,.33,1.5);
  let lost=false;
  const render=(dt:number)=>{if(lost)return;const a=pose.current;person.root.position.set(a.point.x,0,a.point.z);
   person.root.rotation.y=a.heading;mark.visible=['native','loading','unavailable'].includes(person.style);
   person.update(dt,a.moving,matchMedia('(prefers-reduced-motion: reduce)').matches);gl.render(scene,camera);};
  const person=createIslandIndoorAvatar(()=>{H(person.style);render(0);},{height:.91});
  const mark=orb(0,.25,0,.18,'#be8352');person.root.add(mark);scene.add(person.root);
  const resize=()=>{const w=root.clientWidth,h=root.clientHeight;if(!w||!h||lost)return;
   gl.setSize(w,h,false);const y=Math.max(2.56,2.92*h/w),x=y*w/h;
   camera.top=y;camera.bottom=-y;camera.right=x;camera.left=-x;camera.updateProjectionMatrix();render(0);};
  const obs=new ResizeObserver(resize);obs.observe(root);draw.current=render;
  const stop=(event:Event)=>{event.preventDefault();lost=true;M('map');};
  const restore=()=>{lost=false;resize();M('webgl');};
  canvas.addEventListener('webglcontextlost',stop);canvas.addEventListener('webglcontextrestored',restore);
  person.setOwner(owner);person.set(avatar);resize();M('webgl');
  return()=>{draw.current=undefined;obs.disconnect();canvas.removeEventListener('webglcontextlost',stop);canvas.removeEventListener('webglcontextrestored',restore);person.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());gl.dispose();gl.forceContextLoss();canvas.remove();};
 },[avatar,owner,theme,guest,lowQuality]);
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};pose.current.moving=false;draw.current?.(0);};clear();if(paused)return;
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(dirs,e.code)||e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLSelectElement)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  let frame=0,last=performance.now();
  const tick=(now:number)=>{const dt=Math.min(.037,(now-last)/1000);last=now;let x=0,z=0;
   for(const k of held.current){x+=dirs[k][0];z+=dirs[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   const a=pose.current,next=sweepFreeMovement(a.point,v.x*dt*2.8,v.z*dt*2.8,walkable),m=next!==a.point;
   if(m){a.point=next;a.heading=Math.atan2(v.x,v.z);P(next);} if(m||a.moving){a.moving=m;draw.current?.(dt);}
   frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 return <section className="island-hotel-guestroom" data-hotel-guestroom={theme} data-hotel-renderer={mode} data-hotel-hero={hero} data-hotel-point={point.x.toFixed(3)+','+point.z.toFixed(3)} data-hotel-near={near>=0?['bed','view','guest'][near]:undefined}>
  <header><h4>{HOTEL_THEMES[theme].label[lang]}</h4><button type="button" data-hotel-room-back onClick={onBack}>{L('受付へ戻る','Back to reception','うけつけに もどる')}</button></header>
  <div ref={host} className="island-hotel-guestroom-stage">{mode==='map'&&<svg viewBox="0 0 280 224" role="img" aria-label={L('客室の平面図','Guest room map','へやの ちず')}>
   <rect width="280" height="224" fill={palette[theme][0]}/><rect x="79" y="73" width="122" height="77" rx="9" fill={palette[theme][2]}/>
   {targets.map((p,i)=><g key={i}><rect x={p.x*56+5} y={p.z*56+5} width="46" height="46" rx="8" fill={palette[theme][1]}/><text x={p.x*56+28} y={p.z*56+36} textAnchor="middle" fill="#173a30">{['▤','◇','●'][i]}</text></g>)}
   <IslandIndoorMarker avatar={avatar} lang={lang} x={point.x*56+28} z={point.z*56+28}/>
  </svg>}</div>
  <IslandStick disabled={paused} label={L('客室を歩く','Walk in the room','へやを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  <button type="button" data-hotel-inspect disabled={near<0||paused} onClick={look}>{actions[near]??L('家具やお客さまに近づく','Walk up to a furnishing or guest','かぐや おきゃくさんに ちかづく')}</button>
  {note&&<p role="status" data-hotel-inspection>{note}</p>}
 </section>;
}
