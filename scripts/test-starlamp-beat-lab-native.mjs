import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm,source,license]=process.argv.slice(2);
if(!native||!wasm||!source||!license)throw Error('native, wasm, source and license are required');
const text=readFileSync(source,'utf8').split('\n').slice(364,424).join('\n');
for(const token of ['get_ticks_to_hit(ticks_curr)','GOOD_EARLY','GOOD_LATE','case MISS','case GREAT','justPressed(note_curr->button)'])assert(text.includes(token));
const author=readFileSync(license);assert.deepEqual(author,readFileSync('public/arcade/starlamp-beat-lab/COPYING.txt'));
for(const token of ['title and logo','sprite source code','WITHOUT MODIFICATION ONLY','Exception 3','without modification'])assert(author.toString('utf8').includes(token),token);
const bytes=readFileSync(wasm),module=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(module),[]);
const g=(await WebAssembly.instantiate(module)).exports;
const calls=[],returned=[];let judgments=0;
const oracle=(x,t,w)=>t<0||w<t||w>25?0:x<-w?-1:x>w?0:Math.abs(x)<=t?2:1;
for(let x=-50;x<=50;++x)for(let t=-1;t<=9;++t)for(let wide=0;wide<=27;++wide){
 const want=oracle(x,t,wide);++judgments;calls.push('j '+x+' '+t+' '+wide);returned.push(String(want));
 assert.equal(g.rb_judge(x,t,wide),want,JSON.stringify([x,t,wide]));
}
const get=f=>g.rb_get(f),out=()=>Array.from({length:25},(_,i)=>get(i)).concat(Array.from({length:get(14)},(_,i)=>[0,1,2].map(k=>g.rb_note(i,k))).flat()).join(',');
function start(k,m,w){g.rb_begin(k,m,w);calls.push('b '+k+' '+m+' '+w);returned.push(out());}
function step(bits=0){g.rb_tick(bits);calls.push('t '+bits);returned.push(out());}
function tape(){return Array.from({length:get(14)},(_,i)=>[g.rb_note(i,0),g.rb_note(i,1)]);}
function prepare(track,mode,wide){
 start(track,mode,wide);const n=tape();
 assert.equal(new Set(n.map(a=>a.join(','))).size,n.length,'different lanes on any authored chord are independent');
 assert(n.every(([t,k],i)=>Number.isInteger(t)&&[1,2,4,8,16,32].includes(k)&&(i===0||t>=n[i-1][0])));
 return n;
}
function run(notes,delta,wrong=false){
 const map=new Map();for(const [t,k] of notes){map.set(t+delta,(map.get(t+delta)??0)|(wrong?(k===1?2:k>>1):k));}
 for(let i=1;i<=get(19);++i)step(map.get(i)??0);
}
let chordTotal=0;
for(const wide of [0,1]){
 for(let course=0;course<6;++course){
  const notes=prepare(course,0,wide);assert(notes.length>=23);assert(get(19)>750);
  chordTotal+=notes.length-new Set(notes.map(n=>n[0])).size;run(notes,0);
  assert.equal(get(0),1);assert.equal(get(7),notes.length);assert.equal(get(9),notes.length);assert.equal(get(8),0);assert.equal(get(15),1);
 }
 const trial=prepare(0,1,wide);assert.equal(trial.length,8);assert.equal(get(13),6);assert.equal(get(19),92+28*10+(wide?13:8)+55);
 run(trial,0);assert.equal(get(0),1);assert.equal(get(15),1);assert.equal(get(7),8);
 const wideTest=prepare(0,1,wide);run([wideTest[0]],-11);assert.equal(get(7),wide?1:0);assert.equal(get(15),wide?1:0);
}
assert(chordTotal>=24,'later courses contain simultaneous shapes');
start(0,1,0);run([],0);assert.equal(get(0),2);assert.equal(get(8),8);assert.equal(get(15),0);
const wrong=prepare(0,1,0);for(let i=1;i<=get(19);++i)step(i===wrong[0][0]?32:0);
assert.equal(get(0),2);assert.equal(get(7),0);assert.equal(get(15),0);
const pract=prepare(0,2,0);assert.equal(pract.length,12);run(pract,0);assert.equal(get(0),1);
for(const delta of [-8,-4,4,8,9,35]){
 const t=prepare(0,1,0)[0];run([t],delta);
 assert.equal(get(7),Math.abs(delta)<=8?1:0);assert.equal(get(9),Math.abs(delta)<=4?1:0);
}
const r=spawnSync(native,[],{input:calls.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(r.status,0,r.stderr);const got=r.stdout.trim().split('\n');
assert.equal(got.length,returned.length);for(let i=0;i<got.length;++i)assert.equal(got[i],returned[i],calls[i]+' frame '+i);
console.log('PASS Starlamp scope: '+bytes.length+' bytes, zero imports; '+judgments+' window boundaries; '+(got.length-judgments)+' native/WASM frames; six original songs, chords, wider mode, misses, short and practice.');
