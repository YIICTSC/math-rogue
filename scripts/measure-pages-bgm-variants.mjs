import { createHash } from 'node:crypto';
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { resolve, join, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
const root = resolve(process.argv[2] || 'dist');
const hashes = new Map(), files = [], pairs = [], missing = [];
for (const folder of ['bgm','bgm-new']) {
  const dir = join(root, folder);
  for (const d of readdirSync(dir, {recursive:true, withFileTypes:true})) {
    if (!d.isFile() || !/\.mp3$/i.test(d.name)) continue;
    const mp3File = join(d.parentPath, d.name);
    const path = relative(root, mp3File).split(sep).join('/');
    const bytes = statSync(mp3File).size;
    const digest = createHash('sha256').update(readFileSync(mp3File)).digest('hex');
    (hashes.get(digest) ?? (hashes.set(digest, []), hashes.get(digest))).push({path, bytes});
    files.push({path,bytes});
    const oggFile = join(root, 'web-audio', path.replace(/\.mp3$/i, '.ogg'));
    if (!existsSync(oggFile)) { missing.push({path,bytes}); continue; }
    pairs.push({path,mp3File,oggFile,bytes,opusBytes:statSync(oggFile).size,menu:/\/(?:menu|math)\.mp3$/i.test(path)});
  }
}
const hasProbe = spawnSync('ffprobe',['-version'],{stdio:'ignore'}).status===0;
function probe(file) {
  const q=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name:format=duration','-of','json',file],{encoding:'utf8',timeout:6000});
  if(q.status!==0)return null;
  const d=JSON.parse(q.stdout);
  const sec=Number(d.format?.duration);
  return Number.isFinite(sec)&&sec>0 ? {sec,codec:d.streams?.[0]?.codec_name} : null;
}
const matching=[], review=[];
if(hasProbe) for(const p of pairs) {
  const a=probe(p.mp3File), b=probe(p.oggFile);
  if(a?.codec==='mp3' && b?.codec==='opus' && Math.abs(a.sec-b.sec)<=Math.max(0.25,0.01*a.sec))
    matching.push({...p,seconds:a.sec});
  else review.push({path:p.path,mp3:a,ogg:b});
}
const sum=(list,key='bytes')=>list.reduce((total,x)=>total+x[key],0);
const duplicateSets=[...hashes.values()].filter(x=>x.length>1);
const optionalOnly=matching.filter(p=>!p.menu);
const whole = JSON.parse(readFileSync('pages-partition-measurement.json','utf8'));
const baseline = whole.allBgmRetained.retained;
const safetyCap = 850_000_000;
function plan(kbps, keepMenuAndMathOpus) {
  // The exact tested local MP3 is never swapped for a larger file in this model.
  // A 2 KiB allowance per track and half-second of frames are pessimistic overhead, not tested encoding results.
  const save = optionalOnly.reduce((total,p) => total + Math.max(0,p.bytes-Math.ceil((p.seconds+0.5)*kbps*1000/8)-2048),0);
  const opusSavings = sum(keepMenuAndMathOpus ? optionalOnly : matching, 'opusBytes');
  const retained = baseline - opusSavings - save;
  return {kbps,keepMenuAndMathOpus,modeledMp3Savings:save, opusSavings, modeledRetainedBytes:retained,marginBelowOneGb:1_000_000_000-retained,gapTo850Mb:Math.max(0,retained-safetyCap)};
}
const model = [96,112,128,160].flatMap(kbps => [true,false].map(flag => plan(kbps,flag)));
const report={
  notice:'Analysis only; exact file/hash or duration/codec checks do not prove all browser and game behavior. No files modified.',
  modeledAfterSeparateMediaPartition:{caveat:'Not encoded, published or verified. Protects existing menu/math MP3, 25 unpaired MP3 and the two mismatched pairs. Non-audio partitions still require routing tests and approval.',baseline, model},
  originalMp3CandidateAfterAdditionalNonAudioTrial: {
    caveat:'Preserves all MP3 plus time-mismatch Ogg. Omits only measured duration-matched Ogg in arithmetic and relies on non-audio rehosting. No assets moved.',
    combinedAdditionalNonAudioCandidates:whole.additionalReadOnlyTrial.bytes,
    measuredOpusPotential:sum(matching,'opusBytes'),
    retained:baseline-sum(matching,'opusBytes')-whole.additionalReadOnlyTrial.bytes,
    retainedAlsoKeepingMenuAndMathOpus:baseline-sum(optionalOnly,'opusBytes')-whole.additionalReadOnlyTrial.bytes,
  },
  sourceMp3:{count:files.length,bytes:sum(files),identicalAliases:{groups:duplicateSets.length,redundantBytes:duplicateSets.reduce((n,p)=>n+sum(p)-p[0].bytes,0)}},
  oggPairs:{count:pairs.length,mp3Bytes:sum(pairs),opusBytes:sum(pairs,'opusBytes')},
  unpairedMp3:{count:missing.length,bytes:sum(missing),sample:missing.slice(0,12)},
  ffprobe:{available:hasProbe,matchingCodecAndDuration:{count:matching.length,mp3Bytes:sum(matching),opusBytes:sum(matching,'opusBytes')},needsReview:review.slice(0,16),reviewCount:review.length},
  candidatesKeepingLocalMenuAndMathTracks:{count:optionalOnly.length,mp3Bytes:sum(optionalOnly),opusBytes:sum(optionalOnly,'opusBytes')},
};
console.log(JSON.stringify(report,null,2));
