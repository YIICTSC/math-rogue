import {tailoredWaveSeven,type IslandWaveSevenCut,type IslandWaveSevenDecoration} from './islandTailoredLooksWaveSeven';
const silhouettes={
 kimonoJacket:'M17 8h16l10 8 4 16-10 5-4-7v12H17V30l-4 7-10-5 4-16z',
 deckSlicker:'M13 13l8-8h8l8 8 6 7 2 12-8 2-3-8 3 16-24 2 3-18-3 8-8-2 2-12z',
 choirSurcoat:'M16 10l7-4 2 7 2-7 7 4 8 6v13l-9 1 1-8 5 21H11l5-21 1 8-9-1V16z',
 apronCoat:'M13 10l6-3h12l6 3 7 10 1 9-8 2-3-8 3 17-7 3-10-2-7 2 3-20-3 8-8-2 1-9z',
 visorParkCoat:'M15 12l7-6h10l7 7 5 7 2 15-8 2-4-12 2 16-8 1-3-5-4 5h-8l3-17-4 12-8-2 2-15z',
 scoutCapelet:'M17 8l5-3h6l5 3 7 7 7 11-5 5-6-1-2-3 1 15H15l1-15-2 3-6 1-5-5 7-11z',
 shortFieldCoat:'M15 11l5-5h10l5 5 7 3 4 16-5 5-6-3v7H15v-7l-6 3-5-5 4-16z',
 pleatedFestivalCoat:'M15 11l6-5 4 5 4-5 6 5 6 6 4 15-8 3-4-9 1 5 8 11-5 3-6-2-6 3-6-3-6 2-5-3 8-11 1-5-4 9-8-3 4-15z',
} as const satisfies Record<IslandWaveSevenCut,string>;
const seams={
 kimonoJacket:'M19 10l6 15 6-15M17 32h16m-13 4h10',
 deckSlicker:'M15 16h20m-8 0-2 20m-8-7 5-2m6 2 5-2',
 choirSurcoat:'M15 13l5 7 5-4 5 4 5-7m-10 5v18m-8 1-3 4m19-4 3 4',
 apronCoat:'M18 12l5 8h7l3-8m-10 8-3 16h11m-8-9h6v5h-7',
 visorParkCoat:'M17 12l8 5 9-5m-9 5 1 17m-10-5 5-2m8 2 5-2',
 scoutCapelet:'M11 22l11 4 3-7 3 7 11-4m-21 12h14',
 shortFieldCoat:'M16 15h18m-15 9h4m4 0h4m-12 8h12m-7-17v17',
 pleatedFestivalCoat:'M18 16l7 7 7-7m-16 14h18m-14 3-4 9m9-8v9m5-10 4 9',
} as const satisfies Record<IslandWaveSevenCut,string>;
const detail={
 toggleRing:'M18 19l3-2 3 1 1 3-2 3-4 0-2-3zm7 2h5',
 sailRib:'M25 16v12m-6-10 6 4 6-4m-5 7-5-3m5 3 4-3',
 constellation:'M16 20l5 4 7-5 6 4m-19-5v4m-2-2h4m10-3v4m-2-2h4',
} as const satisfies Record<IslandWaveSevenDecoration,string>;
export function islandTailoredIconWaveSeven(id:string){
 const look=tailoredWaveSeven(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
