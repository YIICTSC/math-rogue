import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const dir=await mkdtemp(join(tmpdir(),'hollow-palette-'));
try {
  const root=resolve('src/mini-games/after-school-rush/pocket/hollow');
  const prior=process.env.HOLLOW_BASELINE_RENDERER;
  const exportsText=[
    'export {hollowSnapshot} from '+JSON.stringify(join(root,'hollowCore.ts')),
    'export {renderHollow} from '+JSON.stringify(join(root,'hollowVisual.ts')),
    prior?'export {renderHollow as baseline} from '+JSON.stringify(prior):'',
  ].join(';\n');
  const bundle=join(dir,'painter.mjs');
  await build({stdin:{contents:exportsText,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:bundle});
  const {hollowSnapshot,renderHollow,baseline}=await import(pathToFileURL(bundle));
  const bytes=await readFile(process.argv[2]??'public/arcade/hollow-pilot/core.wasm');
  const {instance:{exports:core}}=await WebAssembly.instantiate(bytes,{env:{host_cos:Math.cos}});
  const tick=(n,held=0)=>{for(let j=0;j<n;j++)core.hollow_tick(held);};
  const samples=[];
  const capture=(name,override)=>samples.push({name,override,game:hollowSnapshot(core)});
  core.hollow_reset(1);capture('ready');tick(120);capture('moving');tick(174,2);capture('refuge');capture('paused','PAUSE');
  tick(337);capture('safe','CLEAR');
  core.hollow_reset(1);tick(120);tick(511,2);capture('crushed');tick(480);capture('retry');
  const trace=(render,state,override,mode)=>{
    const commands=[];const ctx={fillStyle:'',fillRect(...r){commands.push([...r,this.fillStyle]);}};
    render(ctx,state,override,mode);return commands;
  };
  function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
  function light(hex){return rgb(hex).map(c=>c/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
  const contrast=(f,g)=>(Math.max(light(f),light(g))+.05)/(Math.min(light(f),light(g))+.05);
  assert(contrast('#d3dfb8','#35413c')>6,'chalk shelter rims stay prominent');
  assert(contrast('#aeb694','#2a3829')>5,'floor geometry stays clear to read');
  assert(light('#d3dfb8')-light('#aeb694')>.15,'shelter and normal rim lightness differ without relying on hue');
  assert(contrast('#f6e9b3','#080e0d')>12,'pixel HUD stays crisp');
  // Filled from real pinned kernel and the exact established monochrome renderer.
  const priorFingerprints={
  "ready": "e2f917ad23a3f9349d7bc57b97a4fef874d92018c48e5c2d6f0cc40e5e6fef91",
  "moving": "753da0a7e5683991d78ec6b82259782c501d2d02aa35506b5921154c374de2ae",
  "refuge": "1a966fa9b336077117e0da23d3117c80120ce302df3bafe2a43dc3e5c9838550",
  "paused": "8a052df476e0107baf9f6e2ffe979a9aa7bf9e78d67abbcc37ffffd6475d073c",
  "safe": "bf7e9c892487c50146fc0ec0ed1d7e880e31f791ec8e7c3384c6292a5aac91fe",
  "crushed": "814dd544c9dc7a551350a2b0bef3e691a3f25722719cbb5c3c88aa1fc9cbc7b1",
  "retry": "1a59f426234c53bf63df05b9c844a747f0728882eee136e79c12ca1cf81258e0"
};
  for(const {name,override,game} of samples){
    const implicit=trace(renderHollow,game,override);
    const mono=trace(renderHollow,game,override,'original');
    const color=trace(renderHollow,game,override,'pocket');
    assert.deepEqual(implicit,mono,name+' defaults to the exact grayscale mode');
    if(baseline)assert.deepEqual(mono,trace(baseline,game,override),name+' exact prior renderer commands');
    const fingerprint=createHash('sha256').update(JSON.stringify(mono)).digest('hex');
    if(!baseline)assert.equal(fingerprint,priorFingerprints[name],name+' exact prior grayscale fingerprint');
    assert.deepEqual(color.map(x=>x.slice(0,4)),mono.map(x=>x.slice(0,4)),name+' identical geometry and dither');
    assert(new Set(color.map(x=>x[4]).filter(h=>new Set(rgb(h)).size>1)).size>=8,name+' genuinely colored LCD');
    console.log(name,fingerprint);
  }
  console.log('PASS prior monochrome palette, Pocket luminance and unchanged source geometry');
}finally{await rm(dir,{recursive:true,force:true});}
