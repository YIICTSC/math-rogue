import {tailoredWaveTwelve,type IslandWaveTwelveCut,type IslandWaveTwelveDecoration} from './islandTailoredLooksWaveTwelve';
const silhouettes={
 fjordYoke:'M14 12l7-6 4 4 4-4 7 6 7 8 3 13-8 2-4-10 1 15H15l1-15-4 10-8-2 3-13z',
 archivistBasque:'M16 11l7-6 2 8 4-8 5 6 7 8 3 14-7 2-4-10-1 9 6 8-10 3-3-3-4 3-10-3 7-8-1-9-4 10-7-2 3-14z',
 cryoCourier:'M12 14l8-9h11l7 8 5 5 4 17-8 1-5-13 2 17-12 2-10-2 2-17-5 13-8-1 4-17z',
 snowSleeper:'M13 13l6-9h12l6 9 7 6 3 16-8 1-5-12 3 17-12 4-12-4 3-17-5 12-8-1 3-16z',
 loomFestivalCoat:'M14 12l6-6 5 6 5-6 6 6 8 6 2 16-8 1-4-11 3 12 5 6-9 3-8-3-8 3-9-3 5-6 3-12-4 11-8-1 2-16z',
 antiqueSurveyCape:'M15 11l7-6h7l6 6 10 10 2 10-8 4-7-6 2 11-9 3-10-3 2-10-8 5-6-4 2-10z',
 orbitalMechanic:'M13 13l7-7h10l7 7 6 6 3 14-8 2-4-12 1 15-3 6h-5l-2-7-2 7h-5l-3-6 1-15-4 12-8-2 3-14z',
 glacierSherpa:'M14 12l7-7h8l7 7 8 8 3 15-8 1-5-12v16l-9 3-9-3V24l-5 12-8-1 3-15z',
} as const satisfies Record<IslandWaveTwelveCut,string>;
const seams={
 fjordYoke:'M14 16l11 9 11-9m-18 9 7 5 7-5m-15 8h16',
 archivistBasque:'M20 11l5 13 6-13m-11 17h10m-7 4-1 8m6-8 1 8',
 cryoCourier:'M16 13l17 4m-14 1v17m8-14h7v6h-7zm-10 9h6m5 0h6',
 snowSleeper:'M18 12l7 7 6-7m-6 8v18m-9-12h7m4 0h7m-19 9h20',
 loomFestivalCoat:'M18 13l7 10 7-10m-10 12h6m-12 4h18m-14 5 10 3',
 antiqueSurveyCape:'M17 14l10 3 6-6m-17 13 8 7 11-9m-17 11h14',
 orbitalMechanic:'M18 12h14m-12 8h10m-9 3 8 6m-12 4h16',
 glacierSherpa:'M18 12l7 6 7-6m-7 7v15m-8-9 4 4m12-4-4 4m-13 7h18',
} as const satisfies Record<IslandWaveTwelveCut,string>;
const detail={
 weaveMedallion:'M21 17l5 4-5 5-5-5zm0 2v5m-2-3h4',
 brassLink:'M16 19h5v6h-5zm9-1h5v6h-5zm-4 3h5',
 coolantTabs:'M16 18h4v7h-4zm6 2h4v7h-4zm6-1h4v7h-4z',
 alpineLoop:'M16 21l4-3 3 5 4-5 5 3m-16 2 4-3 3 5 4-5 5 3',
} as const satisfies Record<IslandWaveTwelveDecoration,string>;
export function islandTailoredIconWaveTwelve(id:string){
 const look=tailoredWaveTwelve(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
