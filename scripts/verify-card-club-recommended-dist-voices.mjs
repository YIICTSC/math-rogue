import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import path from 'node:path';import {execFileSync} from 'node:child_process';
const audit=JSON.parse(await fs.readFile('assets/card-club/recommended-declarations/accepted-voice-audit.json','utf8'));
const platform=process.argv[2];
assert(['web','steam','android','ios'].includes(platform));
const dirs=platform==='android'?['dist',...Array.from({length:3},(_,i)=>'android/bundled_media_'+(i+1)+'/src/main/assets/public')]:['dist'];
let files=0,bytes=0;
for(const [key,e] of Object.entries(audit.clips)){
 const paths=(await Promise.all(dirs.map(async d=>{const p=path.join(d,e.path);const s=await fs.stat(p).catch(()=>null);return s?.isFile()?p:null;}))).filter(Boolean);
 assert.equal(paths.length,1,key+' must be present exactly once in '+platform+' runtime assets');
 const b=await fs.readFile(paths[0]);assert.equal(b.subarray(0,4).toString(),'OggS');const duplicates=(await Promise.all(dirs.flatMap(d=>[e.sourceMP3.path,e.path.replace(/\.ogg$/,'.mp3')].map(p=>fs.stat(path.join(d,p)).catch(()=>null))))).filter(x=>x?.isFile());assert.equal(duplicates.length,0,key+' duplicate MP3 shipping to '+platform);assert.equal(createHash('sha256').update(b).digest('hex'),e.sha256,key+' '+platform+' byte mismatch');assert.equal(b.length,e.bytes);files++;bytes+=b.length;
}
assert.equal(files,2626);assert.equal(bytes,audit.totalBytes);
// The older 89 lines per hero retain their original MP3 asset routes and bytes.
// Android install-time packs include these media independently of the old hosted
// manifest. Check every file in the installed/build output as well as Git HEAD.
const legacy=JSON.parse(await fs.readFile('src/data/tableDeclarationLines.json','utf8'));
const oldPaths=Object.keys(audit.actors).flatMap(hero=>Object.keys(legacy).map(event=>'sfx/table-declarations/'+hero+'/'+event+'.mp3')).sort();
const oldTree=new Map(execFileSync('git',['ls-tree','-r','-z','HEAD','--','public/sfx/table-declarations/'],{encoding:'utf8',maxBuffer:4*1024*1024}).split('\0').filter(Boolean).map(row=>{const [meta,full]=row.split('\t');return [full.slice('public/'.length),meta.split(' ')[2]];}));
assert.equal(oldPaths.length,2314);assert.deepEqual([...oldTree.keys()].sort(),oldPaths);
let oldBytes=0;
for(const p of oldPaths){
 const src=await fs.readFile('public/'+p),git=createHash('sha1').update('blob '+src.length+'\0').update(src).digest('hex');
 assert.equal(git,oldTree.get(p),p+' source Git bytes changed');
 const live=(await Promise.all(dirs.map(async d=>{const target=path.join(d,p);return (await fs.stat(target).catch(()=>null))?.isFile()?target:null;}))).filter(Boolean);
 assert.equal(live.length,1,p+' legacy runtime placement');
 assert(src.equals(await fs.readFile(live[0])),p+' legacy runtime bytes changed');oldBytes+=src.length;
}
console.log(JSON.stringify({platform,qualifiedVoices:files,bytes,exactRuntimeMedia:true,legacyVoices:oldPaths.length,legacyBytes:oldBytes,legacyExact:true}));
