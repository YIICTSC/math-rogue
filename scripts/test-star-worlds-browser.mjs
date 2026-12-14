// Isolated browser; no private save. Only the dedicated Web entry point.
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'})
const game=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
function checkpoint() {
  let r=game.depart(game.launch(84,'add',5,'calm'),'add',5,['add','sub'],'calm')
  for(let i=0;i<3;i++){
    for(let j=0;j<260;j++)r.orbit=game.fly(r.orbit,r,{x:j<130?.26:.5,y:.76,held:false})
    r=game.shoot(game.engage(r),game.question(r.seed,r.step,r.op,r.limit,r.mix).answer)
  }
  return game.equip(r,game.offer(r)[0])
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
async function run(width,height,debug,touch){
  const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce',serviceWorkers:'block'})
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
  const p=await c.newPage()
  p.setDefaultTimeout(30000)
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
  const secretLoads=()=>assets.filter(x=>/world\/(mist|flare)\.webp/.test(x))
  try{
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await stage('title')
    await press(el('launch'));await press(el('deploy'));await stage('brief')
    await el('atlas').waitFor()
    assert.equal(await el('route').count(),4)
    assert.doesNotMatch(await el('atlas').innerText(),/にじのきり|たいよう/)
    await press(el('route=calm'))
    await snap('chart')
    assert.equal(secretLoads().length,0)
    if(width===568){
      // Fly into the left probe, then recover a real star on Moon Bay.
      await press(el('go'));await stage('flight')
      await el('signal').waitFor()
      await p.keyboard.down('ArrowLeft')
      await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.x)<.29)
      await p.keyboard.up('ArrowLeft')
      await el('found').waitFor()
      assert.equal((await state()).orbit.signal,true)
      await p.keyboard.down('ArrowRight')
      await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.x)>.485)
      await p.keyboard.up('ArrowRight')
      await stage('play')
      const saved=await state()
      assert.deepEqual(saved.book.secrets,['mist','flare'])
      await p.reload();await press(el('resume'));await stage('play')
      assert.deepEqual(await state(),saved)
    }
    // The loaded fixture is a legal next-stage save: it has not selected a
    // secret path yet. Seeing a '?' on the map must not load either backdrop.
    await press(el('pause'));await stage('pause');await press(el('exit'));await stage('title')
    await p.evaluate(([k,r])=>localStorage.setItem(k,JSON.stringify(r)),[key,checkpoint()])
    await p.reload();await press(el('resume'));await stage('brief')
    assert.equal(await el('route').count(),6)
    assert.equal(await el('route').filter({hasText:'？？？'}).count(),2)
    assert.equal(secretLoads().length,0)
    await press(el('op=mix'));await snap('branches')
    const pick=width===568?'mist':'flare'
    await el('route=ice').focus()
    await p.keyboard.press('ArrowRight')
    assert.ok(await el('route=mist').evaluate(e=>document.activeElement===e))
    await press(el('route='+pick))
    assert.equal(await el('route='+pick).getAttribute('aria-pressed'),'true')
    await press(el('go'));await stage('flight')
    await p.waitForFunction(k=>document.querySelector('[data-world]')?.dataset.world===k,pick)
    await el('crew').waitFor()
    const crew=await el('crew').getAttribute('data-crew')
    assert.match(crew,/^PL_/)
    await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.tick)>22)
    await press(el('pause'));await stage('pause')
    const saved=await state()
    assert.deepEqual(saved.book.path.map(s=>s.route),['calm',pick])
    assert.ok(secretLoads().some(u=>u.endsWith('/'+pick+'.webp')))
    assert.ok(secretLoads().every(u=>u.endsWith('/'+pick+'.webp')))
    await p.reload();await press(el('resume'));await stage('flight')
    assert.equal(await el('crew').getAttribute('data-crew'),crew)
    assert.equal(await el('fast').count(),0)
    await el('sub-fire').waitFor()
    // Slow software WebGL can take longer than 30s to finish the real flight.
    // Keep the same visible stage assertion and capture the actual state on failure.
    await el('star-rescue="play"').waitFor({timeout:65000}).catch(async error=>{
      console.error('World flight did not reach its lesson',JSON.stringify({width,route:pick,saved:await state(),visible:(await p.locator('body').innerText()).slice(0,500)}))
      throw error
    })
    await snap('mission')
    assert.equal(await el('tick').count(),0)
    assert.equal((await state()).route,pick)
    console.log('PASS world graph, hidden sky isolation and re-entry',width,pick,crew)
  }finally{await c.close()}
}
try{
  for(const [w,h,t] of [[320,568,true],[568,320,false],[1200,720,false],[390,844,true]])await run(w,h,true,t)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
