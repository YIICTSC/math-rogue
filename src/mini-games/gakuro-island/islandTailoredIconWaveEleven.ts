import {tailoredWaveEleven,type IslandWaveElevenCut,type IslandWaveElevenDecoration} from './islandTailoredLooksWaveEleven';
const silhouettes={
 marqueeHarlequin:'M16 10l5-5 5 6 4-6 5 5 8 7 3 15-8 2-4-10v10l8 6-9 4-8-5-8 5-9-4 8-6V24l-4 10-8-2 3-15z',
 lanternMummer:'M15 11l6-6h8l6 6 8 4 4 15-9 4-4-11 1 15-5 4-6-3-5 3-5-4 1-15-4 11-9-4 4-15z',
 cityPeaCape:'M16 9l6-5h7l6 5 8 6 5 15-9 2-4-7 3 16-13 3-13-3 3-16-4 7-9-2 5-15z',
 marketTrench:'M15 11l7-6 4 6 5-6 5 6 7 7 2 15-7 1-4-12 1 15 4 6-13 3-14-3 4-6V22l-4 12-7-1 2-15z',
 springKagura:'M11 12l9-5 6 6 5-6 9 5 5 18-10 5-4-10-1 10 7 8-12 2-12-2 7-8-1-10-4 10-10-5z',
 petalProcession:'M15 11l6-5 4 7 4-7 6 5 8 9 2 13-8 1-4-10-1 7 8 9-6 4-6-2-3 3-3-3-6 2-6-4 8-9-1-7-4 10-8-1 2-13z',
 packetSteward:'M15 12l7-6h8l6 6 6 7 3 15-8 1-4-11v16H17V24l-4 11-8-1 3-15z',
 sailCableJersey:'M14 12l7-6h8l7 6 7 6 3 15-8 2-4-10 1 15H15l1-15-4 10-8-2 3-15z',
} as const satisfies Record<IslandWaveElevenCut,string>;
const seams={
 marqueeHarlequin:'M19 12l7 9 5-9m-12 18 6 5 6-5m-11 7-3 4m13-4 3 4',
 lanternMummer:'M18 12l7 5 7-5m-18 6 6 11m16-11-6 11m-8 4h6m-9 5h12',
 cityPeaCape:'M19 11l7 7 6-7m-17 5 5 12m15-12-5 12m-13 3h16m-10 4h4',
 marketTrench:'M19 12l6 8 7-8m-7 8 2 14m-11-3h19m-13 4-1 8m8-8 1 8',
 springKagura:'M17 13l8 12 8-12m-14 17h12m-11 4h10m-4 0v7',
 petalProcession:'M18 15l8 8 7-9m-14 15h12m-11 4-4 7m9-7v8m5-8 4 7',
 packetSteward:'M16 16h18m-5-2-7 13m-5 4h6m5 0h6m-9-11v17',
 sailCableJersey:'M18 12l7 6 7-6m-13 8 3 4-3 4 3 4m6-12 3 4-3 4 3 4m-15 4h18',
} as const satisfies Record<IslandWaveElevenCut,string>;
const detail={
 stageBanner:'M18 18v10m0-9h9l-2 3 2 3h-9',
 ceramicButtons:'M16 19h4v4h-4zm6 2h4v4h-4zm6 2h4v4h-4z',
 signalPennants:'M16 19l15 4m-14-3 5 1-3 4zm7 2 5 1-3 4z',
 wovenPetals:'M19 21l3-4 3 4 4 1-2 4h-7l-3-4zm3-1v4',
} as const satisfies Record<IslandWaveElevenDecoration,string>;
export function islandTailoredIconWaveEleven(id:string){
 const look=tailoredWaveEleven(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
