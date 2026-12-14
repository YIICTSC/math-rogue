// Standalone link smoke, with an original AVR loop and no commercial ROM downloads.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
const origin = new URL(process.env.APP_URL || 'http://127.0.0.1:4197/')
const testPublic = process.env.PUBLIC_SMOKE === '1'
assert(testPublic ? origin.hostname === 'yiictsc.github.io' : ['localhost','127.0.0.1'].includes(origin.hostname))
const forStore = process.env.STORE === '1'
const output = process.env.QA_OUTPUT || 'tmp/arduboy-direct'
await mkdir(output,{recursive:true})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--mute-audio']})
const probe = Buffer.from(':02000000FFCF30\n:00000001FF\n','ascii')
const pocket = '[data-arduboy-only]'
const daily = 'pixel_spire_daily_play_time_v1'
const falseKeys = ['?play=arduboy&adminDebug=1','?play=arduboy&play=arduboy','?play=Arduboy']
async function check(query,act,{width=1200,height=760,touch=false,seed={},wrap=false}={}){
 const direct=!forStore&&!wrap&&(query==='?play=arduboy'||query==='?play=star-rescue')
 // Playwright's service-worker blocking shim must not touch the opaque emulator.
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'ja-JP',timezoneId:'UTC',serviceWorkers:direct?'allow':'block'})
 const requests=[],errors=[],offsite=[]
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin===origin.origin){requests.push(u.pathname);return r.request().method()==='GET'?r.continue():r.abort()}
   if(u.origin==='https://raw.githubusercontent.com'&&u.pathname.startsWith('/tiberiusbrown/Ardens/8c9613852ce503f6ddcc181a3c9f777faf275268/')){offsite.push(u.pathname);return r.continue()}
   return r.abort()
 })
 await ctx.addInitScript(({seed,wrap,daily})=>{
   if(window!==top||!/^https?:$/.test(location.protocol))return
   if(wrap)window.learningRogue={isElectron:true,getWindowState:async()=>({isFullScreen:false})}
   for(const [k,v] of Object.entries(seed))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
   const snap=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k!==daily).sort())
   const before=snap();window.sameHost=()=>before===snap()
 },{seed,wrap,daily})
 const p=await ctx.newPage();p.setDefaultTimeout(35000);p.on('pageerror',e=>errors.push(e.message))
 try {
  await p.goto(new URL(query,origin).href,{waitUntil:'domcontentloaded'})
  await p.locator('#startup-status').waitFor({state:'detached',timeout:90000})
  await act(p,{requests,offsite})
  if(direct){
   assert.deepEqual(ctx.serviceWorkers().map(w=>w.url()),[])
   assert.deepEqual(await p.evaluate(async()=>({active:!!navigator.serviceWorker.controller,scopes:(await navigator.serviceWorker.getRegistrations()).map(r=>r.scope)})),{active:false,scopes:[]})
  }
  assert.deepEqual(errors,[])
 } finally {await ctx.close()}
}
const usedPocket=req=>req.some(u=>/\/(?:ArduboySimulator(?:-|\.)|arduboy\/ArduboySimulator)/i.test(u))
const hostRoute=req=>req.some(u=>/\/(?:App|MiniGameRouter)(?:\.tsx|-[\w-]+\.js)$/.test(u))
const checkStandalone=async(p,q)=>{
 await p.locator(pocket+' [data-arduboy-simulator]').waitFor()
 assert.equal(await p.title(),'GAKURO POCKET')
 assert.equal(await p.getByRole('heading',{name:'GAKURO POCKET'}).count(),1)
 assert.equal(await p.getByRole('button',{name:/←.*(ミニゲーム|Mini-games)/}).count(),0)
 assert.equal(await p.locator('.start-menu-root,[data-first-adventure-title],[data-gamepad-initial-scope="student-grade"]').count(),0)
 assert(usedPocket(q.requests));assert(!hostRoute(q.requests));assert.deepEqual(q.offsite,[])
 assert(await p.evaluate(()=>window.sameHost()))
}
try{
 if(forStore){
  await check('?play=arduboy',async(p,q)=>{assert.equal(await p.locator(pocket).count(),0);assert(!usedPocket(q.requests));assert.deepEqual(q.offsite,[])})
  console.log('PASS debug-disabled/store cannot open the Pocket route')
 }else{
  await check('?play=arduboy',async(p,q)=>{
   await checkStandalone(p,q);assert.equal(await p.locator('iframe').count(),0)
   await p.getByRole('button',{name:'ゲーム一覧'}).click()
   assert(await p.locator('#arduboy-catalog').isVisible())
   assert(await p.locator('[aria-label="Arduboy FX"]').count()>0)
   await p.keyboard.press('Escape');assert.equal(await p.locator('[data-arduboy-catalog]').count(),0)
   await p.screenshot({path:output+'/pocket-title.png'})
  },{width:390,height:844,touch:true})
  await check('?play=arduboy',async(p,q)=>{
   await checkStandalone(p,q)
   if(process.env.NO_ROM==='1')return
   await p.locator('[data-arduboy-input]').setInputFiles({name:'original-probe.hex',mimeType:'text/plain',buffer:probe})
   await p.locator('[data-arduboy-state="playing"]').waitFor({timeout:45000})
   await p.waitForFunction(key=>Number(JSON.parse(localStorage.getItem(key)||'{}').seconds)>=1,daily)
   await p.getByRole('button',{name:'リセット'}).click()
   await p.locator('[data-arduboy-catalog]').waitFor()
   assert.equal(await p.locator('iframe').count(),0)
   assert.equal(new URL(p.url()).search,'?play=arduboy')
   assert(!hostRoute(q.requests));assert(await p.evaluate(()=>window.sameHost()))
   await p.reload({waitUntil:'domcontentloaded'}); await p.locator('#startup-status').waitFor({state:'detached',timeout:90000})
   await p.locator(pocket+' [data-arduboy-simulator]').waitFor()
  },{width:844,height:390})
  for(const seed of [
    {'learning_rogue_management_profile_v1':'{"organizationId":"example"}'},
    {'pixel_spire_current_assignment_v1':'{"id":"active"}'},
    {[daily]:JSON.stringify({date:new Date().toISOString().slice(0,10),seconds:3600})}
  ]) await check('?play=arduboy',async(p,q)=>{
    await p.locator('[data-arduboy-restricted]').waitFor()
    assert(!usedPocket(q.requests));assert(!hostRoute(q.requests));assert.deepEqual(q.offsite,[]);assert(await p.evaluate(()=>window.sameHost()))
  },{seed})
  for(const query of falseKeys)await check(query,async(p,q)=>{assert.equal(await p.locator(pocket).count(),0);assert(!usedPocket(q.requests))})
  await check('?play=arduboy',async(p,q)=>{assert.equal(await p.locator(pocket).count(),0);assert(!usedPocket(q.requests))},{wrap:true})
  await check('?play=star-rescue',async(p,q)=>{await p.locator('[data-star-rescue="title"]').waitFor();assert(!usedPocket(q.requests));assert(!hostRoute(q.requests))})
  console.log('PASS only exact link, touch and desktop, catalogue reset, host isolation, access gates, Star Rescue regression')
 }
} finally {await browser.close()}
