import assert from 'node:assert/strict';
import {solutions} from '../pocket-klondike-deals.mjs';
const key='learning-rogue:pocket-klondike-workshop:v1';
export function klonRushDriver({page,host,tap,reach}){
 const attr=k=>host.getAttribute('data-kc-'+k),num=async k=>Number(await attr(k));
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Klondike '+k+'='+v);
 const record=()=>page.evaluate(k=>localStorage.getItem(k),key);
 const pulse=bit=>tap(bit,45),cx=i=>i>=6?i-6:i>=2?i+1:i;
 async function cursor(pile,dep=0){
  for(let i=0;i<24;i++){
   const [cur,depth,lane,x]=await Promise.all([num('cursor'),num('depth'),num('lane'),num('x')]);
   if(cur===pile&&depth===dep)return;
   if(depth>0&&cur!==pile||cur===pile&&depth>dep){await pulse(4);continue;}
   const dx=(cx(pile)-x+7)%7;
   if(lane&&pile<6){await pulse(4);continue;}
   if(!lane&&pile>=6){await pulse(8);continue;}
   if(dx){await pulse(dx>3?1:2);continue;}
   if(cur===pile&&depth<dep){await pulse(8);continue;}
  }
  throw Error('real Klondike D-pad could not reach '+pile+'/'+dep+' from '+await num('cursor')+'/'+await num('depth'));
 }
 async function move(from,to,{depth=0,legal=true,selected}={}){
  await cursor(from,depth);await pulse(16);await want('picked',from);await cursor(to);
  const possible=(await attr('targets')||'').split(',').filter(Boolean).map(Number);
  assert.equal(possible.includes(to),legal,'LCD legal corners agree with genuine Klondike move '+from+' to '+to);
  const start=await num('moves');await selected?.();await pulse(16);await want('moves',start+Number(legal));
  if(!legal){await want('event',6);await want('picked',from);await pulse(32);await want('picked',-1);}
  else await want('picked',-1);
 }
 async function file(row,home){await cursor(row);await pulse(32);await want('home',home);}
 async function coords(){return await num('variant')?[9,11]:[6,8];}
 async function step(rule,selected){
  const [f,n,t,draw]=rule;
  for(let i=0;i<draw;i++){await cursor(0);await pulse(16);}
  const src=f===11?1:6+f,dst=t<7?6+t:2+t-7;
  await move(src,dst,{depth:n-1,selected});
 }
 return {attr,num,want,record,pulse,cursor,move,file,coords,step,dealScript:(n=0)=>solutions[n]};
}
