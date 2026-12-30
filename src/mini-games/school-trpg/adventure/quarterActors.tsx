import React from 'react';
import { FOES, RESIDENT_ROLE_IDS, creatureArt, type EnemyTemplate, type ResidentRole } from './content';
import type { Adventure } from './state';
import { art, atlasPosition, atlasUrl } from './ui';
import {fullBodyFrame} from './residentFullBody';

/**
 * Presentation metadata for the illustrations already used by the encounter
 * and bestiary UI. A path is a normalized, hand-fitted soft silhouette over
 * the original RGB artwork — NOT a substituted illustration, generated avatar,
 * or new raster derivative. Existing expedition art has real alpha and keeps
 * it intact. All feet (or a flying creature's projected ground point) use the
 * same logical tile anchor. Resident roles with new matching full-body art
 * use native RGBA; other roles retain their exact portrait standee.
 */
export type ActorProfile = {
  /** Width relative to the 88 world-unit actor carrier. */
  width: number;
  /** Ground anchor in original 0–100 source image coordinates. */
  foot: readonly [number, number];
  /** Optional airborne lift, in world units. */
  lift?: number;
  /** Normalized soft silhouette path for opaque source images only. */
  silhouette?: string;
  center?: number;
};

const legacy: Record<string,ActorProfile> = {
  'bestiary-0': {width:104,foot:[50,99],lift:4,center:50,
    silhouette:'M1 2 Q16 2 34 16 L45 24 Q38 7 35 2 L44 4 51 20 57 5 74 2 64 23 Q82 5 99 7 L90 37 76 45 86 54 68 60 72 72 61 78 54 99 45 84 34 91 25 76 11 81 4 70 20 61 8 55 26 44 10 41Z'},
  'bestiary-1': {width:98,foot:[52,99],center:50,
    silhouette:'M50 0 L62 1 70 9 77 11 84 22 85 39 87 54 80 63 73 57 69 45 66 63 68 77 75 98 52 100 46 84 42 99 20 96 26 75 27 57 18 54 12 44 14 30 20 19 26 10 39 8 44 2Z'},
  'bestiary-2': {width:108,foot:[50,94],center:56,
    silhouette:'M9 28 L17 20 20 10 30 5 38 0 46 8 39 18 36 27 49 27 57 20 78 19 84 24 74 30 91 32 99 50 98 71 89 86 63 91 49 82 47 92 29 97 14 92 23 76 28 62 27 51 19 45 13 46 7 37Z'},
  'bestiary-3': {width:99,foot:[52,99],lift:4,center:51,
    silhouette:'M42 0 Q65 -2 70 17 L70 23 60 30 58 41 73 44 82 52 94 68 86 84 76 94 64 85 62 100 47 100 39 89 30 93 16 86 10 73 18 60 32 51 24 43 38 30 30 21Z'},
  'bestiary-4': {width:106,foot:[55,96],center:52,
    silhouette:'M7 25 L16 14 26 3 40 0 55 5 67 6 80 10 92 22 96 39 90 53 94 66 99 85 86 94 75 84 69 96 59 100 49 91 44 74 32 95 16 95 20 78 8 86 1 67 7 52 0 43Z'},
  'bestiary-5': {width:107,foot:[51,98],lift:2,center:55,
    silhouette:'M46 2 Q53 -2 61 8 L64 20 71 18 76 28 88 27 95 15 100 21 93 35 82 45 97 48 94 60 84 68 87 78 99 88 87 99 50 100 20 99 11 90 4 77 11 62 7 53 2 45 10 35 25 29 38 25 41 15Z'},
  'bestiary-6': {width:110,foot:[49,84],center:48,
    silhouette:'M1 37 L8 23 18 20 26 24 32 16 41 11 53 16 61 20 69 14 70 25 80 31 88 35 98 46 100 61 93 78 74 84 57 76 38 84 22 82 25 66 9 64 0 50Z'},
  'bestiary-7': {width:99,foot:[49,98],center:52,
    silhouette:'M25 10 L39 1 50 1 64 6 75 17 81 35 88 44 90 62 82 73 73 69 78 96 53 100 32 96 19 92 24 70 13 63 10 45 15 29Z'},
  'bestiary-8': {width:108,foot:[50,87],center:45,
    silhouette:'M27 15 L34 5 45 3 52 1 63 5 64 12 77 16 84 25 80 37 72 46 86 53 95 67 98 86 87 91 80 75 71 67 59 62 54 85 46 80 43 62 31 69 15 88 5 88 7 69 18 53 27 43 18 31Z'},
  'bestiary-9': {width:107,foot:[53,91],center:50,
    silhouette:'M8 0 L36 1 50 6 59 12 69 1 81 9 82 27 95 20 100 30 89 43 79 47 85 59 91 65 85 82 74 90 68 78 57 82 48 97 31 96 36 83 26 76 15 84 7 70 13 56 22 44 14 33 20 21Z'},
  'bestiary-10': {width:112,foot:[52,98],lift:6,center:48,
    silhouette:'M1 0 L100 0 98 30 86 38 74 39 66 35 63 44 72 49 79 57 88 60 95 80 84 94 70 100 55 95 42 82 34 75 15 75 9 62 16 50 28 40 21 40 9 37Z'},
  'bestiary-11': {width:104,foot:[52,97],lift:2,center:52,
    silhouette:'M37 0 L69 0 75 10 73 23 82 28 79 36 93 44 99 58 91 72 99 83 85 94 73 88 64 99 37 100 29 92 13 98 7 85 13 73 1 61 7 47 18 38 12 28 26 20 28 7Z'},
  'foe-5': {width:104,foot:[52,99],center:55,
    silhouette:'M26 8 Q50 -5 74 8 L79 18 77 26 95 24 98 67 100 82 87 91 60 100 40 99 18 92 0 85 3 64 4 33 19 29 23 21Z'},
};
// Source alpha is retained completely. Anchors were checked on meaningful
// source alpha (>=180) at native 320/384 sizes; broad art receives extra width.
const transparent: Record<string,ActorProfile> = {
  'expedition/vellum-wasp':{width:101,foot:[52,90],lift:7,center:50},
  'expedition/clock-sentinel':{width:102,foot:[49,93],center:51},
  'expedition/bramble-hare':{width:94,foot:[53,92],center:56},
  'expedition/moss-colossus':{width:106,foot:[49,94],center:52},
  'expedition/brine-eel':{width:91,foot:[47,95],lift:3,center:50},
  'expedition/barnacle-knight':{width:102,foot:[49,93],center:52},
  'expedition/rime-lynx':{width:99,foot:[49,94],center:56},
  'expedition/shard-crawler':{width:108,foot:[49,89],center:56},
  'expedition/slag-salamander':{width:108,foot:[50,89],center:54},
  'expedition/copper-mimic':{width:100,foot:[50,92],center:48},
  'expedition/cloud-ray':{width:110,foot:[51,92],lift:7,center:47},
  'expedition/star-kite':{width:110,foot:[51,94],lift:6,center:48},
  'expedition/warden-hourglass-prefect':{width:108,foot:[48,98],center:52},
  'expedition/warden-rootcrown':{width:113,foot:[50,97],center:52},
  'expedition/warden-tideglass':{width:111,foot:[51,99],center:50},
  'expedition/warden-frostmirror':{width:112,foot:[51,94],center:52},
  'expedition/warden-furnace':{width:115,foot:[50,90],center:54},
  'expedition/warden-astral-griffin':{width:111,foot:[53,91],center:52},
};
export const QUARTER_CREATURE_PROFILES: Readonly<Record<string,ActorProfile>> = {...legacy,...transparent};

