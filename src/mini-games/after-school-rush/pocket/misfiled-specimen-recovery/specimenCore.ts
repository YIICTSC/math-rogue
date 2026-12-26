export const specimenFields=["phase","reason","stage","variant","pos","desk","cart","nextcart","turn","budget","faults","limit","loc0","loc1","held","cartheld","filed","thefts","relocations","recoveries","recoveredmask","relocatedmask","takenmask","cartsteps","lastdeposit","lastpickup","laststolen","pickupfrom","old0","old1","emptycontacts","event","accepted","qualified","age","score","hint","wall0","wall1","wall2","wall3","wall4","path0","path1","path2","path3","path4","start0","start1","trackindex","tracklen"] as const;
export type SpecimenState=Record<typeof specimenFields[number],number>;
export type SpecimenCore={specimen_begin:(stage:number,short:number,variant:number,timed:number)=>void;specimen_act:(input:number)=>number;specimen_tick:()=>number;specimen_get:(i:number)=>number};
export type SpecimenPalette='original'|'pocket'|'mono';
export type SpecimenScene='title'|'info'|'levels'|'field'|'complete';
export function readSpecimen(c:SpecimenCore):SpecimenState{return Object.fromEntries(specimenFields.map((k,i)=>[k,c.specimen_get(i)])) as SpecimenState;}
export async function openSpecimen(url:string,signal?:AbortSignal){
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Specimen core: '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 for(const fn of ['specimen_begin','specimen_act','specimen_tick','specimen_get'])if(typeof instance.exports[fn]!=='function')throw new Error('Wrong specimen core');
 return instance.exports as unknown as SpecimenCore;
}
