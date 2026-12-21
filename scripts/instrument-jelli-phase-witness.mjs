import {readFile,writeFile} from 'node:fs/promises';
const file='scripts/test-pocket-seventeenth-wave-rush-browser.mjs';
let text=await readFile(file,'utf8');
function exactly(old,changed){
 if(text.split(old).length!==2)throw Error('Native trace patch target not unique: '+old.slice(0,100));
 text=text.replace(old,changed);
}
exactly("  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));", String.raw`  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  if(mode.type==='jelliboi'){
   p.on('request',req=>{if(req.url().includes('/arcade/jelliboi-pilot/core.wasm'))console.log('JELLI REQUEST',width,height,req.url());});
   await p.addInitScript(()=>{
    globalThis.__jelliBlackBox=[];
    const original=WebAssembly.instantiate;
    WebAssembly.instantiate=async (...args)=>{
     const result=await Reflect.apply(original,WebAssembly,args);
     const origin=result?.instance?.exports;
     if(!origin?.jb_tick)return result;
     const read=origin.jb_read;
     const fields=()=>[read(0),read(1),read(4),read(5),read(6),read(10),read(12),read(15),read(20)];
     const events=globalThis.__jelliBlackBox;
     return {module:result.module,instance:{exports:{
      ...origin,
      jb_reset(...args){origin.jb_reset(...args);events.push({reset:args,after:fields()});},
      jb_tick(mask){const phase=read(0);origin.jb_tick(mask);if(phase!==read(0))events.push({phase,mask,after:fields()});},
     }}};
    };
   });
  }`);
exactly("   if(fullControls)assert.equal(result.phase,4,'full Lantern Tide actual terminal state '+JSON.stringify(result));", String.raw`   if(fullControls){
    console.log('JELLI ACTUAL FULL TRACE',JSON.stringify({width,height,touch,expected:[4,1,1,108],observed:result,fullSave:await jellyMemory(),
     phaseTape:await p.evaluate(()=>globalThis.__jelliBlackBox),embedded:await host.getAttribute('data-jl-embedded')}));
    assert.equal(result.phase,4,'full Lantern Tide actual terminal state '+JSON.stringify(result));
   }`);
await writeFile(file,text);
