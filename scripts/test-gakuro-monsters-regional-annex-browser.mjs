import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const address=new URL(process.env.APP_URL||'http://127.0.0.1:4197/')
assert(['localhost','127.0.0.1'].includes(address.hostname),'Disposable test save only')
address.searchParams.set('adminDebug','1')
const out=process.env.QA_OUTPUT||'tmp/monsters-regional-annex'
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
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 async function seed(coords,view){
   await page.evaluate(({key,coords,view})=>{
     const s=JSON.parse(localStorage.getItem(key))
     delete s.regionalAnnex
     localStorage.setItem(key,JSON.stringify({...s,...coords}))
     localStorage.setItem('learning_rogue.gakuro-monsters.options',view)
   },{key,coords,view})
   await launch()
 }
 async function held(key){await page.keyboard.down(key);try{await page.waitForTimeout(145)}finally{await page.keyboard.up(key)}}
 async function move(key,oldY){
   for(let attempt=0;attempt<8;attempt++){
    await held(key);await page.waitForTimeout(70)
    if((await saved()).y!==oldY)break
   }
   assert.notEqual((await saved()).y,oldY,'physical movement changed saved coordinates')
 }
 await launch()
 for(const mode of ['3d','2d']){
   if(mode==='2d')await page.setViewportSize({width:390,height:844})
   await seed({x:5,y:1},mode)
   if(mode==='3d')await ensure3d()
   const map=page.locator('.gm-map')
   await page.keyboard.press('Backslash')
   for(let i=0;i<6&&(await saved()).regionalAnnex===undefined;i++){
    await held('w');await page.waitForTimeout(65)
   }
   await map.locator('xpath=self::*[@data-regional-annex="0"]').waitFor()
   assert.deepEqual([(await saved()).region,(await saved()).x],['school',3]);assert.ok([6,7].includes((await saved()).y))
   if(mode==='3d')await ensure3d()
   await move('w',(await saved()).y)
   await page.screenshot({path:out+'/'+mode+'-exploration.png'})
   for(let i=0;i<12&&(await saved()).regionalAnnex!==undefined;i++){await held('s');await page.waitForTimeout(65)}
   assert.equal((await saved()).regionalAnnex,undefined)
   assert.equal((await saved()).x,5);assert.ok([1,2].includes((await saved()).y))
 }
 assert.deepEqual(errors,[])
 console.log('PASS default WebGL and phone light mode: walk in, explore real cells, and walk back to school')
}finally{await browser.close()}
