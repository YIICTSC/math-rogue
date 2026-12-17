import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {terrainHeight} from './fantasiaEngine';
import type {ResidentId} from './fantasiaLivingWorld';

export type LivingActorPose = {
 id:ResidentId; x:number; z:number; task?:string;
 following?:boolean; moving?:boolean; yaw?:number;
};

// Static coloured ornaments share a single vertex-colour draw per animated part.
function batch(parent:T.Object3D,surface:T.Material){
 const all:T.BufferGeometry[]=[];
 function add(shape:T.BufferGeometry,tone:string,x:number,y:number,z:number,tilt=0){
  const g=shape.index?shape.toNonIndexed():shape;
  if(shape!==g)shape.dispose();
  g.deleteAttribute('uv');
  g.rotateZ(tilt).translate(x,y,z);
  const color=new T.Color(tone),rgb=new Float32Array(g.getAttribute('position').count*3);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));all.push(g);
 }
 return {add,
  box:(tone:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0)=>add(new T.BoxGeometry(w,h,d),tone,x,y,z,r),
  gem:(tone:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0)=>add(new T.DodecahedronGeometry(1).scale(w,h,d),tone,x,y,z,r),
  seal:()=>{
   const mesh=new T.Mesh(mergeGeometries(all)!,surface);
   for(const g of all)g.dispose();
   parent.add(mesh);return mesh;
  },
 };
}

function resident(scene:T.Scene,id:ResidentId,surface:T.Material){
 const group=new T.Group();group.name='living-'+id;group.visible=false;scene.add(group);
 const mina=id==='mina',sora=id==='sora';
 const [coat,trim,hair,skin]=mina?['#34746a','#973e4c','#6d4030','#e2a679']:
  sora?['#28537c','#76c2c1','#3b2c39','#b77b61']:['#6b3046','#314456','#d1c2b0','#ebb492'];
 const copper='#efb968',boot='#3c2828',ink='#241929',linen='#feedca';
 const body=batch(group,surface);
 body.add(new T.CylinderGeometry(.25,mina?.375:.31,.63,8),coat,0,.79,0);
 body.add(new T.CylinderGeometry(.29,mina?.385:.316,.07,8),trim,0,.5,0);
 body.add(new T.CylinderGeometry(.285,.296,.086,8),boot,0,.8,0);
 body.box(copper,0,.8,.277,.114,.077,.044);
 body.add(new T.CylinderGeometry(.25,.36,.14,9),trim,0,1.082,0);
 body.add(new T.OctahedronGeometry(.061),copper,0,1.086,.308);
 body.gem(skin,0,1.37,.01,.273,.31,.259);
 body.gem(hair,0,1.476,-.069,.321,.308,.285);
 body.gem(hair,-.085,1.57,.13,.2,.105,.134,.25);
 for(const sign of [-1,1]){
  body.gem(hair,sign*.232,1.428,.08,.078,.162,.092,sign*.08);
  body.box(ink,sign*.098,1.38,.234,.04,.057,.025);
  body.box(linen,sign*.098-.005,1.396,.25,.015,.018,.009);
  body.box(hair,sign*.098,1.447,.236,.082,.02,.021,.13*sign);
  body.gem('#d87667',sign*.144,1.32,.201,.052,.018,.023);
 }
 body.box(boot,0,1.286,.237,.057,.012,.013);
 if(mina){
  body.gem(hair,0,1.649,-.241,.172,.187,.154);
  for(const j of [-1,1])body.gem(trim,j*.095,1.636,-.336,.109,.079,.06,-.4*j);
  body.gem(copper,.237,1.535,.117,.075,.096,.073);
  for(let j=0;j<3;j++)body.gem(linen,0,.89+j*.063,.265,.018,.018,.023);
 }else if(sora){
  body.add(new T.CylinderGeometry(.292,.389,.115,9),coat,0,1.61,-.02,-.125);
  body.gem(coat,-.02,1.728,-.04,.299,.168,.282,-.16);
  body.gem(copper,.246,1.8,.094,.049,.219,.055,-.42);
  body.box(boot,0,.978,.259,.066,.591,.049,-.69);
  body.box('#804d35',-.302,.731,.126,.199,.213,.208);
  body.box(copper,-.302,.745,.23,.047,.069,.026);
 }else{
  body.add(new T.CylinderGeometry(.31,.383,.37,8),trim,0,.891,-.04);
  body.box(copper,0,.882,.304,.047,.336,.038);
  for(const side of [-1,1]){
   body.gem('#647787',side*.325,1.068,-.032,.18,.136,.212);
   body.gem(copper,side*.339,1.078,.159,.064,.042,.031);
  }
 }
 body.seal();
 const legs:T.Mesh[]=[],arms:T.Mesh[]=[];
 for(const side of [-1,1]){
  const leg=batch(group,surface);
  leg.box(boot,0,-.249,0,.172,.492,.196);
  leg.box('#6c4635',0,-.313,0,.2,.07,.218);
  leg.box(boot,0,-.473,.034,.205,.146,.291);
  const foot=leg.seal();foot.position.set(side*.135,.55,0);legs.push(foot);
  const arm=batch(group,surface);
  arm.box(coat,0,-.16,0,.14,.38,.177);
  arm.box(trim,0,-.329,0,.162,.087,.183);
  arm.box(copper,0,-.364,0,.17,.024,.188);
  arm.gem(skin,0,-.419,.016,.08,.093,.079);
  const sleeve=arm.seal();sleeve.position.set(side*.336,1.031,0);sleeve.rotation.z=side*.086;arms.push(sleeve);
 }
 const token=new T.Mesh(new T.OctahedronGeometry(.136),new T.MeshBasicMaterial({color:0xffca73}));
 token.scale.y=1.45;token.position.y=2.23;group.add(token);
 return {id,group,legs,arms,token,pose:null as LivingActorPose|null};
}

