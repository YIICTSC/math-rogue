import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const address=new URL(process.env.APP_URL||'http://127.0.0.1:4197/')
assert(['localhost','127.0.0.1'].includes(address.hostname),'Disposable test save only')
address.searchParams.set('adminDebug','1')
const out=process.env.QA_OUTPUT||'tmp/monsters-walk-camera'
await mkdir(out,{recursive:true})
const key='learning_rogue.gakuro-monsters.v1'
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const phone=process.env.WALK_PHONE==='1'
 const context=await browser.newContext({viewport:phone?{width:852,height:393}:{width:1280,height:800},hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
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
 const yaw=async()=>Number(await page.locator('.gm-map').getAttribute('data-field-yaw'))
 await launch()
 await page.evaluate(key=>{const d=JSON.parse(localStorage.getItem(key));d.x=4;d.y=5;localStorage.setItem(key,JSON.stringify(d))},key)
 await launch();await ensure3d()
 const measured=await page.evaluate(async()=>{
  const {loadForestSenior}=await import('/src/mini-games/gakuro-monsters/forestSenior.ts')
  const asset=await loadForestSenior()
  const q=n=>asset.root.getObjectByName(n)
  const xyz=n=>q(n).getWorldPosition(q(n).position.clone()).toArray()
  const hand='HandR',arm='UpperR'
  asset.pose(0,'idle');const neutral=xyz(hand),neutralRabbit=q('HandL').quaternion.toArray();
  const walk=[]
  for(let i=0;i<16;i++){
   asset.pose(i/16,'walk')
   walk.push({low:xyz(arm)[1]-xyz(hand)[1],depth:xyz(hand)[2]-xyz(arm)[2],rabbit:q('HandL').quaternion.toArray()})
  }
  asset.pose(.25,'idle');const restored=xyz(hand);asset.dispose()
  return {neutral,restored,neutralRabbit,walk}
 })
 assert.deepEqual(measured.restored,measured.neutral,'idle reload restores the same authored hand transform')
 assert.ok(measured.walk.every(v=>v.low>.34&&v.rabbit.every((x,i)=>x===measured.neutralRabbit[i])),'all walking frames keep hand down and leave rabbit hand unchanged')
 assert.ok(Math.max(...measured.walk.map(v=>v.depth))-Math.min(...measured.walk.map(v=>v.depth))>.10,'the lowered arm still swings')
 await page.screenshot({path:out+'/idle-'+(phone?'touch':'keyboard')+'.png'})
 let touch,px,py
 if(phone){touch=await context.newCDPSession(page);const box=await page.locator('.gm-stick').boundingBox();px=box.x+box.width/2;py=box.y+box.height/2
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px+Math.min(32,box.width*.34),y:py}]})
 }else await page.keyboard.down('d')
 await page.waitForFunction(()=>Number(document.querySelector('.gm-map')?.getAttribute('data-field-yaw'))<-.5,{}, {timeout:5000})
 await page.screenshot({path:out+'/walk-'+(phone?'touch':'keyboard')+'.png'})
 if(phone) await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 else await page.keyboard.up('d')
 const after=await saved(),angle=await yaw()
 assert.ok(after.x>=6,'held east input actually moved east')
 assert.equal(after.y,5,'camera never steers already-held input north or south')
 await page.waitForTimeout(300)
 assert.ok(Math.abs((await yaw())-angle)<.06,'released controls stop autorotation')
 if(!phone){
   await page.keyboard.press('BracketLeft')
   const manual=await yaw()
   assert.ok(manual>angle+.08,'manual orbit still works')
   await page.keyboard.down('w');await page.waitForTimeout(180);await page.keyboard.up('w')
   assert.ok(Math.abs((await yaw())-manual)<.04,'manual orbit takes precedence immediately')
 }
 assert.deepEqual(errors,[])
 console.log('PASS real minigame launch, '+(phone?'mobile stick':'keyboard')+', walk shape, body alignment and temporary manual priority')
}finally{await browser.close()}
