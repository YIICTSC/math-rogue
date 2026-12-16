// Isolated browser; no private save. Only the dedicated Web entry point.
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'})
const game=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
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
  const pilot='high-school-warrior'
  const flight=game.depart(game.expedition(101,'add',5,'calm',pilot),'add',5,['add','sub'],'calm')
  const rock={kind:'rock',x:.5,y:.76,z:.19,vx:0,vy:0,vz:-.28,hp:2,rx:.055,ry:.055,id:1}
  if(touch){flight.orbit.shield=0;flight.orbit.objects=[rock]}
  await c.addInitScript(({flight,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(flight))
    window.calls=[]
    // Record only actual fetched voice playback; BGM and synthetic effects
    // remain active when the user independently switches the voice off.
    const clips=new WeakMap()
    const body=Response.prototype.arrayBuffer
    Response.prototype.arrayBuffer=async function(...args){
      const data=await body.apply(this,args)
      if(this.url.includes('/sfx/'))clips.set(data,new URL(this.url).pathname)
      return data
    }
    const decode=BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData=function(data,...args){
      const result=decode.call(this,data,...args)
      if(clips.has(data))result.then(buffer=>clips.set(buffer,clips.get(data)),()=>{})
      return result
    }
    const originalStart=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=originalStart.apply(this,args)
      if(clips.has(this.buffer))window.calls.push({url:clips.get(this.buffer),duration:this.buffer.duration,at:performance.now()})
      return result
    }
  },{flight,key})
  const requests=[]
  const attack='sfx/high-school-voices/WARRIOR/attack-2.ogg'
  const damage='sfx/high-school-voices/WARRIOR/damage-3.ogg'
  const second='sfx/dungeons-chronicles/high-school-warrior/shoot.ogg'
  const p=await c.newPage()
  p.on('request',r=>{const path=new URL(r.url()).pathname;if(/\/sfx\/(high-school-voices|magic-voices|dungeons-chronicles|paper-plane-voices|go-home-dash)\//.test(path))requests.push(path)})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(85000)
  const el=name=>p.locator('[data-'+name+']')
  const press=async b=>touch?b.tap():b.press('Enter')
  try {
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await el('resume').waitFor()
    await press(el('light'));await press(el('resume'))
    await el('tick').waitFor()
    if(!touch)await p.keyboard.down('Space')
    const sample=touch?[damage,1.35,'まだだ！']:[attack,1.05,'ぶち抜く！']
    await p.waitForFunction(([url,duration,ja])=>window.calls.some(v=>v.url.endsWith(url)&&Math.abs(v.duration-duration)<.02)&&document.body.innerText.includes(ja),sample,{timeout:6000})
    assert.ok(requests.some(p=>p.endsWith(sample[0])))
    assert.equal(await el('hull').getAttribute('data-hull'),touch?'9':'10')
    await p.screenshot({path:output+'/'+width+'-voice.png'})
    if(!touch){
      await p.waitForFunction(second=>window.calls.some(v=>v.url.endsWith(second)&&Math.abs(v.duration-1.865)<.02),second,{timeout:12500})
      const traces=await p.evaluate(()=>window.calls)
      assert.ok(requests.some(x=>x.endsWith(second)))
      const a=traces.find(v=>Math.abs(v.duration-1.05)<.02)
      const b=traces.find(v=>Math.abs(v.duration-1.865)<.02)
      assert.ok(b.at-a.at>=4100)
      await p.keyboard.up('Space')
    }
    await press(el('pause'));await press(el('voice'))
    assert.equal(await el('voice').getAttribute('aria-pressed'),'false')
    const count=await p.evaluate(()=>window.calls.length)
    await press(el('resume'))
    await p.keyboard.down('Space')
    await p.waitForTimeout(1300)
    await p.keyboard.up('Space')
    await press(el('pause'))
    assert.equal(await p.evaluate(()=>window.calls.length),count)
    assert.ok(requests.every(x=>x.includes('WARRIOR/')||x.includes('high-school-warrior/')||x.includes('/PL_')),JSON.stringify(requests))
    console.log('PASS radio',width,requests,await p.evaluate(()=>window.calls))
  }finally{await c.close()}
}
try{
  await run(844,390,'calm',false)
  await run(320,568,'calm',true)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
