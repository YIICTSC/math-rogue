import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {HERO_SLUGS} from '../src/mini-games/school-clash/roster.ts';
import {SPECIALS} from '../src/mini-games/school-clash/engine.ts';
import {PAIR_ASSISTS,pairPaths} from '../src/mini-games/school-clash/pairAssist.ts';
import {VFX_RECTS} from '../src/mini-games/school-clash/VfxAtlas.generated.ts';
import legacyDialogues from '../src/mini-games/school-clash/pairDialogue.json' with {type:'json'};
import dialogues from '../src/mini-games/school-clash/pairDialogueExpansion.json' with {type:'json'};
import durations from '../src/mini-games/school-clash/pairAssistExpansionDurations.json' with {type:'json'};
const hashes=new Set(),paths=new Set(),receipts=new Map(),referenceHashes=new Map();let asrMatches=0,phoneticReviews=0;
for(const [kind,count] of [['combat',54],['dialogue',408],['combo',102]]){
 const list=JSON.parse(await readFile('assets/school-clash/expansion-'+kind+'-voice-manifest.json','utf8'));
 assert.equal(Object.keys(list).length,count);
 for(const r of Object.values(list)){
  assert.equal(r.model,'Aratako/Irodori-TTS-v5-Small-MF');assert.equal(r.device,'cpu');assert.equal(r.codec,'cpu');assert.equal(r.silentcipher,true);assert.equal(r.steps,4);assert.equal(r.local_decode.hard_end_flag,false);assert.ok(r.asr.transcript?.length>0);assert.ok(r.text?.length>0);if(r.qa_status==='independent_asr_match')asrMatches++;else{const review=r.reviewed_reading;assert.ok(review&&review.text===r.text&&review.expected_reading===review.recognized_reading&&review.basis?.length>0,r.path+' unresolved pronunciation review');phoneticReviews++;}assert.ok(r.path.startsWith('public/sfx/school-clash-'));
  assert.ok(!receipts.has(r.path));receipts.set(r.path,r);
  for(const [source,sha]of Object.entries(r.refs)){if(referenceHashes.has(source))assert.equal(referenceHashes.get(source),sha);else referenceHashes.set(source,sha);}
 }
}
assert.equal(receipts.size,564);assert.equal(asrMatches,530);assert.equal(phoneticReviews,34);assert.equal(referenceHashes.size,108);
for(const [path,sha] of referenceHashes){const b=await readFile(path);assert.equal(createHash('sha256').update(b).digest('hex'),sha,path+' retained original voice reference');}

