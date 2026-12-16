import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const key='learning_rogue.gakuro-monsters.v1'
const out=process.env.QA_OUTPUT||'tmp/monsters-online-entry'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--disable-webgl']})
try{
 for(const kind of ['portrait','landscape']){
  const phone=true, viewport=kind==='portrait'?{width:390,height:844}:{width:568,height:320}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[],sockets=[],outbound=[]
  page.on('websocket',s=>sockets.push(s.url()))
  page.on('request',r=>{if(['xhr','fetch','websocket'].includes(r.resourceType()))outbound.push({url:r.url(),method:r.method()})})
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
  })
  const debug=new URL(url);debug.searchParams.set('adminDebug','1')
  async function launch(){
   await page.goto(debug.href,{waitUntil:'domcontentloaded',timeout:90000})
   await b('ミニゲーム').waitFor({timeout:85000})
   const webNotice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')});
   if(await webNotice.isVisible())await act(b('わかった！',webNotice))
   for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await act(b(label))
   await act(b('ミニゲーム'))
   await act(page.locator('[data-mini-game-id=GAKURO_MONSTERS]'))
   await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
   assert.equal(await screen('title').count(),0)
   if(kind==='perfect')await page.screenshot({path:out+'/problem-selection.png'})
   await act(b('計算',page.locator('.mode-category-list')))
   await act(b(/1(?:ケタ|けた)のたし算/))
   const start=b('この条件で開始')
   if(await start.isVisible())await act(start)
   try{await screen('title').waitFor({timeout:25000})}
   catch(err){await page.screenshot({path:out+'/entry-failure.png'});console.log(await page.locator('body').innerText(),errors);throw err}
  }
  await launch()
  const title=screen('title'), lobby=screen('onlineBattle'),entry=title.locator('[data-monsters-online-entry]')
  const noMatchButtons=()=>lobby.getByRole('button',{name:/部屋を|招待|マッチング|参加する/})
  let socketBefore=sockets.length, requestsBefore=outbound.length
  await entry.tap();await lobby.waitFor()
  assert.match(await lobby.innerText(),/冒険を始めて、相棒を選ぶと通信対戦を遊べます/)
  assert.equal(await lobby.locator('[data-monsters-online-partner]').count(),0)
  assert.equal(await noMatchButtons().count(),0)
  assert.equal((await save()),null)
  assert.equal(sockets.length,socketBefore)
  assert.deepEqual(outbound.slice(requestsBefore).filter(r=>r.method!=='GET'||/\/api\/|room|match|multiplayer|rank|relay/i.test(new URL(r.url).pathname)),[],'opening the entry must not contact a room/relay/match API')
  if(kind==='portrait')await page.screenshot({path:out+'/online-entry-fresh.png'})
  await act(b('冒険をはじめる',lobby));await act(b('この子と出発'))
  const field=screen('field');await field.waitFor()
  const own=await save()
  assert.equal(own.squad.length,1)
  // Ensure the lobby reads the saved team upon a fresh app launch.
  await launch()
  socketBefore=sockets.length;requestsBefore=outbound.length
  await entry.tap();await lobby.waitFor()
  const card=lobby.locator('[data-monsters-online-partner]')
  assert.equal(await card.count(),1)
  assert.match(await card.innerText(),/Lv\. 1/)
  const host=lobby.locator('[data-monsters-online-host]')
  if(await host.count()){
   assert.equal(await host.isEnabled(),true)
   assert.equal(await lobby.locator('[data-monsters-online-join]').isDisabled(),true)
  }else assert.match(await lobby.getByRole('status').innerText(),/設定されていません|オフライン版/)
  assert.deepEqual(await save(),own)
  await b('冒険の続きへ',lobby).click({trial:true})
  const bounds=await b('冒険の続きへ',lobby).boundingBox()
  assert(bounds && bounds.y>=0 && bounds.y+bounds.height<=viewport.height+1,JSON.stringify(bounds))
  assert.equal(sockets.length,socketBefore)
  assert.deepEqual(outbound.slice(requestsBefore).filter(r=>r.method!=='GET'||/\/api\/|room|match|multiplayer|rank|relay/i.test(new URL(r.url).pathname)),[],'opening the entry must not contact a room/relay/match API')
  await page.screenshot({path:out+'/online-entry-'+kind+'.png'})
  await act(b('‹ 戻る',lobby));await title.waitFor()
  await entry.tap();await act(b('冒険の続きへ',lobby));await field.waitFor()
  assert.deepEqual(await save(),own)
  assert.deepEqual(errors,[])
  console.log('PASS '+kind+': debug title ↔ online entry; fresh/save team, continue, no automatic network')
  await context.close()
 }
}finally{await browser.close()}
