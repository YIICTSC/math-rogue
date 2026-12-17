import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrainHeight, fantasiaBlocked } from './fantasiaEngine';

export type FieldEnemyView = {
 x:number; z:number; kind?:string; focus?:boolean;
 action?:'idle'|'attack'|'hit'|'cast'|'defeat'; sequence?:number;
};

function sculpt(kind:string) {
 const wolf=kind==='wolf'||kind==='briar', owl=kind==='owl'||kind==='mist', dragon=kind==='dragon'||kind==='ember';
 const [fur,shade,trim,glow]=wolf?['#355951','#20333d','#d5b16d','#8cffb3']:
  owl?['#7388aa','#3a406f','#efdec2','#8afffc']:dragon?['#a33731','#491e32','#f79342','#ffef89']:
  ['#526078','#253047','#b6abc7','#87dfff'];
 const parts:T.BufferGeometry[]=[];
 function add(g:T.BufferGeometry,tone:string,x:number,y:number,z:number,rz=0,rx=0){
  const p=g.index?g.toNonIndexed():g;
  if(g!==p)g.dispose();
  p.deleteAttribute('uv');p.rotateX(rx).rotateZ(rz).translate(x,y,z);
  const shadeColor=new T.Color(tone),colours=new Float32Array(p.getAttribute('position').count*3);
  for(let i=0;i<colours.length;i+=3)shadeColor.toArray(colours,i);
  p.setAttribute('color',new T.BufferAttribute(colours,3));parts.push(p);
 }
 const gem=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0)=>
  add(new T.DodecahedronGeometry(1).scale(w,h,d),c,x,y,z,r);
 const spike=(c:string,x:number,y:number,z:number,w:number,h:number,r=0,rx=0)=>
  add(new T.ConeGeometry(w,h,5),c,x,y,z,r,rx);
 const headY=wolf?1.22:1.7, headZ=wolf?.66:.19;
 gem(shade,0,.99,0,.54,.68,wolf?.87:.49);
 gem(fur,0,1.16,.14,.63,.53,.46);
 gem(trim,0,1.07,.52,.27,.39,.11);
 gem(glow,0,1.06,.61,.125,.24,.06);
 gem(fur,0,headY,headZ,.52,.46,.42);
 for(const s of [-1,1]){
  if(wolf||dragon){
   for(const z of [-.52,.45]){
    gem(fur,s*.32,.59,z,.23,.43,.27,s*.13);
    gem(shade,s*.35,.22,z+.07,.18,.26,.22);
    gem(trim,s*.35,.11,z+.15,.19,.115,.23);
   }
   spike(trim,.35*s,headY+.44,headZ-.06,.16,dragon?.86:.54,-s*.42,-.38);
   for(let i=0;i<3;i++)spike(fur,s*(.42-i*.04),headY-i*.16,headZ,.2,.49,s*2.1,-.4);
  }
  if(owl||dragon){
   for(let i=0;i<6;i++){
    const sweep=dragon?.61:.19;
    spike(i%2===0?fur:shade,s*(.59+.135*i),1.3+sweep-i*.033,-.12,.24,1.27-.083*i,s*(2.72-.10*i),-.32);
    gem(trim,s*(.54+.144*i),1.66+sweep-.03*i,-.1,.15,.14,.17);
   }
   if(owl){
    gem(trim,s*.255,headY,headZ+.29,.285,.28,.115);
    spike(shade,s*.36,headY+.29,.24,.195,.53,-s*.82);
    spike(trim,s*.2,.42,.03,.12,.33,Math.PI);
   }
  }else if(!wolf){
   gem(fur,s*.68,1.33,0,.37,.35,.42);
   gem(trim,s*.72,1.45,0,.37,.14,.39);
   gem(shade,s*.79,.81,.12,.26,.42,.31,s*.15);
   gem(fur,s*.82,.52,.24,.28,.29,.31);
   gem(fur,s*.28,.38,0,.255,.43,.31);
   spike(trim,s*.29,2,.05,.14,.72,-s*.2);
  }
  gem(shade,s*.206,headY+.039,headZ+.365,.206,owl?.21:.12,.095,s*.28);
  gem(glow,s*.206,headY+.037,headZ+.448,owl?.109:.125,owl?.129:.047,.04,s*.28);
 }
 if(wolf||dragon){
  gem(fur,0,headY-.14,headZ+.415,.258,.18,.28);
  gem(shade,0,headY-.1,headZ+.616,.143,.106,.132);
  spike(fur,0,.98,-.93,.256,1.11,0,-1.06);
 }else if(owl)spike(trim,0,1.57,.68,.128,.282,Math.PI);
 else gem(trim,0,1.91,.56,.087,.154,.045);
 const geometry=mergeGeometries(parts)!;
 parts.forEach(p=>p.dispose());
 return geometry;
}