// The six exact role portraits share the 3x2 source atlas. Register the mask
// to the atlas cell, not to a guessed substitute protagonist.
const residentProfiles:readonly ActorProfile[] = [
  {width:79,foot:[50,99],center:61,silhouette:'M29 8 Q42 -4 54 1 Q65 0 72 13 L74 24 71 35 83 40 96 54 99 71 97 100 3 100 1 89 6 67 17 48 27 40 20 29 22 13Z'},
  {width:79,foot:[50,99],center:61,silhouette:'M30 14 Q44 -4 54 1 Q67 3 70 18 L66 31 72 41 81 43 93 54 100 72 100 100 1 100 1 66 14 49 25 42 17 34 23 22Z'},
  {width:79,foot:[50,99],center:61,silhouette:'M24 10 Q29 0 50 0 Q68 -2 72 12 L76 26 71 37 85 40 94 51 100 73 100 100 0 100 6 76 5 65 13 52 24 44 17 36 17 25Z'},
  {width:79,foot:[50,99],center:64,silhouette:'M42 2 Q59 -4 72 6 L79 20 72 32 64 37 78 41 94 48 100 66 100 100 0 100 0 53 8 39 15 29 24 21 31 32 37 28 40 18Z'},
  {width:79,foot:[50,99],center:61,silhouette:'M32 4 Q46 -3 63 1 Q77 7 75 21 L78 31 72 41 87 50 100 67 100 100 0 100 2 64 13 49 26 43 19 32 24 20Z'},
  {width:79,foot:[50,99],center:61,silhouette:'M24 10 Q32 0 50 0 Q64 -2 75 12 L82 26 75 38 87 42 96 53 100 70 100 100 0 100 2 76 7 61 17 47 28 41 20 30 20 20Z'},
];
export const QUARTER_RESIDENT_PROFILES: Readonly<Record<ResidentRole,ActorProfile>> =
  Object.fromEntries(RESIDENT_ROLE_IDS.map((id,index)=>[id,residentProfiles[index]])) as Record<ResidentRole,ActorProfile>;
