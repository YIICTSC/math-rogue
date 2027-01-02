import {useEffect,useRef,type MutableRefObject} from 'react';
import * as T from 'three';
import {MOVES,ROSTER,SPECIALS,type Match,type Fighter} from './engine';
import {SpriteRig} from './SpriteRig';
import {SuperEffects} from './SuperEffects';
import {pairProfile,pairFrame,pairReach} from './pairAssist';
import {loadPairAssets} from './PairAssistVisual';
import {mountCanvasDuel} from './CanvasDuelStage';

const mix=(a:number,b:number,x:number)=>a+(b-a)*x;
function sign(label:string,subtitle:string,bg:string,fg:string){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const p=canvas.getContext('2d')!;p.fillStyle=bg;p.fillRect(0,0,1024,256);p.lineWidth=8;p.strokeStyle='#e9d7a8';p.strokeRect(8,8,1008,240);
 p.textAlign='center';p.fillStyle=fg;p.font='italic 900 105px system-ui';p.fillText(label,512,132);p.font='700 32px system-ui';p.fillText(subtitle,512,190);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
export default function Stage({state,arena,language=0,onReady}:{state:MutableRefObject<Match>,arena:number,language?:number,onReady:(ready:boolean,status?:'unsupported'|'lost'|'assets')=>void}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current!;let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{return mountCanvasDuel(el,state,arena,language,onReady);}
  const small=el.clientWidth<=900;renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.2:1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.domElement.dataset.modelRevision=SpriteRig.revision;renderer.domElement.dataset.duelRenderer='webgl';renderer.domElement.dataset.fighterRoster=state.current.fighters.map(f=>f.hero+':'+f.ally).join(',');el.appendChild(renderer.domElement);renderer.domElement.dataset.fighterRosterCount=String(ROSTER.length);const superFx=new SuperEffects(el,language,state.current.fighters.map(f=>f.hero));
  const scene=new T.Scene(), night=arena===1, sky=night?0x283d67:0xf0bba0;scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,18,43);
  // Cel-rendered characters use a directional key, cool fill and back rim.
  // No real-time environment map or expensive full-screen post-processing.
  const camera=new T.PerspectiveCamera(34,1,.1,100);
  scene.add(new T.HemisphereLight(night?0xb7d5ff:0xfff0dd,night?0x4f577c:0x70646b,1.55));
  const sun=new T.DirectionalLight(night?0xc6eaff:0xffdcb5,night?2.15:2.75);sun.position.set(-6,9,7);sun.castShadow=true;sun.shadow.mapSize.set(small?512:1024,small?512:1024);
  sun.shadow.camera.left=-9;sun.shadow.camera.right=9;sun.shadow.camera.top=7;sun.shadow.camera.bottom=-7;sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;scene.add(sun);
  const rim=new T.DirectionalLight(night?0x9ec5ff:0xffc483,1.85);rim.position.set(4,6,-8);scene.add(rim);
  const keyFill=new T.DirectionalLight(night?0xb7ddff:0xfff0e1,.9);keyFill.position.set(5,3.8,7.5);scene.add(keyFill);
  // Shared shape + per-material instancing keeps the richly dressed court inexpensive.
  const boxes=new Map<number,{pos:T.Vector3;scale:T.Vector3}[]>();
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{let list=boxes.get(c);if(!list){list=[];boxes.set(c,list);}list.push({pos:new T.Vector3(x,y,z),scale:new T.Vector3(w,h,d)});};
  const standard=(c:number)=>new T.MeshStandardMaterial({color:c,roughness:.8});
  const line=(x:number,z:number,w:number,d:number,c:number)=>box(x,.014,z,w,.022,d,c);
  box(0,-.2,0,30,.32,15,night?0x31425f:0xa49387);
  box(0,-.05,0,13,.10,4.6,night?0x435b87:0xba8059);
  for(let x=-6;x<=6;x++)line(x,0,.035,4.4,night?0x7697b2:0xe1bd8f);
  for(const z of [-2.20,2.20])line(0,z,13,.07,0xffecbd);for(const x of [-6.5,6.5])line(x,0,.07,4.4,0xffecbd);
  line(0,0,.075,4.2,0xf3e0b4);
  const floorRing=new T.Mesh(new T.RingGeometry(.94,1.0,64),new T.MeshBasicMaterial({color:night?0x99cbff:0xffebc6,side:T.DoubleSide}));floorRing.rotation.x=-Math.PI/2;floorRing.position.set(0,.023,0);scene.add(floorRing);
  for(const x of [-5.65,5.65]){line(x,0,1.15,.055,0xeee1ba);line(x,0,.055,1.25,0xeee1ba);}
  if(!night){
   // Original sunset sports festival: school facade, depth-layered windows,
   // graduation banners, shaded crowd benches, trees and pennant strings.
   box(0,2.9,-5.9,27,5.8,1.2,0xe8cdb3);
   box(0,.41,-5.2,27,.43,.24,0xad786b);
   box(0,3,-5.22,27,.16,.24,0x9b7c79);box(0,5.75,-5.2,27,.22,.43,0x9a6868);
   for(let x=-12;x<=12;x+=2.45){
    box(x,1.67,-5.13,1.8,1.8,.06,0x7691a7);box(x,1.68,-5.04,.045,1.8,.12,0xf8e3d0);box(x,1.66,-5.04,1.8,.055,.12,0xf8e3d0);
    box(x,4.13,-5.12,1.8,1.3,.055,0x89a7b8);box(x,4.13,-5.04,.055,1.3,.13,0xe8cdb3);box(x,4.11,-5.04,1.8,.055,.11,0xe8cdb3);
   }
   for(const x of [-5.0,5.0]){box(x,.23,-3.48,3.5,.28,.75,0x875c58);box(x,.49,-3.68,3.5,.19,.47,0xb37d66);box(x,.76,-3.9,3.5,.16,.45,0xb37d66);}
   // festival pennants and school fence.
   for(let i=-9;i<=9;i++){const x=i*1.15;box(x,3.14,-3.56,.05,.055,.06,0xead19a);box(x,2.72+(Math.abs(i)%2)*.07,-3.58,.28,.48,.063,i%3===0?0xb6544d:i%3===1?0x4c719f:0xd6a74e);}
   for(const x of [-8,8]){box(x,2.1,-3.6,.12,4.2,.12,0x6d6360);box(x,1.5,-2.7,.35,3,.35,0x755a4d);}
   for(const x of [-8.5,8.5])for(let z=-6;z<-1;z+=2.1){
    box(x,.8,z,.27,1.6,.25,0x775446);const crown=new T.Mesh(new T.IcosahedronGeometry(.94,2),standard(0x668e60));crown.position.set(x,2.2,z);crown.castShadow=true;scene.add(crown);
   }
  }else{
   // Original rooftop starlight court: urban skyline, railings, floodlights,
   // luminous trim and night sky. It is distinct geometry, not a palette swap.
   box(0,.4,-4.9,30,.7,.55,0x657a9f);box(0,1.1,-4.9,30,.07,.11,0xc9e8ec);
   for(let x=-14;x<=14;x+=.8)box(x,.8,-4.9,.07,.9,.07,0x8ca8bf);
   for(let i=-9;i<=9;i++){
    const x=i*2.1,h=1.8+((i*i+17)%6)*.68,z=-11-(Math.abs(i)%3)*1.6;
    box(x,h/2-.4,z,1.75,h,1.2,Math.abs(i)%2?0x34416a:0x45567d);
    for(let j=0;j<Math.floor(h/.55);j++)for(const off of [-.42,.42])if((i+j+off*10)%3!==0)box(x+off,j*.55+.1,z+.63,.24,.15,.04,Math.abs(i+j)%2?0xf5d58a:0x9bc9e6);
   }
   for(const x of [-6.8,6.8]){
    box(x,2.1,-3.5,.14,4.2,.14,0x667d9c);box(x,4.2,-3.5,1.25,.25,.4,0x7d94b7);box(x,4.2,-3.24,.91,.16,.05,0xebf2ff);
    const lamp=new T.PointLight(0x7cbdff,21,11);lamp.position.set(x,4.1,-3.0);scene.add(lamp);
   }
   for(const z of [-2.32,2.32])line(0,z,13.2,.05,0x8ed6ff);
   for(const x of [-5.6,5.6]){box(x,.3,-3.7,1.9,.57,.55,0x43526d);box(x,.59,-3.7,1.9,.05,.55,0x8fc8f1);}
   for(let i=0;i<26;i++){const star=new T.Mesh(new T.SphereGeometry(.025+(i%3)*.006,6,4),new T.MeshBasicMaterial({color:0xe2f3ff}));star.position.set(-19+i*1.5,5+((i*7)%11)*.38,-17);scene.add(star);}
  }
  const object=new T.Object3D(),geo=new T.BoxGeometry(1,1,1);
  for(const [color,items] of boxes){const group=new T.InstancedMesh(geo,standard(color),items.length);items.forEach((it,i)=>{object.position.copy(it.pos);object.scale.copy(it.scale);object.updateMatrix();group.setMatrixAt(i,object.matrix);});group.receiveShadow=true;group.castShadow=true;scene.add(group);}
  const logo=sign(night?'STARLIGHT COURT':'AFTER SCHOOL CLASH',night?'NIGHT LEAGUE  /  SCHOOL FESTIVAL':state.current.solo?'BATTLE FESTIVAL  /  ONE ON ONE':'BATTLE FESTIVAL  /  TEAM TOURNAMENT',night?'#25364f':'#984447',night?'#cbf2ff':'#fff1c8');
  const plaque=new T.Mesh(new T.PlaneGeometry(4.2,.93),new T.MeshBasicMaterial({map:logo,toneMapped:false}));plaque.position.set(0,night?2.26:2.91,night?-4.8:-4.87);scene.add(plaque);
  const players=state.current.fighters.map((f,i)=>{
   const model=new SpriteRig(f.hero);scene.add(model.root);
   const ring=new T.Mesh(new T.RingGeometry(.35,.41,48),new T.MeshBasicMaterial({color:i?0x54d8fa:0xffb24d,transparent:true,opacity:.96,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);
   const shadow=new T.Mesh(new T.CircleGeometry(.46,32),new T.MeshBasicMaterial({color:0x19162a,transparent:true,opacity:.23,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);return{model,ring,shadow};
  });
  const pairRigs=state.current.solo?[]:state.current.fighters.map(f=>{
   if(!pairProfile(f.hero,f.ally))return null;
   const texture=new T.Texture();texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
   const material=new T.SpriteMaterial({map:texture,transparent:true,alphaTest:.03,depthWrite:false,toneMapped:false}),sprite=new T.Sprite(material);
   sprite.center.set(.5,40/384);sprite.scale.set(4.4,3.3,1);sprite.visible=false;scene.add(sprite);
   const wave=new T.Mesh(new T.RingGeometry(.45,.66,56),new T.MeshBasicMaterial({transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,toneMapped:false}));wave.visible=false;scene.add(wave);
   // A traveling pulse uses the same measured reach as its hit test; the art
   // atlas remains the required two-character action, never synthesized fallback.
   const surface=document.createElement('canvas');surface.width=512;surface.height=160;const ctx=surface.getContext('2d')!,colors=pairProfile(f.hero,f.ally)?.colors??['#ffd584','#fff8cc'];const grd=ctx.createLinearGradient(0,80,512,80);grd.addColorStop(0,colors[0]+'00');grd.addColorStop(.30,colors[0]+'90');grd.addColorStop(.78,colors[1]);grd.addColorStop(1,'#fffbe7');ctx.fillStyle=grd;ctx.beginPath();ctx.moveTo(0,80);ctx.quadraticCurveTo(330,4,502,40);ctx.quadraticCurveTo(522,80,502,120);ctx.quadraticCurveTo(330,156,0,80);ctx.fill();ctx.strokeStyle='#fff9da';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(126,80);ctx.quadraticCurveTo(362,56,506,80);ctx.stroke();const beamTexture=new T.CanvasTexture(surface);beamTexture.colorSpace=T.SRGBColorSpace;const beam=new T.Sprite(new T.SpriteMaterial({map:beamTexture,transparent:true,depthWrite:false,toneMapped:false}));beam.visible=false;scene.add(beam);
   const extent={left:-2.2,right:2.2};
   const ready=loadPairAssets(f.hero,f.ally).then(a=>{texture.image=a.sheet;texture.needsUpdate=true;
    // Measure the actual transparent art once (all eight cels); don't zoom
    // out for empty pixels around the generated bodies.
    try{const mask=document.createElement('canvas');mask.width=512;mask.height=192;const mc=mask.getContext('2d')!;
    mc.drawImage(a.sheet,0,0,512,192);const alpha=mc.getImageData(0,0,512,192).data;
    let min=128,max=-1;for(let y=0;y<192;y++)for(let x=0;x<512;x++)if(alpha[(y*512+x)*4+3]>40){const local=x%128;min=Math.min(min,local);max=Math.max(max,local);}
    if(max>=min){extent.left=(min/128-.5)*4.4-.10;extent.right=((max+1)/128-.5)*4.4+.10;}}catch{/* Keep the conservative premeasured quad bounds if a browser denies pixel reads. */}
   });
   return {texture,material,sprite,wave,beam,beamTexture,extent,ready};
  });
  const hit=new T.Group(),sparks:Array<T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>>=[];
  for(let i=0;i<18;i++){const s=new T.Mesh(new T.BoxGeometry(.06,.49,.045),new T.MeshBasicMaterial({color:i%3===0?0xffffff:0xffc557,transparent:true,depthWrite:false}));hit.add(s);sparks.push(s);}scene.add(hit);hit.visible=false;
  const shock=new T.Mesh(new T.RingGeometry(.35,.42,48),new T.MeshBasicMaterial({color:0xffef9a,transparent:true,side:T.DoubleSide,depthWrite:false}));scene.add(shock);shock.visible=false;
  const barrier=new T.Mesh(new T.SphereGeometry(.57,20,12),new T.MeshBasicMaterial({color:0x82d9ff,transparent:true,wireframe:true,opacity:.46}));scene.add(barrier);barrier.visible=false;
  const trail=new T.Mesh(new T.TorusGeometry(.62,.063,8,24,Math.PI*1.32),new T.MeshBasicMaterial({color:0xfad86e,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));scene.add(trail);trail.visible=false;
  const burst=new T.Mesh(new T.RingGeometry(.75,.82,48),new T.MeshBasicMaterial({color:0xffcd69,transparent:true,side:T.DoubleSide,depthWrite:false}));burst.rotation.x=-Math.PI/2;scene.add(burst);burst.visible=false;
  let last=performance.now(),frame=0,evId=-1,evAt=-1,shake=0,viewX=0,zoom=0,rot=0,lastEvent=state.current.event.kind;
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h);superFx.resize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  function animatePlayer(i:number,f:Fighter,dt:number,s:Match){
   const p=players[i];p.model.root.position.set(f.x,f.y,f.z);p.model.animate(f,s.ticks);
   p.ring.position.set(f.x,.027,f.z);p.ring.scale.setScalar(f.move==='dodge'?1.2:1);
   p.shadow.position.set(f.x,.024,f.z);p.shadow.scale.setScalar(Math.max(.6,1-f.y*.24));
   const duo=pairRigs[i],profile=pairProfile(f.hero,f.ally),show=!!duo&&!!profile&&f.move==='assist'&&f.hp>0&&s.phase==='fight';
   p.model.root.visible=!show;if(!duo||!profile)return;duo.sprite.visible=show;duo.wave.visible=false;duo.beam.visible=false;
   if(show){const frame=pairFrame(f.age,profile),face=f.pairFace??f.face,col=frame%4,row=Math.floor(frame/4);duo.texture.repeat.set(face/4,1/2);duo.texture.offset.set((col+(face<0?1:0))/4,1-(row+1)/2);duo.sprite.position.set(f.x,f.y,f.z+.13);const st=profile.strikes.find(v=>v.travel&&f.age>=v.at&&f.age<v.at+v.window);if(st){const reach=pairReach(st,f.age);duo.wave.visible=true;duo.wave.position.set(f.x+face*reach*.86,f.y+1.12,f.z+.25);duo.wave.scale.setScalar(.65+reach*.22);duo.wave.material.color.set(profile.colors[1]);duo.wave.material.opacity=.7;duo.beam.visible=true;duo.beam.position.set(f.x+face*reach*.45,f.y+1.12,f.z+.28);duo.beam.scale.set(reach*1.06,1.1+reach*.20,1);duo.beamTexture.repeat.x=face;duo.beamTexture.offset.x=face<0?1:0;}}

  }
  function loop(t:number){
   const dt=Math.min(.05,(t-last)/1000);last=t;const s=state.current;
   players.forEach((_,i)=>animatePlayer(i,s.fighters[i],dt,s));renderer.domElement.dataset.spriteFrames=players.map(p=>p.model.currentFrame).join(',');renderer.domElement.dataset.spriteFacing=players.map(p=>p.model.currentFacing).join(',');renderer.domElement.dataset.spriteUv=players.map(p=>p.model.currentUV).join(',');renderer.domElement.dataset.pairRendered=s.fighters.map((f,i)=>pairRigs[i]?.sprite.visible?pairProfile(f.hero,f.ally)?.id:'none').join(',');renderer.domElement.dataset.pairFrame=s.fighters.map((f,i)=>pairRigs[i]?.sprite.visible?pairFrame(f.age,pairProfile(f.hero,f.ally)??undefined):-1).join(',');renderer.domElement.dataset.pairWave=pairRigs.map(r=>Number(!!r?.wave.visible)).join(',');
   if(s.event.id!==evId){evId=s.event.id;lastEvent=s.event.kind;evAt=t;shake=lastEvent==='skill'||lastEvent==='ko'?.20:lastEvent==='assist'?.15:lastEvent==='hit'||lastEvent==='launch'?.10:.045;if(lastEvent==='skill'||lastEvent==='assist'||lastEvent==='throw')zoom=.62;if(lastEvent==='super')zoom=.42;if(lastEvent==='assist')rot=.36;}
   const age=(t-evAt)/1000, visible=evAt>0&&age<.38&&lastEvent!=='jump'&&lastEvent!=='round'&&lastEvent!=='super'&&lastEvent!=='skill';
   hit.visible=shock.visible=visible;barrier.visible=visible&&(lastEvent==='block'||lastEvent==='parry');
   burst.visible=visible&&(lastEvent==='skill'||lastEvent==='assist'||lastEvent==='ko');trail.visible=false;
   if(visible){
    const color=barrier.visible?0x77d9ff:lastEvent==='skill'?new T.Color(ROSTER[s.fighters[s.event.side].hero].color).getHex():lastEvent==='assist'?0xffc766:0xffd68c;
    hit.position.set(s.event.x,s.event.y,.34);sparks.forEach((sp,i)=>{const a=i/sparks.length*Math.PI*2;sp.position.set(Math.cos(a)*age*3.4,Math.sin(a)*age*3.4,0);sp.rotation.z=a-Math.PI/2;sp.material.opacity=1-age/.38;if(i%3)sp.material.color.setHex(color);});
    shock.position.copy(hit.position);shock.scale.setScalar(.6+age*5.8);shock.material.color.setHex(color);shock.material.opacity=1-age/.38;
    barrier.position.copy(hit.position);barrier.scale.setScalar(1+age*1.4);barrier.material.opacity=.55*(1-age/.38);
    burst.position.set(s.event.x,.04,0);burst.scale.setScalar(.6+age*5.5);burst.material.color.setHex(color);burst.material.opacity=.85*(1-age/.38);
   }
   const atk=s.fighters.find(f=>f.move&&f.move!=='dodge'&&f.age>=MOVES[f.move].wind-2&&f.age<MOVES[f.move].wind+MOVES[f.move].active);
   if(atk){const move=atk.move!;trail.visible=move==='heavy'||move==='assist'||move==='throw';trail.position.set(atk.x+atk.face*.53,atk.y+1.36,.15);trail.rotation.set(move==='heavy'?.3:0,.12,atk.face*(.4+atk.age*.13));trail.scale.setScalar(move==='skill'?1.4:1);trail.material.color.set(ROSTER[atk.hero].color);trail.material.opacity=.78;}
   shake*=.86;zoom*=.91;rot*=.90;const dist=Math.abs(s.fighters[0].x-s.fighters[1].x),duoActive=s.fighters.some(f=>f.move==='assist'&&f.hp>0&&!!pairProfile(f.hero,f.ally));
   // A duo sheet is 4.4 world units wide, much wider than one fighter. Fit
   // that actual geometry instead of framing only the two lead centers on
   // a narrow phone; leave the normal combat camera completely unchanged.
   const bounds=s.fighters.map((f,i)=>{const e=pairRigs[i]?.extent,face=f.pairFace??f.face;if(!duoActive||f.move!=='assist'||!e)return [f.x-.83,f.x+.83];return face===1?[f.x+e.left,f.x+e.right]:[f.x-e.right,f.x-e.left];});
   const left=Math.min(...bounds.map(b=>b[0])),right=Math.max(...bounds.map(b=>b[1]));
   const center=duoActive?(left+right)/2:(s.fighters[0].x+s.fighters[1].x)/2;
   viewX+=(center-viewX)*(duoActive?.25:.12);
   const portrait=camera.aspect<.86;const minZ=portrait?5.5:7.4;const visibleWidth=duoActive?right-left+(portrait?.25:.65):dist+(portrait?1.43:1.90);
   const z=Math.max(minZ,visibleWidth/(2*Math.tan(camera.fov*Math.PI/360)*camera.aspect));
   camera.position.set(viewX+Math.sin(t/37)*shake+rot*(duoActive&&portrait?.3:1),2.12+Math.min(.65,dist*.085)+Math.cos(t/28)*shake,z-zoom*(duoActive&&portrait?.1:1));camera.lookAt(viewX,portrait?1.12:1.17,0);
   renderer.domElement.dataset.pairCameraFit=duoActive?'1':'0';
   renderer.render(scene,camera);superFx.draw(s,(x,y,z)=>{const v=new T.Vector3(x,y,z).project(camera);return{x:(v.x+1)*el.clientWidth/2,y:(1-v.y)*el.clientHeight/2};});frame=requestAnimationFrame(loop);
  }
  let disposed=false;Promise.all([...players.map(p=>p.model.loaded),...pairRigs.map(p=>p?.ready??Promise.resolve()),superFx.loaded]).then(()=>{if(!disposed){onReady(true);frame=requestAnimationFrame(loop);}}).catch(()=>{if(!disposed)onReady(false,'assets');});
  let fallbackCleanup:(()=>void)|undefined;
  const onLost=(e:Event)=>{e.preventDefault();if(disposed)return;onReady(false);cleanupWebGL();fallbackCleanup=mountCanvasDuel(el,state,arena,language,onReady);};renderer.domElement.addEventListener('webglcontextlost',onLost);
  const cleanupWebGL=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();renderer.domElement.removeEventListener('webglcontextlost',onLost);players.forEach(x=>x.model.dispose());pairRigs.forEach(x=>{if(!x)return;x.texture.dispose();x.material.dispose();x.beamTexture.dispose();x.beam.material.dispose();});scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose()}});logo.dispose();superFx.dispose();renderer.dispose();renderer.domElement.remove();};
  return()=>{cleanupWebGL();fallbackCleanup?.();};
 },[arena,state,onReady,language]);
 return <div ref={host} className="clash-stage" aria-hidden="true"/>;
}
