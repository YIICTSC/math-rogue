import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-legend-entry'
await mkdir(out,{recursive:true})
const key='learning_rogue.gakuro-monsters.v1'
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['desktop-3d','desktop-2d']){
  const phone=false, viewport={width:1180,height:850}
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
  },kind==='desktop-2d')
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
  await screen('field').waitFor()
  const legends=[
   ['legend-dawnkite','アケボノヒオウ'],
   ['legend-tidewhale','ウミナギクジラ'],
   ['legend-rootcolossus','ネノミヤ'],
   ['legend-aurorastag','ユキノミカヅノ'],
   ['legend-stardragon','ホシワタリ'],
  ]
  // Seed only discovered flags to reach all five production guide entries in one session.
  await page.evaluate(({key,ids})=>{
   const s=JSON.parse(localStorage.getItem(key))
   s.seen=[...new Set([...s.seen,...ids])]
   localStorage.setItem(key,JSON.stringify(s))
  },{key,ids:legends.map(([id])=>id)})
  await launch()
  await act(b('生物図鑑',screen('title')))
  const dex=screen('dex')
  await dex.waitFor()
  for(const [id,name] of legends){
   await act(b(new RegExp(name),dex.locator('.gm-grid')))
   const badge=dex.locator('.gm-view [data-legend-badge="'+id+'"]')
   const stage=dex.locator('.gm-view [data-stage="'+(kind==='desktop-3d'?'3d':'2d')+'"]')
   await stage.waitFor({timeout:45_000})
   if(kind==='desktop-2d')await badge.waitFor()
   else await stage.locator('canvas').waitFor()
   await stage.screenshot({path:out+'/'+id+'-'+kind+'.png'})
   console.log('PASS '+kind+' '+id+' opened from production Field Guide')
  }
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{
 await browser.close()
}
