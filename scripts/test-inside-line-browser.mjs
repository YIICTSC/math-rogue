import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {build} from 'esbuild';
const audioFixture={name:'inside-audio-recorder',setup:b=>b.onLoad({filter:/services\/audioService\.ts$/},()=>({loader:'ts',contents:`const cue=(type,options)=>{(window.insideCues??=[]).push(type);(window.insideModes??=[]).push({type,mode:options?.mode});};export const audioService={acquireBgmScene(type,options){cue(type,options);return Object.assign(()=>cue('release'),{update(next,options){cue(next,options);}});},setBgmMode(mode){window.insideBgmMode=mode;},setBgmVolume(){},setSfxVolume(){},playSound(effect){(window.insideSfx??=[]).push(effect);},unlockAudio:async()=>true,handleAppBackground(){},handleAppForeground:async()=>{}};`}))};
// Exercise the real index and standalone shell. Leave unrelated games and
// the service worker out of the fixture without replacing the URL decision.
const shellFixture={name:'unrelated-apps',setup:b=>{
 b.onResolve({filter:/^\.\/(?:src\/(?:App|styles\.css|quiz-show\/QuizShow|services\/webAssetCacheService)|mini-games\/(?:star-rescue\/StarRescue|arduboy\/ArduboySimulator))$/},({path})=>({namespace:'unrelated',path}));
 b.onLoad({filter:/.*/,namespace:'unrelated'},({path})=>({loader:'jsx',resolveDir:process.cwd(),contents:path.endsWith('webAssetCacheService')?'export const registerWebServiceWorker=async()=>undefined;':path.endsWith('.css')?'':"import React from 'react';export default ()=> <div data-testid='ordinary-app'/>;"}));
}};
let outputFiles;
const live=process.env.INSIDE_LIVE==='1', peers=new Map();
const server=createServer((req,res)=>{
 if(req.url.startsWith('/peerjs/id')){res.setHeader('content-type','text/plain');return res.end(randomUUID());}
 if(req.url.split('?')[0]==='/'){res.setHeader('content-type','text/html; charset=utf-8');return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><div id="root" style="height:100dvh"></div><style>body{margin:0}</style><script src="/fixture.js"></script>');}
 const f=outputFiles.find(f=>f.path.endsWith(req.url));if(!f){res.statusCode=404;return res.end();}
 res.setHeader('content-type',req.url.endsWith('.css')?'text/css':'application/javascript');res.end(f.contents);
});
const signal=new WebSocketServer({server,maxPayload:65536});
signal.on('connection',(socket,req)=>{
 const id=new URL(req.url,'http://localhost').searchParams.get('id');
 if(!id||peers.has(id)){socket.close();return;}
 peers.set(id,socket);socket.send(JSON.stringify({type:'OPEN'}));
 socket.on('message',body=>{
  const packet=JSON.parse(String(body));
  if(['OFFER','ANSWER','CANDIDATE','LEAVE'].includes(packet.type)&&packet.dst){
   peers.get(packet.dst)?.send(JSON.stringify({...packet,src:id}));
  }
 });
 socket.on('close',()=>peers.delete(id));
});
let browser;
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 ({outputFiles}=await build({entryPoints:{fixture:'index.tsx'},bundle:true,platform:'browser',write:false,outdir:'virtual-build',entryNames:'fixture',define:{'process.env.NODE_ENV':'"production"','import.meta.env':'{}'},loader:{'.webp':'dataurl'},plugins:live?[audioFixture,shellFixture]:[audioFixture,shellFixture,{
  name:'hermetic-peerjs-signaling',setup:b=>b.onLoad({filter:/insideNetwork\.ts$/},async ({path})=>{
   const source=await readFile(path,'utf8');
   const from="const configure={host:'0.peerjs.com',port:443,secure:true,path:'/'};";
   assert(source.includes(from));
   const normal=source.replace(from,"const configure={host:'127.0.0.1',port:"+server.address().port+",secure:false,path:'/',config:{iceServers:[]}};")
     .replace('export function connectInside(', 'function connectInsideRtc(')
     .replace("    if(closed||leaving||match||linked?.open)return;","    if((window as any).__insideHoldLink||closed||leaving||match||linked?.open)return;")
     .replace('    linked=channel;attemptAt=Date.now();previous?.close();','    linked=channel;attemptAt=Date.now();previous?.close();(window as any).__insideDrop=()=>channel.close();')
     .replace("      if(p.kind==='state'&&p.view", "      if(p.kind==='state'&&(window as any).__insideDropSnapshot){(window as any).__insideObservedDrop=true;return;}\n      if(p.kind==='state'&&p.view");
   return {loader:'ts',contents:normal+`
    // A deterministic 40-seat room for UI sizing only; the 3 browser round below still uses RTC.
    export function connectInside(...args:Parameters<typeof connectInsideRtc>){
     if(location.hash!=='#full-lobby')return connectInsideRtc(...args);
     const match=new InsideMatch('host',()=>0,args[5]);
     for(let i=match.players.length;i<40;i++)match.join('fixture-seat-'+i,{name:i%5===0?'テスト用のとても長い参加者の名前':'調査員 '+String(i+1).padStart(2,'0'),icon:['cool-01','anime-02','emo-03','style-02','🐱'][i%5]});
     setTimeout(()=>args[2](match.view('host'),'ABCDEFGHJK',0),0);
     return {dispose(){},act(){return false;}};
    }`};
  }),
 }]}));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const pages=await Promise.all([[1280,800],[390,844],[844,390]].map(([width,height],i)=>browser.newPage({viewport:{width,height},hasTouch:i>0,isMobile:i>0})));
 const errors=[];for(const p of pages){p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});}
 const url='http://127.0.0.1:'+server.address().port+'/';
 const phase=(p,name)=>p.locator('[data-phase="'+name+'"]').waitFor({timeout:22000});
 const button=(p,name)=>p.getByRole('button',{name,exact:true});
 if(!live){
  for(const [width,height,spectator] of [[1280,800,false],[390,844,false],[320,568,false],[844,390,true],[568,320,false]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
   await p.goto(url+'?play=inside-line#full-lobby');await phase(p,'entry');
   if(spectator)await p.getByRole('radio',{name:'観戦する',exact:true}).check();
   await button(p,'部屋をつくる').click();await phase(p,'lobby');
   const roster=p.getByRole('list',{name:'参加者一覧'});
   assert.equal(await roster.getByRole('listitem').count(),40);
   const geometry=await roster.evaluate(list=>{
    const bounds=list.closest('.inl-lobby').getBoundingClientRect(), roster=list.getBoundingClientRect();
    const start=document.querySelector('.inl-controls').getBoundingClientRect();
    return {rosterTop:roster.top,rosterBottom:roster.bottom,rosterRight:roster.right,boundsTop:bounds.top,boundsBottom:bounds.bottom,boundsRight:bounds.right,startBottom:start.bottom,windowHeight:innerHeight};
   });
   assert(await button(p,'ゲーム開始').isEnabled());
   assert(await button(p,'手番時間の設定').evaluate(el=>{const r=el.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth+1;}));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.INSIDE_SHOTS){
    await mkdir(process.env.INSIDE_SHOTS,{recursive:true});
    await p.screenshot({path:process.env.INSIDE_SHOTS+'/inside-lobby-40-'+width+'x'+height+'.png'});
   }
   assert(geometry.rosterTop>=geometry.boundsTop-1&&geometry.rosterBottom<=geometry.boundsBottom+1&&geometry.rosterRight<=geometry.boundsRight+1&&geometry.startBottom<=geometry.windowHeight+1,width+'×'+height+' does not fit: '+JSON.stringify(geometry));
   await p.close();
  }
  console.log('PASS all 40 seats fit without scrolling on five desktop/touch layouts; fixture only');
 }
 if(process.env.INSIDE_LOBBY_ONLY!=='1'){
 const host=pages[0];
 await host.goto(url+'?play=inside-line&adminDebug=1');
 await host.getByTestId('ordinary-app').waitFor({state:'attached'});
 await host.evaluate(()=>localStorage.setItem('pixel_spire_current_assignment_v1','{}'));
 await host.goto(url+'?play=inside-line');
 await host.getByRole('status').getByText('かだい・がくしゅうかんり中は このリンクから あそべません。').waitFor();
 await host.evaluate(()=>localStorage.removeItem('pixel_spire_current_assignment_v1'));
 await host.goto(url+'?play=inside-line');
 await phase(host,'entry');
 assert.equal(await host.getByText('DEBUG',{exact:true}).count(),0);
 const inviteProbe=pages[1];
 const previewCode='23456789AB';
 await inviteProbe.goto(url+'?inside='+previewCode);
 await phase(inviteProbe,'entry');
 assert.equal(await button(inviteProbe,'部屋をつくる').count(),0);
 assert.equal(await inviteProbe.getByLabel('招待コード').inputValue(),previewCode);
 if(process.env.INSIDE_SHOTS){
  await mkdir(process.env.INSIDE_SHOTS,{recursive:true});
  await host.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-direct-host.png'});
  await inviteProbe.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-direct-guest.png'});
 }
 console.log('PASS standalone host and invite entry with debug disabled; normal app and assignment gate preserved');
 await host.waitForFunction(()=>document.querySelector('.inl-title-art')?.naturalWidth>100);
 assert((await host.evaluate(()=>window.insideModes??[])).some(c=>c.type==='poker_play'&&c.mode==='OLD'));
 await button(host,'部屋をつくる').click();await phase(host,'lobby');
 const limit=host.getByLabel('1問の制限時間');
 assert.equal(await limit.inputValue(),'5');
 if(process.env.INSIDE_SHOTS)await host.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-round-time.png'});
 const code=await host.getByTestId('inside-invite').innerText();
 for(const [index,guest] of pages.slice(1).entries()){
  await guest.goto(url+'?inside='+code);await phase(guest,'entry');
  assert.equal(await button(guest,'部屋をつくる').count(),0);
  assert.equal(await guest.getByLabel('招待コード').inputValue(),code);
  const nickname='テスト探偵 '+(index+1);
  await guest.getByLabel('参加名（ニックネーム・任意）').fill(nickname);
  await button(guest,'アイコンを選ぶ').click();
  const iconPicker=guest.getByRole('dialog',{name:'参加者アイコンを選ぶ'});
  await iconPicker.waitFor();
  if(index===0){
   await iconPicker.getByRole('button',{name:'アイコン 🐧',exact:true}).click();
   await iconPicker.waitFor({state:'hidden'});
   await button(guest,'アイコンを選ぶ').click();
   await iconPicker.getByRole('button',{name:'写真',exact:true}).click();
   await button(guest,'カメラで写真を撮る').click();
   await guest.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(x=>x.textContent==='この写真を使う')?.disabled);
   await button(guest,'この写真を使う').click();
  }else{
   for(const category of ['かっこいい','エモい','おしゃれ','アニメ']){
    await iconPicker.getByRole('button',{name:category,exact:true}).click();
    assert.equal(await iconPicker.locator('.inl-icon-grid button').count(),16);
   }
   if(process.env.INSIDE_SHOTS)await guest.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-icon-picker.png'});
   await iconPicker.getByRole('button',{name:'アニメ 3',exact:true}).click();
   await iconPicker.waitFor({state:'hidden'});
   assert.equal(await button(guest,'アイコンを選ぶ').locator('[data-avatar-art="anime-03"]').count(),1);
   await button(guest,'アイコンを選ぶ').click();
   await iconPicker.getByRole('button',{name:'かっこいい',exact:true}).click();
   await guest.keyboard.press('Escape');
   await iconPicker.waitFor({state:'hidden'});
   assert.equal(await button(guest,'アイコンを選ぶ').locator('[data-avatar-art="anime-03"]').count(),1);
  }
  await button(guest,'参加する').click();await phase(guest,'lobby');
  const entry=host.getByRole('listitem').filter({hasText:nickname});
  await entry.waitFor();
  if(index===0)assert.match(await entry.locator('img').getAttribute('src'),/^data:image\/jpeg;base64,/);
  else await entry.locator('[data-avatar-art="anime-03"]').waitFor();
 }
 const guideText='アドバンスモードの役職ガイド';
 await button(host,'役職ガイド').click();
 const guide=host.getByRole('dialog',{name:guideText});await guide.waitFor();
 const mode=guide.getByRole('checkbox',{name:'アドバンスモードを使う',exact:true});
 assert.equal(await mode.isChecked(),false);
 await mode.check();
 await guide.getByRole('checkbox',{name:'共犯者を追加',exact:true}).check();
 await guide.getByRole('checkbox',{name:'占い師を追加',exact:true}).check();
 await guide.getByRole('checkbox',{name:'聞き込み役を追加',exact:true}).uncheck();
 for(const guest of pages.slice(1)){
  await button(guest,'役職ガイド：ON').click();
  const readonly=guest.getByRole('dialog',{name:guideText});await readonly.waitFor();
  assert.equal(await readonly.getByRole('checkbox').count(),0);
  await readonly.getByText('無効',{exact:true}).waitFor();
  await readonly.getByRole('button',{name:'閉じる',exact:true}).click();
 }
 if(process.env.INSIDE_SHOTS)await host.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-role-guide.png'});
 await mode.uncheck();
 await guide.getByRole('button',{name:'閉じる',exact:true}).click();
 // This scripted batch is faster than a player and spans several host settings;
 // start a fresh window for the existing 8-message-per-second limiter.
 await host.waitForTimeout(1100);
 await button(host,'手番時間の設定').click();
 const timing=host.getByRole('dialog',{name:'手番時間の設定'});
 await timing.getByLabel('回答する時間',{exact:true}).selectOption('0');
 assert.equal(await timing.getByLabel('回答する時間',{exact:true}).inputValue(),'0');
 await timing.getByLabel('回答する時間',{exact:true}).selectOption('40');
 await timing.getByLabel('参加者を選ぶ').selectOption({label:'テスト探偵 1'});
 await timing.getByLabel('個別：回答する時間',{exact:true}).selectOption('0');
 assert.equal(await timing.getByLabel('個別：回答する時間',{exact:true}).inputValue(),'0');
 await timing.getByLabel('個別：回答する時間',{exact:true}).selectOption('');
 await timing.getByRole('button',{name:'閉じる',exact:true}).click();
 await limit.selectOption('0');
 for(const guest of pages.slice(1))await guest.getByText('1問の制限時間：無制限',{exact:true}).waitFor();
 await limit.selectOption('2');
 for(const guest of pages.slice(1))await guest.getByText('1問の制限時間：2分',{exact:true}).waitFor();
 await host.waitForTimeout(1100); // Room settings and the round are separate bursts.
 await button(host,'ゲーム開始').click();
 await Promise.all(pages.map(p=>phase(p,'topic')));
 const heldConfirmation=async(p,viaMouse=false)=>{
  const check=p.getByTestId('inside-secret-check');
  assert.equal(await check.getAttribute('aria-expanded'),'false');
  assert.equal(await check.getByTestId('inside-topic').count(),0);
  if(viaMouse){
   const box=await check.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
  }else{await check.focus();await p.keyboard.down('Space');}
  try{
   await check.and(p.locator('[aria-expanded=true]')).waitFor();
   const read=async key=>await check.getByTestId(key).count()?await check.getByTestId(key).innerText():undefined;
   return {topic:await read('inside-topic'),role:await read('inside-held-role')};
  }finally{
   if(viaMouse)await p.mouse.up();else await p.keyboard.up('Space');
   assert.equal(await check.getByTestId('inside-topic').count(),0);
   assert.equal(await check.getByTestId('inside-held-role').count(),0);
  }
 };
 let answerer;for(const p of pages)if(await button(p,'分かる').count())answerer=p;
 assert(answerer);
 const first=await answerer.getByTestId('inside-secret-preview').getByTestId('inside-topic').innerText();
 await button(answerer,'お題を変える').click();
 await answerer.waitForFunction(before=>document.querySelector('[data-testid="inside-topic"]')?.textContent!==before,first);
 const topic=await answerer.getByTestId('inside-secret-preview').getByTestId('inside-topic').innerText();
 assert(topic&&topic!==first);
 for(const p of pages){
  const talk=p.getByRole('log');
  assert.match(await talk.evaluate(el=>getComputedStyle(el).backgroundImage),/data:image\/svg/);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await button(answerer,'分かる').click();
 await Promise.all(pages.map(p=>phase(p,'insider')));
 let insider,ordinary;
 for(const p of pages){
  const preview=p.getByTestId('inside-secret-preview');
  await preview.waitFor();
  assert.equal(await p.getByTestId('inside-secret-check').count(),0);
  const actual=preview.getByTestId('inside-topic');
  if(await actual.count()){assert.equal(await actual.innerText(),topic);assert.notEqual(p,answerer);insider=p;}
  else if(p===answerer)assert.equal(await preview.getByTestId('inside-held-role').innerText(),'回答者');
  else {assert.equal(await preview.getByTestId('inside-held-role').innerText(),'参加者');ordinary=p;}
 }
 assert(insider&&ordinary);
 for(const p of pages)await button(p,'確認した').waitFor();
 await button(insider,'確認した').click();
 await button(insider,'確認済み').waitFor();
 assert.equal(await ordinary.locator('[data-phase="insider"]').count(),1);
 for(const p of pages)if(p!==insider)await button(p,'確認した').click();
 await Promise.all(pages.map(p=>phase(p,'question')));
 for(const p of pages)assert.equal(await p.getByTestId('inside-secret-preview').count(),0);
 assert.equal((await heldConfirmation(answerer,true)).topic,topic);
 assert.equal((await heldConfirmation(insider)).topic,topic);
 assert.equal((await heldConfirmation(ordinary)).role,'参加者');
 for(const p of pages)assert.match(await p.getByTestId('inside-round-clock').innerText(),/^全体 (2:00|1:5[5-9])$/);
 let asker;for(const p of pages)if(await p.getByLabel('あなたの順番です').count())asker=p;
 assert(asker);
 for(const p of pages)await p.waitForFunction(want=>(window.insideSfx?.length??0)===want,p===asker?1:0);
 const input=asker.getByLabel('あなたの順番です');
 await input.fill('書きかけ');
 await button(asker,'質問例').click();
 const picker=asker.getByRole('dialog',{name:'質問例'});
 await picker.waitFor();
 assert.equal(await picker.locator('section button').count(),12);
 await asker.keyboard.press('Escape');await picker.waitFor({state:'hidden'});
 assert.equal(await input.inputValue(),'書きかけ');
 await button(asker,'質問例').click();
 if(process.env.INSIDE_SHOTS){
  await mkdir(process.env.INSIDE_SHOTS,{recursive:true});
  await asker.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-question-examples.png'});
 }
 await picker.getByRole('button',{name:'食べ物ですか？',exact:true}).click();
 await picker.waitFor({state:'hidden'});
 assert.equal(await input.inputValue(),'食べ物ですか？');
 assert.equal(await answerer.getByRole('log').getByText('食べ物ですか？',{exact:true}).count(),0);
 await button(asker,'質問する').click();
 await phase(answerer,'answer');
 for(const p of pages)await p.waitForFunction(want=>(window.insideSfx?.length??0)===want,(p===asker||p===answerer)?1:0);
 await answerer.getByRole('log').getByText('食べ物ですか？',{exact:true}).waitFor();
 const answerPanel=answerer.getByRole('region',{name:'回答する'});
 assert.equal(await answerPanel.getByRole('button').count(),3);
 for(const control of await answerPanel.getByRole('button').all())assert(await control.evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1;}));
 assert.equal(await asker.getByRole('region',{name:'回答する'}).count(),0);
 if(process.env.INSIDE_SHOTS){
  await mkdir(process.env.INSIDE_SHOTS,{recursive:true});
  await Promise.all(pages.map((p,i)=>p.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-'+['desktop','portrait','landscape'][i]+'.png'})));
 }
 await button(answerer,'わからない').click();
 await phase(ordinary,'question');
 if(asker===ordinary){
   await button(insider,'パス').click();
   await ordinary.getByLabel('あなたの順番です').waitFor();
 }
 await ordinary.getByLabel('あなたの順番です').fill('これは正解ではない架空の単語');
 await button(ordinary,'答えを送る').click();
 await Promise.all(pages.map(p=>p.getByRole('log').locator('.inl-line.guess').filter({hasText:'不正解：これは正解ではない架空の単語'}).waitFor()));
 assert.equal(await answerer.getByRole('region',{name:'回答する'}).count(),0);
 await phase(insider,'question');
 if(process.env.INSIDE_SHOTS)await insider.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-wrong-guess.png'});
 await button(insider,'パス').click();
 await ordinary.getByLabel('あなたの順番です').fill(topic);
 await button(ordinary,'答えを送る').click();
 await Promise.all(pages.map(p=>phase(p,'judge')));
 const judgeName='正解者はインサイダー？';
 for(const p of pages){
  const modal=p.getByRole('dialog',{name:judgeName});
  await modal.waitFor();
  await modal.getByText('正解！',{exact:true}).waitFor();
  assert(await modal.getByRole('button',{name:'YES',exact:true}).isVisible());
  await modal.getByText('トーク履歴を見る',{exact:true}).click();
  const thread=modal.getByRole('region',{name:'投票中のトーク履歴'});
  await thread.getByText('食べ物ですか？',{exact:true}).waitFor();
  await thread.getByText('わからない',{exact:true}).waitFor();
  await modal.getByText('トーク履歴を見る',{exact:true}).click();
  assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 await host.keyboard.press('Escape');
 assert(await host.getByRole('dialog',{name:judgeName}).isVisible());
 if(process.env.INSIDE_SHOTS)await Promise.all(pages.map((p,i)=>p.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-verdict-'+['desktop','portrait','landscape'][i]+'.png'})));

 assert.equal(await ordinary.getByTestId('inside-topic').count(),0);
 for(const p of pages)await button(p,'NO').click();
 await Promise.all(pages.map(p=>phase(p,'suspect')));
 for(const p of pages)await p.getByRole('log').getByText('食べ物ですか？',{exact:true}).waitFor();
 // In this three-player match the only two candidates include the correct guesser.
 const guesserLabel=(await ordinary.locator('.inl-line.solved small').innerText()).trim();
 const names=await host.locator('.inl-suspects button').evaluateAll(buttons=>buttons.map(el=>el.getAttribute('aria-label')));
 const picked=names.find(v=>v!==guesserLabel);assert(picked);
 for(const p of pages)await button(p,picked).click();
 await Promise.all(pages.map(p=>phase(p,'result')));
 for(const p of pages)await p.getByRole('heading',{name:'調査員チームの勝利！',exact:true}).waitFor();
 const cues=await host.evaluate(()=>window.insideCues??[]);
 for(const type of ['rest','event','math','poker_play','victory'])assert(cues.includes(type),type);
 const played=await host.evaluate(()=>window.insideModes??[]);
 assert(played.some(c=>c.type==='poker_play'&&c.mode==='OLD'));
 assert.equal(played.filter(c=>c.type==='poker_play'&&c.mode==='NEW').length,1);
 assert.equal(cues.filter(c=>c==='math').length,1);
 const reconnecting=pages[1],snapshotClient=pages[2];
 if(!live){
  await snapshotClient.evaluate(()=>{window.__insideDropSnapshot=true;});
 }
 await button(host,'次のラウンドへ').click();
 await phase(host,'lobby');
 assert.equal(await limit.inputValue(),'2');
 if(!live){
  await snapshotClient.waitForFunction(()=>window.__insideObservedDrop===true);
  await phase(snapshotClient,'result');
  await snapshotClient.evaluate(()=>{window.__insideDropSnapshot=false;});
  // A later heartbeat notices the missed state even without another host action.
  await phase(snapshotClient,'lobby');
  await reconnecting.evaluate(()=>{window.__insideHoldLink=true;window.__insideDrop();});
  await reconnecting.getByRole('status').filter({hasText:'通信を再接続しています'}).waitFor();
 }else await Promise.all(pages.map(p=>phase(p,'lobby')));
 await limit.selectOption('1');
 await button(host,'ゲーム開始').click();
 await phase(host,'topic');
 if(!live)await reconnecting.evaluate(()=>{window.__insideHoldLink=false;});
 await Promise.all(pages.map(p=>phase(p,'topic')));
 if(!live){
  assert.equal(await reconnecting.locator('.inl-count').innerText(),'3/40');
  assert.equal(await reconnecting.getByRole('status').filter({hasText:'通信を再接続しています'}).count(),0);
 }
 for(const p of pages)if(await button(p,'分かる').count())await button(p,'分かる').click();
 await Promise.all(pages.map(p=>phase(p,'insider')));
 for(const p of pages)await button(p,'確認した').click();
 await Promise.all(pages.map(p=>phase(p,'question')));
 await host.clock.setFixedTime(Date.now()+48_000);
 await host.getByTestId('inside-line').and(host.locator('[data-urgency]')).waitFor();
 if(process.env.INSIDE_SHOTS)await host.screenshot({path:process.env.INSIDE_SHOTS+'/inside-line-urgency.png'});
 await host.clock.setFixedTime(Date.now()+62_000);
 await Promise.all(pages.map(p=>phase(p,'result')));
 for(const p of pages)await p.getByText('時間切れ：全員の負け',{exact:true}).waitFor();
 for(const p of [pages[1],host]){
  const before=p.url();
  await button(p,'戻る').click();
  await button(p,'退出する').click();
  await phase(p,'entry');
  assert.equal(p.url(),before);
  assert.equal(await p.getByTestId('ordinary-app').count(),0);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS 3 independent browser players: join, private topic, question, answer, guessing and two votes');
 }
}finally{await browser?.close();for(const client of signal.clients)client.terminate();signal.close();await new Promise(resolve=>server.close(resolve));}
