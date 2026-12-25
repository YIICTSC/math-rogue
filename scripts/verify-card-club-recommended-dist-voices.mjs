import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import path from 'node:path';
const audit=JSON.parse(await fs.readFile('assets/card-club/recommended-declarations/accepted-voice-audit.json','utf8'));
const platform=process.argv[2];
assert(['web','steam','android'].includes(platform));
const dirs=platform==='android'?['dist',...Array.from({length:3},(_,i)=>'android/bundled_media_'+(i+1)+'/src/main/assets/public')]:['dist'];
let files=0,bytes=0;
for(const [key,e] of Object.entries(audit.clips)){
 const paths=(await Promise.all(dirs.map(async d=>{const p=path.join(d,e.path);const s=await fs.stat(p).catch(()=>null);return s?.isFile()?p:null;}))).filter(Boolean);
 assert.equal(paths.length,1,key+' must be present exactly once in '+platform+' runtime assets');
 const b=await fs.readFile(paths[0]);assert.equal(createHash('sha256').update(b).digest('hex'),e.sha256,key+' '+platform+' byte mismatch');assert.equal(b.length,e.bytes);files++;bytes+=b.length;
}
assert.equal(files,2626);assert.equal(bytes,audit.totalBytes);console.log(JSON.stringify({platform,qualifiedVoices:files,bytes,exactRuntimeMedia:true}));
