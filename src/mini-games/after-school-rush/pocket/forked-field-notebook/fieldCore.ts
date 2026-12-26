export const notebookFields='phase reason stage variant region regions choice chosen supplies rank count mark0 mark1 mark2 provisional banked extensions canrisk rerolls erased attempts score records paths age accepted qualified crossings growth gain riskvalue lastsupply rolls spent losses target exitcost target0 entry0 gain0 study0 target1 entry1 gain1 study1'.split(' ') as readonly (keyof NotebookState)[];
export type NotebookState=Record<'phase'|'reason'|'stage'|'variant'|'region'|'regions'|'choice'|'chosen'|'supplies'|'rank'|'count'|'mark0'|'mark1'|'mark2'|'provisional'|'banked'|'extensions'|'canrisk'|'rerolls'|'erased'|'attempts'|'score'|'records'|'paths'|'age'|'accepted'|'qualified'|'crossings'|'growth'|'gain'|'riskvalue'|'lastsupply'|'rolls'|'spent'|'losses'|'target'|'exitcost'|'target0'|'entry0'|'gain0'|'study0'|'target1'|'entry1'|'gain1'|'study1',number>;
export type NotebookCore={notebook_begin:(stage:number,short:number,variant:number,timed:number)=>void;notebook_act:(input:number)=>number;notebook_tick:()=>number;notebook_get:(index:number)=>number};
export type NotebookPalette='original'|'pocket'|'mono';
export type NotebookScene='title'|'info'|'levels'|'field'|'complete';
export function readNotebook(c:NotebookCore):NotebookState{return Object.fromEntries(notebookFields.map((k,i)=>[k,c.notebook_get(i)])) as NotebookState;}
export async function openNotebook(url:string,signal?:AbortSignal){
 const reply=await fetch(url,{signal});if(!reply.ok)throw new Error('Notebook WASM: '+reply.status);
 const b=await reply.arrayBuffer();const {instance}=await WebAssembly.instantiate(b);
 const exp=instance.exports;
 for(const key of ['notebook_begin','notebook_act','notebook_tick','notebook_get'])if(typeof exp[key]!=='function')throw new Error('Wrong notebook core');
 return exp as unknown as NotebookCore;
}
