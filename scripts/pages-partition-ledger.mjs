import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {constants, closeSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, readSync, realpathSync, writeFileSync} from 'node:fs';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {candidateGroups, trialGroups, title, browserAudio, keepFromTrial, keepFirstUse} from './pages-partition-rules.mjs';

const island=JSON.parse(readFileSync(new URL('./pages-partition-island-protection.json',import.meta.url),'utf8'));
export const inputCommit=island.sourceMain;
export const auditCommit='131af2ee9113bdabe7b9cab2bd05dd0cc6db9593';
const manifestName='web-asset-manifest.json';
const validRevision=/^[a-f0-9]{64}$/;
const titleOrBanner=/\/(?:title(?:[-_][^\/]*)?|[^\/]*banner[^\/]*)\.[a-z0-9]+$/i;
const pathForbidden=/[\\%?#:\x00-\x1f\x7f]/u;
const assetProtection=[...keepFromTrial].map(path=>({path,reason:'audit-12'}));
const islandProtection=island.entries.map(r=>({...r,reason:'island-77'}));
export const protections=[...assetProtection,...islandProtection];
assert.equal(assetProtection.length,12);
assert.equal(islandProtection.length,77);
assert.equal(islandProtection.reduce((s,r)=>s+r.bytes,0),9_633_993);

export function canonicalPath(path) {
  assert(typeof path==='string'&&path.length>0&&!isAbsolute(path)&&!pathForbidden.test(path)&&path===path.normalize('NFC')
    &&path.split('/').every(part=>part&&part!=='.'&&part!=='..'&&!/[ .]$/.test(part)),`Non-canonical relative asset path: ${JSON.stringify(path)}`);
  return path;
}

function insert(index, folded, path, value, label) {
  canonicalPath(path);
  assert(!index.has(path),`Duplicate ${label} path: ${path}`);
  const lower=path.toLowerCase();
  assert(!folded.has(lower),`Case-colliding ${label} paths: ${folded.get(lower)}, ${path}`);
  index.set(path,value);folded.set(lower,path);
}

function statFingerprint(s){return [s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs].join(':');}
function openRegular(path) {
  const before=lstatSync(path);
  assert(before.isFile()&&!before.isSymbolicLink(),`Regular non-symlink file required: ${path}`);
  const fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try {
    const current=fstatSync(fd);
    assert(current.isFile()&&statFingerprint(current)===statFingerprint(before),`File changed before read: ${path}`);
    return {fd,before};
  } catch(e) {closeSync(fd);throw e;}
}
function verifyUnchanged(path,fd,before) {
  const fingerprint=statFingerprint(before);
  assert(statFingerprint(fstatSync(fd))===fingerprint&&statFingerprint(lstatSync(path))===fingerprint,`File changed while reading: ${path}`);
}
function sha256File(path, buffer) {
  const {fd,before}=openRegular(path);
  try {
    const hash=createHash('sha256');let size=0;
    for(;;){const n=readSync(fd,buffer,0,buffer.length,null);if(!n)break;size+=n;hash.update(buffer.subarray(0,n));}
    verifyUnchanged(path,fd,before);
    assert.equal(size,before.size,`Read size changed: ${path}`);
    return {bytes:size,sha256:hash.digest('hex')};
  }finally{closeSync(fd);}
}
function loadManifest(path){
  const {fd,before}=openRegular(path);
  let raw;
  try{raw=readFileSync(fd);verifyUnchanged(path,fd,before);}finally{closeSync(fd);}
  const manifest=JSON.parse(raw.toString('utf8'));
  assert(typeof manifest.contentVersion==='string'&&manifest.contentVersion.length>0&&manifest.packs&&typeof manifest.packs==='object'&&!Array.isArray(manifest.packs),'Invalid dist manifest');
  const files=new Map(),folded=new Map();
  for(const [pack,row] of Object.entries(manifest.packs)){
    assert(Array.isArray(row?.files),`Missing manifest file list: ${pack}`);
    for(const f of row.files){
      assert(Number.isSafeInteger(f?.size)&&f.size>=0,`Invalid manifest size: ${f?.path}`);
      insert(files,folded,f.path,{...f,pack},'manifest');
    }
  }
  return {files,version:manifest.contentVersion,sha256:createHash('sha256').update(raw).digest('hex')};
}

function matching(groups,path) {
  const hits=Object.entries(groups).filter(([,prefixes])=>prefixes.some(p=>path.startsWith(p))).map(([group])=>group);
  assert(hits.length<=1,`Ambiguous audit rules: ${path} in ${hits.join(', ')}`);
  return hits[0];
}
function classify(path,meta,manifest,protectedEntry) {
  const mismatch=manifest && (meta.bytes!==manifest.size?'size':!validRevision.test(manifest.revision??'')?'missing-or-invalid-revision':meta.sha256!==manifest.revision?'sha256':null);
  if(protectedEntry) {
    assert(manifest&&!mismatch,`Protected asset not verified against manifest: ${path} (${mismatch??'missing-manifest-row'})`);
    if(protectedEntry.bytes!==undefined) assert.equal(meta.bytes,protectedEntry.bytes,`Protected size mismatch: ${path}`);
    return {partition:'local',reason:protectedEntry.reason};
  }
  if(browserAudio.test(path)) return {partition:'local',reason:'retain-all-bgm'};
  if(title.has(path)||titleOrBanner.test(path)) return {partition:'local',reason:'title-or-banner'};
  if(!manifest) return {partition:'local',reason:'not-in-asset-manifest'};
  if(mismatch) return {partition:'local',reason:'manifest-'+mismatch};
  const main=matching(candidateGroups,path),trial=matching(trialGroups,path);
  assert(!(main&&trial),`Primary/additional rule overlap: ${path}`);
  if(main) return {partition:'optional-candidate',group:main,ruleFamily:'primary'};
  if(trial&&!keepFirstUse.test(path)) return {partition:'optional-candidate',group:trial,ruleFamily:'additional'};
  return {partition:'local',reason:trial?'first-use':'no-candidate-rule'};
}
const totals=rows=>rows.reduce((s,r)=>({files:s.files+1,bytes:s.bytes+r.bytes}),{files:0,bytes:0});

export function buildLedger(dist,protectedRows=protections){
  assert(lstatSync(dist).isDirectory()&&!lstatSync(dist).isSymbolicLink(),'Input must be a real dist directory');
  const root=realpathSync(dist);
  const manifest=loadManifest(join(root,manifestName));
  const protectionMap=new Map(),protectedFolded=new Map();
  for(const row of protectedRows) insert(protectionMap,protectedFolded,row.path,row,'protection');
  const entries=new Map(),seen=new Map(),folded=new Map();
  const buffer=Buffer.allocUnsafe(1024*1024);
  function walk(dir,prefix=''){
    assert.equal(realpathSync(dir),dir,'Dist directory resolved outside its canonical tree');
    const names=readdirSync(dir,{withFileTypes:true}).sort((a,b)=>Buffer.compare(Buffer.from(a.name),Buffer.from(b.name)));
    for(const ent of names){
      const path=prefix+ent.name;
      insert(seen,folded,path,true,'dist');
      const full=join(dir,ent.name),s=lstatSync(full);
      if(ent.isDirectory()&&s.isDirectory()&&!s.isSymbolicLink()){walk(full,path+'/');continue;}
      assert(ent.isFile()&&s.isFile(),`Unsupported non-regular dist entry: ${path}`);
      assert.equal(realpathSync(full),full,'Dist file resolved outside its canonical tree');
      const meta=sha256File(full,buffer),ref=manifest.files.get(path);
      const category=classify(path,meta,ref,protectionMap.get(path));
      const alignment=!ref?'unlisted':meta.bytes!==ref.size?'size':!validRevision.test(ref.revision??'')?'missing-or-invalid-revision':meta.sha256!==ref.revision?'sha256':'verified';
      entries.set(path,{path,...meta,...category,manifestCheck:alignment,...(ref?{manifestPack:ref.pack}: {})});
    }
  }
  walk(root);
  assert.equal(entries.get(manifestName)?.sha256,manifest.sha256,'Manifest changed during walk');
  const missingProtection=[...protectionMap.keys()].filter(path=>!entries.has(path));
  assert(!missingProtection.length,`Missing protected assets: ${missingProtection.join(', ')}`);
  const list=[...entries.values()].sort((a,b)=>Buffer.compare(Buffer.from(a.path),Buffer.from(b.path)));
  const local=list.filter(r=>r.partition==='local'),optional=list.filter(r=>r.partition==='optional-candidate');
  const union=new Set([...local,...optional].map(r=>r.path));
  assert.equal(union.size,entries.size,'Duplicate or omitted output path');
  const total=totals(list),localTotal=totals(local),optionalTotal=totals(optional);
  assert.deepEqual(total,{files:localTotal.files+optionalTotal.files,bytes:localTotal.bytes+optionalTotal.bytes},'Partition totals do not reconcile');
  assert(Number.isSafeInteger(total.bytes),'Unsafe aggregate size');
  const protectedFiles=local.filter(r=>protectionMap.has(r.path));
  assert.equal(protectedFiles.length,protectionMap.size,'Protected file became optional');
  const groups={};
  for(const group of [...Object.keys(candidateGroups),...Object.keys(trialGroups)])groups[group]=totals(optional.filter(r=>r.group===group));
  const missingManifestPaths=[...manifest.files.keys()].filter(path=>!entries.has(path)).sort();
  const manifestMismatches=local.filter(r=>!['unlisted','verified'].includes(r.manifestCheck)).map(r=>({path:r.path,reason:r.manifestCheck}));
  const hashAliases=new Map();
  for(const r of list){const rows=hashAliases.get(r.sha256)??[];rows.push(r);hashAliases.set(r.sha256,rows);}
  const aliases=[...hashAliases.values()].filter(rows=>rows.length>1);
  const sameContentAliases={groups:aliases.length,files:aliases.reduce((n,rows)=>n+rows.length,0),
    bytesCountedPerPath:true};
  const summary={total,sameContentAliases,local:localTotal,optional:optionalTotal,groups,protection:{files:protectedFiles.length,bytes:totals(protectedFiles).bytes,byRule:Object.fromEntries([...new Set(protectedRows.map(x=>x.reason))].map(reason=>[reason,totals(protectedFiles.filter(r=>r.reason===reason))]))},
    missingManifestPaths,manifestMismatches,retainedBgm:totals(local.filter(r=>browserAudio.test(r.path)))};
  const header={schemaVersion:1,notice:'Read-only ledger; optional means investigation candidate, not approved routing or deletion.',inputCommit,sourceAuditCommit:auditCommit,manifestVersion:manifest.version,manifestSha256:manifest.sha256,summary};
  return {header,local,optional};
}
function inside(parent,child){
  const r=relative(parent,child);return r===''||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));
}
export function writeLedger(dist,output,protectedRows=protections){
  const root=realpathSync(dist),out=resolve(output),parent=realpathSync(dirname(out)),dest=join(parent,basename(out));
  assert(!inside(root,dest)&&!inside(dest,root),'Ledger output must be a separate new directory outside dist');
  const ledger=buildLedger(dist,protectedRows);
  mkdirSync(dest,{mode:0o700}); // no overwrite; no output until full validation
  for(const [filename,partition,entries] of [['local.json','local',ledger.local],['optional-candidate.json','optional-candidate',ledger.optional]]){
    writeFileSync(join(dest,filename),JSON.stringify({...ledger.header,partition,entries},null,2)+'\n',{flag:'wx',mode:0o600});
  }
  return ledger.header.summary;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    assert.equal(process.argv.length,5,'Usage: node scripts/pages-partition-ledger.mjs DIST NEW_OUTPUT_DIR INPUT_COMMIT');
    assert.equal(process.argv[4],inputCommit,'Unexpected input commit; independently verify the checkout that generated dist');
    console.log(JSON.stringify(writeLedger(process.argv[2],process.argv[3]),null,2));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
