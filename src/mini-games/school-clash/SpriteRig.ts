import * as T from 'three';
import {assetUrl} from '../../utils/assetPaths';
import {MOVES,SPECIALS,type Fighter} from './engine';
export const SPRITE_IDS=['warrior','assassin','mage','dodgeball','caretaker','bard'] as const;
const SUPER_FRAMES:readonly (readonly number[])[]=[
 [0,9,18,26,32,43,54,67],[0,7,14,22,28,36,48,59],[0,7,15,23,29,32,45,62],
 [0,7,17,26,34,46,54,67],[0,7,14,24,34,41,53,65],[0,7,15,23,31,41,49,65]
];
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function attackFrame(age:number,wind:number,active:number,recover:number){return age<wind*.55?0:age<wind?1:age<wind+active+recover*.12?2:3;}
export function spriteFrame(f:Fighter,ticks:number):number{
 if(f.hp<=0)return 26;
 if(f.pose==='hurt')return 24+(f.stun>22?1:f.stun>12?2:f.stun>5?0:3);
 if(f.move==='skill'){const bounds=SUPER_FRAMES[f.hero];let i=0;while(i<7&&f.age>=bounds[i+1])i++;return 40+i;}
 if(f.move==='assist')return 28+attackFrame(f.age,MOVES.assist.wind,MOVES.assist.active,MOVES.assist.recover);
 if(f.move==='throw')return 32+attackFrame(f.age,MOVES.throw.wind,MOVES.throw.active,MOVES.throw.recover);
 if(f.move==='dodge')return 36+clamp(Math.floor(f.age/7),0,3);
 if(f.move==='light'||f.move==='heavy'){const m=MOVES[f.move];return (f.move==='light'?8:12)+attackFrame(f.age,m.wind,m.active,m.recover);}
 if(f.pose==='jump'||f.y>0)return 16+(f.vy>.07?0:f.vy>.005?1:f.y>.3?2:3);
 if(f.pose==='guard')return 20+(f.guardAge<4?0:f.guardAge<9?1:2);
 if(f.pose==='walk')return 4+Math.floor(ticks/6)%4;
 return Math.floor(ticks/13)%4;
}
export class SpriteRig{
 static revision='clash-original-art-2d-v7-imagegen-vfx';
 readonly root=new T.Group(); readonly sprite:T.Sprite; readonly texture:T.Texture; readonly material:T.SpriteMaterial;
 readonly loaded:Promise<void>;private frame=-1;private face=0;private disposed=false;
 constructor(hero:number,support=false){
  let resolve!:()=>void,reject!:(err:unknown)=>void;this.loaded=new Promise<void>((a,b)=>{resolve=a;reject=b;});
  this.texture=new T.TextureLoader().load(assetUrl(`sprites/school-clash/${SPRITE_IDS[hero]}.webp`),()=>{if(!this.disposed)resolve();},undefined,reject);
  this.texture.colorSpace=T.SRGBColorSpace;this.texture.minFilter=T.LinearFilter;this.texture.magFilter=T.LinearFilter;this.texture.generateMipmaps=false;
  this.material=new T.SpriteMaterial({map:this.texture,transparent:true,alphaTest:.06,depthWrite:false,toneMapped:false});
  this.sprite=new T.Sprite(this.material);this.sprite.center.set(.5,8/256);this.sprite.scale.setScalar(support?2.12:2.52);this.sprite.visible=false;
  this.root.add(this.sprite);
 }
 animate(f:Fighter,ticks:number){
  const n=spriteFrame(f,ticks),face=f.face;
  if(n!==this.frame||face!==this.face){const col=n%4,row=Math.floor(n/4);this.texture.repeat.set(face/4,1/12);this.texture.offset.set((col+(face<0?1:0))/4,1-(row+1)/12);this.frame=n;this.face=face;}
  this.sprite.visible=true;
  const aerial=f.move==='skill'&&SPECIALS[f.hero].style==='skyline'&&f.age>=15&&f.age<57?Math.max(0,Math.sin((f.age-15)/42*Math.PI)*.85):f.move==='skill'&&f.hero===0&&f.age>=43&&f.age<55?Math.max(0,Math.sin((f.age-43)/12*Math.PI)*.45):0;
  this.sprite.position.y=f.hp<=0?.12:aerial;
  this.material.rotation=f.hp<=0?face*1.25:0;
 }
 get currentFrame(){return this.frame;}
 get currentFacing(){return this.face;}
 get currentUV(){return this.texture.repeat.x;}
 dispose(){this.disposed=true;this.material.dispose();this.texture.dispose();}
}
