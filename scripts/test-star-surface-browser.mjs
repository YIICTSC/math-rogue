// Isolated browser; no private save. Only the dedicated Web entry point.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(origin.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--mute-audio']})
const errors=[]
const key='learning_rogue.star-rescue.v1'
async function run(width,height,route,touch){
  const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'})
  const assets=[]
  const app=new URL(origin)
  app.searchParams.set('play','star-rescue')
  if(touch)await c.addInitScript(()=>{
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
  const p=await c.newPage()
  p.setDefaultTimeout(80000)
  p.on('pageerror',e=>errors.push(e.message))
  const el=name=>p.locator('[data-'+name+']')
  const stage=name=>el('star-rescue="'+name+'"').waitFor()
  const press=async b=>touch?b.tap():b.press('Enter')
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  try{
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await stage('title')
    await press(el('light'))
    await press(el('launch'));await press(el('deploy'));await stage('brief')
    if(route==='ruins')await press(el('sector=inner'))
    await press(el('route='+route))
    assert.equal(assets.filter(path=>/(coast|valley)\.webp/.test(path)).length,0)
    await press(el('go'));await stage('flight')
    const climb=async tick=>p.waitForFunction(n=>Number(document.querySelector('[data-tick]')?.dataset.tick)>=n,tick)
    const check=async()=>el('surface').evaluate(dom=>({
      pixels:dom.querySelector('canvas').toDataURL('image/png').slice(-3900),
      transform:dom.querySelector('[data-drift-sky]').style.transform
    }))
    const checkBox=async()=>{
      const box=await el('star-rescue').evaluate(dom=>[dom.scrollWidth-dom.clientWidth,dom.scrollHeight-dom.clientHeight])
      assert(box.every(n=>n<=1))
    }
    const src=route==='calm'?'coast':'valley'
    assert.equal(await el('surface').getAttribute('data-surface'),src)
    await climb(54)
    const a=await check()
    await climb(411)
    const b=await check()
    assert.equal(a.transform===b.transform,touch)
    assert.equal(a.pixels===b.pixels,touch)
    const silhouettes=await p.locator('[data-landmark]').evaluateAll(nodes=>nodes.map(n=>n.dataset.landmark))
    assert.deepEqual(silhouettes,route==='calm'?['basalt','basalt']:['ivory','ivory','beam'])
    assert.equal(await el('orb=relay').count(),1)
    assert.equal(await el('fast').count(),0)
    assert.equal(await el('sub-fire').count(),1)
    await checkBox()
    await climb(667)
    assert.equal(await el('orb=relay').count(),1)
    assert.equal(await el('orb=tower').count(),2)
    assert.deepEqual(assets.filter(path=>/(coast|valley)\.webp/.test(path)).map(s=>s.split('/').pop()),[src+'.webp'])
    await climb(1090)
    assert.equal(await el('orb=tower').count(),0)
    await stage('play')
    const saved=await state()
    assert.equal(saved.orbit,null)
    assert.equal(saved.route,route)
    assert.equal(saved.step,0)
    assert.equal(await el('surface').count(),0)
    assert.equal(await el('sub-fire').count(),0)
    await checkBox()
    console.log('PASS low-altitude surface',src,width,height,touch?'low / reduced':'parallax')
  }finally{await c.close()}
}
try{
  await run(320,568,'calm',true)
  await run(844,390,'ruins',false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
