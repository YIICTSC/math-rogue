import {tailoredWaveNine,type IslandWaveNineCut,type IslandWaveNineDecoration} from './islandTailoredLooksWaveNine';
const silhouettes={
 workSamue:'M14 10l8-4 4 7 6-7 6 4 8 8 2 13-10 2-4-9 1 15-7 3-5-5-7 3-2-16-4 9-8-2 2-13z',
 warmupTrack:'M17 8l5-3h6l5 3 8 7 5 15-8 3-5-12 2 17H15l2-17-5 12-8-3 5-15z',
 reefHoodie:'M13 12l8-8h8l9 8 6 7 3 14-8 3-6-12 2 15-10 3-10-3 2-15-6 12-8-3 3-14z',
 dinnerTailcoat:'M16 10l7-5 4 7 5-7 5 5 5 9 3 15-7 1-4-12v9l5 11-7 2-8-10-7 10-7-2 6-11v-9l-4 12-7-1 3-15z',
 resortWrap:'M16 9l7-4 5 7 4-6 6 3 8 10 1 10-7 2-5-7 1 10 4 6-13 4-15-3 5-8-1-10-4 8-8-2 3-10z',
 sprintVest:'M15 9l6-4 4 6 4-6 6 4 7 9 2 9-10 1v11H16V28l-10-1 2-9z',
} as const satisfies Record<IslandWaveNineCut,string>;
const seams={
 workSamue:'M18 11l9 13 6-10m-7 9-6 12m-4-5h18m-10 3 4 4',
 warmupTrack:'M15 16h20m-10-4v24m-8-12 5 5m11-5-5 5',
 reefHoodie:'M18 11l7 6 7-6m-11 7v4m8-4v4m-12 7 3-4h10l3 4v4H17z',
 dinnerTailcoat:'M19 12l6 12 7-12m-8 2h3m-2 10v6m-6 2-3 8m14-8 4 8',
 resortWrap:'M17 12l15 17m-2-12-10 12m-3 3 13 4m0-8 4 4',
 sprintVest:'M16 14l5 5h8l5-5m-14 7h10m-12 10h14',
} as const satisfies Record<IslandWaveNineCut,string>;
const detail={
 knotTab:'M16 21l4-3 4 6 4-6 4 3-3 3-5-4-5 5z',
 speedChevron:'M16 20l5 3 5-3m-7-3 5 3 5-3',
 shellFan:'M19 25l-4-4 2-4 3-1 4 1 3 4-4 4zm1-7v5m3-4-1 4',
 enamelPins:'M16 18h4v3h-4zm6 4h3v3h-3zm5-4h3v3h-3z',
} as const satisfies Record<IslandWaveNineDecoration,string>;
export function islandTailoredIconWaveNine(id:string){
 const look=tailoredWaveNine(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
