import {tailoredWaveFifteen,type IslandWaveFifteenCut,type IslandWaveFifteenDecoration} from './islandTailoredLooksWaveFifteen';
const silhouettes={
 potteryGuard:'M16 10l6-5 3 8 4-8 5 5 8 9 3 14-7 2-5-11 2 14-10 4-10-4 2-14-5 11-7-2 3-14z',
 sawdustChore:'M14 11l8-6 4 7 4-7 6 6 8 8 3 14-9 2-5-11 2 16H15l2-16-5 11-9-2 3-14z',
 solderBib:'M13 13l8-7h8l8 7 6 6 4 13-8 3-5-10v12l-3 7h-5l-2-5-2 5h-5l-3-7V25l-5 10-8-3 4-13z',
 weaverCanvas:'M16 11l6-6h5l6 6 11 9 3 13-9 2-4-8 1 13-9 3-11-3 1-13-4 8-9-2 3-13z',
 frostfieldBib:'M14 11l8-6h7l7 6 8 8 4 15-9 2-5-10-1 13-3 5h-5l-2-4-1 4h-5l-3-5V26l-5 10-9-2 4-15z',
 woodlotQuilt:'M15 11l7-7 3 7 4-7 6 7 8 8 4 15-9 2-5-11 3 15-11 4-11-4 3-15-5 11-9-2 4-15z',
 slopeLead:'M12 12l8-7h10l7 7 8 6 3 16-9 2-5-10v14l-9 2-9-2V26l-5 10-9-2 3-16z',
 warmBenchWrap:'M15 11l7-6 4 7 4-7 5 6 8 9 3 12-8 2-5-9 1 12-8 6-8-3-2-15-4 9-8-2 3-12z',
} as const satisfies Record<IslandWaveFifteenCut,string>;
const seams={
 potteryGuard:'M18 15l7 9 7-9m-12 10h10m-10 3h10v8H20z',
 sawdustChore:'M17 13l8 8 8-8m-9 8v15m-7-9h6v5m5-5h6v5',
 solderBib:'M18 16l14 13m0-13L18 29m2-1h10m-12 5h14',
 weaverCanvas:'M16 15l11 7 6-7m-15 8 5 8m8-7-3 8m-10 3h15',
 frostfieldBib:'M18 14l6 8 8-8m-13 10h13m-14 4h14m-13 4h10',
 woodlotQuilt:'M18 13l8 11 6-11m-9 12 4 13m-10-7h6m6 0h6',
 slopeLead:'M17 15h17m-15 3 12 6m-13 2 14 6m-8-7-1 11',
 warmBenchWrap:'M17 15l13 14m2-13-8 9m-7 7 15 4m-5-8 5 3',
} as const satisfies Record<IslandWaveFifteenCut,string>;
const detail={
 kilnButton:'M16 18h5v5h-5zm7 2h5v5h-5zm7-2h3v4h-3z',
 iceHook:'M17 18v6h5v-3m1-2v6h5v-3',
 toolRack:'M16 19h16v6H16zm3 1v4m5-4v4m5-4v4',
 warpLoop:'M16 20l3 4 3-5 3 5 3-5 3 4m-15 1 3-4 3 5 3-5 3 5 3-4',
} as const satisfies Record<IslandWaveFifteenDecoration,string>;
export function islandTailoredIconWaveFifteen(id:string){
 const look=tailoredWaveFifteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
