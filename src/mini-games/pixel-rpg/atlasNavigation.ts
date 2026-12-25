import type { Adventure } from './adventure';
import { REGIONS,VEHICLES,type Copy,type LocationType } from './campaign';
import { SITE_DETAILS,SITE_SHAPES,VISTAS,VISTA_FLAG } from './atlasDesign';
import { WORLD_ID,area,areaSite,mapId,regionAt,sitePoint,type Point } from './world';
export const TYPE_NAMES:Record<LocationType,Copy>={
  town:['町・集落','Settlement'],wild:['探索地','Wilds'],sanctuary:['聖域・施設','Sanctuary'],dungeon:['ダンジョン','Dungeon'],
};
export function atlasSite(region:number,site:number){
  const location=REGIONS[region]?.sites[site];if(!location)return;
  const id=mapId(region,site),point=area(WORLD_ID).points.find(l=>l.kind==='site'&&l.link===id);
  if(!point)return;
  return {id,point,region,site,location,shape:SITE_SHAPES[region][site],detail:SITE_DETAILS[region][site]};
}
export const atlasSites=()=>REGIONS.flatMap((r,region)=>r.sites.flatMap((_,site)=>{const p=atlasSite(region,site);return p?[p]:[];}));
export function siteLocked(s:Adventure,region:number,site:number){
  return region>s.stage?'chapter':site===4&&s.stage===region&&!s.flags.includes('book-'+region)?'record':undefined;
}
export function siteStatus(s:Adventure,region:number,site:number):Copy{
  const locked=siteLocked(s,region,site);
  if(locked==='chapter')return ['未解禁','Locked'];
  if(locked==='record')return ['先に記録を探す','Record required'];
  return s.visits.includes(mapId(region,site))?['訪問済み','Visited']:['未訪問','Unvisited'];
}
export function siteTravel(_s:Adventure,region:number,site:number):Copy{
  if(region===3&&site===4)return ['潜水艇で入る','Enter by submarine'];
  if(region>=4&&region<7)return ['空から向かう','Approach by air'];
  return VEHICLES[REGIONS[region].required];
}
export function atlasPosition(s:Adventure):Point{
  if(s.map===WORLD_ID)return s.at;
  const parent=s.parent.find(p=>p.map===WORLD_ID);if(parent)return parent.at;
  const loc=areaSite(s.map);return loc?sitePoint(loc[0],loc[1]):sitePoint(0,0);
}
export const atlasRegion=(s:Adventure)=>s.map===WORLD_ID?regionAt(s.at):area(s.map).region;
export function atlasVisits(s:Adventure,region?:number){
  const sites=atlasSites().filter(p=>region===undefined||p.region===region);
  return {visited:sites.filter(p=>s.visits.includes(p.id)).length,total:sites.length};
}
export function atlasVista(s:Adventure,region:number){
  const point=area(WORLD_ID).points.find(l=>l.kind==='vista'&&l.variant===region);
  return point?{point,...VISTAS[region],seen:s.flags.includes(VISTA_FLAG+region)}:undefined;
}
export function chartBounds(region?:number){
  const world=area(WORLD_ID);
  if(region===undefined)return {left:0,top:0,width:world.width,height:world.height};
  const [cx,cy]=REGIONS[region].place;
  const points=atlasSites().filter(p=>p.region===region).map(p=>p.point);
  const vista=world.points.find(p=>p.kind==='vista'&&p.variant===region);
  if(vista)points.push(vista);
  const left=Math.max(0,Math.min(cx-14,...points.map(p=>p.x-4)));
  const right=Math.min(world.width,Math.max(cx+15,...points.map(p=>p.x+5)));
  const top=Math.max(0,Math.min(cy-12,...points.map(p=>p.y-4)));
  const bottom=Math.min(world.height,Math.max(cy+13,...points.map(p=>p.y+5)));
  return {left,top,width:right-left,height:bottom-top};
}
