import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const sample=Buffer.alloc(44+8000*2);
sample.write('RIFF');sample.writeUInt32LE(sample.length-8,4);sample.write('WAVEfmt ',8);
sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22);
sample.writeUInt32LE(8000,24);sample.writeUInt32LE(16000,28);sample.writeUInt16LE(2,32);
sample.writeUInt16LE(16,34);sample.write('data',36);sample.writeUInt32LE(sample.length-44,40);
for(let i=0;i<8000;i++) sample.writeInt16LE(Math.round(500*Math.sin(i*Math.PI*2*244/8000)),44+i*2);

const fixture=`global-bgm-fixture-${process.pid}.tsx`;
let server,browser;
try {
  await fs.writeFile(fixture,`import React,{useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import {audioService} from './src/services/audioService';
    import HobbyGamesPanel from './src/mini-games/gakuro-craft/HobbyGamesPanel';
    import {gameCommand} from './src/mini-games/gakuro-craft/homeGames';
    const home={tile:9,level:1,furniture:[{slot:2,item:'billiards'}]},world={tiles:[],homeViews:{9:home},players:{},games:{},time:10,paused:false};
    world.tiles[9]={homeOwner:'p0'};world.players.p0={id:'p0',name:'Player',indoors:true,homeTile:9,progress:{home}};
    gameCommand(world,world.players.p0,{type:'game_join',slot:2});
    const a=window.audio=audioService;
    function App(){const [w,sw]=useState(world);
      return <><div style={{position:'fixed',top:0,left:0,zIndex:2147483647}}><button onClick={()=>{a.setBgmMode('STUDY');void a.playBGM('map');}}>BGMなし</button>
        <button onClick={()=>a.setBgmMode('OLD')}>旧BGM</button>
        <button onClick={()=>{void a.unlockAudio();a.playSound('select');}}>効果音</button></div>
        <HobbyGamesPanel rpgMusic world={w} me={w.players.p0} home={w.homeViews[9]} t={s=>s}
          send={c=>{gameCommand(w,w.players.p0,c);sw(structuredClone(w));}}/></>;
    }createRoot(document.getElementById('root')).render(<App/>);`);
  server=await createServer({configFile:false, publicDir:false, logLevel:'error',appType:'custom',
    resolve:{preserveSymlinks:true}, define:{'import.meta.env.VITE_WEB_PERFORMANCE_MODE':JSON.stringify('true')},
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
    plugins:[{name:'global-bgm-fixture',configureServer(s){s.middlewares.use('/__bgm',(req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(`<meta charset="utf-8"><div id="root"></div><script type="module" src="/${fixture}"></script>`);
    });}}],
  });
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
  let delay=false,unblock,requestArrived;const hold=new Promise(r=>unblock=r),delayedRequest=new Promise(r=>requestArrived=r);
  await page.route(/\/(?:bgm(?:-new)?|audio-web)\/.+\.(?:mp3|ogg|m4a)(?:\?|$)/,async route=>{
    requests.push(route.request().url());
    if(delay){requestArrived();await hold;}
    await route.fulfill({contentType:'audio/wav',body:sample}).catch(()=>{});
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__bgm`);
  await page.getByRole('button',{name:'BGMなし'}).click().catch(error=>{console.error(errors);throw error;});
  const silent=()=>page.evaluate(()=>!audio.currentHtmlAudio&&!audio.currentSource&&audio.bgmGain.gain.value===0);
  assert(await page.evaluate(()=>!audio.currentHtmlAudio&&!audio.currentSource),'common map BGM suppressed');
  await page.getByRole('button',{name:'ゲーム開始',exact:true}).click();
  await page.waitForFunction(()=>audio.getCurrentBgmType()==='poker_play');
  assert(await silent(),'forced NEW furniture BGM suppressed');
  assert.equal(requests.length,0,'no new soundtrack fetch while muted');
  await page.evaluate(()=>{window.seStarted=0;const osc=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.seStarted++;return osc.apply(this,args);};});
  await page.getByRole('button',{name:'効果音'}).click();
  await page.waitForFunction(()=>window.seStarted>0&&audio.sfxGain.gain.value>0);
  await page.getByRole('button',{name:'旧BGM'}).click();
  await page.waitForFunction(()=>audio.currentHtmlAudio?.currentTime>0&&audio.currentHtmlAudio?.src.includes('poker_play')&&!audio.currentHtmlAudio.muted);
  await page.evaluate(()=>{window.scope=audio.acquireBgmScene('battle',{mode:'NEW'},50);});
  await page.waitForFunction(()=>audio.currentHtmlAudio?.currentTime>0&&audio.currentHtmlAudio?.src.includes('battle'));
  delay=true;
  await page.evaluate(()=>window.scope.update('shop',{mode:'NEW'}));
  await page.waitForFunction(()=>audio.getCurrentBgmType()==='shop');
  await Promise.race([delayedRequest,page.waitForTimeout(5000).then(()=>{throw new Error('Delayed track was not requested');})]);
  await page.getByRole('button',{name:'BGMなし'}).click();
  unblock();
  await page.evaluate(()=>audio.unlockAudio());
  assert(await page.evaluate(()=>audio.activeBgmHtmlAudios.size===0),'no pending BGM media survives the mode transition');
  assert(await silent(),'delayed audio cannot commit after mute, including gesture recovery');
  const kartCheck=await page.evaluate(async()=>{
    const {KartAudio}=await import('/src/mini-games/gakuro-kart/audio.ts');
    const kart=new KartAudio();
    if(!await kart.unlock())throw new Error('kart audio did not unlock');
    const notes=[];
    const note=kart.note.bind(kart);
    kart.note=(frequency,length,volume,kind,destination)=>{
      notes.push(destination===kart.music?'music':'se');
      return note(frequency,length,volume,kind,destination);
    };
    const state={seed:1,phase:'countdown',remaining:3,players:{p:{speed:35,quizAnswers:[]}}};
    kart.update(state,'p');
    state.phase='race';
    kart.update(state,'p');
    const whileMuted={gain:kart.music.gain.value,notes:[...notes]};
    audio.setBgmMode('NEW');
    kart.update(state,'p');
    const restored={gain:kart.music.gain.value,notes:[...notes]};
    audio.setBgmMode('STUDY');
    const reMuted=kart.music.gain.value;
    kart.close();
    return {whileMuted,restored,reMuted};
  });
  assert.deepEqual(kartCheck.whileMuted,{gain:0,notes:['se','se']});
  assert.equal(kartCheck.restored.gain,1);
  assert(kartCheck.restored.notes.includes('music'),'procedural kart soundtrack resumes');
  assert.equal(kartCheck.reMuted,0,'already-scheduled kart notes mute immediately on their dedicated bus');
  assert.deepEqual(errors,[]);
  console.log('PASS global BGMなし: shared map, real billiards panel forced track, SE, restoring track, delayed load, independent kart soundtrack');
} finally {await browser?.close();await server?.close();await fs.rm(fixture,{force:true});}
