import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const address=new URL(process.env.APP_URL||'http://127.0.0.1:4197/')
assert(['localhost','127.0.0.1'].includes(address.hostname),'Disposable test save only')
address.searchParams.set('adminDebug','1')
const out=process.env.QA_OUTPUT||'tmp/monsters-facilities'
await mkdir(out,{recursive:true})
const key='learning_rogue.gakuro-monsters.v1'
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
 const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
 await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options','3d')
 })
 async function launch(){
   await page.goto(address.href,{waitUntil:'domcontentloaded',timeout:90000})
   await b('ミニゲーム').waitFor({timeout:85000})
   const webNotice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')})
   if(await webNotice.isVisible())await b('わかった！',webNotice).click()
   for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await b(label).click()
   await b('ミニゲーム').click()
   await page.locator('[data-mini-game-id=GAKURO_MONSTERS]').click()
   await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
   await b('計算',page.locator('.mode-category-list')).click()
   await b(/1(?:ケタ|けた)のたし算/).click()
   const start=b('この条件で開始')
   if(await start.isVisible())await start.click()
   await screen('title').waitFor({timeout:25000})
   if(await b('つづきから').isVisible())await b('つづきから').click()
   else{await b('はじめから').click();await b('この子と出発').click()}
   await screen('field').waitFor()
 }
 const canvas=()=>screen('field').locator('[data-forest-view="3d"] canvas')
 async function ensure3d(){
   try{await canvas().waitFor({timeout:16000})}
   catch(err){
    const toggle=page.locator('[data-forest-toggle]')
    if(!await toggle.isVisible()){console.error(errors);throw err}
    await toggle.click();await canvas().waitFor({timeout:16000})
   }
 }
 async function seed(x,y){
   await page.evaluate(({key,x,y})=>{
    const s=JSON.parse(localStorage.getItem(key))
    localStorage.setItem(key,JSON.stringify({...s,x,y,region:'school'}))
   },{key,x,y})
   await launch();await ensure3d()
 }
 const coords=()=>page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));return [s.x,s.y]},key)
 async function hold(key,ms){await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key)}
 await launch()
 await seed(3,9)
 await hold('a',820)
 assert.deepEqual(await coords(),[3,9],'wall rejects holding movement from side')
 assert.equal(await screen('rivals').count(),0,'no pop-in from the side')
 await seed(2,7)
 await canvas().locator('xpath=self::*[@data-campus-occlusion="cutaway"]').waitFor()

 await page.screenshot({path:out+'/rival-hall-before-entry.png'})
 for(let i=0;i<18;i++)await page.keyboard.press('BracketLeft')
 await canvas().locator('xpath=self::*[not(@data-campus-occlusion)]').waitFor()
 await page.screenshot({path:out+'/rival-hall-facing-door.png'})
 await page.keyboard.press('Backslash')
 await canvas().locator('xpath=self::*[@data-campus-occlusion="cutaway"]').waitFor()
 await hold('s',560)
 await screen('rivals').waitFor()
 await page.screenshot({path:out+'/rival-hall-entered.png'})
 assert.deepEqual(await coords(),[2,8],'approach reaches real threshold')
 assert.deepEqual(errors,[])
 console.log('PASS school rival hall blocked from side; doorstep opens research-partner menu')
}finally{await browser.close()}