const fallback:ActorProfile={width:98,foot:[50,96],center:52};
export const creatureProfile=(key:string)=>QUARTER_CREATURE_PROFILES[key]??fallback;
const maskCache=new Map<string,string>();
export function actorMask(profile:ActorProfile):string|undefined {
  if(!profile.silhouette)return undefined;
  const path=profile.silhouette;
  const prior=maskCache.get(path);
  if(prior)return prior;
  // Transparent default canvas. Soft stroke around the hand-fit polygon keeps
  // fine illustration edges; original URL/decoded pixels stay unmodified.
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><path d="'+path+'" fill="white" stroke="white" stroke-width="1.1" filter="url(#soft)"/></svg>';
  const url='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  maskCache.set(path,url);
  return url;
}
export const actorImpactRise=(profile:ActorProfile)=>-(profile.lift??0)-(profile.foot[1]-(profile.center??50))/100*(88*profile.width/100);
export const quarterActorStyle=(profile:ActorProfile)=>({
  '--qa-width':profile.width+'%',
  '--qa-x':profile.foot[0]+'%',
  '--qa-y':profile.foot[1]+'%',
  '--qa-lift':((profile.lift??0)*100/98)+'%',
} as React.CSSProperties);
const maskStyle=(profile:ActorProfile)=>{
  const maskImage=actorMask(profile);
  return maskImage?{maskImage,WebkitMaskImage:maskImage}:undefined;
};

export function QuarterCreature({template,className='',companion=false}:{template:EnemyTemplate;className?:string;companion?:boolean}){
  const key=creatureArt(template);
  const profile=creatureProfile(key);
  return <span className={'sa-quarter-actor-art '+className} data-quarter-art={key}
    data-quarter-source-alpha={profile.silhouette?'mask':'native'} style={quarterActorStyle(profile)}>
    <img className={'sa-quarter-actor-image'+(companion?' sa-portrait sa-creature-portrait':'')} src={art(key)} alt="" decoding="async" draggable={false} style={maskStyle(profile)}/>
  </span>;
}
/** The SVG trail uses the same artwork, source alpha and anchors as the
 * combat carrier. Project to the ground in world units rather than stretching
 * the opaque bestiary square into a card over the terrain. */