async function file(path){const b=await readFile('public/'+path),h=createHash('sha256').update(b).digest('hex');assert.ok(b.length>1000,path);assert.ok(!hashes.has(h),path+' duplicate');hashes.add(h);paths.add(path);return b;}
async function grid(path,cols,rows,cell,baseline){const b=await file(path),m=await sharp(b).metadata();assert.equal(m.width,cols*cell,path);assert.equal(m.height,rows*cell,path);assert.ok(m.hasAlpha);const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});const cells=new Set();for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let minY=cell,maxY=-1,clear=0,strong=0,bleed=0;const slices=[];for(let v=0;v<cell;v++){const offset=((y*cell+v)*info.width+x*cell)*4;slices.push(data.subarray(offset,offset+cell*4));for(let u=0;u<cell;u++){const alpha=data[offset+u*4+3];if(alpha===0)clear++;if(alpha>=24){strong++;minY=Math.min(minY,v);maxY=Math.max(maxY,v);if(u<3||u>=cell-3||v<3||v>=cell-3)bleed++;}}}assert.ok(strong>150&&clear>1000,path+' cell occupancy');assert.equal(bleed,0,path+' spill');if(baseline)assert.ok(maxY>=239&&maxY<=251,path+' grounded '+maxY);const h=createHash('sha256').update(Buffer.concat(slices)).digest('hex');assert.ok(!cells.has(h),path+' repeated frame');cells.add(h);}return b;}
function vorbisSeconds(b,path){
 const ident=b.indexOf(Buffer.from([1,118,111,114,98,105,115]));assert.ok(ident>=0&&ident<128,path+' Vorbis identification');
 const rate=b.readUInt32LE(ident+12);assert.equal(rate,24000,path+' decoded source rate');
 let offset=0,last=0n;while(offset+27<=b.length){assert.equal(b.subarray(offset,offset+4).toString(),'OggS',path+' page');const segments=b[offset+26],end=offset+27+segments;assert.ok(end<=b.length);let bytes=0;for(let i=offset+27;i<end;i++)bytes+=b[i];const granule=b.readBigUInt64LE(offset+6);if(granule!==0xffffffffffffffffn)last=granule;offset=end+bytes;}
 assert.equal(offset,b.length,path+' page lengths');const seconds=Number(last)/rate;assert.ok(seconds>.15&&seconds<12,path+' valid physical duration');return seconds;
}
async function voice(path,text,speaker){const b=await file(path),receipt=receipts.get('public/'+path);assert.ok(receipt,path+' provenance');assert.equal(receipt.sha256,createHash('sha256').update(b).digest('hex'),path);assert.equal(receipt.bytes,b.length,path);if(text!==undefined)assert.equal(receipt.text,text,path+' actual Japanese subtitle');if(speaker!==undefined)assert.equal(receipt.speaker,speaker,path+' actual speaker');assert.equal(b.subarray(0,4).toString(),'OggS',path);const seconds=vorbisSeconds(b,path);assert.ok(seconds<=(path.includes('pair-assists')?5.2:path.includes('pair-stories')?12:6),path+' within runtime duration');return seconds;}
for(let i=6;i<12;i++){
 const h=HERO_SLUGS[i],base='sprites/school-clash/'+h;
 await grid(base+'.webp',4,12,256,true);await grid(base+'-combo.webp',4,3,256,true);await grid(base+'-dash-throw.webp',4,2,256,true);await grid(base+'-walk.webp',4,2,256,true);
 const vfx=await grid('sprites/school-clash/vfx/'+SPECIALS[i].style+'.webp',3,3,320,false);assert.ok(vfx);
 const rects=VFX_RECTS[SPECIALS[i].style];assert.equal(rects.length,9);for(const [n,[x,y,w,h]] of rects.entries())assert.ok(w>4&&h>4&&x>=n%3*320&&x+w<=(n%3+1)*320&&y>=Math.floor(n/3)*320&&y+h<=(Math.floor(n/3)+1)*320);
 const p=await sharp(await file('sprites/school-clash/portraits/'+h+'.webp')).metadata();assert.ok(p.width>=256&&p.height>=256,base+' portrait');
 for(const action of ['ready','jump','attack','block','damage','super','assist','win','defeat'])await voice('sfx/school-clash-voices/'+h+'/'+action+'.ogg',undefined,h);
}
const pictures=new Set();
for(const [pair,script] of Object.entries(dialogues))for(const scene of ['opening','ending']){
 const path='sprites/school-clash/pair-stories/'+pair.split('-').sort().join('-')+'-'+scene+'.webp';
 if(!pictures.has(path)){pictures.add(path);const m=await sharp(await file(path)).metadata();assert.equal(m.width,1152,path);assert.equal(m.height,648,path);}
 for(let i=1;i<=2;i++){assert.ok(script[scene][i-1].length===3);await voice('sfx/school-clash-pair-stories/'+pair+'-'+scene+'-'+i+'.ogg',script[scene][i-1][0],pair.split('-')[i-1]);}
}
for(const p of PAIR_ASSISTS.filter(p=>p.composed)){
 const paths=pairPaths(p),actual=[await voice(paths.a,p.lines[0],HERO_SLUGS[p.members[0]]),await voice(paths.b,p.lines[1],HERO_SLUGS[p.members[1]])];
 const times=durations[p.id];assert.equal(times?.length,2,p.id+' measured duo timings');for(let n=0;n<2;n++)assert.ok(Math.abs(times[n]-actual[n])<=.002,p.id+' measured timing differs from final physical Ogg '+n);
}
assert.equal(pictures.size,102);
assert.equal(paths.size,702); // 36 individual image assets + 54 fighter voice +102 story art +408 story voice +102 duo voice
// Never reuse an existing dedicated image or voice as a crossover asset.
const legacyPaths=new Set();
for(let i=0;i<6;i++){
 const id=HERO_SLUGS[i],base='sprites/school-clash/'+id;
 for(const name of ['', '-combo','-dash-throw','-walk'])legacyPaths.add(base+name+'.webp');
 legacyPaths.add('sprites/school-clash/vfx/'+SPECIALS[i].style+'.webp');
 for(const action of ['ready','jump','super','assist','win'])legacyPaths.add('sfx/school-clash-voices/'+id+'/'+action+'.ogg');
}
for(const key of Object.keys(legacyDialogues))for(const scene of ['opening','ending']){
 legacyPaths.add('sprites/school-clash/pair-stories/'+key.split('-').sort().join('-')+'-'+scene+'.webp');
 for(let i=1;i<=2;i++)legacyPaths.add('sfx/school-clash-pair-stories/'+key+'-'+scene+'-'+i+'.ogg');
}
for(const p of PAIR_ASSISTS.filter(p=>!p.composed))for(const path of Object.values(pairPaths(p)))legacyPaths.add(path);
for(const path of legacyPaths){const h=createHash('sha256').update(await readFile('public/'+path)).digest('hex');assert.ok(!hashes.has(h),path+' duplicated by a new asset');}

console.log(JSON.stringify({actualCels:456+54,uniqueFiles:paths.size,storyIllustrations:102,storyVoices:408,duoVoices:102,combatVoices:54,independentAsrMatches:asrMatches,phoneticReviews,originalVoiceReferences:referenceHashes.size}));
