import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const out=process.env.QA_OUTPUT||'tmp/monsters-annex-wild'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const cases=[
 {region:'forest',id:'ex-lichenlamp-1',annex:2,near:[13,6],phone:true},
 {region:'water',id:'ex-tidelily-1',annex:1,near:[1,6],phone:false},
]
const selected=process.env.LEGEND_CASE||'all'
const scenarios=cases.filter(row=>selected==='all'||row.region===selected)
assert.ok(scenarios.length,'expected known legend region '+selected)
try{
 for(const expedition of scenarios){
  const phone=expedition.phone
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
   if(!localStorage.getItem('learning_rogue.gakuro-monsters.v1'))localStorage.setItem('learning_rogue.gakuro-monsters.v1',JSON.stringify(save))
  },{flat:!phone,expedition})
  const debug=new URL(url);debug.searchParams.delete('adminDebug')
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
   if(expedition.region==='water'){
    const counts=await page.evaluate(async()=>{
     const {meadowExpeditionPlacement,meadowHabitatField}=await import('/src/mini-games/gakuro-monsters/Meadow.tsx')
     const {annexWildId}=await import('/src/mini-games/gakuro-monsters/annexWild.ts')
     const {regionalAnnexes}=await import('/src/mini-games/gakuro-monsters/regionalAnnex.ts')
     const {start}=await import('/src/mini-games/gakuro-monsters/biology.ts')
     const regions=['school','forest','water','mine','city','volcano','snow','stars','dragon']
     return regions.flatMap(region=>regionalAnnexes(region).map(zone=>{
      const s={...start('ember'),region,regionalAnnex:zone.index}
      const id=annexWildId(s),first=meadowExpeditionPlacement(s,id,0,true),second=meadowExpeditionPlacement(s,id,1,true)
      return {id,first:!!first&&meadowHabitatField(s).allow(first.approach),second:!!second&&meadowHabitatField(s).allow(second.approach),relocated:!!first&&!!second&&(first.approach.x!==second.approach.x||first.approach.y!==second.approach.y)}
     }))
    })
    assert.equal(counts.length,27);assert.equal(new Set(counts.map(x=>x.id)).size,27)
    assert.deepEqual(counts.filter(x=>!x.first||!x.second||!x.relocated),[])
   }
   await act(b('つづきから'));await screen('field').waitFor()
   const field=screen('field'),draft=field.locator('.gm-map')
   await draft.and(field.locator('[data-forest-view="'+(phone?'3d':'2d')+'"]')).waitFor({timeout:35000})
   // Enter the actual detour from the map, without opening the habitat tracking menu.
   if(phone){await act(b('現在地と目印の地図',field));await act(field.locator('[data-regional-passage="'+expedition.annex+'"]'))}
   else await act(field.locator('[data-regional-passage="'+expedition.annex+'"]'))
   await field.locator('[data-regional-annex="'+expedition.annex+'"][data-natural-encounter=true]').waitFor({timeout:23000})
   const target=await draft.getAttribute('data-expedition-target');assert(target)
   if(!(await field.locator('[data-expedition-spotted]').isVisible())){
    if(phone){await act(b('現在地と目印の地図',field));await act(field.locator('[data-expedition-guide]'))}
    else await act(field.locator('[data-expedition-trace]'))
   }
   await field.locator('[data-expedition-spotted="'+expedition.id+'"]').waitFor({timeout:23000})
   await page.screenshot({path:out+'/'+kind+'-wild.png'})
   await act(field.locator('[data-field-action=observe]'))
   const watch=screen('expeditionWatch');await watch.waitFor()
   assert.equal(await watch.locator('[data-legend-answer]').count(),0)
   await act(b('フィールドへ戻る',watch))
   await act(field.locator('[data-field-action=battle]'))
   await screen('battle').waitFor()
   const stamp=Date.now()
   await page.clock.setFixedTime(new Date(stamp))
   await page.evaluate(()=>{Math.random=()=>0})
   await act(b(/^捕獲網/,screen('battle')))
   const key='learning_rogue.gakuro-monsters.v1'
   await page.waitForFunction(({id,key})=>{
    const s=JSON.parse(localStorage.getItem(key)||'{}')
    return s.caught?.includes(id)&&s.roster?.some(friend=>friend.id===id)&&s.annexWildCaptures?.[id]?.count===1
   },{id:expedition.id,key})
   await launch();await act(b('つづきから'));await field.waitFor()
   assert.equal(await draft.getAttribute('data-natural-encounter'),null)
   // Let the saved cooldown elapse, then reload the same persisted game.
   await page.clock.setFixedTime(new Date(stamp+21_000))
   await launch();await act(b('つづきから'));await field.waitFor()
   await field.locator('[data-natural-encounter=true]').waitFor()
   assert.notEqual(await draft.getAttribute('data-expedition-target'),target)
   assert.deepEqual(errors,[])
   console.log('PASS '+kind+' normal entry, detour, discovery, observe, capture, reload cooldown and relocation')
  }catch(error){
   await page.screenshot({path:out+'/'+kind+'-failed.png'})
   console.log(kind+' failure',errors)
   throw error
  }finally{await context.close()}
 }
}finally{await browser.close()}
