export const CONSULTATION_GOALS=['connections','growing','welcome','museum'] as const;
export type ConsultationGoal=(typeof CONSULTATION_GOALS)[number];
export type Consultation=Readonly<{version:1;stamps:readonly ConsultationGoal[]}>;
export const isConsultationGoal=(value:unknown):value is ConsultationGoal=>CONSULTATION_GOALS.some(id=>id===value);
export function parseConsultation(value:unknown):Consultation|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const v=value as Partial<Consultation>;
 if(v.version!==1||!Array.isArray(v.stamps)||v.stamps.length<1||v.stamps.length>4||!v.stamps.every(isConsultationGoal)||new Set(v.stamps).size!==v.stamps.length)return;
 return {version:1,stamps:CONSULTATION_GOALS.filter(id=>v.stamps!.includes(id))};
}
export const sameConsultation=(a:Consultation|undefined,b:Consultation|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export const consultationPathRequirement=(style:string)=>style==='seaglass'?1:style==='sproutMosaic'?2:0;
export const hasConsultationPath=(ledger:Consultation|undefined,style:string)=>consultationPathRequirement(style)<=(ledger?.stamps.length??0);
