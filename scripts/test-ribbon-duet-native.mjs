import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {courts,thresholds} from './fixtures/ribbon-duet-courts.mjs';
const [exe,wasm]=process.argv.slice(2);
const bytes=readFileSync(wasm), mod=new WebAssembly.Module(bytes), port=new WebAssembly.Instance(mod).exports;
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const tape=[],proof=[];
const stamp=()=>proof.push(Array.from({length:21},(_,j)=>port.duet_get(j)));
const begin=(stage,trial)=>{port.duet_begin(stage,trial);tape.push('0 '+stage+' '+Number(trial));stamp();};
const tick=k=>{const p=port.duet_tick(k);tape.push('1 '+k+' 0');stamp();return p;};
const g=k=>port.duet_get(k);
const width=(stage,short)=>short?10:stage<3?9:8;
const cueWindow=([form,beat],stage,short)=>{const last=beat-(form===16?5:form===32?10:0);return [last-width(stage,short)+1,last];};
function attempt(stage,short,mode){
 const idx=short?0:stage+1,court=courts[idx]; begin(stage,short);
 let expected=0,streak=0,points=0,peak=0;
 for(const [idxCue,cue] of court.entries()){
  const [form,beat,feint]=cue,[from,until]=cueWindow(cue,stage,short);
  const use=mode==='perfect'?until:mode==='first'?from:mode==='sloppy'&&idxCue===0?from:-1;
  assert.equal(g(3),idxCue);assert.equal(g(10),form);assert.equal(g(19),from);assert.equal(g(20),until);
  for(let at=0;at<=beat+16;at++){
   assert.equal(g(2),at);
   let input=0;
   if(at===use)input=form;
   if(mode==='wrong'&&at===from)input=form===1?2:1;
   if(mode==='held')input=form;
   if(mode==='false'&&at===beat-24&&feint){assert.equal(g(13),feint);input=feint;}
   if(mode==='late'&&at===until+2)input=form;
   if(mode==='simultaneous'&&at===from)input=48;
   tick(input);
   if(at===use&&at<beat)assert.equal(g(5),expected,'a selected action must resolve, not instantly discover');
   if(at===beat){
    if(use>=0){expected++;streak++;peak=Math.max(peak,streak);points+=100+streak*10+(use===until?25:0);}
    else streak=0;
    assert.equal(g(5),expected);assert.equal(g(7),points);assert.equal(g(8),streak);assert.equal(g(9),peak);
   }
  }
 }
 assert.equal(g(0),expected>=thresholds[idx]?1:3);
}
for(let stage=0;stage<8;stage++) for(const mode of ['perfect','first','idle','wrong','held','false','sloppy','late','simultaneous']) attempt(stage,false,mode);
for(const mode of ['perfect','first','idle','wrong','sloppy','late','simultaneous'])attempt(0,true,mode);
let prng=5138243;
for(let stage=0;stage<8;stage++){begin(stage,false);for(let i=0;i<200;i++){prng=(Math.imul(prng,1664525)+1013904223)>>>0;tick(prng>>>26);}}
const run=spawnSync(exe,{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:12*1024*1024});
assert.equal(run.status,0,run.stderr);const baseline=run.stdout.trim().split('\n');assert.equal(baseline.length,proof.length);
baseline.forEach((l,i)=>assert.deepEqual(l.trim().split(/ +/).map(Number),proof[i],'transition row '+i));
console.log('Ribbon Duet authored courts: 8 full + 1 short, clear windows/both extremes, turn order, duration, false/late/hold/multi-key negatives');
console.log('Ribbon Duet exact engine parity: '+proof.length+' transitions; '+bytes.length+' bytes, zero WASM imports');