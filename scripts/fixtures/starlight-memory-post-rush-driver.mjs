export const memoryPostSave='learning-rogue:starlight-memory-post:v1';
export const memoryKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function memoryPostDriver({host,hold,advance,reach}){
 const raw=k=>host.getAttribute('data-smp-'+k);
 const want=(k,x,n=240)=>reach(async()=>await raw(k)===String(x),'Memory Post '+k+'='+x,n);
 const n=async k=>{const x=await raw(k);if(x===null||!Number.isSafeInteger(Number(x)))throw Error('missing or invalid Memory Post '+k);return Number(x);};
 async function press(bit){
  const lift=await hold(bit);
  try{await advance(68);}finally{await lift();}
  await advance(49);
 }
 const keys={L:1,R:2,U:4,D:8};
 async function walk(path,start=0){
  for(const [i,dir] of [...path].entries()){await press(keys[dir]);await want('cursor',start+i+1,15);}
 }
 async function ready(){
  const mode=await n('mode');
  if(mode===0){
   const remaining=(await n('preview'))-(await n('phase-tick'));
   if(remaining>4)await advance((remaining-3)*33);
  }
  await want('mode',1,35);
 }
 return {want,n,press,walk,ready,first:'RUURRDRUR',second:'RRUULURRRDRUR',fullOne:'DRRURRU',fullTwo:'RURDRURR'};
}
