// Isolated browser; no private save. Only the dedicated Web entry point.
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'})
const game=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
function fixture(seed,legacy=false){
  let r=(legacy?game.launch:game.voyage)(seed,'add',9,'calm','magic-shizuku',true)
  const count=legacy?3:6
  for(let i=0;i<count;i++){
    if(r.phase==='brief')r=game.depart(r,r.op,r.limit,r.mix,'vein')
    if(r.phase==='flight')r=game.engage(r)
    if(i===4)return r
    r=game.shoot(r,game.question(r.seed,r.step,r.op,r.limit,r.mix).answer)
  }
  return r
}
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(origin.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--mute-audio']})
const output=process.env.QA_OUTPUT||'tmp/rescue'
await mkdir(output,{recursive:true})
const errors=[]
const key='learning_rogue.star-rescue.v1'
async function run(width,height,route,touch){
  const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'})
  const assets=[]
  const app=new URL(origin)
  app.searchParams.set('play','star-rescue')
  if(width===390)await c.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)}
  })
  await c.route(/^https?:\/\//,route=>{
    const u=new URL(route.request().url())
    if(/star-rescue|StarRescue/i.test(u.pathname))assets.push(u.pathname)
    return u.origin===app.origin?route.continue():route.abort()
  })
  await c.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    localStorage.setItem('pixel_spire_math_correct_count_v1','41')
    localStorage.setItem('learning_rogue.gakuro-monsters.v1','untouched')
  })
  // Capture the real, visible preparation frame before Playwright can miss
  // it on a slow GPU. The observer records but never changes the UI or clock.
  await c.addInitScript(()=>{
    const gate=window.__gate={events:[],current:null}
    new MutationObserver(()=>{
      const el=document.querySelector('[data-ready]')
      if(!el){gate.current=null;return}
      const box=el.getBoundingClientRect()
      if(!box.width||!box.height||getComputedStyle(el).visibility==='hidden')return
      if(el.dataset.ready==='false'&&gate.current!==el){
        gate.current=el
        const s=JSON.parse(localStorage.getItem('learning_rogue.star-rescue.v1'))
        gate.events.push({round:el.dataset.round,step:s?.step,phase:s?.phase,
          seen:el.dataset.ready,orbit:s?.orbit,tick:!!document.querySelector('[data-tick]')})
      }
    }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['data-ready','data-star-rescue']})
  })
  const p=await c.newPage()
  const observed=async(n,round,step)=>{
    await p.waitForFunction(n=>window.__gate?.events.length>=n,n,{timeout:12000})
    assert.deepEqual(await p.evaluate(n=>window.__gate.events[n-1],n),
      {seen:'false',round,step,phase:'play',tick:false,orbit:null})
  }
  p.setDefaultTimeout(80000)
  p.on('pageerror',e=>errors.push(e.message))
  const el=name=>p.locator('[data-'+name+']')
  const stage=name=>el('star-rescue="'+name+'"').waitFor()
  const press=async b=>touch?b.tap():b.press('Enter')
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const snap=async name=>{
    await p.screenshot({path:output+'/'+width+'-'+name+'.png'})
    const metrics=await el('star-rescue').evaluate(r=>[r.scrollWidth-r.clientWidth,r.scrollHeight-r.clientHeight])
    assert.ok(metrics[0]<=1&&metrics[1]<=1,name+' overflow: '+metrics)
  }

  const load=async save=>{
    await press(el('pause'));await stage('pause')
    await press(el('exit'));await stage('title')
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,save])
    await p.reload({waitUntil:'domcontentloaded'})
    await press(el('resume'))
  }
  try {
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await stage('title')
    await press(el('launch'));await press(el('deploy'));await stage('brief')
    await press(el('sector=inner'))
    assert.equal(await el('route').count(),4)
    await press(el('route='+route))
    assert.equal(await el('route='+route).getAttribute('aria-pressed'),'true')
    await snap('deep')
    await press(el('go'));await stage('flight')
    assert.equal((await state()).pool,5)
    assert.equal((await state()).route,route)
    await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.tick)>60)
    assert.ok(await el('enemy').count()>0)
    const sky=el('world='+route)
    await sky.evaluate(async el=>{
      const src=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)[1]
      const image=new Image();image.src=src;await image.decode()
    })
    assert.ok(assets.some(x=>x.endsWith('/world/'+route+'.webp')))
    // Keep the fire key pressed across a real transition. It cannot
    // answer even when the sight happens to rest on the right result.
    await p.keyboard.down('Space')
    assert.equal(await el('fast').count(),0)
    await el('sub-fire').waitFor()
    await stage('play')
    await observed(1,'lane',0)
    assert.equal(await el('tick').count(),0)
    assert.equal((await state()).orbit,null)
    assert.equal((await state()).step,0)
    await p.keyboard.down('Space')
    await el('ready=true').waitFor()
    await p.keyboard.down('Space')
    await p.keyboard.up('Space')
    assert.equal((await state()).step,0)
    assert.equal(await p.locator('.sr-count').count(),0)
    await snap('sum')
    const boss=fixture(25)
    assert.equal(boss.step,4)
    await load(boss);await stage('play')
    assert.equal(await el('round').getAttribute('data-round'),'boss')
    await observed(1,'boss',4)
    await p.keyboard.press('Space')
    await el('ready=true').waitFor()
    assert.deepEqual(await state(),boss)
    assert.equal(await p.locator('.sr-count').count(),0)
    await snap('core')
    await press(el('pause'));await press(el('resume'));await observed(2,'boss',4)
    assert.deepEqual(await state(),boss)
    const older=fixture(1,true)
    await load(older);await stage('gear')
    assert.deepEqual(await el('gear').evaluateAll(e=>e.map(b=>b.dataset.gear)),['pierce','frost','scout'])
    assert.deepEqual(await state(),older)
    await load(game.voyage(51,'add',9,'calm','magic-shizuku'))
    await stage('brief')
    await press(el('level'));await press(el('level-set=extreme'))
    await press(el('route=storm'))
    await snap('level')
    await press(el('go'));await stage('flight')
    await el('hull').waitFor()
    await stage('crash')
    const crash=await state()
    assert.equal(crash.stats.damage,2)
    assert.equal(crash.step,0)
    assert.equal(crash.orbit,null)
    await snap('crash')
    await press(el('retry'));await stage('brief')
    assert.equal((await state()).stars,0)
    await press(el('level'));await press(el('level-set=hard'))
    await press(el('go'));await stage('flight')
    assert.equal(await el('hull').getAttribute('data-hull'),'5')
    assert.equal(await el('fast').count(),0)
    await el('sub-fire').waitFor()
    await stage('play')
    const safe=await state()
    await el('ready=true').waitFor()
    assert.deepEqual(await state(),safe)
    assert.ok(!assets.some(x=>/world\/(mist|flare)\.webp/.test(x)))
    assert.equal(await p.evaluate(()=>localStorage.getItem('pixel_spire_math_correct_count_v1')),'41')
    console.log('PASS sectors + preparation',width,route)
  }finally{await c.close()}
}
try{
  for(const [w,h,route,t] of [[320,568,'garden',true],[568,320,'ruins',false],[1200,720,'rings',false],[390,844,'forge',true]])await run(w,h,route,t)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
