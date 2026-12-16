import {tailoredWaveFour,type IslandTailoredCut,type IslandTailoredFeature} from './islandTailoredLooksWaveFour';

/** Readable at 32 px. Neck, sleeve ends, hem/skirt and silhouette are drawn separately from cloth accents. */
const bodies={
 blouson:'M19 8h12l4 4 5 3 3 13-7 3-2-9v12l-2 5H18l-2-5V22l-2 9-7-3 3-13 5-3z',
 vest:'M17 10l5-2 3 7 3-7 5 2 2 7 2 21-8 4-4-3-4 3-8-4 2-21z',
 wrap:'M16 9l5-2 5 5 5-5 4 3 7 9-4 12-5-3-1 11-13 4-3-4V26l-4 4-4-10z',
 duster:'M17 8l5-2 3 5 3-5 5 2 7 7 3 17-6 1-2-12-1 23-7 1-2-7-2 7-7-1-1-23-2 12-6-1 3-17z',
 tunic:'M18 8l5 1 2 2 2-2 5-1 7 6 3 10-5 3-3-7-1 16-16 6-1-22-3 7-5-3 3-10z',
 pinafore:'M17 8h5v6h6V8h5l2 8-1 8 6 19-7 2h-5l-3-2-3 2h-5l-7-2 6-19-1-8z',
 cloak:'M19 7h12l5 5 5 11 4 17-10 3-10-2-10 2-10-3 4-17 5-11z',
 jersey:'M17 9l5 1 3 2 3-2 5-1 8 8-4 9-4-2 1 14H16l1-14-4 2-4-9z',
 utility:'M17 8h6l2 3 2-3h6l7 6 3 13-5 2-4-9 1 14-1 9h-6l-3-7-3 7h-6l-1-9 1-14-4 9-5-2 3-13z',
 field:'M16 8h18l7 7 3 14-6 2-3-11v16l2 4H13l2-4V20l-3 11-6-2 3-14z',
} as const satisfies Record<IslandTailoredCut,string>;
const structuralSeams={
 blouson:'M17 34h16m-19-3-4-2m26 2 4-2',
 vest:'M16 19l3-5m15 5-3-5M25 36v3',
 wrap:'M16 37l16-3m-20-8-3-1m31 1-3 1',
 duster:'M25 19v15m-7 5-1 3m16-3 1 3',
 tunic:'M18 36l13-4m-14 6 11-3',
 pinafore:'M17 24h16m-10 5-3 13m7-13 3 13',
 cloak:'M14 33l-3 6m25-6 3 6M25 29v10',
 jersey:'M19 16l-3 14m15-14 3 14m-17 5h16',
 utility:'M16 33h18m-15 5h3m6 0h3',
 field:'M17 15h16m-17 22h18m-21-7-4-1m28 1 4-1',
} as const satisfies Record<IslandTailoredCut,string>;
const details={
 lapels:'M19 12l6 10 6-10m-6 13v1m0 4v1',
 panels:'M17 23h6v7h-6zm10 0h6v7h-6z',
 apron:'M20 15h10v7l3 2v9H17v-9l3-2zm6 10h4v4h-4z',
 straps:'M19 13l2 15m10-15-2 15m-8-5h8m-6 2h4',
 storm:'M17 13l5 3h6l5-3m-5 4v17m-7-1h4',
 cross:'M20 13l9 13m1-13-9 13m-3 3h14m-8 1 2 2-2 2-2-2z',
 ribs:'M18 20v11m3-13v13m4-13v13m4-13v13m3-11v11',
 sash:'M31 16 18 28m14-10-13 12m4-5 4 4m-6-2 2 5',
 cargo:'M17 24h7v9h-7zm0 3h7m3-9h6v7h-6zm0 3h6',
 bib:'M20 16h10v13H20zm2 4h6m-6 3h6m-7 4h8',
} as const satisfies Record<IslandTailoredFeature,string>;

export function islandTailoredIconWaveFour(id:string){
 const look=tailoredWaveFour(id);
 return look?{cut:look.cut,feature:look.feature,body:bodies[look.cut],seam:structuralSeams[look.cut],detail:details[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