// A pure presentation layer. Never move the saved player or advance time to frame combat.
export function createFieldEnemy(scene:T.Scene,reduced:boolean){
 const group=new T.Group();
 group.visible=false;scene.add(group);
 const surface=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.68});
 const figure=new T.Mesh(new T.BufferGeometry(),surface);
 const halo=new T.Mesh(new T.RingGeometry(.76,.80,32),new T.MeshBasicMaterial({color:0xfac784,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false}));
 halo.rotation.x=-Math.PI/2;halo.position.y=.105;
 const flare=new T.Mesh(new T.TorusGeometry(.61,.036,5,20),new T.MeshBasicMaterial({color:0xffe785,transparent:true,depthWrite:false}));
 group.add(figure,halo,flare);
 const center=new T.Vector3(),eye=new T.Vector3(),toEnemy=new T.Vector3(),trial=new T.Vector3();
 let state:FieldEnemyView|null=null,kind='',start=0;
 return {
  set(next:FieldEnemyView|null){
   if(!next||!Number.isFinite(next.x)||!Number.isFinite(next.z)){group.visible=false;state=null;return;}
   const id=next.kind??'sentinel';
   if(id!==kind||!state||next.action!==state.action||next.sequence!==state.sequence)start=performance.now();
   if(id!==kind){kind=id;figure.geometry.dispose();figure.geometry=sculpt(id);}
   state={...next};group.visible=true;
   group.position.set(next.x,terrainHeight(next.x,next.z)+.036,next.z);
  },
  animating(now:number){return !!state&&state.action!==undefined&&state.action!=='idle'&&now-start<800;},
  update(now:number,camera:T.PerspectiveCamera,player:T.Vector3,avatar:T.Group,footprint:T.Object3D){
   if(!state)return;
   const t=T.MathUtils.clamp((now-start)/680,0,1),pulse=Math.sin(Math.PI*t),action=state.action;
   const dx=player.x-state.x,dz=player.z-state.z,d=Math.hypot(dx,dz);
   group.rotation.y=Math.atan2(dx,dz);
   const hit=action==='hit'||action==='cast',dead=action==='defeat';
   surface.emissive.setHex(action==='cast'?0x4acfff:hit?0xffbe70:0xff4524);
   surface.emissiveIntensity=action==='idle'||!action?0:pulse*(reduced?.25:.68);
   figure.position.y=reduced?0:Math.sin(now*.003)*.038;
   figure.position.z=reduced?0:action==='attack'?pulse*Math.min(1,d*.33):hit?-.28*pulse:0;
   figure.rotation.x=reduced?0:action==='attack'?pulse*.22:hit?-.19*pulse:0;
   figure.scale.setScalar(dead?Math.max(0,1-t*t):1);
   halo.visible=!dead;flare.visible=!!action&&action!=='idle'&&t<1&&!reduced;
   flare.position.set(0,1.12,action==='attack'?t*d:.83);
   flare.scale.setScalar(.45+1.35*t);flare.material.opacity=1-t;
   flare.material.color.copy(surface.emissive);
   if(!state.focus)return;
   center.copy(group.position);center.y+=.99;
   toEnemy.set(dx,0,dz);if(d<.01)toEnemy.set(0,0,1);else toEnemy.normalize();
   const range=Math.max(3.55,2.05/camera.aspect);
   eye.copy(center);
   for(let i=1;i<=20;i++){
    trial.copy(center).addScaledVector(toEnemy,range*i/20);
    trial.x+=toEnemy.z*i*.045;trial.z-=toEnemy.x*i*.045;
    trial.y=Math.max(center.y+i*.046,terrainHeight(trial.x,trial.z)+.48);
    if(fantasiaBlocked(trial.x,trial.z,trial.y,.12))break;
    eye.copy(trial);
   }
   if(eye.distanceToSquared(center)<2.25)eye.copy(center).addScaledVector(toEnemy,1.65).y+=1.3;
   if(d<range+1.1){avatar.visible=false;footprint.visible=false;}
   camera.position.copy(eye);camera.lookAt(center);
  },
 };
}
