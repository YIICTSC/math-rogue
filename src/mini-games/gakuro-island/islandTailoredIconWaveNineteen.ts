import {tailoredWaveNineteen,type IslandWaveNineteenCut,type IslandWaveNineteenDecoration} from './islandTailoredLooksWaveNineteen';
const silhouettes={
 barreWrapJacket:'M13 12l8-6 4 6 5-6 8 6 6 7 3 13-7 3-5-9-1 10-3 6-7-4-8 3-2-6 1-10-5 11-7-3 3-13z',
 rehearsalSplitTunic:'M15 10l6-5 4 4 4-4 7 5 7 9 3 10-7 2-5-9-1 9 3 9-7 4-4-6-4 6-8-4 3-9-1-9-5 9-7-2 3-10z',
 storytellerSideCoat:'M14 12l6-6 5 5 4-5 9 6 7 8 2 15-8 2-5-10v10l6 8-11-2-6-5-10 2 3-9-1-7-5 10-7-3 3-14z',
 ribbonBearerMantlet:'M13 10l8-5 4 4 4-4 8 5 8 8 2 14-7 3-5-9-1 10 4 5-11-1-5 3-8-4 2-6-1-8-5 11-7-3 2-15z',
 receptionPleatJacket:'M14 11l7-6 4 7 4-7 7 6 8 8 3 13-8 3-5-10v13l5 5-10 1-4-4-4 4-11-1 5-5V25l-5 10-7-3 3-13z',
} as const satisfies Record<IslandWaveNineteenCut,string>;
const seams={
 barreWrapJacket:'M16 15l15 15-14 5m18-19-11 8m5 7 6 3m-8 1 5 5',
 rehearsalSplitTunic:'M14 17l11 4 10-4m-19 9 18 3m-17 6 5 6m7 0 5-5',
 storytellerSideCoat:'M15 13l9 11 12-8m-20 8 12 6 7 3m-16-3 2 5m11 1 4 6',
 ribbonBearerMantlet:'M10 17l8 4 7-2 6 2 9-4m-21 8 7 4 7-4m-7 4 5 9m-6-6-5 7',
 receptionPleatJacket:'M17 14l8 13 9-14m-9 14v10m-7-3-3 7m7-7-1 7m8-7 1 7m3-7 3 7',
} as const satisfies Record<IslandWaveNineteenCut,string>;
const detail={
 mirrorPearl:'M12 21l3-4 4 1 2 4-4 4-4-1zm2 1 3-2 1 1-2 2z',
 foldRosette:'M13 18l4-3 2 3 4 1-2 4 1 3-4 1-3-2-4-1 2-3m4-2 2 2-2 2-2-2z',
 cadenceFan:'M12 26l-2-6 3-2 3-1 4 1 2 3-7 6zm3 1-2-8m2 8 4-8',
 ceremonyCord:'M12 18l4 4 4-4m-4 4v4m-3 4 3-4 3 4m-3-4v5',
} as const satisfies Record<IslandWaveNineteenDecoration,string>;
export function islandTailoredIconWaveNineteen(id:string){
 const look=tailoredWaveNineteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
