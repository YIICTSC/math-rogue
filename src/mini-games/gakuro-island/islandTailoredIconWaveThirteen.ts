import {tailoredWaveThirteen,type IslandWaveThirteenCut,type IslandWaveThirteenDecoration} from './islandTailoredLooksWaveThirteen';
const silhouettes={
 seedSatchelSmock:'M15 12l7-6h6l7 6 7 7 3 14-8 2-4-11 1 13 4 4-13 4-13-4 4-4 1-13-4 11-8-2 3-14z',
 drizzleDolman:'M16 11l5-7h8l5 7 10 10 4 10-8 4-7-6 2 10-10 3-10-3 2-10-7 6-8-4 4-10z',
 gardenTwineApron:'M14 10l7-5 4 7 4-7 7 5 7 9 3 14-8 2-4-10 1 12-3 7h-7l-1-6-2 6h-7l-3-7 1-12-4 10-8-2 3-14z',
 libraryKnitVest:'M17 9l5-4 3 8 3-8 5 4 8 9 4 15-8 1-4-11v17H17V23l-4 11-8-1 4-15z',
 fogRainHood:'M14 11l6-7h10l6 7 7 8 4 15-8 1-5-11 2 14-6 4-5-3-7 3-4-4 2-14-5 11-8-1 4-15z',
 bookshopOvershirt:'M15 11l7-5 3 6 4-6 6 5 9 9 2 14-8 1-4-12v16l-10 2-8-2V23l-4 12-8-1 2-14z',
 pearOrchardJumper:'M16 10l5-5 4 7 4-7 5 5 8 9 2 13-8 3-4-11 1 8 6 9-14 4-14-4 6-9 1-8-4 11-8-3 2-13z',
 eveningTerraceSet:'M13 11l8-6 4 8 5-8 7 6 7 8 2 14-8 2-4-11 1 14-7 5-5-3-7 2-1-18-4 11-8-2 2-14z',
} as const satisfies Record<IslandWaveThirteenCut,string>;
const seams={
 seedSatchelSmock:'M19 13l6 5 5-5m-10 7 9 12m-6-4h9v8h-9z',
 drizzleDolman:'M17 14l8 6 8-6m-7 6 4 16m-16-11 6 3m12 0 6-3',
 gardenTwineApron:'M18 15l7 6 7-6m-14 9h14m-11 3v6m8-6v6m-10 3h12',
 libraryKnitVest:'M17 13l8 12 8-12m-11 9 3 5 3-5m-11 9h16m-13 4h10',
 fogRainHood:'M18 12l7 6 7-6m-7 6-4 12m-4 1h5m7 0h5',
 bookshopOvershirt:'M18 12l7 8 7-8m-7 8v17m-8-11h6v5h-6zm11 0h5v5h-5z',
 pearOrchardJumper:'M18 14l3 10h8l3-10m-11 10-4 11m12-11 4 11m-15-7h14',
 eveningTerraceSet:'M16 15l10 13 7-11m-14 13h11m-9 2-4 7m10-5 3 5',
} as const satisfies Record<IslandWaveThirteenCut,string>;
const detail={
 wateringLoop:'M18 19l3-2 4 1 2 3-2 4-4 1-3-2zm9 1h5',
 rainFastener:'M17 18h4v6h-4zm6 2h4v6h-4zm6-2h4v6h-4z',
 linenPatch:'M16 18h15v8H16zm2 2h11m-11 4h11m-8-3v3m5-3v3',
 glassLeaf:'M17 18l10 9m-8-7-1-3m4 5h4m-3 0v-4m2 6h5',
} as const satisfies Record<IslandWaveThirteenDecoration,string>;
export function islandTailoredIconWaveThirteen(id:string){
 const look=tailoredWaveThirteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
