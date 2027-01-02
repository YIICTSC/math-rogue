import {rpgFoeGuard} from './schoolRpgBattle';
import {RPG_PROPS} from './schoolRpg';
import {assetUrl} from '../../utils/assetPaths';
import {ROSTER,SPECIALS} from './engine';
import {SPRITE_IDS,spriteFrame} from './SpriteRig';
import {VFX_RECTS} from './VfxAtlas.generated';
import {STORY_STAGES,stageLength,sceneSplit,expansion,storyFighter,type StoryState} from './storyEngine';
const floorColors=[['#726070','#362d48'],['#485376','#171e3c'],['#424c68','#17203e']];
const loadImage=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(path));i.src=assetUrl(path);});
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export class StoryStage {
 private context:CanvasRenderingContext2D;private player!:HTMLImageElement;private comboAtlas!:HTMLImageElement;private motionAtlas!:HTMLImageElement;private walkAtlas!:HTMLImageElement;private partner!:HTMLImageElement;private backgrounds:HTMLImageElement[]=[];private alternate:HTMLImageElement[]=[];private rivals:HTMLImageElement[]=[];private vfx!:HTMLImageElement;private camera=0;private stage=-1;private sparks:{x:number;z:number;age:number}[]=[];private lastEvent=-1;
 readonly loaded:Promise<void>;
 constructor(private canvas:HTMLCanvasElement,hero:number,ally:number,rogue=false){this.context=canvas.getContext('2d')!;this.loaded=Promise.all([
  loadImage('sprites/school-clash/'+SPRITE_IDS[hero]+'.webp'),loadImage('sprites/school-clash/'+SPRITE_IDS[ally]+'.webp'),loadImage('sprites/school-clash/'+SPRITE_IDS[hero]+'-combo.webp'),loadImage('sprites/school-clash/'+SPRITE_IDS[hero]+'-dash-throw.webp'),
  ...STORY_STAGES.map(x=>loadImage('sprites/school-clash/story/'+x.id+'-panorama.webp')),
  ...STORY_STAGES.map(x=>loadImage('sprites/school-clash/story/'+x.id+'-rivals.webp')),
  loadImage('sprites/school-clash/vfx/'+SPECIALS[hero].style+'.webp'),...STORY_STAGES.map(x=>loadImage('sprites/school-clash/story/'+x.id+'-rogue-route.webp')),loadImage('sprites/school-clash/'+SPRITE_IDS[hero]+'-walk.webp')
 ]).then(images=>{[this.player,this.partner,this.comboAtlas,this.motionAtlas]=images;this.backgrounds=images.slice(4,7);this.rivals=images.slice(7,10);this.vfx=images[10];this.alternate=images.slice(11,14);this.walkAtlas=images[14];});}
 private sprite(image:HTMLImageElement,frame:number,x:number,y:number,size:number,face:number,fade=1){const c=this.context;c.save();c.globalAlpha=fade;c.translate(x,y);c.scale(face,1);c.drawImage(image,(frame%4)*256,Math.floor(frame/4)*256,256,256,-size/2,-size*(248/256),size,size);c.restore();}
 private shadow(x:number,y:number,size:number){const c=this.context;c.fillStyle='#05071366';c.beginPath();c.ellipse(x,y-1,size*.30,size*.065,0,0,Math.PI*2);c.fill();}
 draw(s:StoryState){
 if(!this.player)return;const c=this.context,rect=this.canvas.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1);const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
 const scale=Math.min(h/400,w/480),vw=w/scale,vh=h/scale,ground=vh*.675,screenX=(x:number)=>x-this.camera,baseline=(z:number)=>ground+z*vh*.278;
 if(this.stage!==s.stage){this.stage=s.stage;this.camera=0;this.sparks=[];}
 this.camera=clamp(this.camera+(s.player.x-vw*.4-this.camera)*.18,0,Math.max(0,stageLength(s)-vw));c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,vw,vh);
 const alternateRoute=!!(s.rogue?.route&&s.rogue.route!=='street'),first=alternateRoute?this.alternate[s.stage]:this.backgrounds[s.stage],second=alternateRoute?this.backgrounds[s.stage]:this.alternate[s.stage];
 const blend=expansion(s)?clamp((s.player.x-sceneSplit(s)+70)/140,0,1):0,bgH=vh*.7125;
 const scenery=(bg:HTMLImageElement,alpha:number)=>{const bgW=bg.width/bg.height*bgH,offset=(this.camera*.66)%bgW;c.globalAlpha=alpha;for(let x=-offset;x<vw;x+=bgW)c.drawImage(bg,x,0,bgW,bgH);
  // The two authored pavement sections blend as the player crosses the route.
  for(let x=-offset;x<vw;x+=bgW)c.drawImage(bg,0,bg.height-26,bg.width,26,x,ground,bgW,vh-ground);c.globalAlpha=1;};
 scenery(first,1);if(blend>0)scenery(second,blend);
 const alternateDominant=blend>=.5?!alternateRoute:alternateRoute;
 const grad=c.createLinearGradient(0,ground,0,vh);grad.addColorStop(0,floorColors[s.stage][0]+'44');grad.addColorStop(1,floorColors[s.stage][1]+'a0');c.fillStyle=grad;c.fillRect(0,ground,vw,vh-ground);
 c.strokeStyle='#fff2d31e';c.lineWidth=1;for(let y=ground+18;y<vh;y+=(vh-ground)/4){c.beginPath();c.moveTo(0,y);c.lineTo(vw,y);c.stroke();}
 for(let x=-(this.camera%90);x<vw+50;x+=90){c.beginPath();c.moveTo(x,ground);c.lineTo(x-45,vh);c.stroke();}
 c.fillStyle='#131d2b66';c.fillRect(0,ground-3,vw,4);
 if(s.lock){const x=screenX(Math.min(stageLength(s)-20,s.gate+340));c.save();c.strokeStyle='#ffd269aa';c.setLineDash([7,8]);c.lineWidth=3;c.beginPath();c.moveTo(x,ground);c.lineTo(x,vh);c.stroke();c.restore();}
 for(const d of s.drops){const x=screenX(d.x),y=baseline(d.z);c.fillStyle=d.kind==='heal'?'#70f2b5':'#ffd36b';c.shadowColor=c.fillStyle;c.shadowBlur=10;c.fillRect(x-9,y-15,18,13);c.shadowBlur=0;c.fillStyle='#203146';c.font='bold 11px system-ui';c.textAlign='center';c.fillText(d.kind==='heal'?'+':'◆',x,y-4);}
 const p=s.player;
 const entities:[number,()=>void][]=[];
 entities.push([p.z,()=>{const x=screenX(p.x),y=baseline(p.z),size=159+p.z*16;this.shadow(x,y,size);if(p.dashActive){c.save();c.fillStyle='#ffeab544';for(let n=0;n<3;n++){c.beginPath();c.ellipse(x-p.face*(33+n*14),y-2,14-n*3,4,0,0,Math.PI*2);c.fill();}c.restore();}const f=storyFighter(s);const frame=spriteFrame(f,s.tick);this.canvas.dataset.storySpriteFrame=String(frame);if(p.rpgCharge&&p.rpgCharge>=1){c.save();c.strokeStyle='#ffe3a8';c.lineWidth=2+Math.min(3,p.rpgCharge/12);c.beginPath();c.ellipse(x,y-4,28+p.rpgCharge/2,7+p.rpgCharge/8,0,0,Math.PI*2);c.stroke();c.restore();}this.sprite(frame>=68?this.walkAtlas:frame>=60?this.motionAtlas:frame>=48?this.comboAtlas:this.player,frame>=68?frame-68:frame>=60?frame-60:frame>=48?frame-48:frame,x,y-p.y,size,p.face,p.invuln>0&&Math.floor(s.tick/3)%2===0?.62:1);if(s.rpg?.prop){const prop=RPG_PROPS.find(q=>q.id===s.rpg?.prop?.id);if(prop){c.save();c.translate(x+p.face*24,y-p.y-68);c.rotate(p.face*(p.age&&p.move?-.5: .45));c.fillStyle=prop.hands===2?'#9cc5e1':'#ecb77e';c.strokeStyle='#553e66';c.lineWidth=2;c.beginPath();c.roundRect(-6,-17,12,34,5);c.fill();c.stroke();c.restore();}}if(p.move==='assist'){const fx=x-p.face*64;this.sprite(this.partner,30,fx,y,size*.9,p.face,Math.min(1,p.age/5)*Math.min(1,(60-p.age)/10));}}]);
 for(const e of s.foes){entities.push([e.z,()=>{const x=screenX(e.x),y=baseline(e.z),size=(e.kind===2?187:e.elite?164:145)+e.z*19;if(x<-size||x>vw+size)return;this.shadow(x,y,size);if(rpgFoeGuard(s,e)){c.save();c.strokeStyle='#a6dfff';c.lineWidth=4;c.beginPath();c.arc(x,y-size*.43,size*.30,Math.PI*.68,Math.PI*1.32);c.stroke();c.restore();}if(e.elite&&e.hp>0){c.save();c.strokeStyle='#ffdf80';c.globalAlpha=.8;c.lineWidth=3;c.beginPath();c.ellipse(x,y-2,size*.32,size*.09,0,0,Math.PI*2);c.stroke();c.restore();}const archetype=e.rpgFoe&&(e.kind!==2||s.rpgSide!==undefined)?({sprinter:[0,1],captain:[0,0],performer:[1,1],builder:[1,0],scholar:[2,0],leader:[2,1],champion:[2,2]} as const)[e.rpgFoe]:null,art=this.rivals[archetype?.[0]??s.stage];let frame=(archetype?.[1]??e.kind)*4+(e.pose==='walk'?1:e.pose==='attack'?2:e.pose==='hurt'||e.pose==='down'?3:0);if(e.pose==='wind'){c.fillStyle='#ffc267';c.globalAlpha=.12+.09*Math.sin(s.tick*.3);c.beginPath();c.ellipse(x,y-2,e.kind===2?64:e.elite?54:40,12,0,0,Math.PI*2);c.fill();c.globalAlpha=1;}if(e.pose==='down'&&e.hp>0){c.save();c.translate(x,y-10);c.rotate(-e.face*Math.PI*.38);this.sprite(art,frame,0,0,size*.86,e.face,1);c.restore();}else this.sprite(art,frame,x,y-(e.height||0),size,e.face,e.hp>0||e.flight?1:Math.min(1,e.dead/25));if(e.hp>0){c.fillStyle='#111724b0';c.fillRect(x-23,y-size*.83-(e.height||0),46,6);c.fillStyle=e.kind===2?'#ffd46f':e.elite?'#ffb25c':'#ff5c72';c.fillRect(x-23,y-size*.83-(e.height||0),46*e.hp/e.maxHp,5);}}]);}
 if(s.rpgProjectile){const f=s.rpgProjectile;entities.push([f.z,()=>{const x=screenX(f.x),y=baseline(f.z)-f.y;c.save();c.strokeStyle='#fbcf8f88';c.lineWidth=3;c.beginPath();c.moveTo(x-f.face*20,y+2);c.lineTo(x,y);c.stroke();c.translate(x,y);c.rotate(f.age*.25*f.face);c.fillStyle=f.id==='ball'?'#fc8f8f':'#ffd194';c.strokeStyle='#3d3557';c.lineWidth=2;c.beginPath();if(f.id==='ball')c.arc(0,0,12,0,Math.PI*2);else c.roundRect(-14,-6,28,12,4);c.fill();c.stroke();c.restore();}]);}
 entities.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
 if(p.move==='skill'){const style=SPECIALS[p.hero].style,profile=SPECIALS[p.hero],f=clamp(Math.floor(p.age/profile.duration*9),0,8);const [sx,sy,sw,sh]=VFX_RECTS[style][f];const x=screenX(p.x)+p.face*(p.age<profile.wind?30:78),y=baseline(p.z)-88-p.y;const size=profile.style==='prism'||profile.style==='resonance'?230:190;c.save();c.translate(x,y);c.scale(p.face,1);c.globalAlpha=.93;c.drawImage(this.vfx,sx,sy,sw,sh,-size/2,-size*sh/sw/2,size,size*sh/sw);c.restore();this.canvas.dataset.storySpecial=style;this.canvas.dataset.storyVfxFrame=String(f);}else{this.canvas.dataset.storySpecial='none';}
 if(s.event.id!==this.lastEvent){this.lastEvent=s.event.id;if(s.event.kind==='hit'||s.event.kind==='hurt'||s.event.kind==='parry'||s.event.kind==='throw'||s.event.kind==='throw-hit')this.sparks.push({x:s.event.x,z:s.event.z,age:0});}
 for(const q of this.sparks){const x=screenX(q.x),y=baseline(q.z)-75,rad=8+q.age*2;c.save();c.globalAlpha=Math.max(0,1-q.age/17);c.strokeStyle='#ffdc91';c.lineWidth=2;for(let j=0;j<8;j++){let a=j*Math.PI/4;c.beginPath();c.moveTo(x+Math.cos(a)*rad*.35,y+Math.sin(a)*rad*.35);c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);c.stroke();}c.restore();q.age++;}this.sparks=this.sparks.filter(q=>q.age<17);
 this.canvas.dataset.storyCamera=this.camera.toFixed(1);this.canvas.dataset.storyDrawn=String(entities.length);this.canvas.dataset.storyPanorama=STORY_STAGES[s.stage].id+(alternateDominant?'-rogue-route':'');this.canvas.dataset.storyScenerySection=String(blend>=.5?2:1);
 }
}
