import {isOutdoorThemeFixture,OUTDOOR_THEME_FIXTURES,OUTDOOR_THEME_IDS} from './islandOutdoorThemeCatalog';
import type {IslandSceneWorld,IslandOutdoorFixture} from './islandSceneTypes';

import {drawOutdoorFurniture2d,isOutdoorFurniture} from './islandOutdoorFurnitureVisual';
import {MAX_ISLAND_OUTDOOR_FIXTURES} from './islandOutdoorTopology';

export const islandOutdoorKinds=['low-fence','flower-planter','wayfinding-sign',...OUTDOOR_THEME_IDS] as const;
export const outdoorYaw=(rotation:IslandOutdoorFixture['rotation'])=>rotation*Math.PI/2;

/** Outdoor structures neither infer a river from pixels nor draw in water or on bridges. */
export function outdoorVisualFixtures(world:IslandSceneWorld,list:readonly IslandOutdoorFixture[]|undefined){
 if(!list?.length)return [];
 const cells=new Set<string>();
 return list.filter(piece=>{
  if(cells.size>=MAX_ISLAND_OUTDOOR_FIXTURES)return false;
  const {x,z,rotation,fixture}=piece;
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||x>=world.width||z<0||z>=world.height||
     !Number.isInteger(rotation)||rotation<0||rotation>3||!(isOutdoorFurniture(piece)||fixture==='low-fence'||fixture==='flower-planter'||fixture==='wayfinding-sign'||isOutdoorThemeFixture(fixture)))return false;
  const key=x+','+z;
  if(cells.has(key)||world.tiles[z*world.width+x]?.terrain!=='grass')return false;
  cells.add(key);return true;
 });
}

export function drawOutdoorFixture2d(ctx:CanvasRenderingContext2D,p:IslandOutdoorFixture,x:number,z:number,unit:number,dark:boolean){
 if(isOutdoorFurniture(p)){drawOutdoorFurniture2d(ctx,p,x,z,unit);return;}
 ctx.save();ctx.translate(x+(p.x+.5)*unit,z+(p.z+.5)*unit);ctx.scale(unit,unit);ctx.rotate(-outdoorYaw(p.rotation));
 ctx.fillStyle=dark?'#8d684b':'#a8764b';
 if(isOutdoorThemeFixture(p.fixture)){
  for(const [px,y,pz,w,h,d,color] of OUTDOOR_THEME_FIXTURES[p.fixture].boxes){
   ctx.fillStyle=color;ctx.fillRect(px-w/2,pz-d/2-y*.38,w,Math.min(.4,d+h*.20));
  }
 }else if(p.fixture==='low-fence'){
  ctx.fillRect(-.46,-.05,.92,.1);
  ctx.fillStyle=dark?'#c19463':'#e5b781';
  for(const a of [-.42,.32])ctx.fillRect(a,-.10,.10,.20);
 }else if(p.fixture==='flower-planter'){
  ctx.fillRect(-.36,-.22,.72,.44);
  ctx.fillStyle='#684b39';ctx.fillRect(-.30,-.16,.60,.32);
  for(const [a,b,c] of [[-.19,-.06,'#f3be81'],[0,.07,'#ef9a79'],[.20,-.08,'#acd378']] as const){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(a,b,.067,0,Math.PI*2);ctx.fill();
  }
 }else{
  ctx.fillRect(-.05,-.08,.10,.30);
  ctx.fillStyle=dark?'#e4c99d':'#f3d493';ctx.beginPath();
  ctx.moveTo(-.29,-.19);ctx.lineTo(.12,-.19);ctx.lineTo(.30,-.08);
  ctx.lineTo(.12,.03);ctx.lineTo(-.29,.03);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#704d38';ctx.lineWidth=.035;ctx.stroke();
 }
 ctx.restore();
}
