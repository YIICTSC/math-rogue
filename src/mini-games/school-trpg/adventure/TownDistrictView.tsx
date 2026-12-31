import React from 'react';
import {BedDouble, BriefcaseBusiness, Coffee, Footprints, MapPin, Users} from 'lucide-react';
import {BIOMES,RESIDENT_ROLES,type Text} from './content';
import {cityPeople,type CityPlace} from './cityVenueModel';
import {actualNextRoutine,daybookWhen} from './townDaybook';
import type {Adventure} from './state';
import {QuarterResidentSvg} from './quarterActors';
import type {Local} from './ui';
import {residentRoutine,residentsAt,townAt,hourAt} from './world';

const special={
  inn:['月灯りの宿','Moonlit Inn','つきあかりの やど'],
  market:['交易所','Trading post','こうえきじょ'],
  'home-shop':['自宅の店','Home shop','じたくの みせ'],
  dining:['食堂','Dining hall','しょくどう'],
  square:['広場','Town square','ひろば'],
  homes:['住居・休息','Homes and rest','すまい・きゅうそく'],
  party:['同行中','Traveling with you','どうこうちゅう'],
} satisfies Record<string,Text>;
type PlaceKey=CityPlace;
export function townDistricts(s:Adventure){
 const sites=BIOMES[townAt(s.location).biome].sites;
 const groups=[...sites.map((title,i)=>({id:'site-'+i as PlaceKey,title:title as Text})),
  ...Object.entries(special).map(([id,title])=>({id:id as PlaceKey,title}))].map(g=>({...g,people:[] as {resident:ReturnType<typeof residentsAt>[number];routine:ReturnType<typeof residentRoutine>;available:boolean;follower:boolean;next:number}[]}));
 for(const {resident,place} of cityPeople(s)){
  const routine=residentRoutine(resident,s.time),follower=s.followers.includes(resident.id);
  const group=groups.find(g=>g.id===place)!;
  group.people.push({resident,routine,available:follower||routine.present,follower,next:actualNextRoutine(resident,s.time)});
 }
 return groups;
}
const icons={inn:BedDouble,market:BriefcaseBusiness,'home-shop':BriefcaseBusiness,dining:Coffee,square:Users,homes:BedDouble,party:Footprints};
export function TownDistrictView({s,t,visit}:{s:Adventure;t:Local;visit:(id:string)=>void}){
 const towns=townDistricts(s);
 const available=towns.flatMap(g=>g.people).filter(p=>p.available).length;
 return <section data-town-districts className="sa-district-view">
  <header><h2>{t(['町を訪ねる','Visit the town','まちを たずねる'])}</h2><b className="sa-gold" data-district-available>{available}/6 · {String(hourAt(s.time)).padStart(2,'0')}:00</b></header>
  <p className="sa-hint">{t(['町の各地区にいる住民を探そう。住民を選ぶとその住民との交流画面へ。時間が進むと、仕事場・食堂・広場・自宅へ移ります。','Find residents in their current districts. Select a resident to open that resident’s interactions. As the clock advances they move between work, dining, the square, and home.','まちの ひとを さがそう。ひとを えらぶと こうりゅうへ。じかんが すすむと しごとば・しょくどう・ひろば・いえへ いどうします。'])}</p>
  <div className="sa-district-grid">
   {towns.map(group=>{
    const Icon=group.id.startsWith('site-')?BriefcaseBusiness:icons[group.id as keyof typeof icons]??MapPin;
    return <article data-town-district={group.id} key={group.id} className="sa-district-place" data-occupied={group.people.length>0} data-crowded={group.people.length>=4}>
     <header><Icon size={17}/><b>{t(group.title)}</b><small>{group.people.length}</small></header>
     {group.people.length===0?<small className="sa-district-empty">{t(['今はいません','No one here now','いまは いません'])}</small>:<div className="sa-district-residents">
      {group.people.map(p=><button data-district-resident={p.resident.role} data-available={p.available} type="button" key={p.resident.id}
        className="sa-district-resident" disabled={!p.available||!!s.delve} onClick={()=>visit(p.resident.id)}>
        <svg viewBox="-44 -72 88 84" width={48} height={48} aria-hidden="true" style={{flex:'none'}}><ellipse rx={17} ry={6} fill="#0a272388"/><QuarterResidentSvg role={p.resident.role} residentId={p.resident.id} carrier={68}/></svg><span><b>{t(p.resident.name)}</b><small>{p.follower?t(special.party):t(RESIDENT_ROLES[p.resident.role].job)}</small>
        {!p.follower&&<small>{t(daybookWhen(s.time,p.next))} {t(['日課切替','Routine changes','にっか きりかえ'])}</small>}</span>
      </button>)}
     </div>}
    </article>;
   })}
  </div>
 </section>;
}
