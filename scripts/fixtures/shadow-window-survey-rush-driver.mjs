import assert from 'node:assert/strict';
export const shadowSurveyId='lab/pocket-shadow-window-survey';
export const shadowSurveySave='learning-rogue:shadow-window-survey:v1';
export const shadowSurveyMute='learning-rogue:shadow-window-survey:sfx';
export const shadowSurveyKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const shadowSurveyRoutes=[[1,4,16,2,2,2,2,2,4,32,4,4,16],[2,4,4,2,16,1,1,1,1,1,8,32,8,8,16],[4,2,2,2,2,2,4,4,4,16,1,8,8,8,32,1,1,1,1,4,1,16],[1,1,8,1,1,1,4,4,16,2,8,8,2,2,32,2,8,8,2,16],[1,4,1,1,4,1,1,1,16,1,8,8,32,2,2,2,2,2,8,8,16],[8,8,8,2,16,1,1,1,1,1,1,1,4,32,8,2,2,4,4,4,4,16],[1,1,1,16,2,2,2,8,8,8,2,32,1,1,1,1,1,1,1,1,1,16],[8,2,2,8,8,8,8,16,2,2,2,2,4,4,2,32,2,2,4,4,16]];
export const shadowSurveyShort=[2,4,16,8,32,2,2,2,8,16];
export const shadowSurveyBlocked=[2,4,8,32,4,16,16,16];
export const shadowSurveyEvidence='Actual first sighting recorded, shutter flipped at the lever, then clear ray arrives at the second physical window';
export const shadowSurveyThumbRecipe={id:shadowSurveyId,mode:'normal',initialMs:0,ready:'[data-shadow-scene="field"]',shell:'.shadow-window-survey',input:shadowSurveyShort.slice(0,-1),phase:'data-shadow-phase',witness:{'data-shadow-marked':'1','data-shadow-gate':'1','data-shadow-station':'2','data-shadow-view':'1','data-shadow-pos':'53'},evidence:shadowSurveyEvidence};
export function shadowSurveyDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-shadow-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){const release=await hold(k);try{await advance(52);}finally{await release();}await advance(25);}
 async function run(list){for(const k of list)await press(k);}
 async function survey(){await run(shadowSurveyShort.slice(0,-1));for(const [k,v] of Object.entries(shadowSurveyThumbRecipe.witness))await want(k.slice(12),v);}
 async function solve(stage=-1){await run(stage<0?shadowSurveyShort:shadowSurveyRoutes[stage]);await want('phase',1);assert.equal(await n('marked'),3);}
 async function blocked(){
  await run(shadowSurveyBlocked.slice(0,2));await want('view',1);
  await run(shadowSurveyBlocked.slice(2,5));await want('view',0);
  await press(16);await want('marked',0);await want('ink',2);await want('blocked',1);
  await run([16,16]);await want('phase',2);await want('ink',0);await want('marked',0);
 }
 return {read,n,want,press,run,survey,solve,blocked};
}
