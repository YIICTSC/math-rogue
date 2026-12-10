import {BoxGeometry,Group,Mesh,MeshLambertMaterial,MeshBasicMaterial,SphereGeometry,TorusGeometry} from 'three';
import {buildSalonHairWaveThree,isSalonHairWaveThree} from './islandSalonHairWaveThree';
import {SALON_MARK_GEOMETRY,type SalonCreativeMark} from './islandSalonCreativeMarks';
import {buildSalonHairWaveTwo} from './islandSalonHairWaveTwo';
import {HAIR_TONES,salonMakeupRecipe,salonReplacesHair,type HairLook,type HairStyle} from './islandSalonData';

/** Bounds of the hero's uncovered face, already expressed in the parent's coordinate system. +Z is forward. */
export type SalonHeadFrame=Readonly<{x:number;y:number;z:number;width:number;height:number;depth:number}>;
type ShowOptions=Readonly<{replaceVerified?:boolean;originalColor?:string}>;
export function createSalonMesh(){
 const root=new Group(),legacy=new Group(),clip=new Group(),bow=new Group(),band=new Group();
 const head=new Group(),headwear=new Group(),hair=new Group(),makeup=new Group();
 root.add(legacy,head);legacy.add(clip,bow,band);head.add(hair,makeup,headwear);
 const cube=new BoxGeometry(1,1,1),ring=new TorusGeometry(.235,.026,5,14,Math.PI).rotateX(Math.PI/2),round=new SphereGeometry(.5,10,7);
 const primary=new MeshLambertMaterial({color:'#f17a9b'}),tip=new MeshLambertMaterial({color:'#fff2a9'});
 const shade=new MeshLambertMaterial({color:'#475958'}),accent=new MeshLambertMaterial({color:'#718988'});
 const blush=new MeshBasicMaterial({color:'#cc6985',transparent:true,depthWrite:false,opacity:.48});
 const lipstick=new MeshBasicMaterial({color:'#bb5877',transparent:true,depthWrite:false,opacity:.47});
 const eyeTint=new MeshBasicMaterial({color:'#8b69c1',transparent:true,depthWrite:false});
 const marks=new MeshBasicMaterial({color:'#fff1d9',transparent:true,depthWrite:false});
 const add=(parent:Group,m:MeshLambertMaterial|MeshBasicMaterial,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rounded=false)=>{
  const mesh=new Mesh(rounded?round:cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=r;parent.add(mesh);return mesh;
 };
 // The original accessories are kept byte-for-byte for saved looks.
 add(clip,primary,.17,1.082,.236,.191,.037,.054,-.22);
 add(clip,tip,.211,1.095,.267,.070,.070,.041,Math.PI/4);
 add(clip,tip,.211,1.095,.270,.098,.026,.036);
 add(clip,tip,.211,1.095,.270,.026,.098,.036);
 add(bow,primary,.131,1.140,.202,.127,.085,.078,-.36);
 add(bow,primary,.289,1.140,.202,.127,.085,.078,.36);
 add(bow,tip,.208,1.140,.245,.062,.081,.053);
 add(bow,primary,.181,1.072,.216,.055,.103,.044,-.29);
 add(bow,primary,.240,1.072,.216,.055,.103,.044,.29);
 const headband=new Mesh(ring,primary);headband.position.set(0,1.091,.009);headband.rotation.x=-.10;headband.scale.set(1.04,1,1.09);band.add(headband);
 add(band,tip,-.135,1.099,.204,.101,.041,.039,.21);
 const styles:Partial<Record<HairStyle,Group>>={};
 function style(id:HairStyle){
  const g=new Group();hair.add(g);styles[id]=g;
  add(g,shade,0,.46,-.035,1.081,.31,1.114);
  add(g,shade,0,.205,-.448,1.067,.53,.225);
  add(g,accent,-.08,.595,.015,.83,.08,.88);
  return g;
 }
 const bob=style('bob');
 for(const x of [-.46,.46]){
  add(bob,shade,x,.035,.018,.24,.77,.86);
  add(bob,accent,x*.94,-.315,.26,.17,.15,.45);
 }
 add(bob,shade,0,.343,.493,.93,.257,.15);add(bob,accent,-.12,.265,.552,.42,.11,.11);
 const short=style('short');
 for(const x of [-.50,.50])add(short,shade,x,.253,.015,.145,.34,.854);
 for(let i=0;i<4;i++)add(short,i===1?accent:shade,-.36+i*.24,.46+(i%2)*.075,.435,.21,.20,.245,.135);
 const sweep=style('sideSweep');
 add(sweep,shade,-.47,.135,.04,.20,.48,.82);
 for(let i=0;i<5;i++)add(sweep,i===1?accent:shade,-.405+i*.166,.49-i*.070,.535,.216,.227,.14,-.24);
 const buns=style('twinBuns');
 add(buns,shade,0,.309,.493,.79,.22,.13);
 for(const x of [-.47,.47]){
  add(buns,shade,x,.66,-.045,.41,.41,.43,0,true);
  add(buns,accent,x,.77,-.005,.277,.29,.29,0,true);
  add(buns,shade,x,.225,.387,.20,.37,.23);
 }
 const pony=style('ponytail');
 add(pony,shade,.12,.336,.49,.68,.265,.155,-.12);
 add(pony,accent,.01,.525,-.60,.30,.24,.24);
 add(pony,shade,0,.345,-.70,.50,.51,.40);
 add(pony,shade,.04,-.025,-.78,.37,.49,.32,-.12);
 add(pony,accent,.10,-.28,-.71,.25,.26,.28,-.22);
 const wavy=style('wavy');
 add(wavy,shade,0,.393,.47,.82,.21,.16,.12);
 for(const x of [-.48,.48]){
  for(let i=0;i<4;i++)add(wavy,i%3===2?accent:shade,x+Math.sin(i*Math.PI*.75)*Math.sign(x)*.062,.225-i*.235,-.08+i*.075,.34-i*.025,.36,.72-i*.10,i%2?.24:-.23,true);
 }
 buildSalonHairWaveTwo(id=>{const g=new Group();hair.add(g);styles[id]=g;return g;},
  (g,c,x,y,z,w,h,d,r,rounded)=>add(g,c==='accent'?accent:shade,x,y,z,w,h,d,r,rounded));
 const prepareHair=(id:HairStyle|undefined)=>{
  if(isSalonHairWaveThree(id)&&!styles[id])buildSalonHairWaveThree(key=>{
   const g=new Group();g.name='IslandSalonHair:'+key;hair.add(g);styles[key]=g;return g;
  },(g,c,x,y,z,w,h,d,r,rounded)=>add(g,c==='accent'?accent:shade,x,y,z,w,h,d,r,rounded),id);
 };
 // Face pigments are shallow 3D color forms, not a second texture hiding the face.
 const cheeks=new Group(),eyes=new Group(),details=new Group();makeup.add(cheeks,eyes,details);
 const freckles=new Group(),sparkles=new Group(),highlights=new Group();details.add(freckles,sparkles,highlights);
 for(const x of [-.30,.30]){
  const m=add(cheeks,blush,x,-.11,.525,.137,.082,.032,x*.14,true);m.renderOrder=2;
  const sign=Math.sign(x);
  const e=add(eyes,eyeTint,sign*.236,.172,.563,.137,.033,.020,sign*.19,true);e.renderOrder=3;
  const e2=add(eyes,eyeTint,sign*.288,.196,.563,.056,.022,.022,sign*.37,true);e2.renderOrder=3;
  for(const [dx,y,scale] of [[.0,-.088,.026],[.075,-.056,.023],[-.071,-.038,.026],[.039,-.146,.020]]){
   const grain=add(freckles,marks,x+dx*sign,y,.551,scale,scale,.014,0,true);grain.renderOrder=3;
  }
  const shine=add(highlights,marks,x,-.015,.54,.12,.043,.017,sign*.21,true);shine.renderOrder=3;
  const sparkle=add(sparkles,marks,x,-.094,.553,.060,.060,.018,Math.PI/4);sparkle.renderOrder=3;
  const tail=add(sparkles,marks,x+sign*.082,-.047,.55,.022,.022,.015,Math.PI/4);tail.renderOrder=3;
 }
 const creativeMarks=new Map<SalonCreativeMark,Group>();
 const prepareMark=(value:string|undefined)=>{
  if(!value||!Object.hasOwn(SALON_MARK_GEOMETRY,value)||creativeMarks.has(value as SalonCreativeMark))return;
  const id=value as SalonCreativeMark;
  const group=new Group();group.name='IslandSalonMark:'+id;details.add(group);creativeMarks.set(id,group);
  for(const s of [-1,1])for(const piece of SALON_MARK_GEOMETRY[id]){
   const [x,y,w,h,r=0,round=false]=piece as readonly [number,number,number,number,number?,boolean?];
   const mark=add(group,marks,s*x,y,.552,w,h,.014,s*r,round);mark.renderOrder=3;
  }
 }
 const lips=add(makeup,lipstick,0,-.23,.532,.128,.031,.027,0,true);lips.renderOrder=2;
 const star=add(headwear,tip,.32,.398,.562,.115,.115,.041,Math.PI/4);
 const ribbonL=add(headwear,primary,.21,.42,.565,.154,.105,.054,-.34);
 const ribbonR=add(headwear,primary,.42,.42,.565,.154,.105,.054,.34);
 const ribbonK=add(headwear,tip,.317,.42,.598,.061,.09,.05);
 const arch=add(headwear,primary,0,.563,.464,.926,.054,.098);
 const show=(look?:HairLook, frame?:SalonHeadFrame, options:ShowOptions={})=>{
  root.visible=!!look;legacy.visible=!frame&&!!look;head.visible=!!frame&&!!look;
  clip.visible=look?.shape==='clip';bow.visible=look?.shape==='bow';band.visible=look?.shape==='band';
  if(!look)return;
  const t=HAIR_TONES[look.tone],color=look.tone==='original'?(options.originalColor??t.hue):t.hue;
  primary.color.set(t.hue);tip.color.set(t.tip);
  shade.color.set(color);accent.color.copy(shade.color).lerp(tip.color,.29);
  const replacement=salonReplacesHair(look)&&options.replaceVerified===true&&!!frame;
  if(replacement)prepareHair(look.style);
  for(const [id,g] of Object.entries(styles))g.visible=replacement&&look.style===id;
  const m=salonMakeupRecipe(look.makeup??'none'),opacity=m.opacity??0;
  makeup.visible=!!frame&&opacity>0;
  cheeks.visible=!!m.cheek;lips.visible=!!m.lip;eyes.visible=!!m.eye;details.visible=!!m.mark;
  prepareMark(m.mark);
  for(const [id,group] of creativeMarks)group.visible=m.mark===id;
  freckles.visible=m.mark==='freckles';sparkles.visible=m.mark==='stars';highlights.visible=m.mark==='highlights';
  if(m.cheek){blush.color.set(m.cheek);blush.opacity=opacity;}
  if(m.lip){lipstick.color.set(m.lip);lipstick.opacity=opacity*.72;}
  if(m.eye){eyeTint.color.set(m.eye);eyeTint.opacity=opacity;}
  if(m.detail){marks.color.set(m.detail);marks.opacity=opacity;}
  star.visible=clip.visible;ribbonL.visible=ribbonR.visible=ribbonK.visible=bow.visible;arch.visible=band.visible;
  if(frame){head.position.set(frame.x,frame.y,frame.z);head.scale.set(frame.width,frame.height,frame.depth);}
 };
 show();
 return {root,show,dispose(){cube.dispose();round.dispose();ring.dispose();primary.dispose();tip.dispose();shade.dispose();accent.dispose();blush.dispose();lipstick.dispose();eyeTint.dispose();marks.dispose();}};
}
