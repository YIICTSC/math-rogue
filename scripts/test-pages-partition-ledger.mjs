import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildLedger,writeLedger,inputCommit,protections} from './pages-partition-ledger.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const auditBadge='sprites/backgrounds/mini-games/badges/chess.png';
const islandAvatar='models/protagonists/high-school-warrior.glb';
const main='models/example.glb',more='sprites/shogi/example.webp',music='bgm-new/battle.mp3',opus='web-audio/bgm/menu.ogg';
const revision=(path,body)=>({path,size:Buffer.byteLength(body),revision:sha(body)});
function fixture(t){
  const base=mkdtempSync(join(tmpdir(),'pages-ledger-')),dist=join(base,'dist');
  mkdirSync(dist);
  t.after(()=>rmSync(base,{recursive:true,force:true}));
  const put=(path,body)=>{const f=join(dist,path);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,body);return revision(path,body);};
  const manifest=files=>put('web-asset-manifest.json',JSON.stringify({contentVersion:'fixture',packs:{common:{files}}}));
  return {base,dist,put,manifest};
}
test('reads every file and reconciles main / additional / local; all audio, titles and unknowns stay',t=>{
  const {base,dist,put,manifest}=fixture(t);
  const firstUse='sprites/shogi/icons/frame.webp',banner='sprites/shogi/game-banner.webp';
  const orphan='models/unlisted.glb',known=put(main,'same');
  const manifestFile=manifest([known,put(more,'same'),put(music,'mp3'),put(opus,'ogg'),put(firstUse,'icon'),put(banner,'banner'),
    put(auditBadge,'badge'),put(islandAvatar,'hero'),put('index.html','<html>'),revision('misc/removed-after-cleanup.png','old')]);
  const orphanFile=put(orphan,'not in manifest');
  const p=[{path:auditBadge,reason:'audit-12'},{path:islandAvatar,bytes:4,reason:'island-77'}];
  const out=join(base,'output'),summary=writeLedger(dist,out,p);
  const retained=JSON.parse(readFileSync(join(out,'local.json'),'utf8')),optional=JSON.parse(readFileSync(join(out,'optional-candidate.json'),'utf8'));
  assert.deepEqual(optional.entries.map(x=>[x.path,x.group,x.ruleFamily]),[[main,'modeMedia','primary'],[more,'gameSceneArt','additional']]);
  assert.equal(optional.entries[0].sha256,known.revision);
  assert.equal(summary.total.files,11);
  assert.equal(summary.total.bytes,manifestFile.size+orphanFile.size+4+4+3+3+4+6+5+4+6);
  assert.equal(summary.local.bytes+summary.optional.bytes,summary.total.bytes);
  assert.equal(summary.local.files+summary.optional.files,summary.total.files);
  assert.deepEqual(summary.retainedBgm,{files:2,bytes:6});
  assert.deepEqual(summary.protection.byRule,{'audit-12':{files:1,bytes:5},'island-77':{files:1,bytes:4}});
  assert.equal(summary.sameContentAliases.groups,1,'identical hash does not merge the paths');
  assert.deepEqual(summary.missingManifestPaths,['misc/removed-after-cleanup.png']);
  assert(retained.entries.some(x=>x.path===orphan&&x.reason==='not-in-asset-manifest'));
  assert(retained.entries.some(x=>x.path===firstUse&&x.reason==='first-use'));
  assert(retained.entries.some(x=>x.path===banner&&x.reason==='title-or-banner'));
  assert.equal(readFileSync(join(dist,main),'utf8'),'same');
  assert.throws(()=>writeLedger(dist,out,p),/EEXIST/);
  assert.equal(readdirSync(out).length,2);
});
test('a same-sized hash mismatch or changed size is never optional',t=>{
  const {dist,put,manifest}=fixture(t);
  put(main,'good');put(more,'lengthy');const missingRev=put('sfx/academy-broadcast/old.ogg','ogg');
  manifest([revision(main,'evil'),revision(more,'a'),{path:missingRev.path,size:missingRev.size}]);
  const x=buildLedger(dist,[]);
  assert.equal(x.optional.length,0);
  assert.deepEqual(x.header.summary.manifestMismatches.map(x=>x.reason),['sha256','missing-or-invalid-revision','size']);
});
test('missing protection stops all output; matching revision but protected-size drift stops too',t=>{
  const {base,dist,put,manifest}=fixture(t);
  const spec=[{path:auditBadge,reason:'audit-12'}];
  manifest([]);
  const out=join(base,'not-written');
  assert.throws(()=>writeLedger(dist,out,spec),/Missing protected assets/);
  assert(!readdirSync(base).includes('not-written'));
  manifest([put(auditBadge,'A')]);
  assert.throws(()=>buildLedger(dist,[{...spec[0],bytes:100}]),/Protected size mismatch/);
  manifest([revision(auditBadge,'B')]);
  assert.throws(()=>buildLedger(dist,spec),/Protected asset not verified.*sha256/);
});
test('duplicate / case-colliding identifiers are rejected across manifest packs',t=>{
  const {dist,put,manifest}=fixture(t);
  const row=put(main,'1');
  put('web-asset-manifest.json',JSON.stringify({contentVersion:'fixture',packs:{one:{files:[row]},two:{files:[row]}}}));
  assert.throws(()=>buildLedger(dist,[]),/Duplicate manifest path/);
  manifest([row,{...row,path:main.toUpperCase()}]);
  assert.throws(()=>buildLedger(dist,[]),/Case-colliding manifest/);
});
test('input noncanonical aliases and symlinks do not read a second target',t=>{
  const {base,dist,put,manifest}=fixture(t);
  const bad=['../x','models//a.glb','models/a\\b.glb','models/%2e.glb','models/a?b.glb','/absolute','models/C:a.glb','models/end.','models/é.glb'];
  for(const p of bad){manifest([revision(p,'1')]);assert.throws(()=>buildLedger(dist,[]),/Non-canonical/);}
  manifest([]);put(main,'safe');symlinkSync(join(base,'unavailable'),join(dist,'models/reference.glb'));
  assert.throws(()=>buildLedger(dist,[]),/Unsupported non-regular dist entry/);
});
test('a path inside dist and a symlink parent into dist never receive outputs',t=>{
  const {base,dist,manifest}=fixture(t);
  manifest([]);
  assert.throws(()=>writeLedger(dist,join(dist,'danger'),[]),/separate new directory/);
  symlinkSync(dist,join(base,'alias'),'dir');
  assert.throws(()=>writeLedger(dist,join(base,'alias/o'),[]),/separate new directory/);
  assert.deepEqual(readdirSync(dist),['web-asset-manifest.json']);
});
test('CLI all 89 entries present and protected; source attestation and file totals checked',t=>{
  const {base,dist,put,manifest}=fixture(t);
  const rows=protections.map(({path,bytes=1})=>put(path,Buffer.alloc(bytes,0x29)));
  manifest([...rows,put(main,'test')]);
  const cli=fileURLToPath(new URL('./pages-partition-ledger.mjs',import.meta.url));
  const fail=spawnSync(process.execPath,[cli,dist,join(base,'wrong'),'wrong-commit'],{encoding:'utf8'});
  assert.equal(fail.status,1);assert.match(fail.stderr,/Unexpected input commit/);
  const out=join(base,'new');
  const run=spawnSync(process.execPath,[cli,dist,out,inputCommit],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const summary=JSON.parse(run.stdout);
  assert.deepEqual(summary.protection.byRule,{'audit-12':{files:12,bytes:12},'island-77':{files:77,bytes:9633993}});
  const l=JSON.parse(readFileSync(join(out,'local.json'),'utf8')),o=JSON.parse(readFileSync(join(out,'optional-candidate.json'),'utf8'));
  assert.equal(o.entries.length,1);
  assert.equal(l.entries.filter(x=>x.reason==='audit-12'||x.reason==='island-77').length,89);
  assert.equal(new Set([...o.entries,...l.entries].map(x=>x.path)).size,summary.total.files);
});
