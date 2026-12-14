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
const direct = '?adminDebug=1&miniGame=star-rescue'
const grade = '[data-gamepad-initial-scope="student-grade"]'
const ranking = '[data-gamepad-initial-scope="online-profile-register"]'
const first = '[data-first-adventure-title]'
const title = '[data-star-rescue="title"]'
const tile = '[data-mini-game-id="STAR_RESCUE"]'
const key = 'learning_rogue.star-rescue.v1'
const started = 'pixel_spire_first_adventure_started_v1'
async function check(name,query,action,{fresh=false,touch=false,wrapper=''}={}) {
  const ctx = await browser.newContext({locale:'ja-JP',serviceWorkers:'block',reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1200,height:760}})
  const errors=[],assets=[]
  await ctx.route(/^https?:\/\//,route=>{
    const u = new URL(route.request().url())
    if (/StarRescue|star-rescue\/(?!icon\.webp)/i.test(u.pathname)) assets.push(u.pathname)
    return u.origin === origin.origin && route.request().method()==='GET' ? route.continue() : route.abort()
  })
  await ctx.addInitScript(({fresh,started,wrapper})=>{
    if (wrapper==='electron') window.learningRogue={isElectron:true,getWindowState:async()=>({isFullScreen:false})}
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    if (!fresh) {
      localStorage.setItem(started,'true')
      localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({grade:'小学3年生',name:''}))
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    }
    window.wrongScreens=[]
    new MutationObserver(()=>{
      for (const selector of ['.start-menu-root','[data-mini-game-id]','[data-star-rescue="gear"]','[data-star-rescue="captain"]']) {
        if(document.querySelector(selector)&&!window.wrongScreens.includes(selector)) window.wrongScreens.push(selector)
      }
    }).observe(document,{childList:true,subtree:true})
  },{fresh,started,wrapper})
  const page=await ctx.newPage()
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>errors.push(e.message))
  try {
    const url=new URL(query,origin)
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.locator('#startup-status').waitFor({state:'detached',timeout:90000})
    const entry=async()=>{
      await page.locator(title).waitFor()
      assert.equal(page.url(),url.href)
      assert.deepEqual(await page.evaluate(()=>window.wrongScreens),[])
      assert(assets.some(p=>/StarRescue/.test(p)))
    }
    await action(page,assets,entry)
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
try {
  if (process.env.STORE==='1') {
    await check('no entry or game chunk',direct,ignored)
  } else {
    await check('direct -> save -> reload -> resume -> exit -> normal debug launcher',
      direct+'&auth=qa%20only%2B~&next=%2Fhome&n=1&n=2#test-fragment',async(p,_,entry)=>{
        await entry()
        await p.locator('[data-launch]').waitFor()
        await p.evaluate(()=>history.replaceState({qa:'kept'},'',location.href))
        await p.locator('[data-title-card]').waitFor()
        await p.waitForFunction(()=>Number(localStorage.getItem('pixel_spire_total_play_time_v1'))>0)
        await p.screenshot({path:out+'/direct.png'})
        await p.locator('[data-launch]').click()
        await p.locator('[data-deploy]').click()
        await p.locator('[data-star-rescue="brief"]').waitFor()
        const saved=()=>p.evaluate(k=>localStorage.getItem(k),key)
        const before=await saved()
        assert(before)
        await p.reload({waitUntil:'domcontentloaded'})
        await entry()
        assert.equal(await saved(),before)
        await p.screenshot({path:out+'/resume.png'})
        await p.locator('[data-resume]').click()
        await p.locator('[data-star-rescue="brief"]').waitFor()
        await p.locator('[data-pause]').click()
        await p.locator('[data-exit]').click()
        await p.locator(tile).waitFor()
        const expected=new URL('?adminDebug=1&auth=qa%20only%2B~&next=%2Fhome&n=1&n=2#test-fragment',origin).href
        assert.equal(p.url(),expected)
        assert.deepEqual(await p.evaluate(()=>history.state),{qa:'kept'})
        await p.locator(tile).press('Enter')
        await p.locator(title).waitFor()
        await p.locator('[data-exit]').click()
        await p.locator(tile).waitFor()
        assert.equal(p.url(),expected)
        await p.reload({waitUntil:'domcontentloaded'})
        await p.locator('.start-menu-root').waitFor()
        assert.equal(await p.locator(title).count(),0)
      })
    for (const year of [3,4]) {
      await check('new profile, grade '+year,direct,async(p,assets,entry)=>{
        await p.locator(grade).waitFor()
        assert.deepEqual(assets,[])
        await p.screenshot({path:out+'/setup-'+year+'.png'})
        await p.locator(grade).getByRole('button',{name:'小学'+year+'年生',exact:true}).tap()
        if (year===4) {
          await p.locator(ranking).waitFor()
          assert.deepEqual(assets,[])
          await p.screenshot({path:out+'/ranking.png'})
          await p.locator(ranking).getByRole('button',{name:'ランキングに参加しない'}).tap()
        }
        await entry()
        assert.equal(await p.locator(ranking).count(),0)
        await p.waitForTimeout(1250)
        assert.equal(await p.evaluate(()=>Number(localStorage.getItem('pixel_spire_total_play_time_v1'))),0)
        await p.screenshot({path:out+'/grade-'+year+'.png'})
        await p.locator('[data-exit]').tap()
        await p.locator(first).waitFor()
        assert.equal(await p.evaluate(k=>localStorage.getItem(k),started),null)
        assert.equal(new URL(p.url()).search,'?adminDebug=1')
        await p.reload({waitUntil:'domcontentloaded'})
        await p.locator(first).waitFor()
        await p.screenshot({path:out+'/first-return.png'})
      },{fresh:true,touch:true})
    }
    await check('ordinary new user','?miniGame=star-rescue',async(p,assets)=>{
      await ignored(p,assets)
      await p.locator(first).waitFor()
      assert.equal(await p.locator(grade).count(),0)
    },{fresh:true})
    for (const query of ['?miniGame=star-rescue','?adminDebug=0&miniGame=star-rescue',
      '?adminDebug=1&miniGame=STAR_RESCUE',direct+'2',direct+'&miniGame=unknown',direct+'&adminDebug=0',direct+'&assignment=test']) {
      await check(query,query,ignored)
    }
    await check('desktop wrapper',direct,ignored,{wrapper:'electron'})
  }
} finally { await browser.close() }
