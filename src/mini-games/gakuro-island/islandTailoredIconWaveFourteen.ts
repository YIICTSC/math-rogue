import {tailoredWaveFourteen,type IslandWaveFourteenCut,type IslandWaveFourteenDecoration} from './islandTailoredLooksWaveFourteen';
const silhouettes={
 matineeTailcoat:'M15 12l7-7 3 5 4-5 6 7 8 8 3 15-7 2-5-12-1 8 5 12-8-1-5-7-5 7-8 1 5-12-1-8-5 12-7-2 3-15z',
 chamberPleats:'M15 13l6-7 4 5 4-5 6 7 8 7 2 11-8 3-4-10v8l6 12H11l6-12v-8l-4 10-8-3 2-11z',
 cottonKosode:'M14 11l7-5 4 5 4-5 7 5 10 8v14l-10 1-2-10-1 8 4 11H13l3-11v-8l-2 10-10-1V19z',
 libraryHaori:'M13 12l8-6 4 5 4-5 8 6 10 8-2 15-11-2V23l2 15H14l2-15v10L5 35 3 20z',
 innSamue:'M14 11l7-5 4 6 4-6 7 5 8 9 2 12-9 2-4-11 1 10-2 9h-6l-1-7-2 7h-6l-2-9 1-10-4 11-9-2 2-12z',
 riversideYukata:'M13 12l8-6 4 6 4-6 8 6 10 8-1 15-10 1-2-12 1 9 3 12H12l3-12 1-9-2 12-10-1-1-15z',
 readingJumper:'M15 13l7-7 3 4 4-4 6 7 7 7 3 12-7 2-4-10v4l6 15-28 1 5-16v-4l-5 10-7-2 4-12z',
 poetryTabard:'M16 13l7-7 2 4 4-4 6 7 7 7 3 13-7 2-4-11v13l-5 4-9 2-5-4 2-15-5 11-7-2 3-13z',
} as const satisfies Record<IslandWaveFourteenCut,string>;
const seams={
 matineeTailcoat:'M20 10l5 15 7-16m-7 16v9m-5 4 5-7 6 8',
 chamberPleats:'M16 16h18m-16 9h14m-9 2-3 14m5-14v14m3-14 4 14',
 cottonKosode:'M18 12l13 14m3-14-12 15m-7 2h20m-6 1 3 10',
 libraryHaori:'M19 11v23m13-23v23m-13-12h13m-15 13h6m6 0h6',
 innSamue:'M18 11l11 12m4-11L20 28m-4 3h16m-14-9h5',
 riversideYukata:'M17 12l11 12m6-12-11 12m-7 3h18m-18 3h18m-4 0 4 13',
 readingJumper:'M18 13v12h13V13m-12 9h11m-11 7h11m-4 0 1 10',
 poetryTabard:'M18 11l8 6 5-6m-13 9h7v6h-7zm3 11 10-5m-10 8 12-5',
} as const satisfies Record<IslandWaveFourteenCut,string>;
const detail={
 foldedKnot:'M21 19l-7-4 1 8 6-3 8 3-1-8-7 4m0 1 4 6',
 bookCorner:'M15 16h10v9H15zm4 2h4v5m-7 0h4',
 noteCluster:'M16 25v-6l11-2v7m-15 2h4m7-1h4m-5-1v-5',
 roomKeyBraid:'M13 15l5 6 5-4 3 6-3 4 4 4 2-2m-6-6h5',
} as const satisfies Record<IslandWaveFourteenDecoration,string>;
export function islandTailoredIconWaveFourteen(id:string){
 const look=tailoredWaveFourteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
