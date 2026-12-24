import assert from 'node:assert/strict';
import { access, readFile, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';

const base = '/math-rogue/', urlSegment = base + '__lantern-score';
const entry = '.lantern-score-' + process.pid + '.tsx';
const bgmPath = 'bgm-new/lantern-war/ace/';
const opusPath = 'web-audio/' + bgmPath;
const fmt = process.env.VITE_APP_PLATFORM === 'ios' ? 'mp3' : 'ogg';
const codec = fmt === 'mp3' ? bgmPath : opusPath;
const expected = ['01-title','02-field','03-camp','04-story','05-support','06-battle-early','07-battle-mid','08-battle-late','09-boss','10-final-boss','11-victory','12-defeat','13-study','14-ending'];
let server, browser;
try {
  for (const cue of expected) {
    const mp3 = await readFile('public/' + bgmPath + cue + '.mp3');
    const ogg = await readFile('public/' + opusPath + cue + '.ogg');
    assert(ogg.length > 1_000_000 && ogg.subarray(0,4).toString() === 'OggS', cue + ' Ogg payload');
    assert(mp3.length > 1_000_000 && (mp3.subarray(0,3).toString() === 'ID3' || mp3[0] === 0xff), cue + ' MP3 payload');
  }
  const manifest = JSON.parse(await readFile('public/android-asset-pack-manifest.json','utf8'));
  const manifestPaths = manifest.packs['audio-common'].files.filter(f=>f.path.startsWith(bgmPath)).map(f=>f.path);
  assert.deepEqual(manifestPaths.sort(), expected.map(cue=>bgmPath+cue+'.mp3').sort());
  await writeFile(entry, [
    "import React from 'react';",
    "import {createRoot} from 'react-dom/client';",
    "import Game from './src/mini-games/lantern-war/LanternWar';",
    "import {createBattle, newCampaign,clone} from './src/mini-games/lantern-war/engine';",
    "import {lanternMusic} from './src/mini-games/lantern-war/musicSelection';",
    "import {startEndless,beginEndless} from './src/mini-games/lantern-war/endless';",
    "import {GameMode} from './src/types';",
    "import {audioService} from './src/services/audioService';",
    "window.lanternScoreAudio=audioService;",
    "window.lanternScoreUnit=()=>{const s=newCampaign('aster'); return Array.from({length:18},(_,c)=>{s.phase='battle';s.chapter=c;return lanternMusic(true,s).options.newModeAsset;});};",
    "window.lanternScoreFixture=(key)=>{ const s=clone(window.__lanternState); s.studyPending=false; s.phase='battle';",
    " const c={mid:6,late:12,boss:4,final:17,endless:17,endlessBoss:17,victory:0,defeat:0,study:0,support:0,ending:17,snow:0}[key]; const useChapter=c??0; s.chapter=useChapter;",
    " if(key==='snow'){s.phase='field';s.worldLocation='main-8';s.battle=null;window.__lanternSet(s);return;}",
    " if(key==='support'){s.phase='story';s.storyKind='support';s.supportId='0:0';s.storyIndex=0;s.battle=null;window.__lanternSet(s);return;}",
    " if(key==='ending'){s.phase='ending';s.cleared=Array.from({length:18},(_,i)=>i);s.battle=null;window.__lanternSet(s);return;}",
    " if(key.startsWith('endless')){s.cleared=[17];startEndless(s,98765);beginEndless(s,false);s.phase='battle';s.battle.endless.objective=key==='endlessBoss'?'boss':'escort';window.__lanternSet(s);return;}",
    " s.battle=createBattle(s,useChapter,false,false);",
    " if(key==='victory'||key==='defeat'){s.phase='result';s.battle.result=key==='victory'?'win':'lose';}",
    " if(key==='study')s.studyPending=true;window.__lanternSet(s); };",
    "const root=createRoot(document.getElementById('root'));",
    "void audioService.playBGM('menu',true,{mode:'OLD'});",
    "root.render(<Game onBack={()=>{root.unmount();window.lanternScoreExited=true;}} problemMode={GameMode.ADDITION}/>);",
  ].join('\n'));
  server=await createServer({
    base,configFile:false,logLevel:'error',cacheDir:'node_modules/.vite-lantern-score',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
    server:{host:'127.0.0.1',port:0,hmr:false},
    plugins:[{name:'lantern-score-fixture',enforce:'pre',
      transform(code,id){
        if(!id.endsWith('/lantern-war/LanternWar.tsx'))return;
        assert(code.includes('const update:Update='));
        return code.replace('const update:Update=', '(window as any).__lanternState=s;(window as any).__lanternSet=setS;const update:Update=');
      },configureServer(s){
        s.middlewares.use(urlSegment,async (_req,res)=>{
          res.setHeader('Content-Type','text/html');
          res.end(await s.transformIndexHtml(urlSegment,'<!doctype html><html lang="ja"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/'+entry+'"></script></body></html>'));
        });
      }
    }],
  });
  await server.listen();
  browser = process.env.LANTERN_BROWSER==='webkit'
    ? await webkit.launch()
    : await chromium.launch({args:['--autoplay-policy=no-user-gesture-required'],executablePath:process.env.CHROMIUM_PATH||undefined});
  const page=await browser.newPage({viewport:{width:1280,height:860}});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  page.setDefaultTimeout(25000);
  await page.addInitScript(()=>{
    window.lanternScoreMedia=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      const uri=this.src||this.currentSrc||'';
      if (/\/(?:web-audio\/)?bgm(?:-new)?\//.test(uri)) {
        window.lanternScoreMedia.push({audio:this,url:uri});
      }
      return play.call(this);
    };
    for(const k of ['battle','formation','tactics','bonds','forge','journal']) localStorage.setItem('learning-rogue:lantern-war:guide:v1:'+k,'seen');
  });
  const host = 'http://127.0.0.1:' + server.httpServer.address().port;
  await page.goto(host+urlSegment,{waitUntil:'domcontentloaded'});
  const seen=new Set();
  const cue = async (key, prefix=codec, form=fmt) => {
    const matcher=base+prefix+key+'.'+form;
    await page.waitForFunction(p=>{
      const active=window.lanternScoreMedia.map(r=>r.audio).filter(a=>!a.paused&&a.currentSrc.includes(p));
      return active.some(a=>a.currentTime>0 && a.readyState>=2 && a.duration>=179 && a.duration<=181 && a.loop);
    },matcher);
    const unique = await page.evaluate(dir=>new Set(window.lanternScoreMedia.map(r=>r.audio).filter(a=>!a.paused&&a.currentSrc.includes(dir))).size,bgmPath);
    assert.equal(unique,1,'one unpaused BGM source');
    seen.add(key);
  };
  await page.waitForFunction(()=>typeof window.lanternScoreUnit==='function');
  const chapterMap=await page.evaluate(()=>window.lanternScoreUnit());
  assert.deepEqual(chapterMap.map(p=>p.slice(bgmPath.length,-4)),[
    '06-battle-early','06-battle-early','06-battle-early','06-battle-early','09-boss','06-battle-early',
    '07-battle-mid','07-battle-mid','07-battle-mid','07-battle-mid','09-boss','07-battle-mid',
    '08-battle-late','08-battle-late','08-battle-late','08-battle-late','09-boss','10-final-boss',
  ]);
  await page.getByRole('heading',{name:'継界戦記',exact:true}).waitFor();
  await page.getByRole('button',{name:'新しい旅を始める',exact:true}).click();
  await page.evaluate(()=>window.lanternScoreAudio.unlockAudio());
  await cue('01-title');

  // Actual campaign UI actions start field, camp, story, and the first battle.
  await page.getByRole('button',{name:'選んだ主人公で始める',exact:true}).click();
  await page.getByRole('group',{name:'行き先を選ぶフィールドマップ'}).waitFor();
  await cue('02-field');
  await page.getByRole('button',{name:'焚き火のキャンプへ',exact:true}).click();
  await cue('03-camp');
  await page.getByRole('button',{name:'世界地図へ戻る',exact:true}).click();
  await page.getByRole('button',{name:'物語を進める',exact:true}).click();
  await cue('04-story');
  for(let i=0;i<5;i++)await page.getByRole('button',{name:'次の台詞 →',exact:true}).click();
  await page.getByRole('button',{name:'戦場へ →',exact:true}).click();
  await page.getByRole('group',{name:'進軍マップ'}).waitFor();
  await cue('06-battle-early');

  // Exercise real rendered views without playing through the 18-chapter campaign.
  for(const [scene,key] of Object.entries({
    support:'05-support',mid:'07-battle-mid',late:'08-battle-late',boss:'09-boss',final:'10-final-boss',
    endless:'08-battle-late',endlessBoss:'09-boss',victory:'11-victory',defeat:'12-defeat',study:'13-study',ending:'14-ending',
  })){
    await page.evaluate(s=>window.lanternScoreFixture(s),scene);
    await cue(key);
  }
  assert.deepEqual([...seen].sort(),expected);

  // Preserve music preferences, and never restart or leak a stale source.
  await page.evaluate(()=>window.lanternScoreAudio.setBgmVolume(0));
  await page.waitForFunction(()=>{
    const a=window.lanternScoreAudio.currentHtmlAudio;
    return a && (a.muted||a.volume===0 || window.lanternScoreAudio.bgmGain?.gain?.value<.0001);
  });
  await page.evaluate(()=>{window.lanternScoreAudio.setBgmVolume(.35);window.lanternScoreAudio.setBgmMode('STUDY');});
  await page.waitForFunction(()=>window.lanternScoreMedia.every(r=>r.audio.paused));
  await page.evaluate(()=>window.lanternScoreAudio.setBgmMode('NEW'));
  await cue('14-ending');
  await page.evaluate(()=>{window.lanternScoreAudio.setBgmMode('OLD');window.lanternScoreFixture('defeat');});
  await page.waitForFunction(()=>window.lanternScoreMedia.every(r=>r.audio.paused||!r.audio.currentSrc.includes('/lantern-war/ace/')));
  await page.waitForFunction(()=>window.lanternScoreAudio.getCurrentBgmType()==='game_over');
  assert.equal(await page.evaluate(()=>window.lanternScoreAudio.getBgmVolume()),.35);
  await page.evaluate(()=>{window.lanternScoreAudio.setBgmMode('NEW');window.lanternScoreFixture('snow');});
  await cue('02-field');
  const current = await page.evaluate(()=>window.lanternScoreMedia.length);
  await page.evaluate(()=>window.__lanternSet({...window.__lanternState,worldLocation:'main-1'}));
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>window.lanternScoreMedia.length),current,'field travel must not restart the same soundtrack');

  // A failed preferred format may not fall through to an unrelated dedicated cue.
  if(fmt==='ogg') {
    await page.route('**/web-audio/bgm-new/lantern-war/ace/11-victory.ogg?*',r=>r.abort());
    await page.evaluate(()=>window.lanternScoreFixture('victory'));
    await cue('11-victory',bgmPath,'mp3');
  }
  await page.getByRole('button',{name:'‹ 保存して一覧へ'}).click();
  await page.waitForFunction(()=>window.lanternScoreExited===true);
  await page.waitForFunction(()=>window.lanternScoreMedia.every(r=>r.audio.paused||!r.audio.currentSrc.includes('/lantern-war/ace/')));
  await page.waitForFunction(()=>window.lanternScoreAudio.getCurrentBgmType()==='menu');
  assert.deepEqual(errors,[]);
  console.log('Lantern War: '+fmt+' decoded in all 14 views; genuine UI entry/actions; OGG/MP3 parity; scene scope, volume, STUDY/OLD, fallback and restore passed.');
} finally {
  await browser?.close();
  await server?.close();
  if(await access(entry).then(()=>true,()=>false))await unlink(entry);
}