function supplyChest(scene:T.Scene,surface:T.Material){
 const group=new T.Group();group.name='village-owned-crate';group.visible=false;
 group.position.set(2,terrainHeight(2,6)+.04,6);scene.add(group);
 const base=batch(group,surface);
 base.box('#4a3028',0,.35,0,1.17,.63,.77);
 for(let j=0;j<4;j++)for(const s of [-1,1])base.box(j%2?'#9e6344':'#845032',0,.115+j*.147,s*.388,1.2,.13,.03);
 for(const s of [-1,1])base.box('#c38049',s*.44,.353,0,.071,.672,.81);
 base.box('#ffcf78',0,.565,.42,.184,.135,.05);base.seal();
 const cover=batch(group,surface);
 cover.box('#7f5133',0,.06,.409,1.24,.147,.817);
 for(const s of [-1,1])cover.box('#c38049',s*.44,.065,.409,.07,.165,.838);
 cover.box('#193a47',-.08,.172,.42,.464,.051,.356);
 cover.box('#f3d6ac',-.08,.205,.42,.432,.035,.332);
 cover.box('#193a47',-.08,.237,.42,.464,.027,.356);
 cover.box('#daa34e',-.08,.259,.42,.078,.018,.36);
 const lid=cover.seal();lid.position.set(0,.675,-.409);
 return {group,lid};
}

export function createLivingActors(scene:T.Scene,reduced:boolean){
 const legacy=scene.getObjectByName('village-resident-mina');
 const surface=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.83});
 const chest=supplyChest(scene,surface);
 const actors=(['mina','sora','nagi'] as const).map(id=>resident(scene,id,surface));
 return {
  set(poses:readonly LivingActorPose[],chestOpen=false){
   if(legacy)legacy.visible=false;
   chest.group.visible=true;chest.lid.rotation.x=chestOpen?-1.12:0;
   for(const actor of actors){
    const pose=poses.find(p=>p.id===actor.id);
    if(!pose||pose.task==='sleep'||!Number.isFinite(pose.x)||!Number.isFinite(pose.z)){
     actor.pose=null;actor.group.visible=false;continue;
    }
    const snap=!actor.pose||Math.hypot(actor.group.position.x-pose.x,actor.group.position.z-pose.z)>2.8;
    actor.pose=pose;
    if(snap){
     actor.group.position.set(pose.x,terrainHeight(pose.x,pose.z),pose.z);
     actor.group.rotation.y=Number.isFinite(pose.yaw)?Math.PI-pose.yaw!:0;
    }
    const follower=!!pose.following||pose.task==='follow';
    actor.token.material.color.setHex(follower?0x68ffdf:0xffca73);
    actor.token.visible=follower||pose.id==='mina'||pose.task==='rest';
   }
  },
  update(now:number,dt:number,player:T.Vector3,camera:T.Vector3){
   const blend=dt<=0||reduced?1:1-Math.exp(-23*dt);
   for(const {group,pose,arms,legs,token} of actors){
    if(!pose)continue;
    const p=group.position;
    const dx=pose.x-p.x,dz=pose.z-p.z;
    const moving=pose.moving||dx*dx+dz*dz>.0009;
    p.x+=dx*blend;p.z+=dz*blend;p.y=terrainHeight(p.x,p.z);
    const distance=Math.hypot(p.x-player.x,p.z-player.z);
    group.visible=distance<46&&Math.hypot(camera.x-p.x,camera.z-p.z)>.54;
    if(!group.visible)continue;
    const angle=distance<2.8&&!moving?Math.atan2(player.x-p.x,player.z-p.z):
      moving&&dx*dx+dz*dz>.0001?Math.atan2(dx,dz):Number.isFinite(pose.yaw)?Math.PI-pose.yaw!:0;
    const turn=angle-group.rotation.y;
    group.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
    const wave=!reduced&&moving?Math.sin(now*.011)*.39:0;
    legs[0].rotation.x=arms[1].rotation.x=wave;
    legs[1].rotation.x=arms[0].rotation.x=-wave;
    if(!reduced){token.position.y=2.22+.044*Math.sin(now*.003);token.rotation.y=now*.0018;}
   }
  },
 };
}
