import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const key='learning_rogue.gakuro-monsters.v1'
const out=process.env.QA_OUTPUT||'tmp/monsters-starter-evolutions'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const [root,second,third,fourth,name,phone] of [
  ['ember','blaze','homuragale','suncrest','ヒノカンムリ',false],
  ['leaf','grove','morikozue','midorioh','ミドリノオウ',true],
  ['aqua','tide','shiosuberi','uminagi','ウミナギオウ',false],
 ]){
  const viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await context.addInitScript(({root,second,key,phone})=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options',phone?'2d':'3d')
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:3,gates:false,region:'school',observed:[],alert:[],dew:false,caught:[root,second],x:4,y:5,roster:[{id:second,xp:150,battleWins:14,bond:4,pick:0,nature:0,slots:[4,0,1]}],squad:[0],seen:[root,second],coins:30,potions:3,net:1,study:0,wins:[],herbs:false}))
  },{root,second,key,phone})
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
  await act(b('つづきから'));await screen('field').waitFor()
  await act(b('手帳'));await screen('journal').waitFor()
  await act(b(/^★\s*1\s*/))
  await screen('partner').waitFor()
  assert(await b('進化 · Lv.12').isEnabled())
  await act(b('進化 · Lv.12'));await screen('evolved').waitFor()
  assert.deepEqual((await save()).caught,[root,second,third])
  await page.screenshot({path:out+'/'+third+'.png'})
  assert(await b('進化 · Lv.16').isEnabled())
  await act(b('進化 · Lv.16'));await screen('evolved').locator('[data-creature-cry="'+fourth+'"]').waitFor()
  assert.match(await screen('evolved').locator('h2').last().innerText(),new RegExp(name))
  assert.deepEqual((await save()).caught,[root,second,third,fourth])
  assert.equal(await b(/^進化 ·/).count(),0)
  if(phone)await screen('evolved').locator('[data-stage="2d"] [data-starter-evolution="'+fourth+'"]').waitFor()
  else await screen('evolved').locator('[data-stage="3d"] canvas').waitFor({timeout:26000})
  await page.screenshot({path:out+'/'+fourth+'.png'})
  const cry=page.waitForResponse(r=>r.url().includes('/'+fourth+'.wav'),{timeout:18000})
  await act(page.locator('[data-creature-cry="'+fourth+'"]'))
  const cryResponse=await cry
  assert.ok([200,206].includes(cryResponse.status()),'audio served as a complete or range response')
  assert.match(cryResponse.headers()['content-type']??'',/audio\//)
  await launch();await act(b('つづきから'));await screen('field').waitFor()
  assert.equal((await save()).roster[0].id,fourth)
  assert.deepEqual((await save()).roster[0].slots,[4,0,1])
  assert.deepEqual(errors,[])
  await context.close()
  console.log(fourth+' evolved, persisted and produced its own audio request')
 }
}finally{await browser.close()}
