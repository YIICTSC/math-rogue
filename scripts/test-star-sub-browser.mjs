// Isolated browser; no private save. Only the dedicated Web entry point.
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './auxiliary';export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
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
  const p=await c.newPage()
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

  try{
    const {expedition,depart,fly,decode,engage,shoot,question,nextStage,offer,equip}=game
    const make=seed=>depart(expedition(seed,'add',9,'calm','high-school-warrior',true),'add',9,['add','sub'],route)
    const next=r=>({...r,orbit:fly(r.orbit,r,{x:.5,y:.76,held:true})})
    // Resolve six different drops with the real physics and answer checks.
    let earned=make(6)
    for(let i=0;i<6;i++){
      while((earned.orbit.aux?.owned.length??0)<=i&&earned.orbit.tick<1199)earned=next(earned)
      assert.equal(earned.orbit.aux.owned.length,i+1)
      earned=shoot(engage(earned),question(6,i,earned.op,9,earned.mix).answer)
    }
    const cleared=nextStage(earned)
    const second=equip(cleared,offer(cleared)[0])
    const full=depart(second,'add',9,second.mix,second.route)
    assert.deepEqual(decode(JSON.stringify(full)),full)
    const initial=make(6)
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await stage('title')
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,initial])
    await p.reload({waitUntil:'domcontentloaded'})
    if(touch)await press(el('light'))
    await press(el('resume'));await stage('flight')
    assert.equal(await el('fast').count(),0)
    const sub=el('sub-fire')
    const icon=async id=>{
      const img=sub.locator('img')
      const result=await img.evaluate(async node=>{
        await node.decode()
        const b=node.getBoundingClientRect(),pad=node.closest('button').getBoundingClientRect()
        const ok=sel=>{const p=document.querySelector(sel).getBoundingClientRect()
          return pad.right<=p.left||pad.left>=p.right||pad.bottom<=p.top||pad.top>=p.bottom}
        return {w:b.width,h:b.height,inside:Math.abs(b.left+b.width/2-pad.left-pad.width/2)<1,
          pad:[pad.width,pad.height],fit:pad.top>=0&&pad.left>=0&&pad.bottom<=innerHeight+1&&pad.right<=innerWidth,
          clear:ok('[data-shoot]')&&ok('[data-hull]'),src:node.currentSrc,opacity:getComputedStyle(node).opacity}
      })
      assert.ok(result.src.endsWith('/sub/'+id+'.webp'))
      assert.equal(result.w,result.h)
      assert.ok(result.w>=40&&result.inside&&result.clear&&result.fit&&result.pad.every(n=>n>=44),JSON.stringify(result))
      assert.equal(result.opacity,'1')
      assert.ok((await sub.getAttribute('aria-label')).includes(await sub.locator('strong').innerText()))
    }
    assert.equal(await sub.locator('img').count(),0)
    assert.equal(assets.filter(u=>u.includes('/star-rescue/sub/')).length,0)
    assert.equal(await sub.isDisabled(),true)
    if(touch)await el('shoot').tap()
    else await p.keyboard.down('Space')
    await p.waitForFunction(()=>document.querySelector('[data-sub="novaBomb"]:enabled'))
    if(!touch)await p.keyboard.up('Space')
    await icon('novaBomb')
    assert.ok(assets.filter(u=>u.includes('/star-rescue/sub/')).every(u=>u.endsWith('/novaBomb.webp')))
    if(touch)await sub.tap()
    else await p.keyboard.press('x')
    await p.waitForFunction(()=>document.querySelector('[data-charge="-1"]'))
    await icon('novaBomb')
    assert.equal((await state()).orbit.aux.bombStage,0)
    await press(el('pause'));await stage('pause')
    await press(el('sub-open'));await stage('specials')
    assert.equal(await el('sub-select').count(),1)
    await press(el('sub-back'));await stage('pause')
    await press(el('resume'));await stage('flight')
    assert.equal(await sub.isDisabled(),true)
    await load(full)
    await stage('flight')
    await press(el('pause'));await press(el('sub-open'))
    await el('sub-rack').locator('img').evaluateAll(img=>Promise.all(img.map(i=>i.decode())))
    assert.equal(await el('sub-select').count(),6)
    const locked=(await state()).orbit.tick
    await snap('sub-rack')
    for(const key of game.subs){
      await press(el('sub-select='+key))
      assert.equal(await el('sub-select='+key).getAttribute('aria-pressed'),'true')
    }
    assert.equal((await state()).orbit.tick,locked)
    await press(el('sub-select=waveRay'))
    await press(el('sub-back'));await press(el('resume'))
    await stage('flight')
    assert.equal(await sub.getAttribute('data-sub'),'waveRay')
    await icon('waveRay')
    if(touch){
      // Secondary touch pointers do not generate native click events.
      const dev=await c.newCDPSession(p),box=await el('stick').boundingBox(),btn=await sub.boundingBox()
      const stick={x:box.x+box.width*.78,y:box.y+box.height/2,id:1}
      const fire={x:btn.x+btn.width/2,y:btn.y+btn.height/2,id:2}
      for(const [type,touchPoints] of [['touchStart',[stick]],['touchStart',[stick,fire]],['touchEnd',[]]]){
        await dev.send('Input.dispatchTouchEvent',{type,touchPoints})
      }
      await dev.detach()
    }else await p.keyboard.down('x')
    await p.waitForFunction(()=>+document.querySelector('[data-sub-fire]')?.dataset.charge>0)
    await icon('waveRay')
    await press(el('pause'));const paused=(await state()).orbit.aux
    await stage('pause');await p.waitForTimeout(300)
    assert.deepEqual((await state()).orbit.aux,paused)
    await press(el('resume'));await stage('flight')
    await p.waitForFunction(()=>+document.querySelector('[data-sub-fire]')?.dataset.charge===0)
    if(!touch)await p.keyboard.up('x')
    await snap('sub-ready')
    await stage('play')
    assert.equal(await sub.count(),0)
    await p.keyboard.press('x')
    const record=await state()
    assert.equal(record.step,6)
    assert.equal(record.aux.active,'waveRay')
    assert.equal(record.aux.wait.waveRay,undefined)
    assert.equal(record.phase,'play')
    assert.equal(record.orbit,null)
    assert.deepEqual(errors,[])
    console.log('PASS fresh sub input, six acquired, no skip, paused clock, resumed flight and automatic math',width)
  }finally{await c.close()}
}
try{
  await run(320,568,'calm',true)
  await run(568,320,'calm',false)
}finally{await browser.close()}
