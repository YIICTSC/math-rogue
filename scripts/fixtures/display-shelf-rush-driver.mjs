import assert from 'node:assert/strict';
export const shelfKey='lab/pocket-display-shelf';
export const shelfSave='learning-rogue:display-shelf:v1';
export const controls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const tapTarget=[3,1,4],fullTarget=[2,4,1], imperfect=[1,2,4];
export const lossRows=[[1,2,4],[2,3,4],[4,5,2],[2,4,5]];
export function shelfDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-shelf-'+k),n=async k=>Number(await value(k));
 const wait=(k,v)=>reach(async()=>await value(k)===String(v),'shelf '+k+'='+v);
 async function press(bit){const release=await hold(bit);await advance(34);await release();await advance(31);}
 async function fill(desired){
   const size=await n('sockets'),max=await n('shapes');
   assert.equal(desired.length,size);
   for(let i=0;i<size;i++){
     let loops=0;
     while(await n('cursor')!==i){assert.ok(loops++<size+1);await press(2);}
     const now=Number((await value('draft'))[i]),up=(desired[i]-now+max)%max,down=(now-desired[i]+max)%max;
     for(let j=0;j<Math.min(up,down);j++)await press(up<=down?4:8);
   }
   await wait('draft',desired.join(''));
 }
 async function inspect(a){await fill(a);await press(16);}
 async function solve(a=tapTarget){await inspect(a);await wait('phase',1);return n('score');}
 return {value,n,wait,press,fill,inspect,solve};
}
export const shelfThumbRecipe={id:shelfKey,mode:'short',initialMs:90,shell:'.display-shelf',ready:{attr:'data-shelf-level',equals:'8'},
 input:[2,2,4,16,2,4,4].map(bit=>({keys:[controls[bit]],ms:34,after:31})),
 phase:{attr:'data-shelf-phase',values:['0']},witness:{attr:'data-shelf-tries',values:['1']},
 evidence:'One genuine comparison reports both exact and displaced matches, and another draft is on the real LCD.'};
