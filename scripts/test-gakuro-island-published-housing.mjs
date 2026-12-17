import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join as joinPath} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

// Safety: only fresh synthetic profiles on the authorized public app and its existing broker.
const signal='0.peerjs.com';
const deployed='https://yiictsc.github.io/math-rogue/';
const allowRelay=process.env.ISLAND_SIGNAL_TEST==='1';
if(!allowRelay)throw new Error('Set ISLAND_SIGNAL_TEST=1 for a synthetic test on the existing PeerJS Cloud broker.');
const compiled=await build({stdin:{contents:`
import {ISLAND_SAVE_KEY,writeIslandSave,createIslandWithFacilityPlan,getIslandForState} from './src/mini-games/gakuro-island/engine';
import {islandVisitNativeHousingSite} from './src/mini-games/gakuro-island/islandVisitNativeHousingSite';
const state=createIslandWithFacilityPlan({seed:'ribbon-river',name:'検証用の島',playerName:'検証ホスト',mode:'real'},0);
const world=getIslandForState(state), ok=islandVisitNativeHousingSite(state);
const tile=world.tiles.filter(({x,z})=>ok(x,z)).sort((a,b)=>Math.hypot(a.x-world.spawn.x,a.z-world.spawn.z)-Math.hypot(b.x-world.spawn.x,b.z-world.spawn.z))[0];
export const seed={key:ISLAND_SAVE_KEY,save:writeIslandSave(state),lot:{x:tile.x,z:tile.z}};
`,loader:'ts',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {seed}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));
const events=[],errors=[],rtc=new Map();
const proxy=process.env.ISLAND_BROWSER_PROXY&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined;
let browser,host,guest,hostContext,guestContext;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,proxy,args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const isHost of [true,false]){
  const context=await browser.newContext(isHost?{viewport:{width:1100,height:820}}:{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await context.addInitScript(({deployed,seed,isHost})=>{
   if(location.origin!==new URL(deployed).origin)return;
   if(!sessionStorage.getItem('island-release-test-seeded')){
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',schoolYear:2026,dailyAssignmentLanguageMode:'JAPANESE',className:'',number:'',name:''}));
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
    localStorage.setItem('pixel_spire_bgm_mode_v1','OFF');
    if(isHost&&!localStorage.getItem(seed.key))localStorage.setItem(seed.key,seed.save);
    sessionStorage.setItem('island-release-test-seeded','yes');
   }
   globalThis.islandSignalFixture={titleState:()=>localStorage.getItem(seed.key)!==null,
    enrolled:()=>Boolean(JSON.parse(localStorage.getItem(seed.key)||'null')?.state?.cottageSaveGeneration),lot:()=>seed.lot};

   const original=globalThis.RTCPeerConnection;const calls=[];
   globalThis.RTCPeerConnection=class extends original{constructor(...args){super(...args);calls.push(this);}};
   globalThis.peerProof=async()=>Promise.all(calls.map(async p=>({connection:p.connectionState,ice:p.iceConnectionState,gather:p.iceGatheringState,sctp:p.sctp?.state,candidates:[...(await p.getStats()).values()].filter(s=>s.type==='local-candidate').map(s=>s.candidateType)})));
  },{deployed,seed,isHost});
  if(isHost)hostContext=context;else guestContext=context;
 }
 const openObservedPage=async(context,label)=>{
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error'&&/Failed to load module|Uncaught|Unexpected token|MIME type/.test(m.text()))errors.push(m.text());});
  page.on('requestfailed',r=>{const u=new URL(r.url());if(u.hostname===signal)events.push([label,'signaling fetch failed',r.failure()?.errorText]);});
  page.on('websocket',ws=>{const u=new URL(ws.url()); if(u.hostname!==signal)return;events.push([label,'signaling opened']); ws.on('framereceived',frame=>{
   try{const message=JSON.parse(String(frame.payload));if(typeof message.type==='string')events.push([label,'signal',message.type]);}catch{}
  });ws.on('socketerror',error=>events.push([label,'signaling websocket error',String(error).replace(/https?:\/\/\S+/g,'[URL]')]));});
  return page;
 };
 host=await openObservedPage(hostContext,'host');guest=await openObservedPage(guestContext,'guest');
 const enter=async(p,hosting)=>{
  for(let attempt=0;;attempt++){
   try{await p.goto(deployed,{waitUntil:'domcontentloaded',timeout:60000});break;}
   catch(error){if(attempt>=1||!/ERR_ABORTED/.test(String(error)))throw error;}
  }
  const menu=p.getByRole('button',{name:'ミニゲーム',exact:true});
  const notice=p.getByRole('heading',{name:'Web版の冒険時間が変わりました',exact:true});
  const acknowledge=p.getByRole('button',{name:'わかった！',exact:true});
  await menu.waitFor({timeout:60000});
  if(await notice.waitFor({timeout:3500}).then(()=>true).catch(()=>false)){
   await acknowledge.click();
   await notice.waitFor({state:'hidden'});
  }
  await menu.click({timeout:30000});
  await p.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
  const entry=p.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:/^(計算|Math)$/}).click();
  const unit=entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算|Addition and Subtraction within 20/}).first();
  const start=entry.getByRole('button',{name:'この条件で開始',exact:true});
  await unit.waitFor();
  for(let attempt=0;attempt<3&&!await start.isVisible();attempt++){
   await unit.press('Space');
   if(await start.waitFor({timeout:1000}).then(()=>true).catch(()=>false))break;
  }
  await start.click();
  await p.locator('[data-island-phase=title]').waitFor();
 };
 if(process.env.ISLAND_RELEASE_TITLE_ONLY==='1'){
  await enter(host,true);await enter(guest,false);
  console.log('PASS: normal published site enters the Island title through the real mini-game picker');
 }else if(process.env.ISLAND_EXPECT_SIGNAL_FAILURE==='1'){
  // This separate negative case deliberately closes the test WSS before signaling succeeds.
  await host.routeWebSocket('wss://'+signal+'/**',route=>route.close());
  await enter(host,true);
  await host.locator('[data-island-housing-start=host]').click();
  await host.getByRole('checkbox').check();
  await host.locator('[data-island-housing-open]').click();
  await host.getByText('通信を開始できませんでした。時間をおいて、もう一度お試しください。',{exact:true}).waitFor();
  assert.equal(await host.evaluate(()=>islandSignalFixture.enrolled()),false);
  assert.equal(await host.locator('[data-island-housing-invite]').count(),0);
  console.log('PASS: signaling failure is distinct from host denial and leaves the native save unenrolled');
 }else {
 let persistenceTested=false;
 const joinRoom=async()=>{
  await enter(host,true);await enter(guest,false);
  assert.equal(await guest.evaluate(()=>islandSignalFixture.titleState()),false,'Guest made an ordinary save');
  await host.locator('[data-island-housing-start=host]').click();
  await guest.locator('[data-island-housing-start=join]').tap();
  await host.getByRole('checkbox').check();
  await host.locator('[data-island-housing-open]').click();
  const label=host.locator('[data-island-housing-invite]');
  try{await label.waitFor();}catch(error){
   if(!persistenceTested)assert.equal(await host.evaluate(()=>islandSignalFixture.enrolled()),false,'Failed connection must not modify initial save generation');
   throw error;
  }
  assert.equal(await host.evaluate(()=>islandSignalFixture.enrolled()),true);persistenceTested=true;
  const code=(await label.textContent()).trim(); assert.match(code,/^H-[A-F0-9]{10}$/);
  console.log('PASS: actual Island title created a room on the intended signaling service');
  await guest.getByPlaceholder('H-…').fill(code);
  await guest.getByRole('button',{name:'参加を申し込む',exact:true}).tap();
  await host.getByRole('button',{name:'承認',exact:true}).waitFor();
  assert.equal(await guest.locator('[data-island-live-start],[data-island-housing-place]').count(),0,'Unauthorised guest already has island access');
  await host.getByRole('button',{name:'承認',exact:true}).click();
  await guest.locator('[data-island-housing-place]').waitFor();
  for(const p of [host,guest])assert((await p.evaluate(()=>peerProof())).some(c=>c.connection==='connected'&&c.sctp==='connected'),'No real RTC data channel');
  return code;
 };
 const code=await joinRoom();
 console.log('PASS: two browsers approved over a genuine peer data channel');
 assert.equal(await host.getByText('地形の協力観察（開発試験）',{exact:true}).count(),0);
 const lot=await host.evaluate(()=>islandSignalFixture.lot()); assert(lot);
 const at=await guest.locator('.island-host-housing .island-housing-map').evaluate((svg,p)=>{
  const q=new DOMPoint(p.x+.5,p.z+.5).matrixTransform(svg.getScreenCTM());return {x:q.x,y:q.y};
 },lot);
 await guest.touchscreen.tap(at.x,at.y);
 await guest.locator('[data-island-housing-place]').tap();
 await guest.getByText('家を保存しました。',{exact:true}).waitFor();
 await guest.getByText('あなたの家があります。',{exact:false}).waitFor();
 for(const [name,p] of [['host',host],['guest',guest]]){
  await p.locator('[data-island-live-start]')[name==='host'?'click':'tap']();
  assert.equal(await p.locator('[data-island-live-player]').count(),2);
 }
 const occupants=p=>p.locator('[data-island-live-player]').evaluateAll(nodes=>nodes.map(el=>({slot:Number(el.dataset.islandLivePlayer),x:Number(el.dataset.x),z:Number(el.dataset.z)})));
 const coordinate=async(p,expected)=>{
  const end=Date.now()+10000;
  while(Date.now()<end){
   const v=(await occupants(p)).find(q=>q.slot===expected.slot);
   if(v?.x===expected.x&&v.z===expected.z)return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.deepEqual((await occupants(p)).find(q=>q.slot===expected.slot),expected);
 };
 const guestStart=(await occupants(guest)).find(q=>q.slot!==0);
 assert(guestStart);
 await guest.locator('[data-island-live-move=down]').tap();
 await Promise.all([host,guest].map(p=>coordinate(p,{...guestStart,z:guestStart.z+1})));
 const hostStart=(await occupants(host)).find(q=>q.slot===0);
 assert(hostStart);
 await host.locator('[data-island-live-walk]').focus();
 await host.keyboard.press('ArrowRight');
 await Promise.all([host,guest].map(p=>coordinate(p,{...hostStart,x:hostStart.x+1})));
 console.log('PASS: two-way movement and a saved guest home through the visible UI');
 await host.getByRole('button',{name:'部屋を閉じる',exact:true}).click();
 await guest.locator('[data-island-housing-phase=ended],[data-island-housing-phase=paused]').waitFor();
 await guest.close();await host.close();
 host=await openObservedPage(hostContext,'host');guest=await openObservedPage(guestContext,'guest');
 const renewed=await joinRoom(); assert.notEqual(renewed,code);
 await guest.getByText('あなたの家があります。',{exact:false}).waitFor();
 const selected=await guest.locator('.island-host-housing select').inputValue();assert.equal(selected,'mint');
 const restored=await guest.locator('.island-host-housing .island-housing-map path[fill="#21c4a2"]').getAttribute('d');
 assert(restored?.startsWith('M'+lot.x+' '+(lot.z+.48)),'The house did not return to the same plot');
 console.log('PASS: reconnect with new invite restored the same house');
 const out=process.env.ISLAND_SIGNAL_SHOTS;
 if(out){
  await mkdir(out,{recursive:true});
  await host.locator('[data-island-live-start]').click();
  await guest.locator('[data-island-live-start]').tap();
  for(const [name,p] of [['host',host],['guest',guest]])try{
   const canvas=p.locator('[data-island-live-walk] canvas[data-island-visit-live-webgl]');
   await canvas.waitFor({timeout:15000});
   assert(await canvas.evaluate(c=>!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));
   await new Promise(resolve=>setTimeout(resolve,1000));
   const css=await p.addStyleTag({content:'[data-island-housing-invite]{visibility:hidden!important}'});
   const cdp=await p.context().newCDPSession(p);
   try{
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(joinPath(out,name+'-shared-walk.png'),Buffer.from(data,'base64'));
   }finally{await cdp.detach();await css.evaluate(node=>node.remove());}
  }catch{console.log('Screenshot unavailable for '+name+'; continuing the release gate.');}
 }
 await host.getByRole('button',{name:'承認を取り消す',exact:true}).click();
 await guest.locator('[data-island-housing-phase=ended],[data-island-housing-phase=denied],[data-island-housing-phase=expired]').waitFor();
 assert.equal(await guest.locator('[data-island-housing-place]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: two-way shared walking, home placement, fresh-invite restoration and revocation through actual title');
 }
}catch(e){
 for(const [n,p] of [['host',host],['guest',guest]])if(p)rtc.set(n,await p.evaluate(async ()=>({phase:document.querySelector('[data-island-housing-phase]')?.dataset.islandHousingPhase,details:await peerProof(),body:document.body.innerText.replace(/H-[A-F0-9]{10}/g,'[test invite]').slice(0,650)})).catch(()=>null));
 console.error(JSON.stringify({events,errors,rtc:[...rtc]}));throw e;
}finally{await browser?.close();}
