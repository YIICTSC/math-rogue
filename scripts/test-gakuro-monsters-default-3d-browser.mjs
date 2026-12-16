import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const key='learning_rogue.gakuro-monsters.v1'
const out=process.env.QA_OUTPUT||'tmp/monsters-default-3d'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['default','no-webgl']){
  const phone=kind==='no-webgl', viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await context.addInitScript(kind=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')

   if(kind==='no-webgl'){
    const actual=HTMLCanvasElement.prototype.getContext
    window.webglAttempts=0
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
     if(kind==='webgl2'&&this.closest('.gm-map')){window.webglAttempts++;return null}
     return actual.call(this,kind,...args)
    }
   }
  },kind)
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
   if(kind==='perfect')await page.screenshot({path:out+'/problem-selection.png'})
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
  const field=screen('field'), map=field.locator('.gm-map'), displayKey='learning_rogue.gakuro-monsters.field-display'
  const view=mode=>map.locator('xpath=self::*[@data-forest-view="'+mode+'"]')
  const toggle=field.locator('[data-forest-toggle]')
  const snapshot=await save()
  const readPref=()=>page.evaluate(key=>localStorage.getItem(key),displayKey)
  if(kind==='default'){
   await view('3d').locator('canvas').waitFor({timeout:18000})
   assert.equal(await readPref(),null,'automatic default is not an explicit saved choice')
   await page.screenshot({path:out+'/default-3d.png'})
   await act(b('手帳',field));await screen('journal').waitFor()
   await act(b('‹ 戻る',screen('journal')));await view('3d').waitFor({timeout:18000})
   assert.deepEqual(await save(),snapshot,'changing pages does not change position or save')
   await act(toggle);await view('2d').waitFor();assert.equal(await readPref(),'2d')
   await launch();await act(b('つづきから'));await view('2d').waitFor()
   assert.equal(await map.locator('canvas').count(),0)
   await page.screenshot({path:out+'/remembered-2d.png'})
   await act(toggle);await view('3d').waitFor({timeout:18000});assert.equal(await readPref(),'3d')
   await launch();await act(b('つづきから'));await view('3d').waitFor({timeout:18000})
   assert.deepEqual(await save(),snapshot)
   console.log('PASS default 3D first entry, return, explicit 2D persistence, and manual 3D resume')
  }else{
   await field.getByText(/立体表示を使えないため/).waitFor()
   await view('2d').waitFor()
   assert.equal(await readPref(),null)
   assert.equal(await page.evaluate(()=>window.webglAttempts),1)
   await page.screenshot({path:out+'/webgl-fallback-2d.png'})
   await act(b('手帳',field));await screen('journal').waitFor()
   await act(b('‹ 戻る',screen('journal')));await view('2d').waitFor()
   await page.waitForTimeout(400)
   assert.equal(await page.evaluate(()=>window.webglAttempts),1,'no automatic retries during one session')
   assert.deepEqual(await save(),snapshot)
   await act(toggle);await field.getByText(/立体表示を使えないため/).waitFor()
   assert.equal(await page.evaluate(()=>window.webglAttempts),2,'user can explicitly retry the renderer')
   console.log('PASS disabled WebGL: same place, no automatic retry, explicit retry works')
  }
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{await browser.close()}
