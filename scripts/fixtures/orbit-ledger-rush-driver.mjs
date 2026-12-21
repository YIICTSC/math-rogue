import assert from 'node:assert/strict';
export const ledgerSave='learning-rogue:orbit-ledger:v1';
export const ledgerKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function ledgerDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-ledger-'+k);
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Orbit Ledger '+k+'='+v);
 const n=async k=>{const raw=await attr(k);assert.match(raw??'',/^-?\d+$/,'Ledger observed '+k);return +raw;};
 const press=async(bit,duration=57)=>{const release=await hold(bit);try{await advance(duration);}finally{await release();}await advance(48);};
 const select=async value=>{for(let i=0;i<8&&await n('cursor')!==value;i++)await press(2);await want('cursor',value);};
 const place=async(bay,tile)=>{await press(bay?8:4);await want('bay',bay);await select(tile);await press(16);};
 const route=async pattern=>{for(const [bay,tiles] of pattern.entries())for(const tile of tiles)await place(bay,tile);};
 return {attr,n,want,press,select,place,route};
}
