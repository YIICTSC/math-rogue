import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
const root=process.argv[2]??'dist';
const manifest=JSON.parse(readFileSync('docs/mahjong/irodori-voice-manifest.json','utf8'));
assert.equal(Object.keys(manifest).length,156);
let voiceBytes=0;
for(const [key,hash] of Object.entries(manifest)){
  assert.match(key,/^[a-z-]+\/[a-z]+$/);
  const bytes=readFileSync(join(root,'sfx','mahjong',key+'.ogg'));
  assert.equal(bytes.subarray(0,4).toString(),'OggS',key);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,key);
  voiceBytes+=bytes.length;
}
let b=0,n=0,large=[];
function walk(p){
 for(const e of readdirSync(p,{withFileTypes:true})){
  const f=join(p,e.name);
  if(e.isDirectory()){walk(f);continue}
  assert(e.isFile(),f);
  const s=statSync(f).size;b+=s;n++;
  if(s>=25e6)large.push({path:relative(root,f),bytes:s});
 }
}
walk(root);
console.log(JSON.stringify({test:'read-only: exact Pages post-processing',fileCount:n,diskBytes:b,mahjongExactFiles:156,mahjongExactBytes:voiceBytes,largeFiles:large.sort((a,b)=>b.bytes-a.bytes)},null,2));
