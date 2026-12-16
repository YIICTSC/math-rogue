import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-techniques'
await mkdir(out,{recursive:true})
const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
const bio=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const fixture=bio.start('ex-chalkfin-1');fixture.roster[0].xp=10
assert(bio.valid(fixture));const techniqueSave=JSON.stringify(fixture)
await vite.close()
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const kind of ['desktop-2d']){
  const phone=kind!=='desktop-2d', viewport=kind==='portrait-3d'?{width:390,height:844}:kind==='landscape-3d'?{width:568,height:320}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  await context.addInitScript(({flat,techniqueSave})=>{
   localStorage.setItem('learning_rogue.gakuro-monsters.v1',techniqueSave)
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options',flat?'2d':'3d')
  },{flat:!phone,techniqueSave})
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
  await act(b('生物図鑑',screen('title')))
  const dex=screen('dex');await dex.waitFor()
  await dex.getByRole('searchbox',{name:'名前・番号'}).fill('スジミル')
  await act(b(/^#71 スジミル/,dex))
  await act(b('研究ファイル',dex))
  await act(b('固有デッキ',dex))
  const first=dex.locator('[data-card-slot="3"]'),second=dex.locator('[data-card-slot="4"]')
  await first.waitFor();await second.waitFor()
  assert.match(await first.innerText(),/曲がり瀬の追い波[\s\S]*現在の防御を威力に加算/)
  assert.match(await second.innerText(),/流路を刻む[\s\S]*先に使ったカード１枚につき威力＋2/)
  await second.scrollIntoViewIfNeeded()
  await page.screenshot({path:out+'/techniques-in-species-guide.png',fullPage:true})
  assert.deepEqual(errors,[])
  await context.close()
  console.log('PASS actual entry → fixture Sujimiru → field guide shows two authored names and effects')
 }
}finally{await browser.close()}
