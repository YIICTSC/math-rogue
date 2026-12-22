import assert from 'node:assert/strict';
export const traitId='lab/pocket-trait-sorting-desk';
export const traitSave='learning-rogue:trait-sorting-desk:v1';
export const traitMute='learning-rogue:trait-sorting-desk:sfx';
export const traitKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const traitRoutes=[[[1,0],[5,1],[2,2]],[[1,0],[2,1],[0,2]],[[2,2],[1,1],[4,0]],[[1,1],[2,2],[0,0]],[[0,1],[3,2],[2,0]],[[1,2],[0,0],[3,1]],[[0,1],[1,0],[3,2]],[[1,2],[0,0],[3,1]]];
export const traitShort=[[2,2],[1,1]];
export const traitEvidence='Two real specimen cards are settled in separate trays with two different selected traits. The live inspection has not run.';
const still=[2,2,16,32,32,8,1,16,32,8];
export const traitThumbRecipe={id:traitId,evidence:traitEvidence,shell:'.trait-sorting-desk',initialMs:60,
 ready:{attr:'data-trait-scene',equals:'field'},phase:{attr:'data-trait-phase',values:['0']},witness:{attr:'data-trait-valid',values:['3']},
 input:still.map(n=>({keys:[traitKeys[n]],ms:55,after:28}))};
export function traitDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-trait-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){const release=await hold(k);try{await advance(55);}finally{await release();}await advance(26);}
 async function walk(next,attr,dir,max){
  for(let i=0;i<max&&await n(attr)!==next;i++)await press(dir);
  assert.equal(await n(attr),next,'actual '+attr+' selection');
 }
 const row=i=>walk(i,'row',8,4),token=i=>walk(i,'token',2,6),tag=(i,k)=>walk(k,'tag'+i,32,3);
 async function place(i,j,label=0){await row(i);await token(j);await press(16);await want('tray'+i,j);await tag(i,label);}
 async function arrange(stage=-1){const a=stage<0?traitShort:traitRoutes[stage];for(const [i,[j,label]] of a.entries())await place(i,j,label);await row(a.length);await want('assigned',(1<<a.length)-1);}
 async function solve(stage=-1){await arrange(stage);await press(16);await want('phase',1);}
 async function inspect(){await row(await n('groups'));await press(16);}
 return{read,n,want,press,row,token,tag,place,arrange,solve,inspect};
}
