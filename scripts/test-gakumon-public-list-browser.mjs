import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const out='tmp/gakumon-public-list'
const debug=process.env.GAKUMON_TEST_DEBUG==='1'
const url=debug?'http://127.0.0.1:4197/?adminDebug=1':'http://127.0.0.1:4197/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader']})
try{
 for(const phone of debug?[false]:[false,true]){
  const name=debug?'debug':phone?'mobile':'desktop'
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  await ctx.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
  })
  const page=await ctx.newPage()
  page.setDefaultTimeout(25000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=el=>phone?el.tap():el.click()
  const boot=async()=>{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
    await b('ミニゲーム').waitFor({timeout:85000})
    const notice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')})
    if(await notice.isVisible())await act(b('わかった！',notice))
    for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await act(b(label))
  }
  const mode=async()=>{
    await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
    assert.equal(await page.locator('[data-gakuro-monsters="title"]').count(),0,'problem selection before title')
    await act(b('計算',page.locator('.mode-category-list')))
    await act(b(/1(?:ケタ|けた)のたし算/))
    if(await b('この条件で開始').isVisible())await act(b('この条件で開始'))
    const title=page.locator('[data-gakuro-monsters="title"]')
    await title.waitFor()
    await b(/はじめから|つづきから/,title).waitFor()
    return title
  }
  await boot()
  await act(b('ミニゲーム'))
  const islands=page.locator('[data-mini-game-id="GAKURO_ISLAND"]')
  const tile=page.locator('[data-mini-game-id="GAKURO_MONSTERS"]')
  await tile.waitFor()
  assert.equal(await tile.count(),1)
  assert.equal(await tile.getAttribute('aria-label'),'学モン')
  assert.equal(await tile.getAttribute('data-mini-game-locked'),null)
  assert(!/DEV/.test(await tile.innerText()))
  const ids=await page.locator('[data-mini-game-id]').evaluateAll(ns=>ns.map(n=>n.dataset.miniGameId))
  assert.equal(ids[ids.indexOf('GAKURO_ISLAND')+1],'GAKURO_MONSTERS')
  assert.equal(ids[ids.indexOf('GAKURO_ISLAND')-1],'KOTOBA_LIFE')
  if(debug)assert(ids.includes('ARDUBOY'))
  else assert(!ids.includes('ARDUBOY')&&!ids.includes('RE_CHRONICLE'))
  await islands.scrollIntoViewIfNeeded()
  await tile.locator('img.mini-launch-art').waitFor()
  await page.waitForFunction(()=>{const e=document.querySelector('[data-mini-game-id="GAKURO_MONSTERS"] .mini-launch-art');return e?.complete&&e.naturalWidth>0})
  await page.screenshot({path:out+'/'+name+'-island-and-gakumon.png'})
  await act(tile)
  const gameTitle=await mode()
  await page.screenshot({path:out+'/'+name+'-game-title.png'})
  if(!debug){
   await act(b('はじめから',gameTitle))
   await act(b('この子と出発'))
   await page.locator('[data-gakuro-monsters="field"]').waitFor()
   await page.waitForFunction(()=>localStorage.getItem('learning_rogue_recent_mini_game_v1')==='GAKURO_MONSTERS')
   await boot()
   const recent=page.locator('[data-recent-mini-game-id="GAKURO_MONSTERS"]')
   await recent.waitFor()
   await recent.locator('img').waitFor()
   assert.match(await recent.getAttribute('aria-label'),/最近遊んだ: 学モン/)
   await act(recent)
   await mode()
  }
  assert.deepEqual(errors,[])
  console.log('PASS '+name+' adjacent and single, title through problem selection'+(debug?'':' and same recent icon relaunch'))
  await ctx.close()
 }
}finally{await browser.close()}
