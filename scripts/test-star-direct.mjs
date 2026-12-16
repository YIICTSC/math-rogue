// Run on local Vite in debug Web, then with STORE=1 for a debug-disabled or native build.
// Synthetic browser storage only. No ranking submissions or remote API requests.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const origin = new URL(process.env.APP_URL || 'http://127.0.0.1:4795/')
assert(['localhost','127.0.0.1'].includes(origin.hostname))
const out = process.env.QA_OUTPUT || 'tmp/star-direct'
await mkdir(out,{recursive:true})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--mute-audio']})
const direct = '?play=star-rescue'
const legacy = '?adminDebug=1&miniGame=star-rescue'
const grade = '[data-gamepad-initial-scope="student-grade"]'
const ranking = '[data-gamepad-initial-scope="online-profile-register"]'
const first = '[data-first-adventure-title]'
const title = '[data-star-rescue="title"]'
const tile = '[data-mini-game-id="STAR_RESCUE"]'
const key = 'learning_rogue.star-rescue.v1'
const started = 'pixel_spire_first_adventure_started_v1'
async function check(name,query,action,{fresh=false,touch=false,wrapper='',seed={}}={}) {
  const ctx = await browser.newContext({timezoneId:'UTC',locale:'ja-JP',serviceWorkers:'block',reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1200,height:760}})
  const errors=[],assets=[],requests=[]
  await ctx.route(/^https?:\/\//,route=>{
    const u = new URL(route.request().url())
    requests.push(u.pathname)
    if (/StarRescue|star-rescue\/(?!icon\.webp)/i.test(u.pathname)) assets.push(u.pathname)
    return u.origin === origin.origin && route.request().method()==='GET' ? route.continue() : route.abort()
  })
  await ctx.addInitScript(({fresh,started,wrapper,seed,grade,ranking})=>{
    if (wrapper==='electron') window.learningRogue={isElectron:true,getWindowState:async()=>({isFullScreen:false})}
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    if (!fresh) {
      localStorage.setItem(started,'true')
      localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({grade:'小学3年生',name:''}))
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    }
    for(const [k,v] of Object.entries(seed)) if(localStorage.getItem(k)===null) localStorage.setItem(k,v)
    const host=()=>Object.entries(localStorage).filter(([k])=>!k.startsWith('learning_rogue.star-rescue.') && k!=='pixel_spire_daily_play_time_v1').sort()
    const before=JSON.stringify(host())
    window.unchanged=()=>JSON.stringify(host())===before
    window.wrongScreens=[]
    new MutationObserver(()=>{
      for (const selector of ['.start-menu-root','[data-mini-game-id]',grade,ranking,'[data-first-adventure-title]']) {
        if(document.querySelector(selector)&&!window.wrongScreens.includes(selector)) window.wrongScreens.push(selector)
      }
    }).observe(document,{childList:true,subtree:true})
  },{fresh,started,wrapper,seed,grade,ranking})
  const page=await ctx.newPage()
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>errors.push(e.message))
  try {
    const url=new URL(query,origin)
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.locator('#startup-status').waitFor({state:'detached',timeout:90000})
    const entry=async()=>{
      await page.locator(title).waitFor()
      assert.equal(page.url(),new URL(direct+url.hash,origin).href)
      assert.equal(await page.locator('[data-exit],a').count(),0)
      assert(await page.evaluate(()=>window.unchanged()))
      assert(!requests.some(s=>/\/(?:App|MiniGameRouter)(?:\.tsx|-[\w-]+\.js)$/.test(s)))
      assert.deepEqual(await page.evaluate(()=>window.wrongScreens),[])
      assert(assets.some(p=>/StarRescue/.test(p)))
    }
    await action(page,assets,entry,requests)
    assert.deepEqual(errors,[])
    console.log('OK',name)
  } catch(e) {
    console.error(name,errors,await page.locator('body').innerText({timeout:1500}).catch(()=>''))
    await page.screenshot({path:out+'/error.png'}).catch(()=>{})
    throw e
  } finally { await ctx.close() }
}
async function ignored(page,assets) {
  await page.locator('.start-menu-root').waitFor()
  await page.waitForTimeout(250)
  assert.equal(await page.locator('[data-star-rescue]').count(),0)
  assert.deepEqual(assets,[])
}
async function blocked(page,assets,entry,requests) {
  await page.locator('[data-rescue-restricted]').waitFor()
  assert.deepEqual(assets,[])
  assert(!requests.some(s=>/audioService|game-audio|\.(ogg|mp3)$|\/App(?:\.tsx|-[\w-]+\.js)$/.test(s)))
  assert.deepEqual(await page.evaluate(()=>window.wrongScreens),[])
  assert(await page.evaluate(()=>window.unchanged()))
}
async function flight(p,assets,entry) {
  await entry()
  const q=s=>p.locator('[data-'+s+']')
  const save=()=>p.evaluate(k=>localStorage.getItem(k),key)
  await q('title-card').evaluate(i=>i.decode())
  await p.waitForTimeout(1150)
  await p.screenshot({path:out+'/direct-'+p.viewportSize().width+'.png'})
  await p.keyboard.press('Escape')
  await entry()
  await q('gallery').click()
  await q('book-back').click()
  await q('launch').click()
  await q('deploy').click()
  await q('star-rescue="brief"').waitFor()
  await q('op=mul').click()
  await q('route=ice').click()
  await q('pause').click()
  const before=await save()
  assert(before)
  await q('exit').click()
  await entry()
  await q('resume').waitFor()
  await p.reload({waitUntil:'domcontentloaded'})
  await p.locator('#startup-status').waitFor({state:'detached',timeout:65000})
  await entry()
  assert.deepEqual(JSON.parse(await save()),JSON.parse(before))
  await p.screenshot({path:out+'/resume-'+p.viewportSize().width+'.png'})
  await q('resume').click()
  await q('star-rescue="brief"').waitFor()
  await p.keyboard.press('Escape')
  await q('exit').press('Enter')
  await entry()
  assert.deepEqual(JSON.parse(await save()),JSON.parse(before))
}
async function acceptWebNotice(p) {
  const panel=p.getByRole('dialog').filter({has:p.locator('#web-play-limit-title')})
  await panel.getByRole('button',{name:'わかった！'}).click()
  await panel.waitFor({state:'detached'})
  assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:web-mastery-rewards-v1')),'dismissed')
}
const date=new Date().toISOString().slice(0,10)
const daily='pixel_spire_daily_play_time_v1'
const seconds=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null')?.seconds||0,daily)
const withDay=(value,day=date)=>({[daily]:JSON.stringify({date:day,seconds:value})})
async function deploy(p) {
  await p.locator('[data-launch]').click()
  await p.locator('[data-deploy]').click()
  await p.locator('[data-star-rescue="brief"]').waitFor()
}
const limit={pixel_spire_daily_play_time_v1:JSON.stringify({date,seconds:3600}),pixel_spire_mastered_modes_v1:'["typing:test","TYPING_A"]'}
try {
  if (process.env.STORE==='1') {
    for (const url of [direct,legacy]) await check('no standalone chunk '+url,url,ignored)
  } else {
    await check('fresh phone: no host setup, save and stay in the game',direct,flight,{fresh:true,touch:true})
    await check('existing PC: replace old link, keep fragment & host state',legacy+'#test',flight,
      {seed:{pixel_spire_total_play_time_v1:'56',pixel_spire_debug_hp_one_v1:'0'}})
    await check('managed',direct,blocked,{seed:{learning_rogue_management_profile_v1:'{"learnerId":"qa"}'}})
    await check('assignment',legacy,blocked,{seed:{pixel_spire_current_assignment_v1:'{"gameMode":"CHALLENGE_ONLY"}'}})
    await check('daily limit ignores typing',direct,blocked,{seed:limit})
    await check('mastered units cannot extend the Web limit',direct,blocked,{seed:{...limit,pixel_spire_mastered_modes_v1:'["MATH","KANJI"]'}})
    await check('3599 seconds; expired assignment; master BGM off',direct,async(p,a,entry)=>{
      await entry()
      assert(await p.locator('[data-music]').isDisabled())
    },{seed:{...withDay(3599),pixel_spire_mastered_modes_v1:'["MATH"]',pixel_spire_current_assignment_v1:'{"dueAt":"2001-01-01"}',pixel_spire_app_settings_v1:'{"bgmMode":"STUDY"}'}})
    await check('end of time stops the game and survives reload',direct,async(p,a,entry,requests)=>{
      await entry()
      await deploy(p)
      const checkpoint=await p.evaluate(k=>localStorage.getItem(k),key)
      await p.locator('[data-rescue-restricted]').waitFor()
      assert.equal(await seconds(p),3600)
      assert.equal(await p.locator('[data-star-rescue]').count(),0)
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),checkpoint)
      assert(await p.evaluate(()=>window.unchanged()))
      requests.length=0;a.length=0
      await p.reload({waitUntil:'domcontentloaded'})
      await blocked(p,a,null,requests)
    },{seed:{...withDay(3599),pixel_spire_mastered_modes_v1:'["MATH"]'}})
    await check('rollover; other tab; paused time',direct,async(p,a,entry)=>{
      await entry()
      const second=await p.context().newPage()
      await second.goto(new URL(direct,origin).href)
      await second.locator(title).waitFor()
      await Promise.all([deploy(p),deploy(second)])
      await p.waitForTimeout(2300)
      const used=await seconds(p)
      assert(used>=2 && used<=3,'two tabs must spend one allowance: '+used)
      assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).date,daily),date)
      await second.close()
      await p.locator('[data-pause]').click()
      const paused=await seconds(p)
      await p.waitForTimeout(1250)
      assert.equal(await seconds(p),paused)
      await p.locator('[data-exit]').click()
      await entry()
      await p.waitForTimeout(1150)
      assert.equal(await seconds(p),paused)
    },{seed:withDay(3600,'2000-01-01')})
    await check('normal first title and grade','',async(p,assets)=>{
      await ignored(p,assets)
      await acceptWebNotice(p)
      await p.locator(first).waitFor()
      await p.locator(first).getByRole('button',{name:/冒険を始める/}).click()
      await p.locator(grade).waitFor()
    },{fresh:true})
    await check('debug menu still returns normally','?adminDebug=1',async(p,assets)=>{
      await ignored(p,assets)
      await acceptWebNotice(p)
      await p.getByRole('button',{name:'ミニゲーム',exact:true}).first().press('Enter')
      await p.locator(tile).click()
      await p.locator(title).waitFor()
      await p.locator('[data-exit]').click()
      await p.locator(tile).waitFor()
    })
    for (const query of ['?miniGame=star-rescue','?play=unknown',direct+'&play=star-rescue',
      '?adminDebug=1&miniGame=STAR_RESCUE',legacy+'&miniGame=unknown',legacy+'&adminDebug=0',
      legacy+'&assignment=test',direct+'&quizShow=unknown',direct+'&adminDebug=1']) await check(query,query,ignored)
    await check('desktop wrapper',direct,ignored,{wrapper:'electron'})
  }
} finally { await browser.close() }
