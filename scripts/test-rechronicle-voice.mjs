// node --test scripts/test-rechronicle-voice.mjs
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { readdir } from 'node:fs/promises';
import { createServer } from 'vite';

const build = await createServer({ configFile: false, appType: 'custom', logLevel: 'silent',
  server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true } });
after(() => build.close());
const { createChronicleVoicePlayer, chronicleVoiceFiles } =
  await build.ssrLoadModule('/src/mini-games/re-chronicle/chronicleVoices.ts');
const { audioService: service } = await build.ssrLoadModule('/src/services/audioService.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));
const heroes = ['ronin','akari','ren'];
const abilities = { ronin:['dawnSigil','dawnCleave'], akari:['paperMoon','meridianBloom'], ren:['hushVeil','echoLance'] };
const joins = { akariJoinRonin:'ronin/join-akari-ronin', akariJoinAkari:'akari/join-akari-akari',
  renJoinRen:'ren/join-ren-ren', renJoinRonin:'ronin/join-ren-ronin' };
const files = new Set([...heroes.flatMap(h => [...['attack','jump','dash','hurt','swap','victory'],...abilities[h]].map(c=>h+'/'+c)),
  ...Object.values(joins)]);
function fixture(inventory = files, random=()=>0) {
  const state = { enabled:true, ms:0, calls:[], stops:0, pending:[] };
  const player = createChronicleVoicePlayer(inventory, { random, ready:()=>state.enabled, now:()=>state.ms,
    speak:(id,dialogue)=>{ state.calls.push({id,dialogue}); return new Promise((resolve,reject)=>state.pending.push({resolve,reject})); },
    stop:()=>{ state.stops++; } });
  return { state, ...player };
}

test('build-time catalogue is exactly the optional published files, including an empty build', async () => {
  const actual = [];
  for (const h of [...heroes,...(await readdir('public/sfx/rechronicle')).filter(h=>h.startsWith('dungeons2-'))]) {
    const entries = await readdir('public/sfx/rechronicle/'+h).catch(e => { if(e.code==='ENOENT')return [];throw e; });
    for (const file of entries.filter(f=>f.endsWith('.ogg'))) actual.push(h+'/'+file.slice(0,-4));
  }
  assert.deepEqual([...chronicleVoiceFiles].sort(), actual.sort());
  for (const id of actual) assert.ok(files.has(id)||/^dungeons2-[a-z]+\/(attack|jump)$/.test(id),'Unknown voice: '+id);
});

test('all 24 actions & 4 join lines have correct speakers; never invent unavailable or foreign assets', () => {
  const f=fixture();
  for(const h of heroes) {
    for(const cue of ['attack','jump','dash','hurt','swap','victory','spell','finisher']){
      f.stop(); const tech=cue==='spell'?abilities[h][0]:cue==='finisher'?abilities[h][1]:undefined;
      f.action(h,cue,tech); assert.deepEqual(f.state.calls.at(-1),{id:h+'/'+(tech||cue),dialogue:false});
    }
  }
  for(const [key,id] of Object.entries(joins)){f.join(key);assert.deepEqual(f.state.calls.at(-1),{id,dialogue:true});}
  assert.equal(f.state.calls.length,28);
  const limited=fixture(new Set(['akari/jump','ren/hushVeil']));
  limited.action('ronin','jump');limited.action('ren','spell','paperMoon');limited.join('renJoinRonin');
  assert.deepEqual(limited.state.calls,[]); assert.equal(limited.state.stops,0);
  limited.state.enabled=false;limited.action('akari','jump');assert.deepEqual(limited.state.calls,[]);
});

test('no backlogs or rapid repeats; technique, finisher, victory & dialogue trump routine voices', async () => {
  const f=fixture(), s=f.state;
  f.action('ronin','attack');f.action('akari','jump');f.action('ren','attack');
  assert.equal(s.calls.length,1);
  s.pending[0].resolve(true);await tick();
  s.ms=500;f.action('akari','jump');assert.equal(s.calls.length,1);
  s.ms=1100;f.action('ronin','attack');assert.equal(s.calls.length,1);
  s.ms=1850;f.action('ronin','attack');assert.equal(s.calls.length,2);
  f.action('ronin','finisher','dawnCleave');f.action('ren','hurt');assert.equal(s.calls.length,3);
  f.action('ronin','victory');const dispose1=f.join('akariJoinRonin');
  f.action('ren','victory');const dispose2=f.join('akariJoinAkari');dispose1();f.action('ren','victory');
  assert.equal(s.calls.at(-1).id,'akari/join-akari-akari');
  s.pending.slice(1,-1).forEach(p=>p.resolve(true));await tick();
  f.action('ren','victory');assert.equal(s.calls.length,6);
  dispose2();f.action('ren','victory');assert.equal(s.calls.length,7);assert.equal(s.stops,5);
});

test('failed clip, skip, close, repeated entry and stale promise never block future events', async () => {
  const f=fixture(), s=f.state;
  f.action('ren','swap');s.pending.at(-1).reject(Error('decode failed'));await tick();
  f.action('ronin','hurt');assert.equal(s.calls.length,2);
  const first=f.join('renJoinRen');f.stop();f.stop();first();
  f.join('renJoinRen');first();f.action('akari','finisher');assert.equal(s.calls.length,4);
  f.stop();f.action('akari','attack');assert.equal(s.calls.at(-1).id,'akari/attack');
  f.stop();
});

test('real AudioService HTML lane applies voice not SFX/BGM level, stops on global mute, voice zero, stop-all and background', async () => {
  const audioElements=[];
  const nativeWindow=globalThis.window, nativeAudio=globalThis.Audio;
  const nativeInit=service.init, nativeResume=service.resumeAudioContext;
  const nativeCtx=service.ctx, nativeGain=service.sfxGain, nativeRestore=service.restorePlaybackLevels;
  const nativeActive=service.appIsActive, nativeBackground=service.backgroundPlaybackEnabled;
  const nativeMuted=service.isMuted, nativeVoice=service.getVoiceVolume();
  globalThis.window=Object.assign(new EventTarget(),{setTimeout,clearTimeout});
  globalThis.Audio=class {
    constructor(url){this.url=url;this.volume=1;this.muted=false;audioElements.push(this);}
    play(){this.started=true;return Promise.resolve();}
    pause(){this.paused=true;}
    removeAttribute(){}
  };
  service.init=()=>{};service.resumeAudioContext=async()=>true;service.restorePlaybackLevels=()=>{};
  service.ctx={currentTime:0,createGain:()=>({ gain:{value:1}, connect(){} })};
  service.sfxGain={disconnect(){}};service.isMuted=false;service.appIsActive=true;service.backgroundPlaybackEnabled=true;
  service.setVoiceVolume(.43);
  try {
    const play=()=>service.playReChronicleVoiceFile('ren/join-ren-ren',true);
    const first=play();await tick();
    assert.ok(audioElements[0].url.includes('sfx/rechronicle/ren/join-ren-ren.ogg'));
    assert.equal(audioElements[0].volume,.43);service.setVoiceVolume(.27);assert.equal(audioElements[0].volume,.27);
    service.toggleMute(); await first; assert.equal(audioElements[0].paused,true);assert.equal(audioElements[0].muted,true);
    assert.equal(await play(),false);assert.equal(audioElements.length,1);service.toggleMute();
    const second=play();await tick();service.setVoiceVolume(0);await second;assert.equal(audioElements[1].paused,true);
    assert.equal(await play(),false);assert.equal(audioElements.length,2);service.setVoiceVolume(.5);
    const third=play();await tick();service.handleAppBackground();await third;assert.equal(audioElements[2].paused,true);
    const fourth=play();await tick();service.stopAllAudio();await fourth;assert.equal(audioElements[3].paused,true);
    assert.equal(await service.playReChronicleVoiceFile('../elsewhere',true),false);
  } finally {
    service.stopReChronicleVoice(); service.ctx=nativeCtx;service.sfxGain=nativeGain;service.init=nativeInit;service.resumeAudioContext=nativeResume;
    service.restorePlaybackLevels=nativeRestore;service.appIsActive=nativeActive;service.backgroundPlaybackEnabled=nativeBackground;
    service.isMuted=nativeMuted;service.setVoiceVolume(nativeVoice);
    if(nativeWindow===undefined) delete globalThis.window;else globalThis.window=nativeWindow;
    if(nativeAudio===undefined) delete globalThis.Audio;else globalThis.Audio=nativeAudio;
  }
});

test('occasional attacks and jumps skip without taking the dialogue channel',()=>{
  for(const [cue,chance] of [['attack',.3],['jump',.2]]){
    let roll=chance;
    const f=fixture(files,()=>roll);
    f.action('ronin',cue);
    assert.equal(f.state.calls.length,0);
    roll-=.01;
    f.action('ronin',cue);
    assert.equal(f.state.calls.length,1);
  }
});
