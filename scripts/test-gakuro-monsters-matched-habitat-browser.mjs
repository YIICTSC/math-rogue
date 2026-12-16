import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-habitat-matching'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const cases=[
 {region:'forest',id:'ex-canopyfox-1',feature:'wood',near:[4,5]},
 {region:'water',id:'ex-silttoad-1',annex:1,feature:'slow-water',near:[1,6]},
 {region:'city',id:'ex-wirejay-1',annex:0,feature:'structure',near:[4,1]},
]
const selected=process.env.HABITAT_CASE||'all'
const scenarios=cases.filter(row=>selected==='all'||row.region===selected)
assert.ok(scenarios.length,'expected known habitat region '+selected)
try{
 for(const expedition of scenarios){
  const phone=expedition.region==='forest'||expedition.region==='water'
  const kind=expedition.region+(phone?'-portrait-3d':'-desktop-2d')
  const viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  const openPage=async()=>{
   const tab=await context.newPage()
   tab.on('pageerror',e=>errors.push(e.message))
   tab.setDefaultTimeout(11000)
   return tab
  }
  let page=await openPage()
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  await context.addInitScript(({flat,expedition})=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options',flat?'2d':'3d')
   const observed=['silk','leaf','glint','spore','ripple','reed','geode','mole','spark','coil','spring','cinder','fluff','floe']
   const wins=['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain']
   const [x,y]=expedition.near
   const save={version:3,region:expedition.region,x,y,dew:true,wins,gates:true,cave:true,circuit:true,thermal:true,ice:true,observed,alert:[],caught:['ember'],roster:[{id:'ember',xp:0,bond:0,nature:0,pick:0}],squad:[0],seen:['ember',...observed],coins:30,potions:3,net:1,study:0,herbs:false}
   localStorage.setItem('learning_rogue.gakuro-monsters.v1',JSON.stringify(save))
  },{flat:!phone,expedition})
  const debug=new URL(url);debug.searchParams.set('adminDebug','1')
  async function launch(){
   await page.goto(debug.href,{waitUntil:'commit',timeout:90000})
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
  try{
   await launch()
   await act(b('つづきから'));await screen('field').waitFor()
   const field=screen('field'),draft=field.locator('.gm-map')
   await draft.and(field.locator('[data-forest-view="'+(phone?'3d':'2d')+'"]')).waitFor({timeout:35000})
   await act(b('地図',field));await act(screen('route').locator('[data-expedition-menu]'))
   await act(screen('expedition').locator('[data-expedition-family="'+expedition.id+'"]'))
   await field.waitFor()
   async function followGuide(flatLocator){
    if(phone){await act(b('現在地と目印の地図',field));await act(field.locator('[data-expedition-guide]'))}
    else await act(field.locator(flatLocator))
   }
   if(expedition.annex!==undefined){
    await followGuide('[data-expedition-transit]')
    await field.locator('[data-regional-annex="'+expedition.annex+'"]').waitFor({timeout:23000})
   }
   if(!(await field.locator('[data-expedition-spotted]').isVisible()))await followGuide('[data-expedition-trace]')
   await field.locator('[data-expedition-spotted="'+expedition.id+'"]').waitFor({timeout:23000})
   assert.equal(await draft.getAttribute('data-expedition-habitat'),expedition.feature)
   const [x,y]=(await draft.getAttribute('data-expedition-target')).split(',').map(Number)
   const [vx,vy]=(await draft.getAttribute('data-expedition-visual')).split(',').map(Number)
   assert.ok(Number.isInteger(x)&&Number.isInteger(y))
   if(expedition.region==='water'){
    assert.ok(Math.hypot(vx-x,vy-y)>.7,'aquatic creature visual must sit beyond the dry interaction point')
   }
   await page.screenshot({path:out+'/'+kind+'-field.png'})
   await act(field.locator('[data-field-action=observe]'))
   const watch=screen('expeditionWatch');await watch.waitFor()
   await page.screenshot({path:out+'/'+kind+'-discovered.png'})
   await act(b('フィールドへ戻る',watch))
   await act(field.locator('[data-field-action=battle]'))
   await screen('battle').waitFor()
   await page.evaluate(()=>{Math.random=()=>0})
   await act(b(/^捕獲網/,screen('battle')))
   await page.waitForFunction(id=>{
    const s=JSON.parse(localStorage.getItem('learning_rogue.gakuro-monsters.v1')||'{}')
    return s.caught?.includes(id)&&s.roster?.some(friend=>friend.id===id)
   },expedition.id)
   await page.screenshot({path:out+'/'+kind+'-captured.png'})
   assert.deepEqual(errors,[])
   console.log('PASS '+kind+' actual map → fitting habitat → observe → battle → captured')
  }catch(error){
   await page.screenshot({path:out+'/'+kind+'-failed.png'})
   console.log(kind+' failure',errors)
   throw error
  }finally{await context.close()}
 }
}finally{await browser.close()}
