import assert from 'node:assert/strict';
export const prismSave='learning-rogue:prism-seal-bench:v1';
export const prismKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function prismDriver({host,hold,reach,advance}){
 const attr=name=>host.getAttribute('data-prism-'+name);
 const want=(name,v)=>reach(async()=>await attr(name)===String(v),'Prism '+name+'='+v);
 const n=async name=>{const raw=await attr(name);assert.match(raw??'',/^\d+$/,'Prism observed '+name);return +raw;};
 const press=async(bits,duration=57)=>{const release=await hold(bits);try{await advance(duration);}finally{await release();}await advance(48);};
 const path=async seq=>{for(const ch of seq)await press({L:1,R:2,U:4,D:8}[ch]);};
 const stamp=async(seq,count)=>{await path(seq);assert.equal(await n('square'),await n('target'),'physically reach the seal');
  assert.equal(await n('top'),await n('want-top'));assert.equal(await n('north'),await n('want-north'));
  await press(16);await want('sealed',count);};
 return {attr,n,want,press,path,stamp};
}
