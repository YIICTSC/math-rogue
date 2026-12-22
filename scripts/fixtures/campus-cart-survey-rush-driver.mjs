import assert from 'node:assert/strict';
export const campusCartId='yard/pocket-campus-cart-survey';
export const campusCartSave='learning-rogue:campus-cart-survey:v1';
export const campusCartMute='learning-rogue:campus-cart-survey:sfx';
export const campusCartKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const campusCartRoutes=[[2,2,2,1,32,16,8,32,4,16,2,2,2,2,1,32,16,8,32,4,16,2,2,32],[2,2,32,1,1,2,16,32,16,1,8,8,2,2,2,2,32,2,2,4,4,1,16,32,16,2,8,8,2,32],[1,32,1,16,32,16,1,1,1,1,1,32,2,16,32,16,2,2,4,4,4,1,1,1,32],[2,2,32,1,1,16,8,32,4,16,2,2,2,2,8,2,2,8,32,4,16,4,32,2,16,2,32],[2,8,2,32,16,32,16,2,2,8,32,2,2,16,4,32,8,16,2,8,32],[2,2,32,4,4,16,32,16,2,2,32,2,2,16,8,1,32,2,4,16,2,32],[2,2,2,32,1,1,1,16,32,16,2,2,2,2,2,4,4,4,1,1,32,16,1,4,1,32,2,16,2,2,2,2,32],[2,2,32,2,2,2,16,2,2,4,32,1,16,1,1,8,8,2,8,4,32,16,1,1,32,2,2,16,2,2,2,8,32]];
export const campusCartShort=[2,2,2,32,16,8,2,32,1,4,16,2,2,2,2,32];
export const campusCartEvidence='The actual walker surveys the second physical checkpoint while the same marked cart remains parked at the first bay';
export const campusCartThumbRecipe={id:campusCartId,mode:'normal',initialMs:0,ready:'[data-cart-scene="field"]',shell:'.campus-cart-survey',input:campusCartShort.slice(0,8),phase:'data-cart-phase',witness:{'data-cart-stamped':'2','data-cart-mounted':'0','data-cart-pos':'45','data-cart-cart':'24'},evidence:campusCartEvidence};
export function campusCartDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-cart-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){const release=await hold(k);try{await advance(55);}finally{await release();}await advance(24);}
 async function run(list){for(const input of list)await press(input);}
 async function survey(){await run(campusCartShort.slice(0,8));await want('stamped',2);await want('mounted',0);await want('cart',24);}
 async function solve(stage=-1){await run(stage<0?campusCartShort:campusCartRoutes[stage]);await want('phase',1);}
 async function boxed(){
  await press(2);await want('cart',22);await press(16);await want('boxed',1);
  assert.equal(await n('pos'),22);assert.equal(await n('mounted'),1);assert.equal(await n('parkings'),0);
 }
 return{read,n,want,press,run,survey,solve,boxed};
}
