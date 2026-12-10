import {tailoredWaveSeventeen,type IslandWaveSeventeenCut,type IslandWaveSeventeenDecoration} from './islandTailoredLooksWaveSeventeen';
const silhouettes={
 lanternRigHanten:'M13 12l8-6 4 5 4-5 8 6 10 8-1 13-10 1-2-11v16l-18 3-1-19-2 12-10-1-1-14z',
 floatMarshalGilet:'M15 13l6-7 4 4 5-4 5 7 8 6 3 13-8 3-5-11v18H15l2-18-5 11-8-3 3-13z',
 vernalSurveyKneeCoat:'M13 13l7-7 5 4 5-4 7 7 7 6 3 15-8 2-5-11v10l5 10-9 1-5-7-5 7-10-2 5-10V24l-4 11-8-1 3-15z',
 aquariumFeedingWrap:'M15 12l7-6 3 4 4-4 7 6 8 8 2 11-8 4-5-12 1 11-3 8-18-2 3-16-5 12-8-3 3-13z',
 aquariumIntakeOvershirt:'M13 13l7-7 5 5 5-5 7 7 8 7 3 13-9 3-5-11 1 14-7 2-14-1 2-15-6 11-8-3 3-13z',
} as const satisfies Record<IslandWaveSeventeenCut,string>;
const seams={
 lanternRigHanten:'M19 10l6 14m7-14-9 14m-7 4 17-3m-18 12 19-3',
 floatMarshalGilet:'M18 12v22m14-22v22m-15-18h6m5 0h6m-14 5h10m-10 7h10m-10 7h10',
 vernalSurveyKneeCoat:'M17 14l8 8 8-8m-8 8v17m-9-10 6-2m6 0 6 2m-13 13 4-6 5 6',
 aquariumFeedingWrap:'M17 12l11 13m5-13-11 13m-7 4h19m-15 0v9l12 1 2-9',
 aquariumIntakeOvershirt:'M15 16h20m-18 5h5v5h-5zm11 2h7v8h-7zm-3-7-2 20m-9 1h20',
} as const satisfies Record<IslandWaveSeventeenCut,string>;
const detail={
 ticketStampCase:'M16 17l9 1-1 11-9-1zm2 0 1-3 6 1v3m-6 4h3v3h-3z',
 foldingSampleCard:'M14 20l5-4 5 2 5-3 1 8-6 3-5-2-5 3zm5-4v8m5-6v8',
 brassShutterTab:'M15 18l12 3-2 6-12-3zm2 0-2 7m10-5-2 7m-4-5 3 1',
 galleryTagHook:'M18 16l2-2 4 2 1 5-4 3-3-1 2-3 2 1m-4 1-4 3 2 5 5-2-1-4',
} as const satisfies Record<IslandWaveSeventeenDecoration,string>;
export function islandTailoredIconWaveSeventeen(id:string){
 const look=tailoredWaveSeventeen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
