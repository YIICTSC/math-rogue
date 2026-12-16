import {tailoredWaveSix,type IslandWaveSixCut,type IslandWaveSixDecoration} from './islandTailoredLooksWaveSix';
const silhouettes={
 frock:'M17 9l4-3 4 6 4-6 4 3 8 8 2 10-6 3-3-10-1 9 7 12-7 2-3-2-5 3-5-3-3 2-7-2 7-12-1-9-3 10-6-3 2-10z',
 poncho:'M20 7h10l7 5 7 13 4 8-8 4-7-1-8 6-8-6-7 1-8-4 4-8 7-13z',
 cardigan:'M16 10l5-3 4 7 4-7 5 3 7 9 3 12-6 2-4-12 1 17-4 2-6-2-6 2-4-2 1-17-4 12-6-2 3-12z',
 fencingJacket:'M13 13l7-7h10l7 7 5 6 1 12-6 1-3-10-1 15H17l-1-15-3 10-6-1 1-12z',
 boxJacket:'M12 11l7-5h12l7 5 5 4 2 15h-8l-3-8v15H16V22l-3 8H5l2-15z',
 ridingHabit:'M15 9l7-4 3 7 3-7 7 4 7 7 2 15-7 2-3-12-2 11 5 9-8 3-8-4-1 7-9-3 6-13-1-10-3 12-7-2 2-15z',
} as const satisfies Record<IslandWaveSixCut,string>;
const seams={
 frock:'M19 14l6 9 6-9m-13 17h14m-13 7 3-3m6 0 3 3',
 poncho:'M12 24l10 8h6l10-8M20 11l5 5 5-5m-8 22 3 5 3-5',
 cardigan:'M20 13l2 21m8-21-2 21M16 29h5m8 0h5m-9-7v2m0 3v2',
 fencingJacket:'M20 9h10m0 4-10 19m-4-10 4-4m14 12-3 3',
 boxJacket:'M15 15h20m-7 2h5m-17 9h8m3 0h7m-18 4h8m3 0h7',
 ridingHabit:'M18 13l7 9 7-9m-13 14 12 4m-9 3-2 9m9-8 2 5',
} as const satisfies Record<IslandWaveSixCut,string>;
const detail={
 flowerBadge:'M20 20c-4-1-4-4-2-4 1-2 3-1 3 1 2-2 4 0 2 2 2 2 0 4-2 2-1 2-3 1-3-1zm1 3v4',
 wingPatch:'M18 17l8 1-6 2 10 1-7 2 8 1-6 2m-7-9 7 9',
 soutacheWave:'M17 22l3-2 3 1 3 2 4-1 3-2m-16 4 3-2 3 1 3 2 4-1 3-2',
 ropeLoops:'M17 19h5v6h-5zm6 0h5v6h-5zm6 0h5v6h-5z',
} as const satisfies Record<IslandWaveSixDecoration,string>;
export function islandTailoredIconWaveSix(id:string){
 const look=tailoredWaveSix(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
