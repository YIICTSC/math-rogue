import type {StudioJob,StudioPlan} from './islandDesignStudio.ts';
import {newStudio} from './islandDesignStudio.ts';
export const VACATION_VILLAS={
 'facility-villa-yuzuha':{job:'yuzuha',name:['ゆずはの花の別荘','Yuzuha’s flower villa','ゆずはの はなの べっそう'],reaction:['花をながめながら、お茶を飲むのが楽しみ！','I can’t wait to sip tea and look at the flowers!','おはなを みながら、おちゃを のむのが たのしみ！'],site:2,garden:0,exterior:0},
 'facility-villa-mameta':{job:'mameta',name:['まめたの星見別荘','Mameta’s stargazing villa','まめたの ほしみ べっそう'],reaction:['今夜はここから、一番星を探そう！','Let’s look for the first star from here tonight!','こんやは ここから、いちばんぼしを さがそう！'],site:0,garden:2,exterior:2},
 'facility-villa-shion':{job:'shion',name:['しおんの海辺の別荘','Shion’s seaside villa','しおんの うみべの べっそう'],reaction:['波の音を聞くと、本の続きが読みたくなるね。','The sound of waves makes me want to get back to my book.','なみの おとを きくと、ほんの つづきが よみたくなるね。'],site:1,garden:1,exterior:1},
} as const;
export type VacationVillaId=keyof typeof VACATION_VILLAS;
export function isVacationVilla(id:unknown):id is VacationVillaId{return typeof id==='string'&&Object.hasOwn(VACATION_VILLAS,id);}
export function vacationVillaForJob(job:StudioJob):VacationVillaId|undefined{
 return (Object.keys(VACATION_VILLAS) as VacationVillaId[]).find(id=>VACATION_VILLAS[id].job===job);
}
export function emptyVacationVilla(id:VacationVillaId):StudioPlan{
 const base=newStudio(),{site,garden,exterior}=VACATION_VILLAS[id];
 return {...base,options:{...base.options,site,garden,exterior},finished:true};
}
