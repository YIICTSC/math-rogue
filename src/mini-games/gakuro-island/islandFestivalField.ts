import {canStepIslandSurface,type IslandResident,type IslandState} from './engine';
import {islandFieldStationWorld,islandFieldStations} from './islandFieldStations';
import {FESTIVALS,festivalDate,festivalIsLive,type W} from './islandFestivalEvents';
export const FESTIVAL_VENUES:Readonly<Record<string,{id:string;name:W}>>={
 'winter-stars':{id:'facility-sky',name:['月あかり天文台','Moonlight Observatory','つきあかり てんもんだい']},
 'spring-flowers':{id:'facility-greenhouse',name:['島の温室','Island greenhouse','しまの おんしつ']},
 culture:{id:'facility-wind-hall',name:['風の音楽ホール','Wind music hall','かぜの おんがく ホール']},
 ensemble:{id:'facility-wind-hall',name:['風の音楽ホール','Wind music hall','かぜの おんがく ホール']},
 fishing:{id:'dock',name:['船着き場と水辺','Pier and waterside','ふなつきばと みずべ']},
 'sea-opening':{id:'dock',name:['船着き場と水辺','Pier and waterside','ふなつきばと みずべ']},
 watermelon:{id:'dock',name:['港の夏便り会場','Summer harbor venue','みなとの なつだより かいじょう']},
 fireworks:{id:'dock',name:['港の夏便り会場','Summer harbor venue','みなとの なつだより かいじょう']},
 cooking:{id:'facility-lunch',name:['島の給食室','Island lunch room','しまの きゅうしょくしつ']},
 outfit:{id:'facility-tailor',name:['潮風の仕立て屋','Sea Breeze Tailor','しおかぜの したてや']},
 'sports-day':{id:'facility-gym',name:['島の体育館','Island gym','しまの たいいくかん']},
};
export function festivalVisitor(s:IslandState,lang:0|1|2):{event:string;actor:IslandResident}|undefined{
 if(s.bambooExpedition.active)return;
 const d=festivalDate(s),event=FESTIVALS.find(e=>e.visitor&&festivalIsLive(e,d));
 if(!event?.visitor)return;
 const board=islandFieldStations(islandFieldStationWorld(s)).find(p=>p.id==='board');
 if(!board)return;
 const options=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,z])=>({x:board.x+x,z:board.z+z})).filter(p=>canStepIslandSurface(s,board,p));
 if(!options.length)return;
 return {event:event.id,actor:{...options[Math.floor((d.hour-9)/3)%options.length],id:'festival-'+event.id,name:event.visitor[lang],kind:event.id==='traveling-merchant'?'bear':'bird',schedule:event.name[lang],dialogue:event.name[lang]}};
}
export function nearbyFestivalVisitor(s:IslandState,lang:0|1|2){
 const visit=festivalVisitor(s,lang);
 return visit&&Math.abs(s.position.x-visit.actor.x)+Math.abs(s.position.z-visit.actor.z)<=1?visit:undefined;
}
