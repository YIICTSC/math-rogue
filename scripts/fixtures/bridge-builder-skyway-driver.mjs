export const bridgeSave='learning-rogue:bridge-builder-skyway:v1';
export const bridgeKeys={16:'z',32:'x'};
export function bridgeDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-bridge-'+k),n=async k=>Number(await value(k));
 const wait=async(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async bit=>{const release=await hold(bit);await advance(34);await release();await advance(34)};
 const center=async()=>await n('next')+Math.floor(await n('width')/2)-await n('pivot')+1;
 async function extend(want){
  const release=await hold(16);await wait('phase',1);
  if(want>=5)await advance((want-4)*50);
  await reach(async()=>await n('length')>=want,'bridge length '+want);if(await n('length')!==want)throw Error('missed precise hold: '+await n('length')+' vs '+want);
  return release;
 }
 async function lay(want){const r=await extend(want);await r();await wait('phase',2);}
 async function crossing(want){
  const before=await n('crossed');await lay(want??await center());await advance(1800);
  await reach(async()=>await n('status')!==0||await n('crossed')>before,'crossing result');
  if(await n('status')===0)await wait('phase',0);
 }
 return {value,n,wait,press,center,extend,lay,crossing};
}
