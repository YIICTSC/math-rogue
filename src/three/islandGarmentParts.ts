import {tailoredWaveTwenty,type IslandTailoredWaveTwentyId} from '../mini-games/gakuro-island/islandTailoredLooksWaveTwenty';
import {draftTailoredWaveTwenty,tailoredProfilesTwenty} from './islandGarmentWaveTwenty';
import {tailoredWaveNineteen,type IslandTailoredWaveNineteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveNineteen';
import {draftTailoredWaveNineteen,tailoredProfilesNineteen,tailoredMarkDepthNineteen} from './islandGarmentWaveNineteen';
import {tailoredWaveEighteen,type IslandTailoredWaveEighteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveEighteen';
import {draftTailoredWaveEighteen,tailoredProfilesEighteen} from './islandGarmentWaveEighteen';
import {tailoredWaveSeventeen,type IslandTailoredWaveSeventeenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveSeventeen';
import {draftTailoredWaveSeventeen,tailoredProfilesSeventeen} from './islandGarmentWaveSeventeen';
import {tailoredWaveSixteen,type IslandTailoredWaveSixteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveSixteen';
import {draftTailoredWaveSixteen,tailoredProfilesSixteen} from './islandGarmentWaveSixteen';
import {tailoredWaveFifteen,type IslandTailoredWaveFifteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveFifteen';
import {draftTailoredWaveFifteen,tailoredProfilesFifteen} from './islandGarmentWaveFifteen';
import {tailoredWaveFourteen,type IslandTailoredWaveFourteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveFourteen';
import {draftTailoredWaveFourteen,tailoredProfilesFourteen} from './islandGarmentWaveFourteen';
import {tailoredWaveThirteen,type IslandTailoredWaveThirteenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveThirteen';
import {draftTailoredWaveThirteen,tailoredProfilesThirteen} from './islandGarmentWaveThirteen';
import {tailoredWaveTwelve,type IslandTailoredWaveTwelveId} from '../mini-games/gakuro-island/islandTailoredLooksWaveTwelve';
import {draftTailoredWaveTwelve,tailoredProfilesTwelve} from './islandGarmentWaveTwelve';
import {tailoredWaveEleven,type IslandTailoredWaveElevenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveEleven';
import {draftTailoredWaveEleven,tailoredProfilesEleven} from './islandGarmentWaveEleven';
import {tailoredWaveTen,type IslandTailoredWaveTenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveTen';
import {draftTailoredWaveTen,tailoredProfilesTen} from './islandGarmentWaveTen';
import {tailoredWaveNine,type IslandTailoredWaveNineId} from '../mini-games/gakuro-island/islandTailoredLooksWaveNine';
import {draftTailoredWaveNine,tailoredProfilesNine} from './islandGarmentWaveNine';
import {tailoredWaveEight,type IslandTailoredWaveEightId} from '../mini-games/gakuro-island/islandTailoredLooksWaveEight';
import {draftTailoredWaveEight,tailoredProfilesEight} from './islandGarmentWaveEight';
import {tailoredWaveSeven,type IslandTailoredWaveSevenId} from '../mini-games/gakuro-island/islandTailoredLooksWaveSeven';
import {draftTailoredWaveSeven,tailoredProfilesSeven} from './islandGarmentWaveSeven';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {tailoredWaveSix,type IslandTailoredWaveSixId} from '../mini-games/gakuro-island/islandTailoredLooksWaveSix';
import {draftTailoredWaveSix,tailoredProfilesSix} from './islandGarmentWaveSix';
import {tailoredWaveFive,type IslandTailoredWaveFiveId} from '../mini-games/gakuro-island/islandTailoredLooksWaveFive';
import {draftTailoredWaveFive,tailoredProfilesFive} from './islandGarmentWaveFive';
import {tailoredWaveFour,type IslandTailoredWaveFourId} from '../mini-games/gakuro-island/islandTailoredLooksWaveFour';
import {draftTailoredWaveFour,tailoredProfiles,type IslandTailoredDraft} from './islandGarmentWaveFour';
import partNames from './wardrobeParts.json';
import type {IslandGarmentLook} from '../mini-games/gakuro-island/islandGarmentLook';
import {pathInlayCanvas} from '../mini-games/gakuro-island/islandPathInlayCanvas';

const meta=partNames as Readonly<Record<string,string>>;
const sport=/^(?:tennis|basketball|dodgeball|golf)_/;
const retained=/^(?:skin|eyes|face|hands|thumb|paw|hair(?:_.+)?|ponytail|long_hair|side_locks|top_bun|glasses)$/;
type Garment={coat:string;lining:string;lapel:string;bottom:string;long:number;spread:number;style:number;fit?:readonly [number,number,number];sleeve?:readonly [number,number,number]};
const wardrobe:Record<Exclude<IslandGarmentLook,IslandTailoredWaveFourId|IslandTailoredWaveFiveId|IslandTailoredWaveSixId|IslandTailoredWaveSevenId|IslandTailoredWaveEightId|IslandTailoredWaveNineId|IslandTailoredWaveTenId|IslandTailoredWaveElevenId|IslandTailoredWaveTwelveId|IslandTailoredWaveThirteenId|IslandTailoredWaveFourteenId|IslandTailoredWaveFifteenId|IslandTailoredWaveSixteenId|IslandTailoredWaveSeventeenId|IslandTailoredWaveEighteenId|IslandTailoredWaveNineteenId|IslandTailoredWaveTwentyId>,Garment>={
 festivalHappi:{coat:'#285b98',lining:'#184174',lapel:'#f9ebd1',bottom:'#25364b',long:.35,spread:1.2,style:0},
 nordicKnit:{coat:'#bd7944',lining:'#f0dbc0',lapel:'#ffedcf',bottom:'#524336',long:.01,spread:.94,style:1},
 antiqueVest:{coat:'#465d50',lining:'#cec1a1',lapel:'#e3c77e',bottom:'#343d38',long:.02,spread:.99,style:2},
 deckBib:{coat:'#466c91',lining:'#eadcba',lapel:'#efa85b',bottom:'#3e5d80',long:.05,spread:.98,style:3},
 schoolTie:{coat:'#e7e8ed',lining:'#dee1e6',lapel:'#293e6d',bottom:'#333c58',long:.015,spread:1.02,style:4},
 mageMantle:{coat:'#685195',lining:'#3d2e68',lapel:'#f4d183',bottom:'#352746',long:.20,spread:1.14,style:5},
 cityRaincoat:{coat:'#e0a62e',lining:'#b77c24',lapel:'#f3db97',bottom:'#444042',long:.43,spread:1.13,style:6},
 keeperPeacoat:{coat:'#263d5c',lining:'#172d46',lapel:'#eed196',bottom:'#293746',long:.26,spread:1.10,style:7},
 greenhouseSmock:{coat:'#387a65',lining:'#285d4e',lapel:'#f3dda6',bottom:'#464a36',long:.02,spread:1,style:8},
 tramUniform:{coat:'#723f51',lining:'#3c354b',lapel:'#f5d99b',bottom:'#443a4a',long:.07,spread:1.03,style:9},
 rangerAnorak:{coat:'#a36039',lining:'#68462f',lapel:'#f4deaf',bottom:'#584c3e',long:.14,spread:1.13,style:10},
 planetariumTunic:{coat:'#41396f',lining:'#7a689b',lapel:'#b9dded',bottom:'#2d2946',long:.10,spread:1.04,style:11},
 reefWetsuit:{coat:'#224357',lining:'#173040',lapel:'#76dbc3',bottom:'#243749',long:0,spread:1,style:12,fit:[.978,1.005,.99],sleeve:[.976,1.022,.98]},
 quiltedFieldCoat:{coat:'#a76057',lining:'#70453e',lapel:'#f5e4ce',bottom:'#4c475c',long:.16,spread:1.13,style:13,fit:[1.13,1.02,1.14],sleeve:[1.12,1.02,1.27]},
 marshAnglerVest:{coat:'#a67634',lining:'#3e5656',lapel:'#f2daa2',bottom:'#436262',long:.02,spread:1,style:14,fit:[1.06,.995,1.11],sleeve:[.99,1.025,1.01]},
 cedarWorkshopJacket:{coat:'#427a6b',lining:'#36574f',lapel:'#e1ba84',bottom:'#5d5150',long:0,spread:1,style:15,fit:[1.02,1.01,1.04],sleeve:[1.025,1.025,1.025]},
 rescueShell:{coat:'#ca7345',lining:'#73433a',lapel:'#f6e884',bottom:'#38464d',long:.12,spread:1.09,style:16,fit:[1.06,1.025,1.1],sleeve:[1.075,1.01,1.19]},
 nocturneTailcoat:{coat:'#363749',lining:'#615368',lapel:'#f3ded2',bottom:'#343645',long:0,spread:1,style:17,fit:[1.01,1.005,1.02],sleeve:[1,1.02,1.015]},

};
const source=new WeakMap<T.BufferGeometry,number[]>();
const garments=new WeakMap<T.SkinnedMesh,{look:IslandGarmentLook,mesh:T.SkinnedMesh,pattern?:string,mark?:T.SkinnedMesh}>();

function dispose(mesh:T.SkinnedMesh){
 const previous=garments.get(mesh);if(!previous)return;
 previous.mesh.removeFromParent();previous.mesh.geometry.dispose();
 if(previous.mark){const m=previous.mark.material as T.MeshBasicMaterial;m.map?.dispose();m.dispose();previous.mark.geometry.dispose();}(previous.mesh.material as T.Material).dispose();garments.delete(mesh);
}
function makeGarment(mesh:T.SkinnedMesh,look:IslandGarmentLook,names:string[],indices:number[],pattern?:string){
 const g=mesh.geometry,pos=g.getAttribute('position'),skin=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight');
 if(!skin||!weights)return;
 const box=(name:string,joint?:number)=>{
  const b=new T.Box3();
  for(let i=0;i<names.length;i++)if(names[i]===name&&(joint===undefined||skin.getX(i)===joint))
   b.expandByPoint(new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)));
  return b;
 };
 const torso=box('shirt'),waist=box('waist');
 const jointFor=(name:string)=>{const i=names.indexOf(name);return i<0?-1:skin.getX(i);};
 if(torso.isEmpty()||waist.isEmpty()||jointFor('shirt')<0||jointFor('waist')<0)return;
 const draft=tailoredWaveFour(look), draftFive=tailoredWaveFive(look), draftSix=tailoredWaveSix(look), draftSeven=tailoredWaveSeven(look), draftEight=tailoredWaveEight(look), draftNine=tailoredWaveNine(look), draftTen=tailoredWaveTen(look), draftEleven=tailoredWaveEleven(look), draftTwelve=tailoredWaveTwelve(look), draftThirteen=tailoredWaveThirteen(look), draftFourteen=tailoredWaveFourteen(look), draftFifteen=tailoredWaveFifteen(look), draftSixteen=tailoredWaveSixteen(look), draftSeventeen=tailoredWaveSeventeen(look), draftEighteen=tailoredWaveEighteen(look), draftNineteen=tailoredWaveNineteen(look), draftTwenty=tailoredWaveTwenty(look);
 const profile=draft?tailoredProfiles[draft.cut]:draftFive?tailoredProfilesFive[draftFive.cut]:draftSix?tailoredProfilesSix[draftSix.cut]:draftSeven?tailoredProfilesSeven[draftSeven.cut]:draftEight?tailoredProfilesEight[draftEight.cut]:draftNine?tailoredProfilesNine[draftNine.cut]:draftTen?tailoredProfilesTen[draftTen.cut]:draftEleven?tailoredProfilesEleven[draftEleven.cut]:draftTwelve?tailoredProfilesTwelve[draftTwelve.cut]:draftThirteen?tailoredProfilesThirteen[draftThirteen.cut]:draftFourteen?tailoredProfilesFourteen[draftFourteen.cut]:draftFifteen?tailoredProfilesFifteen[draftFifteen.cut]:draftSixteen?tailoredProfilesSixteen[draftSixteen.cut]:draftSeventeen?tailoredProfilesSeventeen[draftSeventeen.cut]:draftEighteen?tailoredProfilesEighteen[draftEighteen.cut]:draftNineteen?tailoredProfilesNineteen[draftNineteen.cut]:draftTwenty?tailoredProfilesTwenty[draftTwenty.cut]:undefined;
 const upper=jointFor('shirt'),pelvis=jointFor('waist');
 const theme:Garment=draft&&profile?{coat:draft.tone,lining:draft.lining,lapel:draft.trim,bottom:draft.bottom,long:0,spread:1,style:18,fit:profile.fit,sleeve:profile.sleeve}:draftFive&&profile?{
  coat:draftFive.cut==='bolero'?draftFive.lining:draftFive.tone,lining:draftFive.lining,lapel:draftFive.trim,bottom:draftFive.bottom,long:0,spread:1,style:19,fit:profile.fit,sleeve:profile.sleeve,
 }:draftSix&&profile?{
  coat:draftSix.cut==='cardigan'?draftSix.lining:draftSix.tone,lining:draftSix.lining,lapel:draftSix.trim,bottom:draftSix.bottom,long:0,spread:1,style:20,fit:profile.fit,sleeve:profile.sleeve,
 }:draftSeven&&profile?{
  coat:draftSeven.tone,lining:draftSeven.lining,lapel:draftSeven.trim,bottom:draftSeven.bottom,long:0,spread:1,style:21,fit:profile.fit,sleeve:profile.sleeve,
 }:draftEight&&profile?{
  coat:draftEight.tone,lining:draftEight.lining,lapel:draftEight.trim,bottom:draftEight.bottom,long:0,spread:1,style:22,fit:profile.fit,sleeve:profile.sleeve,
 }:draftNine&&profile?{
  coat:draftNine.tone,lining:draftNine.lining,lapel:draftNine.trim,bottom:draftNine.bottom,long:0,spread:1,style:23,fit:profile.fit,sleeve:profile.sleeve,
 }:draftTen&&profile?{
  coat:draftTen.tone,lining:draftTen.lining,lapel:draftTen.trim,bottom:draftTen.bottom,long:0,spread:1,style:24,fit:profile.fit,sleeve:profile.sleeve,
 }:draftEleven&&profile?{
  coat:draftEleven.tone,lining:draftEleven.lining,lapel:draftEleven.trim,bottom:draftEleven.bottom,long:0,spread:1,style:25,fit:profile.fit,sleeve:profile.sleeve,
 }:draftTwelve&&profile?{
  coat:draftTwelve.tone,lining:draftTwelve.lining,lapel:draftTwelve.trim,bottom:draftTwelve.bottom,long:0,spread:1,style:26,fit:profile.fit,sleeve:profile.sleeve,
 }:draftThirteen&&profile?{
  coat:draftThirteen.tone,lining:draftThirteen.lining,lapel:draftThirteen.trim,bottom:draftThirteen.bottom,long:0,spread:1,style:27,fit:profile.fit,sleeve:profile.sleeve,
 }:draftFourteen&&profile?{
  coat:draftFourteen.tone,lining:draftFourteen.lining,lapel:draftFourteen.trim,bottom:draftFourteen.bottom,long:0,spread:1,style:28,fit:profile.fit,sleeve:profile.sleeve,
 }:draftFifteen&&profile?{
  coat:draftFifteen.tone,lining:draftFifteen.lining,lapel:draftFifteen.trim,bottom:draftFifteen.bottom,long:0,spread:1,style:29,fit:profile.fit,sleeve:profile.sleeve,
 }:draftSixteen&&profile?{
  coat:draftSixteen.tone,lining:draftSixteen.lining,lapel:draftSixteen.trim,bottom:draftSixteen.bottom,long:0,spread:1,style:30,fit:profile.fit,sleeve:profile.sleeve,
 }:draftSeventeen&&profile?{
  coat:draftSeventeen.tone,lining:draftSeventeen.lining,lapel:draftSeventeen.trim,bottom:draftSeventeen.bottom,long:0,spread:1,style:31,fit:profile.fit,sleeve:profile.sleeve,
 }:draftEighteen&&profile?{
  coat:draftEighteen.tone,lining:draftEighteen.lining,lapel:draftEighteen.trim,bottom:draftEighteen.bottom,long:0,spread:1,style:32,fit:profile.fit,sleeve:profile.sleeve,
 }:draftNineteen&&profile?{
  coat:draftNineteen.tone,lining:draftNineteen.lining,lapel:draftNineteen.trim,bottom:draftNineteen.bottom,long:0,spread:1,style:33,fit:profile.fit,sleeve:profile.sleeve,
 }:draftTwenty&&profile?{
  coat:draftTwenty.tone,lining:draftTwenty.lining,lapel:draftTwenty.trim,bottom:draftTwenty.bottom,long:0,spread:1,style:34,fit:profile.fit,sleeve:profile.sleeve,
 }:wardrobe[look as keyof typeof wardrobe];
 const points:number[]=[],normals:number[]=[],colors:number[]=[],joints:number[]=[],influence:number[]=[];
 const colour=new T.Color();
 const add=(b:T.BufferGeometry,c:string,joint:number)=>{
  const geom=b.index?b.toNonIndexed():b,p=geom.getAttribute('position'),n=geom.getAttribute('normal');
  colour.set(c);
  for(let i=0;i<p.count;i++){points.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(colour.r,colour.g,colour.b);joints.push(joint,0,0,0);influence.push(1,0,0,0);}
  if(geom!==b)geom.dispose();b.dispose();
 };
 const block=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,joint=upper,roll=0,bevel=0)=>{
  if(Math.min(w,h,d)<=0)return;
  add((bevel>0?new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*bevel):new T.BoxGeometry(w,h,d)).rotateZ(roll).translate(x,y,z),c,joint);
 };
 const center=torso.getCenter(new T.Vector3()), dim=torso.getSize(new T.Vector3()),W=dim.x,H=dim.y,D=dim.z,front=torso.max.z;
 if(!Number.isFinite(W+H+D)||Math.min(W,H,D)<.005)return;
 // Cut from authored volumes in the actual hero bind-pose coordinate space.
 // These are complete torso/sleeve meshes, not a decal at the waist.
 const x=center.x,z=center.z,y=center.y, skirt=H*theme.long;
 const fit=theme.fit??[1.02,1.015,1.025];
 const garmentFront=theme.fit?z+D*fit[2]/2:front,garmentBack=z-D*fit[2]/2;
 block(W*fit[0],H*fit[1],D*fit[2],x,y,z,theme.coat,upper,0,profile?.bevel??(theme.style===13?.09:theme.style===16?.055:0));
 if(skirt>H*.025){const hemW=W*theme.spread, Y=torso.min.y-skirt/2+H*.05;
  block(hemW,skirt+H*.09,D*1.07,x,Y,z,theme.coat,pelvis);
  block(hemW*1.01,H*.062,D*1.092,x,Y-skirt/2,z,theme.lining,pelvis);
 }
 // Cut sleeves on each original arm joint. Skinned joints preserve wrist position even during walking.
 const sleeveJoints=new Set(names.flatMap((n,i)=>n==='sleeves'?[skin.getX(i)]:[]));
 for(const j of sleeveJoints){
  const b=box('sleeves',j),size=b.getSize(new T.Vector3()),at=b.getCenter(new T.Vector3());
  if(b.isEmpty())continue;
  const bone=mesh.skeleton.bones[j]?.name.toLowerCase()??'', lower=bone.includes('forearm');
  const broad=[0,6,7,10,13,16].includes(theme.style), light=[1,2,3,8,14].includes(theme.style);
  const c=light||draft?.cut==='vest'||draft?.cut==='pinafore'||draftFive?.cut==='gilet'||draftFive?.cut==='tabard'||draftSix?.cut==='poncho'||draftFourteen?.cut==='readingJumper'||draftFourteen?.cut==='poetryTabard'||draftSixteen?.cut==='rockpoolRangerBib'||draftSixteen?.cut==='sceneShiftVest'||draftSeventeen?.cut==='floatMarshalGilet'||draftSeventeen?.cut==='aquariumFeedingWrap'||draftNineteen?.cut==='ribbonBearerMantlet'||draftTwenty?.cut==='needleCircleWrapBib'||draftTwenty?.cut==='leadlightWindowLongVest'?theme.lining:theme.coat;
  const sleeve=theme.sleeve??[broad?1.15:1.02,1.027,broad?1.29:1.015];
  block(size.x*sleeve[0],size.y*sleeve[1],size.z*sleeve[2],at.x,at.y,at.z,c,j);
  if(lower&&profile?.cuff)block(size.x*sleeve[0]*1.041,size.y*profile.cuff,size.z*sleeve[2]*1.042,at.x,b.min.y+size.y*.13,at.z,theme.lapel,j);
  if(lower&&broad)block(size.x*(theme.sleeve?sleeve[0]*1.025:1.16),size.y*.22,size.z*(theme.sleeve?sleeve[2]*1.035:1.32),at.x,b.min.y+size.y*.14,at.z,theme.lapel,j);
 }
 const stripe=(dx:number,dy:number,w:number,h:number,c:string,roll=0,depth=D*.04,bevel=0)=>
  block(W*w,H*h,depth,x+W*dx,y+H*dy,garmentFront+D*(theme.fit?-.011:.027)+depth/2,c,upper,roll,bevel);
 const draftSpace:IslandTailoredDraft={
  front:(dx,dy,dz,w,h,d,c,turn,round)=>block(W*w,H*h,D*d,x+W*dx,y+H*dy,garmentFront+D*dz,c,upper,turn,round),
  back:(dx,dy,dz,w,h,d,c,turn,round)=>block(W*w,H*h,D*d,x+W*dx,y+H*dy,garmentBack-D*dz,c,upper,turn,round),
  hem:(dx,dy,dz,w,h,d,c,turn,round)=>block(W*w,H*h,D*d,x+W*dx,torso.min.y+H*dy,z+D*dz,c,pelvis,turn,round),
 };
 if(draft)draftTailoredWaveFour(draft.cut,draft.feature,draft,draftSpace);
 if(draftFive)draftTailoredWaveFive(draftFive.cut,draftFive.feature,draftFive,draftSpace);
 if(draftSix)draftTailoredWaveSix(draftSix.cut,draftSix.feature,draftSix,draftSpace);
 if(draftSeven)draftTailoredWaveSeven(draftSeven.cut,draftSeven.feature,draftSeven,draftSpace);
 if(draftEight)draftTailoredWaveEight(draftEight.cut,draftEight.feature,draftEight,draftSpace);
 if(draftNine)draftTailoredWaveNine(draftNine.cut,draftNine.feature,draftNine,draftSpace);
 if(draftTen)draftTailoredWaveTen(draftTen.cut,draftTen.feature,draftTen,draftSpace);
 if(draftEleven)draftTailoredWaveEleven(draftEleven.cut,draftEleven.feature,draftEleven,draftSpace);
 if(draftTwelve)draftTailoredWaveTwelve(draftTwelve.cut,draftTwelve.feature,draftTwelve,draftSpace);
 if(draftThirteen)draftTailoredWaveThirteen(draftThirteen.cut,draftThirteen.feature,draftThirteen,draftSpace);
 if(draftFourteen)draftTailoredWaveFourteen(draftFourteen.cut,draftFourteen.feature,draftFourteen,draftSpace);
 if(draftFifteen)draftTailoredWaveFifteen(draftFifteen.cut,draftFifteen.feature,draftFifteen,draftSpace);
 if(draftSixteen)draftTailoredWaveSixteen(draftSixteen.cut,draftSixteen.feature,draftSixteen,draftSpace);
 if(draftSeventeen)draftTailoredWaveSeventeen(draftSeventeen.cut,draftSeventeen.feature,draftSeventeen,draftSpace);
 if(draftEighteen)draftTailoredWaveEighteen(draftEighteen.cut,draftEighteen.feature,draftEighteen,draftSpace);
 if(draftNineteen)draftTailoredWaveNineteen(draftNineteen.cut,draftNineteen.feature,draftNineteen,draftSpace);
 if(draftTwenty)draftTailoredWaveTwenty(draftTwenty.cut,draftTwenty.feature,draftTwenty,draftSpace);
 switch(theme.style){
  case 0:
   // Festival indigo, crossed ivory collar and vermilion obi.
   stripe(-.16,.13,.105,.73,theme.lapel,.32);stripe(.16,.13,.105,.73,theme.lapel,-.32);
   stripe(0,-.32,.97,.125,'#a53b45');
   stripe(-.31,-.45,.19,.05,'#deeff6');stripe(.31,-.45,.19,.05,'#deeff6');
   block(W*.40,H*.13,D*.045,x,y+H*.23,torso.min.z-D*.035,theme.lapel);
   break;
  case 1:
   stripe(0,.37,.47,.14,theme.lining);stripe(0,-.32,.93,.055,theme.lapel);
   for(const j of [-1,0,1]){stripe(j*.22,-.02,.06,.19,theme.lapel,.78);stripe(j*.22,-.02,.06,.19,theme.lapel,-.78);}
   break;
  case 2:
   stripe(-.155,.25,.087,.48,theme.lining,.38);stripe(.155,.25,.087,.48,theme.lining,-.38);
   for(const j of [-.2,0,.2])stripe(.045,j,.060,.060,theme.lapel);
   stripe(-.245,-.18,.24,.05,theme.lapel,.18);stripe(-.22,-.263,.086,.10,theme.lapel);
   break;
  case 3:
   stripe(0,-.15,.68,.60,theme.coat,0,D*.12);
   for(const j of [-.23,.23]){stripe(j,.19,.105,.58,theme.lining,0,D*.15);stripe(j,.03,.13,.09,theme.lapel,0,D*.23);}
   stripe(0,-.24,.30,.13,'#81a8c7',0,D*.23);
   break;
  case 4:
   stripe(-.18,.29,.21,.38,theme.lapel,.54);stripe(.18,.29,.21,.38,theme.lapel,-.54);
   stripe(-.055,.08,.075,.25,'#b12b48',-.37);stripe(.055,.08,.075,.25,'#b12b48',.37);
   block(W*.85,H*.27,D*.05,x,y+H*.30,torso.min.z-D*.033,theme.lapel);
   break;
  case 5:
   block(W*1.03,H*.96,D*.18,x,y-H*.045,torso.min.z-D*.086,theme.lining);
   stripe(-.257,.16,.24,.63,theme.lining,.22);stripe(.257,.16,.24,.63,theme.lining,-.22);
   stripe(0,.317,.19,.17,theme.lapel,Math.PI/4,D*.13);stripe(0,.317,.095,.09,'#71b3cf',Math.PI/4,D*.18);
   break;
  case 6:
   stripe(0,.04,.065,.87,theme.lining);
   stripe(-.22,-.15,.25,.09,theme.lapel,.22);stripe(.22,-.15,.25,.09,theme.lapel,-.22);
   for(const side of [-1,1])stripe(side*.202,.34,.21,.22,theme.lining,side*.27);
   break;
  case 7:
   // A broad double-breasted sea coat, with two rows of real metal buttons.
   for(const side of [-1,1]){
    stripe(side*.17,.24,.21,.49,theme.lining,side*.34,D*.075);
    for(const dy of [-.30,-.12,.06])stripe(side*.118,dy,.055,.069,theme.lapel,Math.PI/4);
    stripe(side*.33,-.21,.19,.05,theme.lapel,side*.15);
   }
   break;
  case 8:
   // Swallow-tail smock: two separate pelvis-bound panels, in contrast to a single hem.
   for(const side of [-1,1])block(W*.35,H*.31,D*1.04,x+side*W*.31,torso.min.y-H*.115,z,theme.coat,pelvis,side*.10);
   stripe(.19,.04,.35,.32,theme.lining,0,D*.10);
   stripe(.19,.19,.36,.063,theme.lapel,0,D*.14);
   stripe(.23,.15,.06,.30,'#ba7659',-.23);
   stripe(.27,.26,.09,.078,'#a3bb70',-.52);
   break;
  case 9:
   // Structured standing collar, asymmetric ticket pocket and rank tabs.
   stripe(0,.384,.75,.15,theme.lining,0,D*.11);
   for(const side of [-1,1])stripe(side*.31,.293,.16,.055,theme.lapel);
   stripe(-.22,.007,.37,.13,theme.lapel);
   stripe(.22,-.241,.26,.23,theme.lining,0,D*.08);
   for(const t of [-.035,.035])stripe(.22,-.241+t,.15,.024,theme.lapel,-.27,D*.13);
   break;
  case 10:
   // Folded hood stays low on the back, outside the head and hair anchors.
   block(W*.62,H*.37,D*.23,x,y+H*.22,torso.min.z-D*.115,theme.lining);
   stripe(0,.359,.53,.13,theme.lining,0,D*.06);
   for(const side of [-1,1])stripe(side*.11,.23,.038,.27,theme.lapel,side*.13);
   stripe(0,-.241,.76,.26,theme.lining,0,D*.14);
   stripe(-.16,-.211,.28,.18,theme.lapel,.16,D*.20);
   stripe(-.17,-.22,.17,.035,'#799162',-.42,D*.26);
   break;
  case 12: {
   // Diver's fitted neoprene; long front zip, contoured lower side panels and back valve.
   stripe(0,.01,.034,.90,theme.lapel);
   for(const side of [-1,1]){
    stripe(side*.32,-.06,.173,.72,theme.lining,side*.12);
    stripe(side*.28,.275,.043,.27,theme.lapel,side*.43);
   }
   block(W*.19,H*.17,D*.10,x,y+H*.16,garmentBack-D*.052,theme.lining);
   break;
  }
  case 13: {
   // Three raised quilt channels, folded stand collar and a rear shoulder yoke.
   for(const dy of [-.30,-.096,.108]){
    stripe(0,dy,.94,.158,theme.coat,0,D*.18,.25);
    stripe(0,dy-.091,.94,.031,theme.lining,0,D*.15);
   }
   stripe(0,.38,.68,.15,theme.lapel,0,D*.20);
   block(W*.91,H*.29,D*.18,x,y+H*.20,garmentBack-D*.097,theme.lining);
   break;
  }
  case 14: {
   // Separate foam chest blocks and lower fly pouches, with a visibly recessed center opening.
   stripe(0,.05,.235,.87,theme.lining,0,D*.17);
   for(const side of [-1,1]){
    stripe(side*.275,.20,.28,.47,theme.coat,side*.08,D*.24,.23);
    stripe(side*.275,-.20,.26,.24,theme.lapel,side*.05,D*.27,.19);
   }
   stripe(0,.03,.77,.052,theme.lining,0,D*.34);
   block(W*.72,H*.49,D*.19,x,y+H*.068,garmentBack-D*.10,theme.coat);
   break;
  }
  case 15: {
   // Full workwear with split lower apron; back straps genuinely cross over the fitted shirt.
   for(const side of [-1,1]){
    block(W*.43,H*.34,D*.18,x+side*W*.22,torso.min.y-H*.13,garmentFront+D*.091,theme.lapel,pelvis,side*.04);
    block(W*.082,H*.78,D*.06,x+side*W*.085,y+H*.035,garmentBack-D*.035,theme.lapel,upper,side*.34);
   }
   stripe(0,-.13,.75,.57,theme.lapel,0,D*.16);
   stripe(.185,-.214,.26,.174,theme.lining,0,D*.24);
   stripe(-.182,-.201,.031,.19,'#f8e9ce',-.20,D*.21);
   break;
  }
  case 16: {
   // Deep rescue shell with storm collar, off-center closure and sculpted back float panel.
   stripe(-.15,.022,.10,.91,theme.lining,0,D*.16);
   stripe(0,.403,.78,.14,theme.lining,0,D*.17);
   for(const side of [-1,1])stripe(side*.28,-.15,.31,.079,theme.lapel,side*.31,D*.13);
   block(W*.69,H*.57,D*.23,x,y+H*.06,garmentBack-D*.12,theme.coat);
   block(W*.51,H*.089,D*.045,x,y+H*.11,garmentBack-D*.25,theme.lapel);
   break;
  }
  case 17: {
   // Set-back split tails and low V front. Leave center free for the legs during an animated stride.
   for(const side of [-1,1]){
    block(W*.245,H*.38,D*.10,x+side*W*.235,torso.min.y-H*.11,garmentBack-D*.052,theme.coat,pelvis,side*.055);
    stripe(side*.166,.22,.102,.51,theme.lining,-side*.35,D*.08);
    stripe(side*.066,.293,.10,.08,theme.lapel,side*.32,D*.13);
   }
   stripe(0,.02,.14,.41,theme.lapel,0,D*.045);
   for(const dy of [-.27,-.16,-.055])stripe(.024,dy,.043,.048,theme.lapel);
   break;
  }
  case 11:
   // Three faceted star studs and a diagonal sash on a high-low tunic.
   block(W*.38,H*.28,D*1.055,x-W*.27,torso.min.y-H*.11,z,theme.coat,pelvis,.13);
   stripe(0,.028,.87,.21,theme.lining,.46,D*.06);
   stripe(-.29,.27,.10,.10,theme.lapel,Math.PI/4);
   stripe(.02,.105,.066,.073,'#f8ca77',Math.PI/4,D*.13);
   stripe(.31,-.055,.10,.115,theme.lapel,Math.PI/4,D*.14);
   stripe(-.13,-.37,.62,.045,theme.lapel,.23);
 }
 // Independently skinned trousers and shoes already authored to this particular body.
 const n=g.getAttribute('normal');
 for(let a=0;a<indices.length;a+=3){
  const name=names[indices[a]];
  if(!['golf_trousers','golf_shoe','golf_sole'].includes(name))continue;
  colour.set(name==='golf_trousers'?theme.bottom:'#293035');
  for(const i of indices.slice(a,a+3)){
   points.push(pos.getX(i),pos.getY(i),pos.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(colour.r,colour.g,colour.b);
   joints.push(skin.getX(i),skin.getY(i),skin.getZ(i),skin.getW(i));
   influence.push(weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i));
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(influence,4));
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
 const clothes=new T.SkinnedMesh(geometry,material);
 clothes.name='IslandOutfit:'+look;clothes.userData.islandGarment=true;clothes.frustumCulled=false;clothes.castShadow=true;clothes.receiveShadow=true;
 clothes.bind(mesh.skeleton,mesh.bindMatrix);mesh.add(clothes);
 let mark:T.SkinnedMesh|undefined;
 const ink=pattern&&typeof document!=='undefined'?pathInlayCanvas(pattern):null;
 if(ink){
  const tex=new T.CanvasTexture(ink);tex.magFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;
  const markDepth=draftTwenty?.feature==='selvedgeRoll'?.276:draftTwenty?.feature==='petalHoopPin'?.259:draftTwenty?.feature==='foldingGaugeTab'?.259:draftTwenty?.feature==='fusedGlassFlake'?.277:draftTwenty?.feature==='tripleWindowPin'?.278:draftNineteen?tailoredMarkDepthNineteen[draftNineteen.feature]:draftEighteen?.feature==='splitBuckle'?.29:draftEighteen?.feature==='beachTag'?.277:draftEighteen?.feature==='practiceStrap'?.279:draftEighteen?.feature==='snowPocketPin'?.289:draftSeventeen?.feature==='ticketStampCase'?.293:draftSeventeen?.feature==='foldingSampleCard'?.302:draftSeventeen?.feature==='brassShutterTab'?.336:draftSeventeen?.feature==='galleryTagHook'?.297:draftSixteen?.feature==='semaphoreClip'?.274:draftSixteen?.feature==='lanyardWhistle'?.282:draftSixteen?.feature==='cueCardCase'?.298:draftSixteen?.feature==='gafferRoll'?.26:draftFifteen?.feature==='kilnButton'?.276:draftFifteen?.feature==='iceHook'?.26:draftFifteen?.feature==='toolRack'?.289:draftFifteen?.feature==='warpLoop'?.242:draftFourteen?.feature==='foldedKnot'?.268:draftFourteen?.feature==='bookCorner'?.26:draftFourteen?.feature==='noteCluster'?.271:draftFourteen?.feature==='roomKeyBraid'?.268:draftThirteen?.feature==='wateringLoop'?.251:draftThirteen?.feature==='rainFastener'?.283:draftThirteen?.feature==='linenPatch'?.259:draftThirteen?.feature==='glassLeaf'?.272:draftTwelve?.feature==='weaveMedallion'?.254:draftTwelve?.feature==='brassLink'?.268:draftTwelve?.feature==='coolantTabs'?.288:draftTwelve?.feature==='alpineLoop'?.236:draftEleven?.feature==='stageBanner'?.229:draftEleven?.feature==='ceramicButtons'?.281:draftEleven?.feature==='signalPennants'?.217:draftEleven?.feature==='wovenPetals'?.254:draftTen?.feature==='pinwheel'?.244:draftTen?.feature==='buoyRail'?.247:draftTen?.feature==='braidedLoom'?.21:draftTen?.feature==='frostHex'?.247:draftNine?.feature==='knotTab'?.211:draftNine?.feature==='speedChevron'?.203:draftNine?.feature==='shellFan'?.219:draftNine?.feature==='enamelPins'?.245:draftEight?.feature==='mapFlap'?.242:draftEight?.feature==='wovenDiamond'?.203:draftEight?.feature==='claspBar'?.226:draftEight?.feature==='sprigBrooch'?.212:draftSeven?.feature==='toggleRing'?.20:draftSeven?.feature==='sailRib'?.215:draftSeven?.feature==='constellation'?.188:draftSix?.feature==='flowerBadge'?.216:draftSix?.feature==='wingPatch'?.225:draftSix?.feature==='soutacheWave'?.19:draftSix?.feature==='ropeLoops'?.204:draftFive?.feature==='lanternHook'?.211:draftFive?.feature==='tileMosaic'?.153:draftFive?.feature==='toggleKnots'?.191:draftFive?.feature==='badgeChain'?.22:draft?.feature==='cargo'?.151:draft?.feature==='bib'?.154:draft?.feature==='sash'?.149:draft?.feature==='straps'?.138:draft?.feature==='panels'?.124:draft?.feature==='apron'?.137:draft?.feature==='storm'?.127:draft?.feature==='lapels'?.116:draft?.feature==='cross'?.117:draft?.feature==='ribs'?.078:theme.fit?({12:.133,13:.219,14:.288,15:.178,16:.144,17:.119} as Record<number,number>)[theme.style]:.086;
  const clothPatch=new T.PlaneGeometry(W*.17,H*.19).translate(x-W*.28,y+H*.128,garmentFront+D*markDepth);
  const count=clothPatch.getAttribute('position').count;
  clothPatch.setAttribute('skinIndex',new T.Uint16BufferAttribute(Array.from({length:count},()=>[upper,0,0,0]).flat(),4));
  clothPatch.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:count},()=>[1,0,0,0]).flat(),4));
  mark=new T.SkinnedMesh(clothPatch,new T.MeshBasicMaterial({map:tex,alphaTest:.2,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mark.name='IslandGarmentMyDesign';mark.userData.islandGarmentMark=true;mark.frustumCulled=false;
  mark.bind(mesh.skeleton,mesh.bindMatrix);clothes.add(mark);
 }
 garments.set(mesh,{look,mesh:clothes,pattern,mark});return clothes;
}

/** Restores authored regular parts or cuts the uniform completely before adding rig-bound clothing. */
export function applyIslandGarment(model:T.Object3D,look?:IslandGarmentLook,pattern?:string){
 const targets:T.SkinnedMesh[]=[];
 model.traverse(o=>{if(o instanceof T.SkinnedMesh&&o.geometry.getAttribute('_part'))targets.push(o);});
 for(const mesh of targets){
  const g=mesh.geometry,p=g.getAttribute('_part');
  let indices=source.get(g);
  if(!indices){indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);source.set(g,indices);}
  const names=Array.from({length:p.count},(_,i)=>meta[String(Math.round(p.getX(i)))]??'');
  const previous=garments.get(mesh);if(previous&&(previous.look!==look||previous.pattern!==pattern))dispose(mesh);
  const tailored=Boolean(look&&(garments.get(mesh)||makeGarment(mesh,look,names,indices,pattern)));
  const keep=tailored?(name:string)=>retained.test(name):(name:string)=>!sport.test(name);
  const visible:number[]=[];
  for(let i=0;i<indices.length;i+=3)if(keep(names[indices[i]]))visible.push(indices[i],indices[i+1],indices[i+2]);
  g.setIndex(visible);
 }
}
export function disposeIslandGarment(model:T.Object3D){
 const targets:T.SkinnedMesh[]=[];model.traverse(o=>{if(o instanceof T.SkinnedMesh&&garments.has(o))targets.push(o);});
 for(const m of targets)dispose(m);
}
