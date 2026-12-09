import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.RPG_PUBLISHED_ROOM_QA||await mkdtemp(join(tmpdir(),'rpg-build-room-'));
await mkdir(output,{recursive:true});
const signals=spawn(process.execPath,['--input-type=module','-e',
 "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0,path:'/rpg-build-test'},server=>process.send(server.address().port));"
],{stdio:['ignore','ignore','inherit','ipc']});
const port=await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{signals.kill();reject(new Error('Peer signaling did not start'));},10000);
 signals.once('message',port=>{clearTimeout(timer);resolve(port);});
});
let browser,vite;
try {
 const turn=process.env.RPG_EARTH_TURN_URL;
 const test3D=process.env.RPG_PUBLISHED_ROOM_3D==='1';
 const ice=JSON.stringify(turn?[{urls:turn,username:'earth-test',credential:'earth-test-password'}]:[]);
 const peerEnv={VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/rpg-build-test',VITE_RPG_PEER_SECURE:'false',VITE_RPG_ICE_SERVERS:ice,VITE_ONLINE_SERVER_URL:'',VITE_ENABLE_DEBUG_FEATURES:'true'};
 vite=await createServer({appType:'spa',logLevel:'error',cacheDir:join(output,'vite'),
   optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs','lucide-react']},
   define:Object.fromEntries(Object.entries(peerEnv).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
   server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
   plugins:[{name:'test-rpg-build-room',configureServer(v){v.middlewares.use('/build-room-test',async(req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-published-build-room.tsx"></script>'));
   });}}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection',...(test3D?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]});


 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.setDefaultTimeout(40000);
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:true});
 await page.route(/^https:\/\//,route=>route.abort());
 await page.addInitScript(()=>{
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
 });
 try {
  await page.goto(url+'?adminDebug=1',{waitUntil:'domcontentloaded'});
  await b('RPG').click();
  const title=page.locator('[data-game-title="rpg"]'),later=b('あとで');
  await title.or(later).first().waitFor();
  if(await later.isVisible())await later.click();
  await b('クリエイトモード').click();
  await b('ゲームをつくる（β）').click();
  await b('建築サンプルから作る').click();
  const s=page.getByRole('region',{name:'ゲーム設定（β）'});
  await s.getByLabel('最少開始人数',{exact:true}).fill('1');
  await s.getByLabel('最大参加人数',{exact:true}).fill('3');
  await b('変更を保存',s).click();
  await s.getByRole('status').getByText('設定を保存しました。').waitFor();
  await b('戻る',s).click();
  await b('作品をオンラインで開催').click();
  const confirm=page.getByRole('dialog',{name:'作品をオンラインで開催'});
  await confirm.getByRole('checkbox').check();
  await b('部屋を作る',confirm).click();
  const mode=page.locator('[data-gamepad-initial-scope^="mode-selection-"]'),entry=page.locator('.rpg-entry-form');
  console.log('PASS: App saved-workshop entry opened setup');
  await mode.waitFor();
  await chooseRpgLearning(page,{unit:/ELA G1: Phonics and Sight Words/});
  const hero=page.locator('.rpg-hero-content .character-selection-card[role=button]').first();
  await hero.or(entry).first().waitFor();
  if(await hero.isVisible())await hero.press('Enter');
  const relic=page.getByRole("button",{name:/選択する/}).first();
  await relic.or(page.getByLabel("冒険者の名前",{exact:true})).filter({visible:true}).first().waitFor();
  if(await relic.isVisible())await relic.click();
  const reward=b("今回は使わない");
  await reward.or(page.getByLabel("冒険者の名前",{exact:true})).filter({visible:true}).first().waitFor();
  if(await reward.isVisible())await reward.click();
  await page.getByLabel('冒険者の名前',{exact:true}).fill('本編ホスト');
  await b('オンラインの部屋を作る',entry).click();
  await page.locator('.rpg-waiting-lobby').getByRole('heading',{name:'はじめての建築',exact:true}).waitFor();
  console.log('PASS real App title through saving a project, prep, and creating named room');
  await page.screenshot({path:join(output,'full-app-build-lobby.png')});
  const code=await page.locator('.rpg-waiting-lobby .rpg-room-code').innerText();
  assert.match(code,/^[0-4][0-9]{5}$/);
  const invite=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await invite.route(/^https:\/\//,route=>route.abort());
  await invite.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
  });
  await invite.goto(url+'?rpgRoom='+code,{waitUntil:'domcontentloaded'});
  await invite.getByLabel('参加名',{exact:true}).fill('本編ゲスト');
  await invite.getByRole('button',{name:'参加する',exact:true}).tap();
  const joinLobby=invite.locator('.rpg-waiting-lobby').getByRole('heading',{name:'はじめての建築',exact:true});
  const joinHero=invite.locator('.rpg-hero-content .character-selection-card[role=button]').first();
  await joinHero.or(joinLobby).filter({visible:true}).first().waitFor();
  if(await joinHero.isVisible()){
    await joinHero.tap();
    const joinRelic=invite.getByRole('button',{name:/選択する/}).first();
    const joinReward=invite.getByRole('button',{name:'今回は使わない',exact:true});
    await joinRelic.or(joinReward).or(joinLobby).filter({visible:true}).first().waitFor();
    if(await joinRelic.isVisible())await joinRelic.tap();
    await joinReward.or(joinLobby).filter({visible:true}).first().waitFor();
    if(await joinReward.isVisible())await joinReward.tap();
  }

  await invite.locator('.rpg-waiting-lobby').getByRole('heading',{name:'はじめての建築',exact:true}).waitFor();
  await invite.getByRole('button',{name:'準備OK',exact:true}).tap();
  await b('ゲーム開始').click();
  await Promise.all([page,invite].map(p=>p.locator('.rpg-waiting-lobby').waitFor({state:'detached'})));
  console.log('PASS real App joins and starts published build room with non-debug guest');
  await invite.close();
 }catch(e){
  for(const context of browser.contexts())for(const client of context.pages())console.error(client.url(),(await client.locator('body').innerText().catch(()=>'' )).slice(0,2400));
  throw e;
 }
}finally{await browser?.close();await vite?.close();signals.kill();}
