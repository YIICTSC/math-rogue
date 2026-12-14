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
  const p=await c.newPage()
  p.setDefaultTimeout(80000)
  p.on('pageerror',e=>errors.push(e.message))
  const el=name=>p.locator('[data-'+name+']')
  const stage=name=>el('star-rescue="'+name+'"').waitFor()
  const press=async b=>touch?b.tap():b.press('Enter')
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const snap=async name=>{
    // Capture moving scenes separately: screenshots must not stall the measured flight.
    if(name!=='passage')await p.screenshot({path:output+'/'+width+'-'+name+'.png'})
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
    await p.goto(app.href,{waitUntil:'domcontentloaded'})
    await stage('title')
    if(touch)await press(el('light'))
    await press(el('launch'));await press(el('deploy'));await stage('brief')
    const initial=await state()
    assert.equal(initial.voyage,6)
    await press(el('armory-open'));await stage('combos')
    assert.equal(await el('empty-kit').count(),1)
    await press(el('armory-back'));await stage('brief')
    assert.deepEqual(await state(),initial)
    await press(el('sector=inner'))
    await press(el('route='+route))
    const read=()=>p.evaluate(()=>{
      const {x,y,tick,total}=document.querySelector('[data-tick]').dataset
      const {aimX,aimY}=document.querySelector('[data-aim-reticle]').dataset
      return {x:+x,y:+y,tick:+tick,total:+total,aimX:+aimX,aimY:+aimY}
    })
    await p.evaluate(()=>{
      const changes=[]
      window.skyTimes=changes
      new MutationObserver(()=>{
        const r=document.querySelector('[data-star-rescue]')?.dataset.starRescue
        if(r!==changes.at(-1)?.r)changes.push({r,time:performance.now()})
      }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-star-rescue']})
    })
    await press(el('go'));await stage('flight')
    const start=await read()
    const scenery=()=>el('planet-horizon').evaluate(h=>({
      frame:h.dataset.sceneryTick,terrain:h.querySelector('[data-distance=terrain]').innerHTML,
      transform:h.querySelector('[data-drift-sky]').style.transform
    }))
    const before=await scenery()
    assert.equal(start.total,1200)
    assert.equal(await el('hull').getAttribute('aria-valuemax'),'10')
    assert.equal(await p.locator('[data-hull] i').count(),10)
    for(const letter of ['w','s','d','a']){
      const old=await read()
      await p.keyboard.press(letter)
      const up=letter==='w',down=letter==='s'
      await p.waitForFunction(({letter,y,x})=>{
        const d=document.querySelector('[data-tick]')?.dataset
        return d&&(letter==='w'?+d.y<y:letter==='s'?+d.y>y:letter==='d'?+d.x>x:+d.x<x)
      },{letter,...old},{timeout:3000})
      const now=await read()
      const expected=game.projectAim(now.x,now.y)
      assert.ok(Math.abs(expected.y-now.aimY)<.00001&&Math.abs(expected.x-now.aimX)<.00001)
      if(up||down)assert.equal(now.aimY>old.aimY,down)
    }
    await p.keyboard.down('Space')
    await el('orb=bolt').first().waitFor()
    await p.keyboard.up('Space')
    await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.tick)>=420)
    assert.equal(await el('tower=gate').count(),2)
    assert.ok(await el('orb=relay').count())
    assert.ok(await el('hull').evaluate(h=>{
      const clue=h.closest('.sr-free').querySelector('.sr-clue').getBoundingClientRect()
      return clue.top>=h.getBoundingClientRect().bottom||clue.right<=h.getBoundingClientRect().left
    }), 'The terrain prompt cannot overlap HP.')
    const mid=await scenery()
    assert.equal(mid.terrain===before.terrain,touch)
    assert.equal(mid.transform===before.transform,touch)
    await snap('passage')
    await stage('play')
    const elapsed=await p.evaluate(()=>window.skyTimes.find(x=>x.r==='play').time-window.skyTimes.find(x=>x.r==='flight').time)
    assert.ok(elapsed>=19000&&elapsed<21600,'active flight '+elapsed)
    assert.equal(await el('planet-horizon').count(),0)
    const after=await state()
    assert.equal(after.orbit,null)
    const hp=String(game.hull(after))
    assert.equal(await el('hull').getAttribute('data-hull'),hp)
    await press(el('pause'));await stage('pause')
    assert.equal(await el('hull').getAttribute('data-hull'),hp)
    await snap('rest')
    await press(el('resume'));await stage('play')
    assert.deepEqual(await state(),after)
    let save=game.expedition(112,'add',5,'calm','magic-shizuku')
    for(let i=0;i<18;i++){
      if(save.phase==='brief')save=game.depart(save,save.op,save.limit,save.mix,save.route)
      const q=game.question(save.seed,i,save.op,save.limit,save.mix)
      save=game.shoot(game.engage(save),q.answer)
      if(save.phase==='result'){
        save=game.nextStage(save)
        save=game.equip(save,game.offer(save)[0])
      }
    }
    assert.ok(game.decode(JSON.stringify(save)))
    await load(save);await stage('brief')
    assert.equal(await el('route=ice').getAttribute('aria-pressed'),'true')
    for(const name of ['calm','storm','vein'])assert.equal(await el('route='+name).isDisabled(),true)
    await snap('unvisited')
    await press(el('armory-open'));await stage('combos')
    const values=await el('owned-gear').evaluateAll(items=>Promise.all(items.map(async el=>{
      await el.querySelector('img').decode()
      const box=el.getBoundingClientRect()
      if(box.top<0||box.bottom>window.innerHeight+1||el.scrollHeight>el.clientHeight+1)throw Error('gear overflow '+el.scrollHeight+'/'+el.clientHeight)
      return el.dataset.ownedGear
    })))
    assert.deepEqual(values,save.kit)
    await snap('armory')
    await press(el('armory-back'))
    assert.deepEqual(await state(),save)
    await press(el('go'));await stage('flight')
    assert.equal(await el('fast').count(),0)
    await el('sub-fire').waitFor()
    await stage('play')
    const last=game.depart(save,save.op,save.limit,save.mix,save.route)
    last.stats.damage=9
    last.orbit.shield=0
    last.orbit.objects=[{id:1,kind:'tower',style:'gate',x:.5,y:.76,z:.10,vx:0,vy:0,vz:-.28,hp:1,rx:.1,ry:.2}]
    assert.ok(game.decode(JSON.stringify(last)))
    await load(last);await stage('crash')
    assert.equal(await el('hull').getAttribute('data-hull'),'0')
    await press(el('retry'));await stage('brief')
    await press(el('go'));await stage('flight')
    assert.equal(await el('hull').getAttribute('data-hull'),'10')
    assert.equal((await state()).route,save.route)
    assert.equal(await p.evaluate(()=>localStorage.getItem('pixel_spire_math_correct_count_v1')),'41')
    console.log('PASS dedicated survey',width,'flight ms',elapsed,'HP',hp,'equipment',values)
  }finally{await c.close()}
}
try{
  await run(320,568,'ruins',true)
  await run(568,320,'ruins',false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
