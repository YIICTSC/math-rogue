import {tailoredWaveTen,type IslandWaveTenCut,type IslandWaveTenDecoration} from './islandTailoredLooksWaveTen';
const silhouettes={
 danceFlounce:'M17 9l5-4 3 7 5-7 5 4 8 9 2 14-7 2-4-12 1 8 8 9-7 4-7-2-5 4-13-3 5-12 1-9-5 13-7-2 2-14z',
 waterwatchVest:'M12 12l9-6 4 5 5-5 8 6 6 8 1 13-7 1-3-11v16l-7 3-6-2-7 2V23l-3 11-7-1 1-13z',
 benchOveralls:'M14 10l6-4 5 7 5-7 6 4 7 9 3 12-8 2-4-12v15l-3 7h-5l-2-7-2 7h-5l-2-7V21l-4 12-7-2 2-12z',
 snowWrapCoat:'M11 13l8-9h12l8 9 6 7 2 14-8 2-4-9 3 14-13 4-13-4 3-14-4 9-8-2 2-14z',
 loomDolman:'M18 9l5-4 3 6 5-6 4 4 8 12 4 11-8 3-5-5v9H16v-9l-6 5-8-3 5-11z',
 skatePractice:'M17 9l7-4h6l6 4 7 9 2 16-8 1-3-13-1 9 5 8-8 4-5-3-5 3-8-4 5-8-1-9-3 13-8-1 2-16z',
} as const satisfies Record<IslandWaveTenCut,string>;
const seams={
 danceFlounce:'M18 13l9 9 5-10m-15 17 17-3m-15 7-4 7m10-7-2 8m7-8 5 6',
 waterwatchVest:'M16 14v19m18-19v19m-15-14v10m12-10v10m-16 2h20m-12-2v4h4v-4z',
 benchOveralls:'M19 12l3 9h6l3-9m-10 12h8v7h-8zm4 10v3m-7 2h4m6 0h4',
 snowWrapCoat:'M18 11l7 10 7-10m-7 10 3 15m-12-7h6m8 0h5m-22 9h24',
 loomDolman:'M18 15l-7 10m21-10 7 10m-19-6-3 14m13-14 3 14m-17 3h18',
 skatePractice:'M17 15l15-2m-14 7 12-6m-13 15 16-3m-14 7-3 5m12-5 5 5',
} as const satisfies Record<IslandWaveTenCut,string>;
const detail={
 pinwheel:'M20 18h3v3h4v3h-4v3h-3v-3h-3v-3h3z',
 buoyRail:'M16 21h17m-15-2h4v5h-4zm6 0h4v5h-4zm6 0h4v5h-4z',
 braidedLoom:'M15 22l3-2 3 2 3-2 3 2 3-2m-15 4 3-2 3 2 3-2 3 2 3-2',
 frostHex:'M21 17v10m-4-8 8 6m-8 0 8-6m-5-1 1 1 1-1m-2 8 1-1 1 1',
} as const satisfies Record<IslandWaveTenDecoration,string>;
export function islandTailoredIconWaveTen(id:string){
 const look=tailoredWaveTen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
