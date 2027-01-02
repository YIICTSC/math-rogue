import * as T from 'three';
import {assetUrl} from '../../utils/assetPaths';
import {MOVES,SPECIALS,attackData,chainStep,walkFrame,type Fighter} from './engine';
import {HERO_SLUGS} from './roster';
export const SPRITE_IDS=HERO_SLUGS;
const SUPER_FRAMES:readonly (readonly number[])[]=[
 [0,9,18,26,32,43,54,67],[0,7,14,22,28,36,48,59],[0,7,15,23,29,32,45,62],
 [0,7,17,26,34,46,54,67],[0,7,14,24,34,41,53,65],[0,7,15,23,31,41,49,65],
 [0,8,14,25,36,49,64,79],[0,10,19,34,49,61,70,81],[0,4,8,17,26,35,44,55],
 [0,12,23,35,43,55,65,80],[0,8,16,34,50,65,71,82],[0,12,24,36,45,57,66,83]
];
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function attackFrame(age:number,wind:number,active:number,recover:number){return age<wind*.55?0:age<wind?1:age<wind+active+recover*.12?2:3;}
export function spriteFrame(f:Fighter,ticks:number):number{
 if(f.hp<=0)return 26;
 if(f.pose==='hurt')return 24+(f.stun>22?1:f.stun>12?(f.hero>=6?1:2):f.stun>5?0:3);
 if(f.move==='skill'){const bounds=SUPER_FRAMES[f.hero];let i=0;while(i<7&&f.age>=bounds[i+1])i++;return 40+i;}
 if(f.move==='assist')return 28+attackFrame(f.age,MOVES.assist.wind,MOVES.assist.active,MOVES.assist.recover);
 if(f.move==='throw')return 64+(f.age<4?0:f.age<MOVES.throw.wind?1:f.age<MOVES.throw.wind+9?2:3);
 if(f.move==='dodge')return 36+clamp(Math.floor(f.age/7),0,3);
 if(f.move==='light'||f.move==='heavy'){const m=attackData(f),chain=chainStep(f);return (chain>0?48+(f.move==='heavy'?8:(chain-1)*4):f.move==='light'?8:12)+attackFrame(f.age,m.wind,m.active,m.recover);}
 if(f.pose==='jump'||f.y>0)return 16+(f.vy>.07?0:f.vy>.005?1:f.y>.3?2:3);
 if(f.pose==='guard')return 20+(f.guardAge<4?0:f.guardAge<9?1:2);
 if(f.dashActive)return 60+((f.dashAge||0)<4?0:1+Math.floor((f.dashAge||0)/5)%2);
 if((f.dashBrake||0)>0)return 63;
 if(f.pose==='walk')return walkFrame(f.walkAge??ticks);
 return Math.floor(ticks/13)%4;
}
export class SpriteRig{
 static revision='clash-original-art-2d-v13-pair-rivals';
 readonly root=new T.Group(); readonly sprite:T.Sprite; readonly texture:T.Texture; readonly comboTexture:T.Texture;readonly motionTexture:T.Texture;readonly walkTexture:T.Texture; readonly material:T.SpriteMaterial;
 readonly loaded:Promise<void>;private frame=-1;private face=0;private disposed=false;
 constructor(hero:number,support=false){
  const load=(name:string)=>{let resolve!:()=>void,reject!:(err:unknown)=>void;const ready=new Promise<void>((a,b)=>{resolve=a;reject=b;});
   const texture=new T.TextureLoader().load(assetUrl(`sprites/school-clash/${name}.webp`),()=>{if(!this.disposed)resolve();},undefined,reject);
   texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;return {texture,ready};};
  const base=load(SPRITE_IDS[hero]),combo=load(SPRITE_IDS[hero]+'-combo'),motion=load(SPRITE_IDS[hero]+'-dash-throw'),walk=load(SPRITE_IDS[hero]+'-walk');this.texture=base.texture;this.comboTexture=combo.texture;this.motionTexture=motion.texture;this.walkTexture=walk.texture;
  this.loaded=Promise.all([base.ready,combo.ready,motion.ready,walk.ready]).then(()=>{});
  this.material=new T.SpriteMaterial({map:this.texture,transparent:true,alphaTest:.06,depthWrite:false,toneMapped:false});
  this.sprite=new T.Sprite(this.material);this.sprite.center.set(.5,8/256);this.sprite.scale.setScalar(support?2.12:2.52);this.sprite.visible=false;
  this.root.add(this.sprite);
 }
 animate(f:Fighter,ticks:number){
  const n=spriteFrame(f,ticks),face=(n>=68||n>=60&&n<=63)?f.walkFace??f.face:f.face;
  if(n!==this.frame||face!==this.face){const walk=n>=68,motion=n>=60&&!walk,combo=n>=48&&!motion&&!walk,frame=walk?n-68:motion?n-60:combo?n-48:n,atlas=walk?this.walkTexture:motion?this.motionTexture:combo?this.comboTexture:this.texture,rows=walk||motion?2:combo?3:12,col=frame%4,row=Math.floor(frame/4);this.material.map=atlas;atlas.repeat.set(face/4,1/rows);atlas.offset.set((col+(face<0?1:0))/4,1-(row+1)/rows);this.frame=n;this.face=face;}
  this.sprite.visible=true;
  const aerial=f.move==='skill'&&SPECIALS[f.hero].style==='skyline'&&f.age>=15&&f.age<57?Math.max(0,Math.sin((f.age-15)/42*Math.PI)*.85):f.move==='skill'&&f.hero===0&&f.age>=43&&f.age<55?Math.max(0,Math.sin((f.age-43)/12*Math.PI)*.45):0;
  this.sprite.position.y=f.hp<=0?.12:aerial;
  this.material.rotation=f.hp<=0&&f.hero<6?face*1.25:0;
 }
 get currentFrame(){return this.frame;}
 get currentFacing(){return this.face;}
 get currentUV(){return this.material.map?.repeat.x??0;}
 dispose(){this.disposed=true;this.material.dispose();this.texture.dispose();this.comboTexture.dispose();this.motionTexture.dispose();this.walkTexture.dispose();}
}
