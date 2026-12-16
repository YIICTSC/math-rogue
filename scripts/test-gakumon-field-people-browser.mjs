import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const out='tmp/gakumon-field-people';await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
const src='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(src+'biology.ts')
const {places}=await server.ssrLoadModule(src+'Meadow.tsx')
const {fieldNpcCast}=await server.ssrLoadModule(src+'fieldNpcCast.ts')
const opener=bio.start('ember')
let lots=0
for(const region of ['school','forest','water','mine','city','volcano','snow','stars','dragon']){
 const sample={...opener,region},cast=fieldNpcCast(sample,places)
 if(region==='forest')assert.deepEqual(cast,[])
 else assert.deepEqual(cast.map(a=>a.role).slice(0,2),['member','captain'])
 assert.deepEqual(fieldNpcCast(sample,places,true),[])
 for(const a of cast){
  lots++
  assert.deepEqual([a.x,a.y],places[a.interaction].slice(0,2))
  assert.equal(a.ready,a.role==='rival'?true:bio.canDuel(sample,a.interaction))
 }
}
assert.equal(lots,17)
assert.deepEqual(fieldNpcCast({...opener,wins:[...bio.certificates]},places).filter(x=>x.role==='rival').map(x=>x.id),['mio','saku','ritsu'])
const fixtures={
 member:{...opener,x:11,y:7,seen:[...new Set([...opener.seen,'silk'])]},
 rival:{...opener,x:2,y:8},
 captain:{...opener,region:'water',x:12,y:2,wins:['member','captain','waterMember'],dew:true,gates:true,
  observed:['silk','leaf','glint','spore','ripple','reed'],seen:[...new Set([...opener.seen,'silk','leaf','glint','spore','ripple','reed'])]},
}
for(const s of Object.values(fixtures))assert(bio.valid(s))
await server.close()
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const [key,save] of Object.entries(fixtures)){
  const ctx=await browser.newContext({viewport:{width:1220,height:800},locale:'ja-JP',serviceWorkers:'block'})
  await ctx.addInitScript(save=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options','3d')
   localStorage.setItem('learning_rogue.gakuro-monsters.v1',save)
  },JSON.stringify(save))
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(30000)
  const b=(name,host=page)=>host.getByRole('button',{name,exact:typeof name==='string'}).first()
  await page.goto('http://127.0.0.1:4197/?adminDebug=1',{waitUntil:'domcontentloaded',timeout:90000})
  await b('ミニゲーム').waitFor({timeout:85000})
  const notice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')})
  if(await notice.isVisible())await b('わかった！',notice).click()
  for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await b(label).click()
  await b('ミニゲーム').click()
  await page.locator('[data-mini-game-id="GAKURO_MONSTERS"]').click()
  await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
  await b('計算',page.locator('.mode-category-list')).click()
  await b(/1(?:ケタ|けた)のたし算/).click()
  if(await b('この条件で開始').isVisible())await b('この条件で開始').click()
  await b('つづきから').click()
  const field=page.locator('[data-gakuro-monsters="field"]')
  await field.locator('[data-forest-presentation="explore"][data-stage="3d"]').waitFor({timeout:45000})
  const model=key==='captain'?'waterCaptain:nagi':'mio:rival-mio'
  await page.waitForFunction(model=>[...document.querySelectorAll('canvas[data-field-people]')].some(el=>el.dataset.fieldPeople.includes(model)),model,{timeout:30000})
  assert.match(await field.locator('canvas[data-field-people]').getAttribute('data-field-people'),key==='captain'?/waterMember:uniform/:/member:uniform,captain:uniform/)
  await page.screenshot({path:out+'/'+key+'-field-3d.png'})
  const inspect=b('調べる',field)
  if(await inspect.isVisible())await inspect.click()
  else {await field.locator('canvas').focus();await page.keyboard.press('Enter')}
  await page.locator('[data-gakuro-monsters="'+(key==='rival'?'rivals':'school')+'"]').waitFor()
  await page.screenshot({path:out+'/'+key+'-original-interaction.png'})
  assert.deepEqual(errors,[])
  await ctx.close()
  console.log('PASS '+key+' actual 3D field placement + existing interaction')
 }
}finally{await browser.close()}
