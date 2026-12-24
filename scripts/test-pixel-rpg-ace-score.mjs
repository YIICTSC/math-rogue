import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import { build } from 'esbuild';

const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/pixel-rpg/sceneMusic';
 export * from './src/mini-games/pixel-rpg/adventure';
 export * from './src/mini-games/pixel-rpg/battle';
 export * from './src/mini-games/pixel-rpg/world';
 export * from './src/mini-games/pixel-rpg/music';
 `,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const K='knowledge-traveler',L='lost-world';
const score=(arc,cue)=>m.pixelRpgAceAsset(arc,cue);
const played=new Set();
const assertMusic=(state,battle,overlay,panel,legacy,expected)=>{
 const result=m.pixelRpgMusicFor(state,battle,overlay,panel);
 assert.equal(result.type,legacy);
 assert.equal(m.pixelRpgLegacyMusic(state,battle,overlay,panel),legacy);
 assert.equal(result.options.newModeAsset,expected);
 assert(Object.hasOwn(m.PIXEL_RPG_MUSIC,legacy));
 if(expected)played.add(expected);
};
const s=m.newAdventure('magic-akari',29);
const located=(r,site=0,stage=r)=>{const map=m.mapId(r,site);return {...s,map,at:m.area(map).start,stage};};
const story=(extra={})=>({type:'dialog',scenes:[{speaker:['物語','Story'],line:['本文','Text']}],...extra});
assertMusic(undefined,undefined,undefined,undefined,'pixel-rpg-title',score(K,'01-title'));
assertMusic(undefined,undefined,undefined,'hero','pixel-rpg-main',score(K,'01-title'));
assertMusic(s,undefined,{type:'dialog',scenes:m.introScenes()},undefined,'pixel-rpg-opening',score(K,'01-title'));
for(let r=0;r<7;r++){
 const arc=r<5?K:L,state=located(r);
 const fieldLegacy=['pixel-rpg-village','pixel-rpg-city','pixel-rpg-academy','pixel-rpg-sea','pixel-rpg-sky','pixel-rpg-village','pixel-rpg-post'][r];
 assertMusic(state,undefined,undefined,undefined,fieldLegacy,score(arc,'02-field'));
 const battle=m.createBattle(state,{region:r,variant:0});
 assertMusic(state,battle,undefined,undefined,'pixel-rpg-battle',score(arc,'03-battle'));
 assertMusic(state,{...battle,outcome:'win'},undefined,undefined,'pixel-rpg-victory',undefined);
 assertMusic(state,{...battle,outcome:'loss'},undefined,undefined,'pixel-rpg-defeat',undefined);
 assertMusic(state,{...battle,encounter:{...battle.encounter,variant:3}},undefined,undefined,'pixel-rpg-strong',score(arc,'03-battle'));
 const boss=m.createBattle(state,{region:r,variant:0,boss:true,key:'core-test:'+r});
 assertMusic(state,boss,undefined,undefined,r<5?'pixel-rpg-boss':'pixel-rpg-final',score(arc,'03-battle'));
 assertMusic(state,{...boss,outcome:'win'},undefined,undefined,'pixel-rpg-victory',r<6?score(arc,'04-ending'):undefined);
 if(r<5){
  const complete=m.completeBattle(state,boss.encounter,m.victory({...boss,outcome:'win'}));
  assert.equal(complete.effect.type,'dialog');
  assert.equal(m.pixelRpgDialogBeat(state,complete.state),'chapter-cleared');
  const overlay={...complete.effect,musicBeat:m.pixelRpgDialogBeat(state,complete.state)};
  assertMusic(complete.state,undefined,overlay,undefined,complete.state.stage===5?'pixel-rpg-sorrow':'pixel-rpg-main',score(K,'04-ending'));
 }
 assertMusic(state,undefined,{type:'journal',tab:'job'},undefined,'pixel-rpg-job',undefined);
 assertMusic(state,undefined,{type:'study',data:{mode:'seal'}},undefined,'pixel-rpg-treasure',undefined);
 assertMusic(state,undefined,{type:'journal',tab:'map'},undefined,fieldLegacy,score(arc,'02-field'));
}
const lost=located(5);
const keeper=m.area(lost.map).points.find(p=>p.kind==='keeper');
assert(keeper);
const introduction=m.interact(lost,keeper);
assert.equal(introduction.effect.type,'dialog');
assert.equal(m.pixelRpgDialogBeat(lost,introduction.state),'lost-world-opening');
assert.equal(m.pixelRpgMusicFor(introduction.state,undefined,{...introduction.effect,musicBeat:'lost-world-opening'},undefined).options.newModeAsset,score(L,'01-title'));
const rumor=m.interact(introduction.state,keeper);
assert.equal(m.pixelRpgDialogBeat(introduction.state,rumor.state),undefined);
assert.equal(m.pixelRpgMusicFor(rumor.state,undefined,rumor.effect,undefined).options.newModeAsset,score(L,'02-field'));
const final=m.createBattle(lost,{region:5,variant:0,boss:true,key:'core-test:5'});
const finale=m.completeBattle(lost,final.encounter,m.victory({...final,outcome:'win'}));
assert.equal(finale.effect.type,'ending');
assertMusic(finale.state,undefined,{type:'dialog',scenes:finale.effect.scenes,ending:true},undefined,'pixel-rpg-ending',score(L,'04-ending'));
assertMusic(located(0,0,5),undefined,story(),undefined,'pixel-rpg-sorrow',score(K,'02-field'));
assertMusic(located(6),m.createBattle(located(6),{region:0,variant:0,boss:true,rush:0}),undefined,undefined,'pixel-rpg-boss',score(L,'03-battle'));
assert.equal(played.size,7); // Lost World opening above is reached through the real keeper.
assert.equal(Object.keys(m.PIXEL_RPG_MUSIC).length,26);
const release=JSON.parse(await fs.readFile('assets/pixel-rpg/ace-soundtrack.json','utf8'));
assert.equal(release.trackCount,8);assert.equal(release.tracks.length,8);
const android=JSON.parse(await fs.readFile('public/android-asset-pack-manifest.json','utf8'));
const rows=Object.values(android.packs).flatMap(pack=>pack.files.map(f=>({...f,pack:pack.id})));
const web=JSON.parse(await fs.readFile('public/web-asset-manifest.json','utf8'));
const webRows=Object.values(web.packs).flatMap(pack=>pack.files.map(f=>({...f,pack:pack.id})));
const seen=new Set(),digests=new Set();
for(const t of release.tracks){
 assert.equal(t.title,m.PIXEL_RPG_ACE_TRACKS[t.arc][t.name]);
 for(const ext of ['mp3','ogg']){
  const name=(ext==='ogg'?'web-audio/':'')+score(t.arc,t.name).replace(/\.mp3$/,'.'+ext);
  assert.equal(t[ext].path,name);assert(!seen.has(name));seen.add(name);
  const bytes=await fs.readFile('public/'+name);
  const hash=createHash('sha256').update(bytes).digest('hex');
  assert.equal(webRows.find(row=>row.path===name)?.revision,hash);
  assert.equal(webRows.find(row=>row.path===name)?.size,bytes.length);
  assert.equal(webRows.find(row=>row.path===name)?.pack,'common');
  assert.equal(bytes.length,t[ext].bytes);assert.equal(hash,t[ext].sha256);assert(!digests.has(hash));digests.add(hash);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json','public/'+name],{encoding:'utf8'}));
  assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_type,'audio');
  assert.equal(probe.streams[0].codec_name,ext==='mp3'?'mp3':'opus');
  assert(Math.abs(Number(probe.format.duration)-180)<.1);
  assert([probe.streams[0],probe.format].every(x=>Object.keys(x.tags??{}).every(k=>k==='encoder')),'No source tags in '+name);
  // Decode every frame, not just the header.
  execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i','public/'+name,'-f','null','-'],{stdio:'ignore'});
  if(ext==='mp3'){
    const row=rows.find(x=>x.path===name);
    assert.deepEqual(row,{path:name,pack:'audio-common',size:bytes.length,sha256:hash});
  }else assert(!rows.some(x=>x.path===name));
 }
}
assert.equal(rows.filter(x=>x.path.startsWith('bgm-new/knowledge-traveler/ace/')||x.path.startsWith('bgm-new/lost-world/ace/')).length,8);
console.log('PASS one campaign, real keeper/cleared/final transitions; all eight dedicated cue assignments, 26 legacy keys, 16 tag-clean fully decoded media, Android scope.');
