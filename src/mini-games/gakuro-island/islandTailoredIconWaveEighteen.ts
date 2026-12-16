import {tailoredWaveEighteen,type IslandWaveEighteenCut,type IslandWaveEighteenDecoration} from './islandTailoredLooksWaveEighteen';
const silhouettes={
 relayClubTabard:'M15 9l6-4 4 7 4-7 6 4 8 9 3 14-8 2-5-11 1 13 3 6-7 2-5-3-5 3-7-2 3-6 1-13-5 11-8-2 3-14z',
 courtRallyTop:'M12 13l8-8h10l8 8 7 7 2 14-9 1-4-11 1 15-10 3-10-3 1-15-4 11-9-1 2-14z',
 tidelineScoutVest:'M15 11l7-6 3 6 4-6 6 6 8 8 2 14-7 2-4-12 1 15-10 4-10-4 1-15-4 12-7-2 2-14z',
 beachPicnicShirt:'M13 11l8-5 4 7 4-7 8 5 8 8 2 12-9 3-4-11 1 15-10 4-10-4 1-15-4 11-9-3 2-12z',
 snowShovelParka:'M11 13l8-9h12l8 9 6 6 3 16-10 2-5-11 3 12-11 6-11-6 3-12-5 11-10-2 3-16z',
} as const satisfies Record<IslandWaveEighteenCut,string>;
const seams={
 relayClubTabard:'M17 14l17 17m-10-8 3-3m-10 12h5m6 0h5m-13 6 5-2 5 2',
 courtRallyTop:'M17 16h16m-12 2v16m8-16v16m-11-9h14m-11 5h8',
 tidelineScoutVest:'M18 14l3 15m11-15-3 15m-10-7h12m-10 8h8v6h-8z',
 beachPicnicShirt:'M18 12l8 10 6-10m-6 10 4 14m-14-10 7 4m7-4 5 3',
 snowShovelParka:'M17 11l8 8 8-8m-14 10h12m-13 6h14m-14 5h14m-12 4h10',
} as const satisfies Record<IslandWaveEighteenCut,string>;
const detail={
 splitBuckle:'M16 19h6v6h-6zm9 0h6v6h-6zm-3 3h3',
 beachTag:'M17 18h5v6l-3 2-2-2zm7 1h5v7h-5zm-6 1h2m5 1h2',
 practiceStrap:'M17 18h3v7h-3zm5 0h3v7h-3zm5 0h3v7h-3zm-9 5h10',
 snowPocketPin:'M21 17v10m-4-8 8 6m-8 0 8-6m3 6h3',
} as const satisfies Record<IslandWaveEighteenDecoration,string>;
export function islandTailoredIconWaveEighteen(id:string){
 const look=tailoredWaveEighteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
