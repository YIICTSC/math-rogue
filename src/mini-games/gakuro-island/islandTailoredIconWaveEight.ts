import {tailoredWaveEight,type IslandWaveEightCut,type IslandWaveEightDecoration} from './islandTailoredLooksWaveEight';
const silhouettes={
 ranchDuster:'M17 8l6-2 2 7 2-7 6 2 8 7 4 16-7 2-4-11 1 12 6 8-10 2-6-8-6 8-10-2 6-8 1-12-4 11-7-2 4-16z',
 wrapSweater:'M14 13l7-7 4 6 4-6 7 7 6 7 3 13-7 2-4-11 1 13-8 5-4-3-8 2 1-17-4 11-7-2 3-13z',
 rescueShell:'M15 11l5-6h10l5 6 7 5 4 15-8 3-4-10 2 15-8 3H16L15 25l-4 9-7-3 3-15z',
 skaterBlazer:'M17 9l7-4 4 4 5 0 8 9 4 15-7 2-4-11v16l-7 2-3-4-7 4-2-2V24l-3 11-8-2 4-15z',
 springPinafore:'M15 10l6-5 4 7 4-7 6 5 7 7 3 12-7 3-5-10-1 8 7 11-14 4-14-4 7-11-1-8-5 10-7-3 3-12z',
 stargazerAnorak:'M12 12l8-8h10l8 8 6 7 3 14-8 3-5-12 2 15-11 4-11-4 2-15-5 12-8-3 3-14z',
} as const satisfies Record<IslandWaveEightCut,string>;
const seams={
 ranchDuster:'M18 12l7 12 7-12m-16 18h5m8 0h5m-9-3v8',
 wrapSweater:'M17 14l14 11m-10-5 11-5m-17 18 19 3m-8-9-4 10',
 rescueShell:'M16 16l10 4 8-4m-15 3 1 18m7-16 5 2-1 7h-5z',
 skaterBlazer:'M19 13l7 10 5-10m-13 15 5-2m5 1 4-2m-7-1 3 12',
 springPinafore:'M17 12l4 7h8l4-7m-13 15h10m-14 9h18',
 stargazerAnorak:'M15 16l10 5 10-5m-10 5v6m-8 6 8 2 8-2m-13-4h10',
} as const satisfies Record<IslandWaveEightCut,string>;
const detail={
 mapFlap:'M17 19h7v6h-7zm0 1 4 2 3-2m-4 3h1',
 wovenDiamond:'M17 20l2-2 2 2-2 2zm5 1 2-2 2 2-2 2zm5 1 2-2 2 2-2 2z',
 claspBar:'M17 21h14m-13-2v4m12-4v4m-6-4v4',
 sprigBrooch:'M17 18l8 8m-6-6v-3m2 5h3m-1 0v-3m2 6h3',
} as const satisfies Record<IslandWaveEightDecoration,string>;
export function islandTailoredIconWaveEight(id:string){
 const look=tailoredWaveEight(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
