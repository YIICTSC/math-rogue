import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-field-controls'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['portrait-3d','landscape-3d','desktop-2d']){
  const phone=kind!=='desktop-2d', viewport=kind==='portrait-3d'?{width:390,height:844}:kind==='landscape-3d'?{width:568,height:320}:{width:1280,height:800}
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
  },!phone)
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
  const field=screen('field'),observe=field.locator('[data-field-action=observe]'),battle=field.locator('[data-field-action=battle]')
  const display=field.locator('.gm-map[data-forest-view="'+(phone?'3d':'2d')+'"]')
  if(phone){
   const toggle=field.getByRole('button',{name:'フィールドを立体表示',exact:true})
   for(let attempt=0;attempt<3&&!await display.isVisible();attempt++){
    await display.or(toggle).first().waitFor({timeout:30000})
    if(!await display.isVisible()&&await toggle.isVisible())await act(toggle)
    await display.waitFor({timeout:16000}).catch(()=>{})
   }
  }
  await display.waitFor({timeout:30000})
  for(const label of ['捕獲網','ダッシュ'])assert.equal(await b(label,field).count(),0)
  const bounds=[]
  for(const btn of [observe,battle,b('調べる',field),field.getByRole('group',{name:'移動'})]){
   const box=await btn.boundingBox()
   assert(box&&box.width>=44&&box.height>=44,kind+' adequate touch target '+JSON.stringify(box))
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height,kind+' target inside viewport '+JSON.stringify(box))
   for(const prev of bounds)assert(box.x>=prev.x+prev.width||prev.x>=box.x+box.width||box.y>=prev.y+prev.height||prev.y>=box.y+box.height,
      kind+' touch targets are separate '+JSON.stringify({box,prev}))
   bounds.push(box)
  }
  assert.equal(await observe.innerText(),'観察')
  assert.equal(await battle.innerText(),'バトル')
  if(process.env.REQUIRE_ACTION_ART==='1'){
   for(const btn of [observe,battle])await btn.locator('img').evaluate(async img=>{
    await img.decode()
    if(!img.complete||img.naturalWidth===0)throw new Error('Field action illustration unavailable '+img.src)
   })
  }
  await page.screenshot({path:out+'/'+kind+'-field.png'})
  // Observe reveals a close hidden monster, then opens a live observation.
  for(let attempt=0;attempt<3&&await field.count();attempt++)await act(observe)
  const watch=screen('observe');await watch.waitFor()
  await act(b('フィールドへ',watch))
  await field.waitFor()
  // An already-discovered wild monster never turns Inspect into a battle.
  await act(b('調べる',field))
  await field.waitFor()
  assert.equal(await screen('battle').count(),0,'Inspect must not start a wild battle')
  await act(battle)
  await screen('battle').waitFor()
  assert.equal(await b('捕獲網',field).count(),0)
  assert.equal(await screen('battle').getByRole('button',{name:/^捕獲網/}).count(),1,'Battle capture still present')
  assert.deepEqual(errors,[])
  await context.close()
  console.log('PASS '+kind+' controls fit, observe opens, battle begins, combat capture preserved')
 }
}finally{await browser.close()}
