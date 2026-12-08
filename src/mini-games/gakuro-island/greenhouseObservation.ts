import type {FarmPlot} from './farm';
import type {FarmStage} from './farmBed';

export const GREENHOUSE_GUIDE_HOURS=[8,18] as const;
export function greenhouseGuideOpen(hour:number){
 return Number.isInteger(hour)&&hour>=GREENHOUSE_GUIDE_HOURS[0]&&hour<GREENHOUSE_GUIDE_HOURS[1];
}
const NEXT_STEP={
 empty:'find-seed',planted:'check-water',sprout:'check-water',ripe:'ready-to-harvest',
} as const satisfies Record<FarmStage,string>;
export function greenhouseNextStep(plot:Pick<FarmPlot,'stage'|'wateredToday'>){
 return (plot.stage==='planted'||plot.stage==='sprout')&&plot.wateredToday?'wait-until-next-day':NEXT_STEP[plot.stage];
}
