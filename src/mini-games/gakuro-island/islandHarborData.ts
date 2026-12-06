import {getConditions,type IslandState,type Season} from './engine';
export const HARBOR_NAME=['潮風の船着き場','Sea Breeze Pier','しおかぜの ふなつきば'] as const;
export const HARBOR_DESK_HOURS=[7,20] as const;
export type Buoy='circle'|'triangle'|'star';
export const BUOYS={
 circle:{symbol:'●',labels:['丸','Circle','まる'],color:'#ffd076'},
 triangle:{symbol:'▲',labels:['三角','Triangle','さんかく'],color:'#73dbd0'},
 star:{symbol:'★',labels:['星','Star','ほし'],color:'#e992a7'},
} as const;
export const BUOY_IDS=Object.keys(BUOYS) as Buoy[];
export const HARBOR_CHARTS={
 spring:{title:['春の凪','Spring calm','はるの なぎ'],course:['circle','triangle','star']},
 summer:{title:['夏の潮','Summer tide','なつの しお'],course:['star','circle','triangle']},
 autumn:{title:['秋の風','Autumn wind','あきの かぜ'],course:['triangle','star','circle']},
 winter:{title:['冬の波','Winter waves','ふゆの なみ'],course:['circle','star','triangle']},
} as const satisfies Record<Season,{title:readonly[string,string,string];course:readonly[Buoy,Buoy,Buoy]}>;
export function harborRound(s:IslandState){
 const {day,hour,season}=getConditions(s);
 return {day,season,deskOpen:hour>=HARBOR_DESK_HOURS[0]&&hour<HARBOR_DESK_HOURS[1],
   key:JSON.stringify([s.mode,s.seed,s.createdAt,day,season]),chart:HARBOR_CHARTS[season]};
}
export function checkBuoyCourse(season:Season,selected:readonly Buoy[]){
 const {course}=HARBOR_CHARTS[season];
 if(selected.length!==course.length||new Set(selected).size!==course.length||selected.some(x=>!BUOY_IDS.includes(x)))return 'incomplete';
 return course.every((id,i)=>selected[i]===id)?'charted':'try-again';
}
