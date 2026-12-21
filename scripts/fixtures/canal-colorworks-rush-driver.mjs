import assert from 'node:assert/strict';
export const canalSave='learning-rogue:canal-colorworks:v1';
export const canalKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function canalDriver({host,hold,reach,advance}){
 const attr=name=>host.getAttribute('data-canal-'+name);
 const want=(name,v)=>reach(async()=>await attr(name)===String(v),'Canal '+name+'='+v);
 const n=async name=>{const raw=await attr(name);assert.match(raw??'',/^\d+$/,'Canal observed '+name);return +raw;};
 const press=async(bits,duration=57)=>{const release=await hold(bits);try{await advance(duration);}finally{await release();}await advance(48);};
 const select=async value=>{for(let i=0;i<4&&await n('selected')!==value;i++)await press(2);await want('selected',value);};
 const dye=async value=>{await select(value);await press(16);await want('dye',value);};
 const sequence=async colors=>{for(const c of colors)await dye(Number(c));};
 return {attr,n,want,press,select,dye,sequence};
}
