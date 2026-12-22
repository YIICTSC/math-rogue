import assert from 'node:assert/strict';
export const compassId='yard/pocket-compass-turn-observatory';
export const compassSave='learning-rogue:compass-turn-observatory:v1';
export const compassKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const compassCourses=[[2,2,4,4,4,16,8,2,2,8,8,8,8,8,16,4,4,4,4,1,1,8,1,4,4,1,4,16],[2,4,4,4,4,16,8,8,4,1,1,4,8,2,16,8,8,1,2,16],[8,2,2,4,1,1,1,1,16,4,4,2,8,8,8,8,1,8,16,4,4,2,4,4,4,1,8,1,16],[8,4,4,1,1,16,2,2,4,2,4,4,2,16,1,8,8,8,1,1,1,16],[2,1,8,2,4,4,16,8,8,1,4,8,4,4,4,16,8,8,8,1,1,1,4,4,16],[8,2,8,1,1,1,1,4,1,1,16,2,2,8,2,1,4,8,2,2,8,16,4,2,2,2,2,2,2,4,1,16],[2,2,8,8,16,4,4,2,1,8,2,2,16,4,2,4,4,1,4,8,2,1,8,16],[1,1,1,8,8,8,16,4,2,2,2,16,2,4,1,1,16],[2,4,4,4,16,8,8,8,1,1,1,1,4,16]];
export const compassWrong=[8,8,2,2,4,4,2,2];
export const compassEvidence='Re-enter the same turntable after a bearing-matched survey, rotating the compass again';
export const compassThumbRecipe={
 id:compassId,evidence:compassEvidence,shell:'.compass-turn-observatory',
 ready:{attr:'data-compass-scene',equals:'field'},
 input:compassCourses[8].slice(0,8).map(k=>({keys:[compassKeys[k]],ms:65,after:60})),
 phase:{attr:'data-compass-phase',values:['0']},witness:{attr:'data-compass-turns',min:2},
};
export function compassDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-compass-'+k);
 const n=async k=>{const t=await read(k);assert(t!==null,'real compass '+k);return Number(t);};
 const want=(k,v)=>reach(()=>read(k).then(t=>t===String(v)),'compass '+k+'='+v);
 const press=async(key,ms=65)=>{const up=await hold(key);try{await advance(ms);}finally{await up();}await advance(60);};
 const drive=async(list,until=list.length)=>{for(const k of list.slice(0,until))await press(k);};
 const solve=(route=8,until=compassCourses[route].length)=>drive(compassCourses[route],until);
 return {read,n,want,press,drive,solve};
}
