import {tailoredWaveFive,type IslandWaveFiveClosure,type IslandWaveFiveCut} from './islandTailoredLooksWaveFive';

const silhouettes={
 bolero:'M16 9l6-3 3 4 3-4 6 3 8 7 1 10-6 2-2-8-1 9-9 4-9-4-1-9-2 8-6-2 1-10z',
 tabard:'M16 8h6l3 5 3-5h6l1 8 4 6-4 4 1 17-8 1-3-3-3 3-8-1 1-17-4-4 4-6z',
 trench:'M17 7l5-2 3 6 3-6 5 2 7 5 4 16-7 2-2-11-2 13 4 11-10 2-2-5-2 5-10-2 4-11-2-13-2 11-7-2 4-16z',
 kimono:'M14 10l7-4 4 7 4-7 7 4 7 8-4 14-10-3v8H21v-8l-10 3-4-14z',
 bomber:'M13 11l7-4h10l7 4 7 7 1 13-6 3-4-8-1 12H16l-1-12-4 8-6-3 1-13z',
 gilet:'M17 12l2-6h12l2 6 2 7 1 11-3 8H17l-3-8 1-11z',
 doublet:'M16 8l7-3 2 4 2-4 7 3 9 7-1 9-6 6-2-8-1 9 4 7-7 4-5-3-5 3-7-4 4-7-1-9-2 8-6-6-1-9z',
 splitApron:'M16 8l6-2 3 4 3-4 6 2 7 6 2 12-6 3-3-9-1 10 4 10-9 4-3-4-3 4-9-4 4-10-1-10-3 9-6-3 2-12z',
} as const satisfies Record<IslandWaveFiveCut,string>;
const seams={
 bolero:'M14 24l4 4m18-4-4 4m-12-3 5 3 5-3',
 tabard:'M18 17h14m-13 2v19m12-19v19m-11 2h10',
 trench:'M17 15l8 9 8-9m-12 16h8m-4 1v6',
 kimono:'M20 13l9 11m1-11-9 11m-3 5h14',
 bomber:'M19 13h12m-6 1v14m-9 6h18m-18 2h18',
 gilet:'M20 10h10m-1 3-5 20m-8-6 4 2m14-2-4 2',
 doublet:'M11 18l5-3m23 3-5-3m-17 14h16m-13 9 2-5m8 5-2-5',
 splitApron:'M20 13l2 6m8-6-2 6m-10 1h14m-7 10v8m-5-2-2 4m12-4 2 4',
} as const satisfies Record<IslandWaveFiveCut,string>;
const details={
 lanternHook:'M19 17h4v3h-4zm-1 4h6v7h-6zm2 2h2m-2 3h2',
 tileMosaic:'M19 19l2-2 2 2-2 2zm4 4 2-2 2 2-2 2zm4 4 2-2 2 2-2 2z',
 toggleKnots:'M19 18h11m-11 4h11m-11 4h11m-10-9v2m7 2v2m-7 2v2',
 badgeChain:'M19 17l2 2 4 1 4-1 2-2m-6 4v2m-2 2 2-2 2 2-2 2z',
} as const satisfies Record<IslandWaveFiveClosure,string>;
export function islandTailoredIconWaveFive(id:string){
 const look=tailoredWaveFive(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:details[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
