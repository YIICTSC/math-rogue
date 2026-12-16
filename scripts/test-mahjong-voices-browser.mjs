import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const fixture='/mahjong-voices-test',out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const server=await createServer({cacheDir:'tmp/mahjong-voice-vite',appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
  name:'mahjong-voice-fixture',enforce:'pre',
  configureServer(s){s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('content-type','text/html');
   res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root" style="height:100dvh"></div><script type="module" src="/scripts/fixtures/mahjong-voice-entry.tsx"></script>'));
  });},
  transform(source,id){
   if(!id.endsWith('/mahjong/MahjongGame.tsx'))return;
   const anchor='  const title = mode';
   if(!source.includes(anchor))throw Error('Mahjong fixture anchor missing');
   return source.replace(anchor,`  Object.assign(window,{mahjongProbe:{table,rig:setTable,act}});\n`+anchor);
  },
 }]});
let browser;
try{
 await server.listen();
 const base='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [lang,width,height,touch] of [['ja',1200,800,false],['en',390,844,true],['hi',844,390,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  try{
   // Isolate the legacy fallback assertions; separately exercise the recorded path below.
   const akariPon=/\/sfx\/mahjong\/magic-akari\/pon\.ogg(?:\?|$)/;
   const forceFallback=route=>route.fulfill({status:404});
   await context.route(akariPon,forceFallback);
   // These two scenarios explicitly assert the legacy PCM path; with the
   // complete real-voice roster their Ogg assets need to be unavailable too.
   await context.route(/\/sfx\/mahjong\/magic-akari\/kan\.ogg(?:\?|$)/,forceFallback);
   await context.route(/\/sfx\/mahjong\/high-school-warrior\/riichi\.ogg(?:\?|$)/,forceFallback);
   await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,route=>route.abort());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
   await page.addInitScript(()=>{
    if(!localStorage.getItem('traditional-table-hero'))localStorage.setItem('traditional-table-hero','high-school-warrior');
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    window.voiceProbe=[];window.voicesActive=0;window.maximumVoicesActive=0;
    window.hashVoice=wave=>wave.reduce((hash,s)=>Math.imul(hash^Math.round(s*1e6),0x1000193)>>>0,0x811c9dc5);
    const owned=new WeakMap();
    AudioBufferSourceNode.prototype.start=function(...args){
     const audio=this.buffer;
     if(audio?.sampleRate===22050&&audio.numberOfChannels===1&&audio.length<17000){
      const item={samples:audio.length,hash:window.hashVoice(audio.getChannelData(0)),stopped:false};
      window.voiceProbe.push(item);window.voicesActive++;window.maximumVoicesActive=Math.max(window.voicesActive,window.maximumVoicesActive);
      owned.set(this,item);
      this.addEventListener('ended',()=>{if(owned.delete(this))window.voicesActive--;},{once:true});
     }
     return start.apply(this,args);
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
     const item=owned.get(this);
     if(item){item.stopped=true;owned.delete(this);window.voicesActive--;}
     return stop.apply(this,args);
    };
   });
   const hit=el=>touch?el.tap():el.click();
   const entry=page.locator('[data-mini-game-id=MAHJONG]');
   const lobby=page.locator('.mj-lobby'),setup=page.locator('#mj-protagonist');
   const count=()=>page.evaluate(()=>window.voiceProbe.length);
   const launch=async()=>{
    await page.goto(base+'?lang='+lang,{waitUntil:'commit'});
    await hit(entry);await hit(page.locator('.illustrated-mini-entry nav button').first());
    await lobby.waitFor();
   };
   await launch();
   assert.equal(await setup.locator('option').count(),26);
   assert.equal(await setup.inputValue(),'high-school-warrior');
   await setup.selectOption('magic-akari');
   assert.equal(await page.evaluate(()=>localStorage.getItem('traditional-table-hero')),'high-school-warrior');
   await launch();
   assert.equal(await setup.inputValue(),'magic-akari');
   const portrait=await lobby.locator('.mj-protagonist-portrait').evaluate(async el=>{
    const css=getComputedStyle(el),url=css.backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
    if(!url)return null;
    const image=new Image();image.src=url;await image.decode();
    return {path:new URL(url).pathname,size:css.backgroundSize,left:css.backgroundPositionX,width:image.naturalWidth};
   });
   assert(portrait&&portrait.path.endsWith('/magic-akari.webp')&&portrait.size==='600% 100%'&&['0%','0px'].includes(portrait.left)&&portrait.width>=1500,'Actual six-frame portrait draws the first expression without cutting it at the center');
   if(out)await page.screenshot({path:join(out,'mahjong-protagonist-'+lang+'.png')});
   // The test installs legal scenario inputs only; actual engine commits and actual WebAudio remain untouched.
   await hit(lobby.locator('article').nth(lang==='en'?1:0).locator('button').first());
   const screen=page.locator('.mj-screen'),back=screen.locator('.mj-header>button').first();
   const cue=(word,serial)=>page.locator('[data-mahjong-declaration="'+word+'"][data-mahjong-declaration-serial="'+serial+'"]').waitFor();
   const expected=async(hero,word)=>page.evaluate(async({hero,word})=>{
    const v=await import('/src/mini-games/mahjong/mahjongVoices.ts');
    const s=await import('/src/rpg/residentVoiceSynth.ts');
    return window.hashVoice(s.renderResidentVoice(s.residentVoiceMoras(v.MAHJONG_DECLARATIONS[word]),v.mahjongVoiceProfile(hero)));
   },{hero,word});
   const voiceCount=n=>page.waitForFunction(wanted=>window.voiceProbe.length===wanted,n);
   const rig=async(kind)=>page.evaluate(async kind=>{
    const {createTable,tableStep}=await import('/src/mini-games/mahjong/table.ts');
    const table=createTable();
    table.lastDeclaration=window.mahjongProbe.table.lastDeclaration;
    const no=[0,2,4,6,8,9,11,13,15,17,27,29,31];
    const tiles=(types,tag)=>types.map((type,i)=>({id:tag+'-'+i,type}));
    table.players.forEach((p,i)=>p.hand=tiles(no,'none'+i));
    table.interrupted=true;table.phase='discard';table.turn=kind==='pon'?3:0;
    if(kind==='pon'){
     table.players[0].hand=tiles([31,31,0,2,5,7,10,12,14,16,18,20,23],'human');
     table.players[3].hand.push({id:'offered',type:31});
     window.mahjongProbe.rig(tableStep(table,{type:'discard',id:'offered'}));
    }else if(kind==='kan'){
     table.players[0].hand=tiles([4,4,4,4,0,1,2,9,10,11,19,20,27,27],'human');
     table.drawn='human-3';
     window.mahjongProbe.rig(table);
    }else{
     table.players[0].hand=tiles([0,1,2,3,4,5,12,13,14,19,20,21,13,13],'human');
     table.drawn='human-11';
     window.mahjongProbe.rig(table);
    }
   },kind);
   const pon=screen.getByRole('button',{name:{ja:'ポン',en:'Pon',hi:'ぽん'}[lang],exact:true});
   await rig('pon');await pon.waitFor();
   assert.equal(await count(),0,'Legal offer has not yet declared');
   if(lang==='ja'){
    // Duplicate and forged input in one React event must still emit exactly one accepted serial.
    await page.evaluate(()=>{const {act,table}=window.mahjongProbe;const call=table.pending.calls.find(c=>c.seat===0&&c.kind==='pon');act({type:'react',call:{...call,ids:['not-a-tile']}});});
    assert.equal(await count(),0);
   }
   if(lang==='ja')await pon.evaluate(button=>{button.click();button.click();});
   else await hit(pon);
   await cue('pon',1);await voiceCount(1);
   assert.equal(await page.evaluate(()=>window.voiceProbe[0].hash),await expected('magic-akari','pon'));
   if(out&&lang==='ja')await page.screenshot({path:join(out,'mahjong-pon-ja.png')});
   if(lang==='ja'){
    // Rig the next genuine self action before the prior utterance is done when feasible.
    await rig('kan');
    await hit(screen.locator('.mj-actions button').filter({hasText:/^カン/}).first());
    await cue('kan',2);await voiceCount(2);
    assert.equal(await page.evaluate(()=>window.voiceProbe[1].hash),await expected('magic-akari','kan'));
    assert.equal(await page.evaluate(()=>window.maximumVoicesActive),1,'No overlapping utterances');
    const levels=()=>page.evaluate(()=>[window.mahjongTestAudio.getBgmVolume(),window.mahjongTestAudio.getSfxVolume()]);
    const beforeMute=await levels();
    await page.evaluate(()=>window.mahjongTestAudio.setVoiceVolume(0));
    assert.deepEqual(await levels(),beforeMute,'Voice level is independent of BGM and SE levels');
    await page.waitForFunction(()=>window.voicesActive===0);
    await rig('riichi');
    await hit(screen.getByRole('button',{name:'リーチを宣言',exact:true}));
    assert.equal(await count(),2,'Toggling riichi is silent');
    await hit(screen.getByRole('button',{name:'リーチ取消',exact:true}));
    await hit(screen.getByRole('button',{name:'リーチを宣言',exact:true}));
    await hit(screen.locator('[data-tile-id="human-11"]'));
    await hit(screen.getByRole('button',{name:'捨てる',exact:true}));
    await cue('riichi',3);
    assert.equal(await count(),2,'A committed declaration is silent at voice volume zero');
    await page.evaluate(()=>window.mahjongTestAudio.setVoiceVolume(1));
    assert.deepEqual(await levels(),beforeMute);
    assert.equal(await count(),2,'Unmuting must not replay the missed declaration');
    await hit(back);await lobby.waitFor();
    await setup.selectOption('high-school-warrior');
    await hit(lobby.locator('article').first().locator('button').first());
    await rig('riichi');
    await hit(screen.getByRole('button',{name:'リーチを宣言',exact:true}));
    await hit(screen.locator('[data-tile-id="human-11"]'));
    await hit(screen.getByRole('button',{name:'捨てる',exact:true}));
    await cue('riichi',1);await voiceCount(3);
    assert.equal(await page.evaluate(()=>window.voiceProbe[2].hash),await expected('high-school-warrior','riichi'));
    // The production exit aborts only its own original-voice node.
    await hit(back);await lobby.waitFor();await page.waitForFunction(()=>window.voicesActive===0);
    assert(await page.evaluate(()=>window.voiceProbe[2].stopped));
    await hit(lobby.locator('article').nth(2).locator('button').first());
    assert.equal(await screen.locator('.mj-hand-rogue button').count(),16);
    await hit(screen.getByRole('button',{name:'形のヒント',exact:true}));
    await hit(screen.getByRole('button',{name:/組を確定/}));
    assert.equal(await count(),3,'Travel mode does not speak Mahjong declarations');
    await context.unroute(akariPon,forceFallback);
    await launch();
    await setup.selectOption('magic-akari');
    await hit(lobby.locator('article').first().locator('button').first());
    await page.evaluate(()=>{
     window.recordedMahjong=[];
     const play=HTMLMediaElement.prototype.play;
     HTMLMediaElement.prototype.play=function(...args){
      if(this.src.includes('/sfx/mahjong/magic-akari/pon.ogg'))
       this.addEventListener('playing',()=>window.recordedMahjong.push(this.currentSrc),{once:true});
      return play.apply(this,args);
     };
    });
    await rig('pon');await pon.waitFor();
    const ok=page.waitForResponse(response=>akariPon.test(response.url())&&response.ok());
    await hit(pon);await cue('pon',1);await ok;
    await page.waitForFunction(()=>window.recordedMahjong.length===1);
    assert.equal(await count(),0,'A successful original recording never also plays fallback PCM');

   }
   assert.deepEqual(errors,[]);
   console.log('PASS Mahjong '+lang+' '+width+'×'+height+': existing list/title, choice and reload, PCM through Web Audio, committed play and voice isolation');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
