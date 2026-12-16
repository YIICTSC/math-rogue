import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-field-move-effects'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['desktop','landscape','portrait','reduced']){
  const quiet=kind==='reduced', phone=kind!=='desktop', viewport=kind==='landscape'?{width:568,height:320}:phone?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block',reducedMotion:quiet?'reduce':'no-preference'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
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
   await act(b('計算',page.locator('.mode-category-list')))
   await act(b(/1(?:ケタ|けた)のたし算/))
   const start=b('この条件で開始')
   if(await start.isVisible())await act(start)
   try{await screen('title').waitFor({timeout:25000})}
   catch(err){await page.screenshot({path:out+'/entry-failure.png'});console.log(await page.locator('body').innerText(),errors);throw err}
  }
  await launch()
  if(await b('つづきから').isVisible())await act(b('つづきから'))
  else {await act(b('はじめから'));await act(b('この子と出発'))}
  await screen('field').waitFor()
  assert.equal(await b('学習').count(),0)

  const view=screen('field')
  if((await page.locator('[data-forest-toggle]').getAttribute('aria-label'))?.includes('立体'))await act(page.locator('[data-forest-toggle]'))
  const canvas=page.locator('[data-forest-presentation][data-stage="3d"] canvas')
  try{await canvas.waitFor({state:'visible',timeout:30000})}
  catch(err){await page.screenshot({path:out+'/'+kind+'-field-failure.png'});console.log(await view.innerText(),errors);throw err}
  for(let attempt=0;attempt<3&&await view.count();attempt++)await act(page.locator('[data-field-action=battle]'))
  const battle=screen('battle').locator('[data-seamless-battle]')
  await battle.waitFor()
  assert.equal(await canvas.count(),1)
  const shot=cue=>canvas.locator('xpath=self::*[@data-field-battle-camera="'+cue+'"]')
  await shot('shoulder').waitFor({state:'attached'})
  if(!quiet)await page.waitForTimeout(480)
  await page.screenshot({path:out+'/'+kind+'-shoulder.png',timeout:10000})
  const effect=cue=>canvas.locator('xpath=self::*[@data-field-move-effect="'+cue+'"]')
  let effects=await page.evaluateHandle(()=>{
   const canvas=document.querySelector('[data-forest-presentation] canvas'),history=[]
   const obs=new MutationObserver(()=>{
    const val=canvas.dataset.fieldMoveEffect
    if(val!==history.at(-1))history.push(val??null)
   })
   obs.observe(canvas,{attributes:true,attributeFilter:['data-field-move-effect']})
   return history
  })
  const shots=await page.evaluateHandle(()=>{
    const el=document.querySelector('[data-forest-presentation] canvas'),seen=[el.dataset.fieldBattleCamera]
    const obs=new MutationObserver(()=>{const shot=el.dataset.fieldBattleCamera;if(shot!==seen.at(-1))seen.push(shot??null)})
    obs.observe(el,{attributes:true,attributeFilter:['data-field-battle-camera']})
    return seen
  })
  const attack=()=>battle.locator('.gm-hand button:enabled').filter({has:page.locator('strong[data-factor]')})
  await act(attack().first())
  await effect('ally:attack').waitFor({state:'attached'})
  await shot(quiet?'shoulder':'ally-close').waitFor({state:'attached'})
  await page.screenshot({path:out+'/'+kind+'-ally-move.png',timeout:10000})
  await effect('ally:attack').waitFor({state:'detached'})
  await act(b('ターン終了'))
  const enemy=canvas.locator('xpath=self::*[starts-with(@data-field-move-effect,"foe:")]')
  await enemy.waitFor({state:'attached'})
  await shot(quiet?'shoulder':'foe-close').waitFor({state:'attached'})
  await enemy.waitFor({state:'detached'})
  for(let i=0;i<30&&!await screen('quiz').count()&&!await screen('result').count();i++){
   const attackCard=attack().first()
   if(await attackCard.isVisible())await act(attackCard)
   else if(await b('ターン終了').isVisible())await act(b('ターン終了'))
   else break
   if(await canvas.isVisible())await page.waitForTimeout(750)
  }
  await screen('quiz').or(screen('result')).waitFor()
  const history=await effects.evaluate(rows=>rows)
  assert(history.includes('ally:attack')&&history.some(c=>c?.startsWith('foe:'))&&history.includes(null))
  await page.locator('[data-field-move-effect]').waitFor({state:'hidden'})
  const cameraHistory=await shots.evaluate(rows=>rows)
  assert.equal(cameraHistory[0],'shoulder')
  if(quiet)assert(!cameraHistory.some(s=>s?.endsWith('-close')),'reduced motion does not change framing')
  else assert(cameraHistory.includes('ally-close')&&cameraHistory.includes('foe-close')&&cameraHistory.lastIndexOf('shoulder')>cameraHistory.indexOf('foe-close'),'both cues smoothly return to wide shot')
  console.log('CAMERA',kind,cameraHistory)
  assert.deepEqual(errors,[])
  console.log('PASS',kind,history)
  await context.close()
 }
}finally{await browser.close()}
