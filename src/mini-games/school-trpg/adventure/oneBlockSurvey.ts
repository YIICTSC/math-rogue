import type {OneBlock} from './oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,expeditionNodes,type TravelRegion,type ExpeditionReceipt} from './oneBlockExpedition';

/** The resource mixture has a stable index within a region, although its cell
 * changes every expedition. Distinct recovered mixtures are survey evidence. */
export type IslandSurvey=Partial<Record<TravelRegion,number>>;
export const surveyCompleteMask=(region:TravelRegion)=>(1<<TRAVEL_ROUTES[region].nodes.length)-1;
export function receiptSurveyMask(r:Pick<ExpeditionReceipt,'region'|'serial'|'collected'>):number {
 return expeditionNodes(r.region,r.serial).reduce((mask,node,i)=>r.collected.includes(node.cell)?mask|(1<<i):mask,0);
}
export function surveyMask(s:OneBlock,region:TravelRegion):number {
 return s.receipts.reduce((mask,r)=>r.region===region?mask|receiptSurveyMask(r):mask,s.surveys?.[region]??0);
}
export const surveyCount=(n:number)=>n.toString(2).replace(/0/g,'').length;
export const surveyDone=(s:OneBlock,region:TravelRegion)=>surveyMask(s,region)===surveyCompleteMask(region);
export const travelTicketCost=(s:OneBlock,region:TravelRegion)=>TRAVEL_ROUTES[region].cost-Number(surveyDone(s,region));
export function archiveSurvey(s:OneBlock):IslandSurvey {
 const result:IslandSurvey={};
 for(const region of TRAVEL_REGIONS){const mask=surveyMask(s,region);if(mask)result[region]=mask;}
 return result;
}
export function validSurvey(s:OneBlock):boolean {
 if(s.surveys===undefined)return true; // old v6 and migrations reconstruct recent records
 if(!s.surveys||typeof s.surveys!=='object'||Array.isArray(s.surveys))return false;
 if(!Object.entries(s.surveys).every(([region,mask])=>TRAVEL_REGIONS.includes(region as TravelRegion)&&s.market.known.includes(region as TravelRegion)&&typeof mask==="number"&&Number.isSafeInteger(mask)&&mask>0&&mask<=surveyCompleteMask(region as TravelRegion)))return false;
 // Stored survey progress must not omit recent completed evidence.
 return s.receipts.every(r=>((s.surveys?.[r.region]??0)&receiptSurveyMask(r))===receiptSurveyMask(r));
}
