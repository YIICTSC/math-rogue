import assert from 'node:assert/strict';
export const cartsId='yard/pocket-greenhouse-switch-carts',cartsSave='learning-rogue:greenhouse-switch-carts:v1';
export const cartsControls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const cartsShort=[2,2,8,8,16,1,1,4,4,32,1,1,8,8,16,2,2,4,4];
export const cartsFull=[[2,2,4,4,16,1,1,4,4,32,8,8,16,8,8,32,1,1,8,8,16,2,2,8,8],[2,8,8,16,1,1,8,8,32,8,8,16,8,8,32,1,1,16,2,2],[2,2,4,4,16,1,1,4,4,32,1,1,4,4,16,4,4],[2,2,16,1,1,4,4,32,8,8,16,8,8,32,1,8,8,2,16,8,8,32,1,1,16,2,2],[4,4,4,4,16,4,4,4,4,32,8,8,16,8,8,32,1,1,8,8,16,2,2,4,4],[2,2,16,1,1,32,8,8,16,8,8,32,4,4,4,4,16,4,4,4,4,32,1,1,8,8,8,8,16,2,2],[2,2,16,1,1,4,4,4,4,32,8,8,16,8,8,32,1,1,8,8,16,8,8],[2,2,16,1,1,8,8,8,8,32,4,4,4,4,16,4,4,4,4,32,8,8,16,8,8,32,1,1,4,4,16,2,2,8,8]];
export const cartsThumbRecipe={id:cartsId,mode:'normal',initialMs:0,ready:'[data-carts-scene="field"]',shell:'.greenhouse-switch-carts',input:cartsShort.slice(0,10),phase:'data-carts-phase',witness:{'data-carts-locks':'1','data-carts-red':'18','data-carts-blue':'16','data-carts-fuses':'3'},evidence:'First physical rail-link exchange: the two cart positions have interchanged and neither seed tray is parked yet.'};
export function cartsDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-carts-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,k);return Number(v);};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'actual greenhouse '+k+'='+v);
 async function press(k){const up=await hold(k);try{await advance(52);}finally{await up();}await advance(45);}
 async function route(keys){for(const k of keys)await press(k);}
 async function solve(stage=-1){await route(stage<0?cartsShort:cartsFull[stage]);await want('phase',1);await want('red',await n('docka'));await want('blue',await n('dockb'));assert.equal(await n('locks'),await n('needed'));}
 async function wrongPosition(){const p=await n('red'),q=await n('blue');await press(32);await want('fuses',2);await want('red',p);await want('blue',q);await want('locks',0);}
 async function exchange(){await route(cartsShort.slice(0,9));const p=await n('red'),q=await n('blue');await press(32);await want('locks',1);await want('red',q);await want('blue',p);await want('phase',0);}
 async function fail(){for(let m=await n('fuses')-1;m>=0;m--){await press(32);await want('fuses',m);}await want('phase',2);}
 return {read,n,want,press,route,solve,wrongPosition,exchange,fail};
}
