import {tailoredWaveSixteen,type IslandWaveSixteenCut,type IslandWaveSixteenDecoration} from './islandTailoredLooksWaveSixteen';
const silhouettes={
 harborSignalSmock:'M14 12l7-6 4 4 4-4 7 6 9 5 2 16-9 2-4-11 1 12 4 6H11l4-6 1-12-4 11-9-2 2-16z',
 beachRegattaTunic:'M16 11l6-4 3 4 4-4 5 4 8 7 3 11-7 4-5-9v14l-6 4-9-1-4-4 2-13-4 10-8-4 4-12z',
 rockpoolRangerBib:'M14 13l7-7 4 5 4-5 7 7 7 7 3 15-8 2-5-11v10l-4 7h-8l-4-7V26l-5 11-8-2 3-15z',
 astronomyClubAnorak:'M11 14l7-9 7-2 8 3 6 7 6 9 2 14-9 1-5-12 2 15H14l2-15-5 12-9-1 2-14z',
 modelClubCoverall:'M14 11l7-6h8l7 6 8 8 2 14-8 2-4-11v11l2 8h-7l-4-7-4 7h-7l2-8V24l-4 11-8-2 2-14z',
 badmintonClubBlazer:'M15 11l7-6 3 6 4-6 6 7 7 7 3 14-8 3-4-11-1 11 2 5-9 2-9-2 2-5-1-11-4 11-8-3 3-14z',
 sceneShiftVest:'M15 12l6-6 4 5 4-5 6 6 8 6 3 13-8 3-4-9v12l-3 5H14l2-6V25l-4 9-8-3 3-13z',
 followspotHalfCoat:'M13 12l8-6 4 4 4-4 8 6 7 7 4 15-8 3-5-12 1 13 4 6H10l4-6 1-13-5 12-8-3 4-15z',
} as const satisfies Record<IslandWaveSixteenCut,string>;
const seams={
 harborSignalSmock:'M14 15l11 4 11-4m-17 11h12v8H19zm-5 5h5m12 0h5m-20 7h18',
 beachRegattaTunic:'M16 15l17-3m-17 13 18-5m-15 10 15-4m-15 10 7 3 8-5',
 rockpoolRangerBib:'M17 11l3 11m13-11-3 11m-11-2h12v13H19zm3 8h6m-11 8h4m8 0h5',
 astronomyClubAnorak:'M17 11l8-3 8 3m-15 6 7 3 7-3m-7 5v16m-7-10 4 4m10-4-4 4',
 modelClubCoverall:'M22 11l4 24m-10-20h6v7h-6zm13 8h6v6h-6zm-11 11h14m-10 3v5',
 badmintonClubBlazer:'M19 11l6 13 7-13m-7 13v13m-8-8h6m4 0h6m-12 5 4 5 4-5',
 sceneShiftVest:'M18 12l3 14m11-14-3 14m-12-9h16m-15 11h6v7h-6zm10-2h5v5h-5z',
 followspotHalfCoat:'M17 12l8 7 8-7m-16 11 15-5m-15 11h5m6 0h5m-18 7h20m-21 4h22',
} as const satisfies Record<IslandWaveSixteenCut,string>;
const detail={
 semaphoreClip:'M16 25l4-9m-1 2 9-2-1 5-8 1m-1-1 8 1-4 5-5-3',
 lanyardWhistle:'M15 14l6 10 6-10m-6 10v4m-3-1h7v3h-7z',
 cueCardCase:'M16 18l10 1-1 8-10-1zm2 1 1-3 6 1-1 3m-5 3 4 1',
 gafferRoll:'M20 18l5 1 2 4-2 4-5 1-4-3-1-4zm1 3-2 2 2 2 2-2z',
} as const satisfies Record<IslandWaveSixteenDecoration,string>;
export function islandTailoredIconWaveSixteen(id:string){
 const look=tailoredWaveSixteen(id);
 return look?{cut:look.cut,feature:look.feature,body:silhouettes[look.cut],seam:seams[look.cut],detail:detail[look.feature],tone:look.tone,lining:look.lining,trim:look.trim}:undefined;
}
