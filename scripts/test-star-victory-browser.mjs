// Chromium exercises the dedicated entry with a synthetic last boss question.
// Delay resolution of real WebAudio decoding, not the gameplay clock.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const built=await build({stdin:{contents:"export * from './flight';export * from './crewRelay'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'})
const game=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const app=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(app.hostname))
app.searchParams.set('play','star-rescue')
const key='learning_rogue.star-rescue.v1'
const pilot='magic-shizuku'
function fixture(){
  for(let seed=1;seed<101;seed++){
    let f=game.depart(game.expedition(seed,'add',9,'calm',pilot),'add',9,['add','sub'],'calm')
    for(let i=0;i<6;i++){
      f=game.engage(f)
      const q=game.question(seed,i,f.op,f.limit,f.mix)
      if(i===5&&q.answer===q.options[1]&&q.options.length===3)return f
      f=game.shoot(f,q.answer)
    }
  }
  throw Error('fixture not found')
}
const last=fixture()
let boss=game.depart(game.expedition(last.seed,'add',9,'calm',pilot),'add',9,['add','sub'],'calm')
for(let i=0;i<3;i++)boss=game.shoot(game.engage(boss),game.question(boss.seed,i,boss.op,boss.limit,boss.mix).answer)
assert.equal(boss.orbit.objects.some(o=>o.kind==='boss'),true)
assert.deepEqual(game.decode(JSON.stringify(boss)),boss)
assert.deepEqual(game.decode(JSON.stringify(last)),last)
const line=game.rescueTranscript(pilot,'result','JAPANESE',last.seed,3)[0]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--disable-gpu','--no-sandbox','--mute-audio']})
const errors=[]
async function run(mode){
  const c=await browser.newContext({viewport:{width:568,height:320},serviceWorkers:'block',reducedMotion:'reduce'})
  await c.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===app.origin?r.continue():r.abort())
  await c.addInitScript(({key,last,url})=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(last))
    const wins=new WeakSet()
    const bytes=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData,start=AudioBufferSourceNode.prototype.start
    window.won={loaded:0,decoded:0,plays:[]}
    Response.prototype.arrayBuffer=async function(...args){
      const result=await bytes.apply(this,args)
      if(this.url.endsWith(url)){wins.add(result);window.won.loaded=performance.now()}
      return result
    }
    BaseAudioContext.prototype.decodeAudioData=function(b,...args){
      const promise=decode.call(this,b,...args)
      if(!wins.has(b))return promise
      return promise.then(buffer=>new Promise(resolve=>setTimeout(()=>{
        window.won.decoded=performance.now()
        wins.add(buffer);resolve(buffer)
      },6000)))
    }
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=start.apply(this,args)
      if(wins.has(this.buffer))window.won.plays.push({at:performance.now(),s:document.querySelector('[data-star-rescue]')?.dataset.starRescue})
      return result
    }
  },{key,last:mode==='warm'?boss:last,url:line.url})
  const p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(30000)
  const el=k=>p.locator('[data-'+k+']')
  try{
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await el('light').click()
    await el('resume').click()
    if(mode==='warm'){
      await p.waitForFunction(()=>window.won.loaded)
      assert.equal(await el('star-rescue').getAttribute('data-star-rescue'),'flight')
      await el('pause').click()
      await p.waitForFunction(()=>window.won.decoded)
      assert.equal(await p.evaluate(()=>window.won.plays.length),0)
      console.log('PASS boss flight: only predecode, no playback on pause')
      return
    }
    if(mode==='muted'){
      await el('pause').click()
      await el('voice').click()
      assert.equal(await el('voice').getAttribute('aria-pressed'),'false')
      await el('resume').click()
    }
    await el('ready=true').waitFor()
    await p.keyboard.press('Space')
    await el('solved="6"').waitFor()
    const save=await p.evaluate(key=>localStorage.getItem(key),key)
    const caption=()=>p.locator('.sr-report [role=status]').innerText()
    assert.equal(await caption(),line.text)
    if(mode!=='muted')await p.waitForFunction(()=>window.won.loaded)
    if(mode==='dismiss')await el('next').click()
    if(mode==='hide')await p.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
    })
    if(mode==='muted')await p.waitForTimeout(6400)
    else await p.waitForFunction(()=>window.won.decoded)
    await p.waitForTimeout(180)
    const w=await p.evaluate(()=>window.won)
    assert.equal(w.plays.length,mode==='stay'?1:0,mode)
    if(mode==='muted')assert.equal(w.loaded,0)
    if(mode==='stay'){
      assert.ok(w.plays[0].at-w.loaded>=5980)
      assert.equal(w.plays[0].s,'result')
      await p.waitForTimeout(2000)
      assert.equal(await caption(),line.text)
      assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),save)
      await p.reload({waitUntil:'domcontentloaded'})
      await el('resume').click()
      await el('solved="6"').waitFor()
      await p.waitForTimeout(1000)
      assert.equal(await p.evaluate(()=>window.won.loaded),0)
    }
    console.log('Victory decode',mode,w.plays.length,'start(s)',Math.round(w.decoded-w.loaded),'ms')
  }finally{await c.close()}
}
try{
  for(const m of ['stay','dismiss','hide','muted','warm'])await run(m)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
