export const envelopeFields=["phase","reason","stage","variant","cols","rows","pos","hatch","cart","nextcart","moves","budget","faults","limit","found","filed","returned","score","age","accepted","qualified","hint","hm","vm","revealed","unique","kind","edge","novel","stride","turn","x","y","cell0","cell1","cell2","cell3","cell4","cell5","cell6","cell7","cell8","cell9","cell10","cell11","label0","label1","label2","label3","label4","label5","label6","label7","label8","label9","label10","label11"] as const;
export type EnvelopeState=Record<typeof envelopeFields[number],number>;
export type EnvelopeCore={envelope_begin:(stage:number,short:number,variant:number,timed:number)=>void;envelope_act:(input:number)=>number;envelope_tick:()=>number;envelope_get:(i:number)=>number};
export type EnvelopePalette='original'|'pocket'|'mono';
export type EnvelopeScene='title'|'info'|'levels'|'field'|'complete';
export function readEnvelope(c:EnvelopeCore):EnvelopeState{return Object.fromEntries(envelopeFields.map((k,i)=>[k,c.envelope_get(i)])) as EnvelopeState;}
export async function openEnvelope(url:string,signal?:AbortSignal){
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Envelope core: '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 for(const fn of ['envelope_begin','envelope_act','envelope_tick','envelope_get'])if(typeof instance.exports[fn]!=='function')throw new Error('Wrong envelope core');
 return instance.exports as unknown as EnvelopeCore;
}
