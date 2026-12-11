import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {isScarf,SCARVES,TAILOR,type Scarf,type Wardrobe} from './islandTailorData';
export type Fitting=Scarf|'none';
export type FittingTicket=Readonly<{style:Fitting;cost:number;revision:number;coins:number}>;
export type FittingResult='fitted'|'same'|'poor'|'closed'|'far'|'stale'|'invalid'|'save-failed';
export const fittingOpen=(s:IslandState)=>{const h=getConditions(s).hour;return h>=9&&h<18;};
export const fittingCounter=(p:IslandPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x-3)<.62&&p.z>=2.65&&p.z<3.45;
export function fittingQuote(s:IslandState,style:Fitting):FittingTicket|undefined{
 if(style!=='none'&&(!isScarf(style)||style.startsWith('festival-')))return;
 return {style,cost:style==='none'||s.wardrobe?.owned.includes(style)?0:SCARVES[style].price,revision:s.wardrobe?.revision??0,coins:s.coins};
}
export const sameFitting=(a:FittingTicket|undefined,b:FittingTicket)=>!!a&&a.style===b.style&&a.cost===b.cost&&a.revision===b.revision&&a.coins===b.coins;
export function fitIslandScarf(s:IslandState,p:IslandPoint,ticket:FittingTicket):{code:FittingResult;next?:IslandState}{
 if(s.bambooExpedition.active||!atIslandFacility(s,TAILOR))return {code:'invalid'};
 if(!fittingOpen(s))return {code:'closed'};
 if(!fittingCounter(p))return {code:'far'};
 const now=fittingQuote(s,ticket.style);
 if(!now||!sameFitting(now,ticket))return {code:'stale'};
 if(now.style===(s.wardrobe?.wear??'none'))return {code:'same'};
 if(s.coins<now.cost)return {code:'poor'};
 if(now.revision>=1e6)return {code:'invalid'};
 const owned=[...(s.wardrobe?.owned??[])];
 if(now.style!=='none'&&!owned.includes(now.style))owned.push(now.style);
 const wardrobe:Wardrobe={version:1,revision:now.revision+1,owned,...(now.style!=='none'?{wear:now.style}:{})};
 return {code:'fitted',next:{...s,coins:s.coins-now.cost,wardrobe}};
}
