import assert from 'node:assert/strict';
import {relayRoute} from './satellite-relay-route.mjs';

export const relaySave='learning-rogue:satellite-relay:v1';
export function relayRushDriver({host,hold,reach}){
 const attr=k=>host.getAttribute('data-relay-'+k);
 const want=(k,w)=>reach(async()=>await attr(k)===String(w),'relay '+k+'='+w);
 async function number(k){
  const value=await attr(k);assert(value!==null&&/^-?\d+$/.test(value),'actual relay value '+k+'='+value);
  return Number(value);
 }
 async function at(t){
  return reach(async()=>{const v=await attr('tick');return v!==null&&/^\d+$/.test(v)&&Number(v)>=t;},
    'relays native tick '+t,1120);
 }
 async function press(mask,ticks=2){
  const start=await number('tick');const release=await hold(mask);
  try{
   await reach(async()=>{
    const v=await attr('tick'),phase=await attr('phase');
    return v!==null&&/^\d+$/.test(v)&&(Number(v)>=start+ticks||phase!==null&&phase!=='0'&&Number(v)>start);
   },'real relay '+mask+' held from tick '+start);
  }finally{await release();}
  const after=await number('tick'),phase=await attr('phase');
  if(phase==='0'){assert.equal(after,start+ticks,'real input is sampled for its full motion');await at(after+2);}
  else assert(after>start&&after<=start+ticks,'terminal relay may stop at the first real native press');
 }
 async function observe(){
  return host.evaluate(e=>{
   const data=e.dataset;const v=(n)=>{
    const x=data['relay'+n];if(x===undefined||!/^-?\d+$/.test(x))throw Error('missing native frame '+n);return Number(x);
   };
   const objects=(s)=>s.split(';').map(x=>x.split(':').map(Number));
   return {x:v('X'),y:v('Y'),target:[v('Gx'),v('Gy'),v('Gform')],form:v('Form'),done:v('Done'),
    stable:v('Stable'),debris:objects(data.relayDebris),nodes:objects(data.relayNodes)};
  });
 }
 async function approach(){
  const route=await observe(),[gx,gy]=route.target;
  for(const [key,ticks] of relayRoute(route.x,route.y,gx,gy,route.debris))await press(key,ticks);
  const now=await observe();assert(Math.abs(now.x-gx)<=2&&Math.abs(now.y-gy)<=2,'real movement reached both visible relays');
 }
 async function align(){
  await approach();
  const g=await number('gform');
  for(let i=0;i<3&&await number('form')!==g;i++)await press(32);
  await want('form',g);await want('stable',7);
 }
 async function lock(){
  const old=await number('done');await press(16);await want('done',old+1);
 }
 return {attr,want,number,at,press,observe,approach,align,lock};
}