export function quarterSvgPlacement(profile:ActorProfile,carrier=70){
  const size=carrier*profile.width/100;
  return {size,x:-size*profile.foot[0]/100,y:-size*profile.foot[1]/100-(profile.lift??0)*carrier/88};
}
export function QuarterCreatureSvg({template,carrier=70}:{template:EnemyTemplate;carrier?:number}){
  const key=creatureArt(template),profile=creatureProfile(key),{x,y,size}=quarterSvgPlacement(profile,carrier);
  const uid=React.useId(),maskId='trail-mask-'+uid,filterId='trail-soft-'+uid;
  return <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100" overflow="visible" pointerEvents="none"
    data-quarter-svg-art={key} data-quarter-source-alpha={profile.silhouette?'mask':'native'} data-quarter-ground-anchor={profile.foot.join(',')}
    style={{filter:'drop-shadow(0 1.5px 1.4px #08120d99)'}}>
    {profile.silhouette&&<defs>
      <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={-10} y={-10} width={120} height={120}>
        <path d={profile.silhouette} fill="white" stroke="white" strokeWidth={1.1} filter={'url(#'+filterId+')'}/>
      </mask>
    </defs>}
    <image href={art(key)} width={100} height={100} preserveAspectRatio="xMidYMid meet"
      mask={profile.silhouette?'url(#'+maskId+')':undefined}/>
  </svg>;
}
export function companionProfile(s:Adventure,id:string){
  const friend=s.friends[id];
  const creature=friend?.creature===undefined?undefined:FOES[friend.creature];
  const role=friend?.resident.role??'keeper';
  return creature?creatureProfile(creatureArt(creature)):fullBodyFrame(role,s.delve?.direction??0,id)??QUARTER_RESIDENT_PROFILES[role]??fallback;
}
export function QuarterCompanion({s,id}:{s:Adventure;id:string}){
  const friend=s.friends[id];
  const creature=friend?.creature===undefined?undefined:FOES[friend.creature];
  if(creature)return <QuarterCreature template={creature} companion/>;
  const role=friend?.resident.role??'keeper',profile=companionProfile(s,id);
  const full=fullBodyFrame(role,s.delve?.direction??0,id);
  if(full)return <span className="sa-quarter-actor-art sa-quarter-resident-standee" data-quarter-art={'residents/'+role}
    data-quarter-source-alpha="native" data-resident-full-body={role} data-resident-individual={full.individualId} data-resident-direction={full.direction} style={quarterActorStyle(profile)}>
    <span className="sa-portrait sa-resident-portrait sa-quarter-actor-image" aria-hidden="true"
      style={{backgroundImage:'url("'+full.url+'")',backgroundSize:'200% 200%',backgroundPosition:(full.direction%2)*100+'% '+Math.floor(full.direction/2)*100+'%'}}/>
  </span>;
  const index=RESIDENT_ROLE_IDS.indexOf(role);
  return <span className="sa-quarter-actor-art sa-quarter-resident-standee" data-quarter-art={'residents/'+role}
    data-quarter-source-alpha="mask" style={quarterActorStyle(profile)}>
    <span className="sa-portrait sa-resident-portrait sa-quarter-actor-image" aria-hidden="true"
      style={{backgroundImage:'url("'+atlasUrl('residents')+'")',backgroundPosition:atlasPosition(index),...maskStyle(profile)}}/>
  </span>;
}

/** Full-body travel representation, with original face art retained in the
 * dialogue and for roles not yet produced. Both views share the exact role ID. */
export function QuarterResidentSvg({role,direction=0,carrier=86,residentId}:{role:ResidentRole;direction?:number;carrier?:number;residentId?:string}){
 const frame=fullBodyFrame(role,direction,residentId),clip='resident-frame-'+React.useId();
 if(!frame)return null;
 const {x,y,size}=quarterSvgPlacement(frame,carrier);
 const u=frame.direction%2,v=Math.floor(frame.direction/2);
 return <svg x={x} y={y} width={size} height={size} viewBox={`${u} ${v} 1 1`}
   overflow="hidden" pointerEvents="none" data-resident-full-body={role} data-resident-individual={frame.individualId} data-resident-direction={frame.direction}
   data-quarter-ground-anchor={frame.foot.join(',')} style={{filter:'drop-shadow(0 1.5px 1.4px #08120d99)'}}>
   <defs><clipPath id={clip}><rect x={u} y={v} width={1} height={1}/></clipPath></defs>
   <image data-traveler-full-body="" href={frame.url} width={2} height={2} preserveAspectRatio="none" clipPath={'url(#'+clip+')'}/>
 </svg>;
}
