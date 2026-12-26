import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {AlbumReference,fields,measure,maskPixels,foliage,readCore} from './fixtures/foliage-album-reference.mjs';
import {makeAlbumDriver,sub,shot} from './fixtures/foliage-album-driver.mjs';
const [native,wasm]=process.argv.slice(2);if(!native||!wasm)throw Error('native and wasm paths required');
const {instance:{exports:e}}=await WebAssembly.instantiate(readFileSync(wasm));assert.equal(e.photo_fields(),fields.length);
const commands=[],expect=[];let oracle,steps=0,random=0x200a;
function checkpoint(command,values){commands.push(command);expect.push(values.join(','));}
function same(label){const a=Array.from({length:fields.length},(_,i)=>e.photo_get(i)),b=oracle.snapshot();assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.equal(a[i],b[i],label+' '+fields[i]);checkpoint(label,b);steps++;return readCore(e);}
function begin(stage,short=true,host=true){oracle=new AlbumReference(stage,short,host);e.photo_begin(stage,+short,+host);return same('B '+stage+' '+(+short)+' '+(+host));}
function tick(held=0,edge=0){assert.equal(e.photo_tick(held,edge),oracle.tick(held,edge));return same('T '+held+' '+edge);}
const driver=makeAlbumDriver(()=>readCore(e),tick);
const rand=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random;};
// Full exact mask, frame crop, and occluder facts, independent point enumeration.
let witnessMask,witnessFoliage,qualityChecks=0;
for(let stage=0;stage<9;stage++)for(let shape=0;shape<4;shape++){
 const pixels=maskPixels(shape);
 assert.deepEqual([Math.min(...pixels.map(p=>p[0])),Math.max(...pixels.map(p=>p[0])),Math.min(...pixels.map(p=>p[1])),Math.max(...pixels.map(p=>p[1]))],[-4,4,-4,4]);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)assert.equal(e.photo_mask(shape,x,y),+(pixels.some(([dx,dy])=>dx===x-4&&dy===y-4)));
 for(let i=0;i<125;i++){
  const sx=20+rand()%151,sy=8+rand()%28,cx=18+rand()%156,cy=12+rand()%20;
  const m=measure(stage,shape,sx,sy,cx,cy);assert.equal(e.photo_measure(stage,shape,sx,sy,cx,cy),m.packed);
  checkpoint('M '+[stage,shape,sx,sy,cx,cy].join(' '),[m.packed]);qualityChecks++;
 }
}
for(let x=28;x<158;x++)for(let y=15;y<31;y++){
 const m0=measure(0,0,x,y,x,y),m1=measure(1,0,x,y,x,y),m2=measure(0,1,x,y,x,y);
 if(!witnessFoliage&&m0.quality!==m1.quality&&m0.total===m1.total&&m0.visible<m0.total&&m1.visible<m1.total)witnessFoliage={x,y,m0,m1};
 if(!witnessMask&&m0.quality!==m2.quality&&m0.visible<m0.total&&m2.visible<m2.total)witnessMask={x,y,m0,m2};
}
assert(witnessMask&&witnessFoliage,'same bbox distinct masks and same subject frame distinct foliage scoring');
for(const w of [witnessMask,witnessFoliage]){assert.equal(e.photo_measure(0,0,w.x,w.y,w.x,w.y),w.m0.packed);}
assert.equal(e.photo_measure(1,0,witnessFoliage.x,witnessFoliage.y,witnessFoliage.x,witnessFoliage.y),witnessFoliage.m1.packed);
assert.equal(e.photo_measure(0,1,witnessMask.x,witnessMask.y,witnessMask.x,witnessMask.y),witnessMask.m2.packed);
const crop=measure(0,0,56,20,35,20);assert(crop.visible<crop.total&&crop.visible>0,'partial crop retains entire denominator');
assert.equal(e.photo_measure(0,0,56,20,35,20),crop.packed);
// All eight actual original boards and short. No debug state or forced outcome.
const wins=[];
for(let stage=0;stage<=8;stage++){
 begin(stage,stage===8,true);let s=await driver.finish();assert.equal(s.phase,1,'real clear '+stage);assert.equal(s.marks,s.goal);assert.equal(s.markBits,(1<<s.count)-1);assert(s.film>0&&s.score>0);wins.push({stage,age:s.age,shots:s.shots,score:s.score});
 for(let i=0;i<s.shots;i++){assert(shot(s,i,'CamX')>0);assert(shot(s,i,'Score')>0);}
 const terminal=e.photo_get(2);tick(2,32);assert.equal(e.photo_get(2),terminal,'terminal immutable');const last=s.reviewIndex;s=tick(0,1);assert.equal(s.reviewIndex,last-1);assert.equal(s.age,terminal);s=tick(0,2);assert.equal(s.reviewIndex,last);
}
// Patience vs movement, progressively real pose/coverage; not cosmetic.
begin(0,true,true);await driver.aim(0);let s=readCore(e);assert(sub(s,0,'State')!==2);const hiddenQ=sub(s,0,'Qual');
for(let i=0;i<34;i++){s=tick(i%2?1:2,0);assert(sub(s,0,'State')!==2,'moving interrupts emergence');}
s=await driver.observe(0);assert.equal(sub(s,0,'State'),2);assert(sub(s,0,'Qual')>hiddenQ);const emergedX=sub(s,0,'X');
s=await driver.wait(v=>sub(v,0,'State')===3,30);assert(sub(s,0,'Gaze')===0);
s=await driver.wait(v=>sub(v,0,'State')===0,20);assert(sub(s,0,'X')!==emergedX&&sub(s,0,'Cool')>0);
await driver.observe(0);for(let i=0;i<3;i++)s=tick(i%2?1:2,0);assert.equal(sub(s,0,'State'),3,'actual moved viewfinder spooks a bold subject');
begin(0,true,true);await driver.observe(0);s=tick(0,32);assert.equal(s.marks,1);const film=s.film,score=s.score;
for(let i=0;i<8;i++)s=tick(32,0);assert.equal(s.film,film,'held shutter is not a new exposure');
s=tick(0,16);assert.equal(s.review,1);const oldAge=s.age;s=tick(2,32);assert.equal(s.film,film);assert.equal(s.age,oldAge,'review does not consume exposure or world tick');s=tick(0,16);assert.equal(s.review,0);
while(!s.phase){s=tick(0,32);assert.equal(s.marks,1,'same subject never completes the distinct goal');assert.equal(s.score,score,'duplicate never adds score');}
assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.film,0);assert.equal(s.shots,s.maxFilm);
begin(0,true,true);s=await driver.missAll();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.marks,0);assert.equal(s.score,0);
for(let i=0;i<s.shots;i++)assert.equal(shot(s,i,'Flags'),0,'missed exposure is recorded');
begin(0,true,true);for(let i=0;i<1700;i++)s=tick();assert.equal(s.phase,0);assert.equal(s.film,s.maxFilm);s=await driver.finish();assert.equal(s.phase,1);assert(s.age>1500,'true late Jikkuri clear, no host deadline');
begin(0,true,false);for(let i=0;i<1500;i++)s=tick();assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.film,s.maxFilm,'standalone fallback different from film failure');
// Repeat random legal input, stage diversity, book open/close and primitive traces.
for(let run=0;run<35;run++){begin(run%9,run%9===8,true);for(let k=0;k<480;k++){let n=rand(),h=[0,1,2,4,8,5,10,32][n%8],edge=n%89===0?16:n%29===0?32:n%17===0?1:n%23===0?2:0;s=tick(h,edge);if(s.phase)break;}}
const raw=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:160*1024*1024});assert.equal(raw.status,0,raw.stderr);const rows=raw.stdout.trimEnd().split('\n');assert.equal(rows.length,expect.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],expect[i],'native vs WASM/reference '+i+' '+commands[i]);
console.log('Foliage actual distinct masks/occlusion/crop, patience/movement/watch retreat, album/finite exposures/repeat/duplicates, all 8 + short, late host untimed:',{steps,fields:fields.length,qualityChecks,witnessMask,witnessFoliage,crop,wins});
