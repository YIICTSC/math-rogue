import assert from 'node:assert/strict';
import {readFile,stat,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';

const plan=JSON.parse(await readFile('scripts/fixtures/lantern-war-enemy-audit-plan.json','utf8'));
assert.equal(plan.length,366);
assert.equal(new Set(plan.map(x=>x.id)).size,366);
const manifest=JSON.parse(await readFile('public/android-asset-pack-manifest.json','utf8'));
const paths=new Map(Object.values(manifest.packs).flatMap(p=>p.files).map(f=>[f.path,f]));
const sha=x=>createHash('sha256').update(x).digest('hex');
const imgDir='lantern-enemy-audit';
await mkdir(imgDir,{recursive:true});
if(process.argv[2]==='portraits'){
 let num=0;
 const groups=new Map();
 for(const r of plan){
  const key=r.theme+'-'+r.kind+'-'+(r.vacation?'vacation':'standard');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
 }
 for(const [group,rs] of groups){
  for(let i=0;i<rs.length;i+=24){
   const slice=rs.slice(i,i+24),W=180,H=176,cols=6,rows=Math.ceil(slice.length/cols),tiles=[];
   for(const [k,r] of slice.entries()){
    const source=await readFile('public/'+r.art),expected=paths.get(r.art);
    assert(expected,r.art);assert.equal(source.length,expected.size,r.art);assert.equal(sha(source),expected.sha256,r.art);
    const pic=await sharp(source).trim({background:'#00000000',threshold:4}).resize(168,146,{fit:'contain',background:'#f1efe8'}).flatten({background:'#f1efe8'}).png().toBuffer();
    const x=(k%cols)*W,y=Math.floor(k/cols)*H;
    tiles.push({input:pic,top:y+1,left:x+6});
    const label=r.profile?r.profile.id+' '+r.profile.gender.toUpperCase()[0]:(r.kind==='special'?r.id.split('-special-')[1].replace('-vacation',''):String(r.index).padStart(2,'0'));
    const svg=Buffer.from('<svg width="180" height="25" xmlns="http://www.w3.org/2000/svg"><rect width="180" height="25" rx="4" fill="#223451"/><text x="90" y="17" text-anchor="middle" fill="white" font-family="DejaVu Sans" font-size="13">'+label+'</text></svg>');
    tiles.push({input:svg,top:y+149,left:x});
   }
   const file=String(num++).padStart(2,'0')+'-'+group+'-'+(i/24+1);
   const buf=await sharp({create:{width:W*cols,height:H*rows,channels:3,background:'#f1efe8'}}).composite(tiles).jpeg({quality:83,mozjpeg:true}).toBuffer();
   await writeFile(imgDir+'/'+file+'.jpg',buf);
   console.log('AUDIT_SHEET='+JSON.stringify({file,ids:slice.map(r=>r.id),jpeg:buf.toString('base64')}));
  }
 }
 console.log('PORTRAIT PASS '+plan.length+' real source-art SHA256/dimension-checked '+num+' sheets');
}else if(process.argv[2]==='audio'){
 const profiles=plan.filter(r=>r.profile);
 assert.equal(profiles.length,150);
 const receipts=[],flags=[],manifestDrift=[];
 for(const r of profiles){
  const voice=r.profile;
  for(const m of voice.media){
   const path='public/'+m.path,bytes=await readFile(path);
   const actualSha=sha(bytes);const expected=paths.get(m.path);assert(expected,m.path+' missing manifest entry');
   assert.equal(expected.sha256,m.sha256,m.path+' exact audit plan mismatch');
   if(bytes.length!==m.size||actualSha!==m.sha256)manifestDrift.push({path:m.path,expectedSize:m.size,expectedSha:m.sha256,size:bytes.length,sha256:actualSha});
   assert.equal(bytes.subarray(0,4).toString(),'OggS');
   const p=spawnSync('ffmpeg',['-nostdin','-v','error','-i',path,'-ac','1','-ar','16000','-f','f32le','-'],{maxBuffer:8*1024*1024});
   assert.ifError(p.error);assert.equal(p.status,0,p.stderr?.toString()??'ffmpeg failed');
   const samples=p.stdout.length/4,duration=samples/16000;
   assert(samples>=3200&&duration<=20,m.path+' duration '+duration);
   let power=0,peak=0,clipped=0,frameEnergy=0,active=[],frame=320;
   for(let i=0;i<samples;i++){
    const v=p.stdout.readFloatLE(i*4),abs=Math.abs(v);assert(Number.isFinite(v),m.path);power+=v*v;frameEnergy+=v*v;peak=Math.max(peak,abs);if(abs>=.999)clipped++;
    if(i%frame===frame-1){active.push(Math.sqrt(frameEnergy/frame)>.008);frameEnergy=0;}
   }
   const rms=Math.sqrt(power/samples);assert(rms>.002&&peak>.018,m.path+' decoded silence');
   const first=active.indexOf(true),last=active.lastIndexOf(true);
   assert(first>=0&&last-first>=2,m.path+' no audible frames');
   // Do not infer spoken words from energy; these flags select audition candidates.
   let tailGap=0,gap=0;
   for(let i=first;i<=last;i++){if(!active[i])gap++;else {if(gap>=18&&i>=last-18)tailGap=Math.max(gap,tailGap);gap=0;}}
   const report={actor:r.id,action:m.action,path:m.path,duration:+duration.toFixed(3),rms:+rms.toFixed(4),peak:+peak.toFixed(4),clip:+(clipped/samples).toFixed(6),head:Math.round(first*20),tail:Math.round((active.length-1-last)*20),tailGapMs:tailGap*20,size:bytes.length,sha256:actualSha};
   receipts.push(report);
   if(report.clip>.003||report.tail>900||report.head>900||report.tailGapMs>=360)flags.push(report);
  }
 }
 assert.equal(receipts.length,900);assert.equal(new Set(receipts.map(r=>r.path)).size,900);
 const allDur=receipts.map(r=>r.duration).sort((a,b)=>a-b);const summary={actors:profiles.length,media:receipts.length,distinctPaths:900,min:allDur[0],median:allDur[450],max:allDur.at(-1),flags:flags.length,clipFlags:flags.filter(f=>f.clip>.003).length,tailFlags:flags.filter(f=>f.tail>900).length,gapFlags:flags.filter(f=>f.tailGapMs>=360).length,manifestDrift:manifestDrift.length};
 console.log('AUDIO_PASS='+JSON.stringify(summary));
 await writeFile(imgDir+'/audio-receipt.json',JSON.stringify({summary,receipts,flags,manifestDrift},null,1));
 // Compact, deterministic verified cue-bank data; no audio or private content in log.
 const full=Buffer.from(JSON.stringify({summary,receipts,flags,manifestDrift})).toString('base64');for(let i=0;i<full.length;i+=80000)console.log('AUDIO_RECEIPT_PART='+i/80000+':'+full.slice(i,i+80000));
}else assert.fail('portraits or audio audit required');
