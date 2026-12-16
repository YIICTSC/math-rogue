import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-side-events'
await mkdir(out,{recursive:true})
const key='learning_rogue.gakuro-monsters.v1'
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['landscape-3d','desktop-2d']){
  const phone=kind!=='desktop-2d', viewport=kind==='portrait-3d'?{width:390,height:844}:kind==='landscape-3d'?{width:568,height:320}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  await context.addInitScript(flat=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options',flat?'2d':'3d')
  },!phone)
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
   await act(b('計算',page.locator('.mode-category-list')))
   await act(b(/1(?:ケタ|けた)のたし算/))
   const start=b('この条件で開始')
   if(await start.isVisible())await act(start)
   try{await screen('title').waitFor({timeout:25000})}
   catch(err){await page.screenshot({path:out+'/entry-failure.png'});console.log(await page.locator('body').innerText(),errors);throw err}
  }
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await launch()
  await act(b('はじめから'))
  await act(b('この子と出発'))
  const field=screen('field'), pane=screen('sideEvent')
  await field.waitFor()
  if(phone){
   const rendered=field.locator('.gm-map[data-forest-view="3d"] canvas')
   const retry=b('フィールドを立体表示',field)
   for(let n=0;n<2&&!await rendered.isVisible();n++){
    await rendered.or(retry).first().waitFor({timeout:25000})
    if(!await rendered.isVisible())await act(retry)
    await rendered.waitFor({timeout:16000}).catch(()=>{})
   }
   await rendered.waitFor()
  }
  const original=await save()
  const prompt=id=>field.locator('[data-gm-side-entry="'+id+'"]')
  const choose=i=>act(pane.locator('[data-gm-side-action="'+i+'"]'))
  await act(prompt('window-tracks'))
  await pane.waitFor()
  assert.equal(await pane.locator('[data-gm-side-event]').getAttribute('data-gm-side-event'),'window-tracks')
  await choose(0);assert.deepEqual(await save(),original)
  await choose(1)
  await pane.getByText('ノートに記録しました').waitFor()
  assert.deepEqual((await save()).sideEventRecords,{'window-tracks':3})
  await page.screenshot({path:out+'/'+kind+'-note.png'})
  await act(b('‹ 戻る',pane));await field.waitFor()
  assert.equal(await prompt('window-tracks').count(),0)
  await act(b('地図',field));await screen('route').waitFor()
  const journal=screen('route').locator('.gm-side-ledger')
  await journal.locator('summary').click()
  await journal.getByText('窓辺の足あと',{exact:true}).waitFor()
  assert.match(await journal.innerText(),/寄り道ノート · 1\/3/)
  async function resumeAt(x,y){
   await page.evaluate(({key,x,y})=>{const data=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...data,x,y}))},{key,x,y})
   await launch();await act(b('つづきから'));await field.waitFor()
  }
  await resumeAt(10,6);await act(prompt('lost-labels'))
  await choose(1)
  assert.equal((await save()).sideEventRecords['lost-labels'],2)
  await resumeAt(10,6);await act(prompt('lost-labels'))
  assert(await pane.locator('[data-gm-side-action="1"]').isDisabled())
  await choose(0)
  await pane.getByText('ノートに記録しました').waitFor()
  await resumeAt(7,3);await act(prompt('evening-chime'))
  await choose(1);await choose(0);assert.equal((await save()).sideEventRecords['evening-chime'],1)
  await choose(2);await choose(0)
  await pane.getByText('ノートに記録しました').waitFor()
  const final=await save()
  assert.deepEqual(final.sideEventRecords,{'window-tracks':3,'lost-labels':3,'evening-chime':3})
  assert.deepEqual(final.roster,original.roster)
  assert.deepEqual(final.wins,original.wins)
  assert.equal(final.coins,original.coins)
  assert.deepEqual(errors,[])
  await context.close()
  console.log('PASS '+kind+': real optional observation, restoration after reload, pattern and untouched adventure progress')
 }
}finally{await browser.close()}
