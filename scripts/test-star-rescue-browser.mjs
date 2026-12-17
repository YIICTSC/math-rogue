// Real launcher + game test. Run on local Vite (VITE_ENABLE_DEBUG_FEATURES=true)
// or pass STORE=1 for a non-debug build. No existing browser profile is touched.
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
  if(debug)app.searchParams.set('adminDebug','1')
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
    localStorage.setItem('learning-rogue:web-mastery-rewards-v1','dismissed')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    localStorage.setItem('pixel_spire_math_correct_count_v1','41')
    localStorage.setItem('learning_rogue.gakuro-monsters.v1','untouched')
  })
  const p=await c.newPage()
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  const el=name=>p.locator('[data-'+name+']')
  const stage=name=>el('star-rescue="'+name+'"').waitFor()
  const press=async b=>touch?b.tap():b.press('Enter')
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const watched=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/student_profile|reward|assignment|ranking|math_correct|gakuro-|recent.mini|_points/i.test(k))))
  const snap=async name=>{
    // Capture free flight separately: a slow screenshot can advance the stage before the pause assertion.
    if(!['flight','firing','bossFlight'].includes(name))await p.screenshot({path:output+'/'+width+'-'+name+'.png'})
    else assert.ok(await el('aim-reticle').isVisible())
    const wh=await el('star-rescue').evaluate(r=>[r.scrollWidth-r.clientWidth,r.scrollHeight-r.clientHeight])
    assert.ok(wh[0]<=1&&wh[1]<=1,name+' overflow '+wh)
  }
  try{
    await p.goto(app.href,{waitUntil:'domcontentloaded',timeout:90000})
    const menu=p.getByRole('button',{name:'ミニゲーム',exact:true}).first()
    await menu.waitFor({timeout:85000})
    for(const name of ['あとで','後で','あとで決める']){
      const b=p.getByRole('button',{name,exact:true}).first()
      if(await b.isVisible())await b.click()
    }
    // The host may display the store promotion across the centre at 320px.
    // Open via the launcher's keyboard path there; play using real taps.
    if(width===320)await menu.press('Enter')
    else await menu.click()
    const tile=el('mini-game-id=STAR_RESCUE')
    await el('mini-game-id=GAKURO_ISLAND').waitFor()
    assert.equal(await el('mini-game-id=MUSIC_CREATOR').count(),1)
    if(!debug||process.env.STORE==='1'){
      assert.equal(await tile.count(),0)
      assert.deepEqual(assets,[])
      assert.equal(await state(),null)
      console.log('PASS hidden and unloaded',width,debug)
      return
    }
    const before=await watched()
    await tile.scrollIntoViewIfNeeded()
    assert.ok(!assets.some(x=>/StarRescue|flight\.ts|orbit\.css/.test(x)))
    await press(tile)
    await stage('title')
    await el('title-card').evaluate(i=>i.decode())
    await snap('title')
    await press(el('gallery'));await stage('album')
    assert.equal(await el('page').count(),6)
    assert.equal(await p.locator('[data-page] img').count(),0)
    assert.ok(!assets.some(x=>x.includes('/ending-')))
    await press(el('book-back'));await stage('title')
    await press(el('launch'));await stage('captain')
    assert.equal(await el('pilot').count(),9)
    await press(el('chapter=magic'))
    assert.equal(await el('pilot').count(),17)
    const pilot=el('pilot').nth(1)
    await press(pilot)
    const id=await pilot.getAttribute('data-pilot')
    assert.equal(await p.locator('.sr-pilots').evaluate(e=>Array.from(e.querySelectorAll('button')).every(b=>b.scrollHeight<=b.clientHeight+1)),true)
    await snap('pilot')
    if(touch)await press(el('deploy'))
    else {
      await el('deploy').focus()
      await p.keyboard.down('Space')
      await p.keyboard.down('Space')
      await p.keyboard.up('Space')
    }
    const sky=p.locator('.sr-sky')
    async function choose(i){
      await stage('brief')
      const op=['add','sub','mul','div'][i]
      await press(el('op='+op))
      const limit=[5,20,9,9][i]
      await press(el('limit="'+limit+'"'))
      const route=['calm','vein','storm','ice'][i]
      await press(el('route='+route))
      if(i===0){
        await snap('route')
        await press(el('recipes'));await stage('combos');await snap('combos')
        await press(el('chart-back'));await stage('brief')
      }
      await press(el('go'))
      await stage('flight')
      assert.equal((await state()).op,op);assert.equal((await state()).limit,limit)
      assert.equal((await state()).route,route)
    }
    await choose(0)
    if(width===390)await el('aurora="2d"').waitFor()
    else if(process.env.REQUIRE_GL==='1')await el('aurora="3d"').waitFor()
    assert.ok(await p.locator('[data-aim-reticle]').isVisible())
    const positions=await p.locator('[data-orb]').evaluateAll(items=>items.map(el=>{
      const {width,height}=el.getBoundingClientRect()
      return {width,height,z:Number(el.dataset.z),kind:el.dataset.orb}
    }))
    assert.ok(positions.some(a=>a.z>0))
    assert.ok(positions.every(a=>a.kind==='tower'||a.kind==='bolt'||(a.width>0&&Math.abs(a.width-a.height)<.1)))
    await snap('flight')
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>Number(document.querySelector('[data-tick]')?.dataset.tick)>85)
    await snap('firing')
    await p.keyboard.up('Space')
    await press(el('pause'));await stage('pause')
    const stopped=await state()
    assert.equal(stopped.phase,'flight');assert.ok(stopped.orbit.down>0)
    await p.waitForTimeout(200)
    assert.deepEqual(await state(),stopped)
    await press(el('resume'));await stage('flight')
    // Play every leg in real time. The upper outside lane avoids the early
    // tower; reverse that steering in the mirrored boss approaches.
    let completedFlights=0
    async function flyToLesson(i){
      assert.equal(await el('fast').count(),0)
      await el('sub-fire').waitFor()
      assert.equal(await el('tick').getAttribute('data-total'),'1200')
      if(i===0){
        // Keep a neutral sight for the first two-finger wrong-answer test.
        await el('star-rescue="play"').waitFor({timeout:65000})
        completedFlights++
        return
      }
      const bank=i%6<3?'ArrowLeft':'ArrowRight'
      await p.keyboard.down(bank)
      await p.keyboard.down('ArrowUp')
      try{
        await p.waitForFunction(right=>{
          const d=document.querySelector('[data-tick]')?.dataset
          return d&&Number(d.y)<.21&&(right?Number(d.x)>.84:Number(d.x)<.16)
        },bank==='ArrowRight',{timeout:15000})
      }finally{
        await p.keyboard.up('ArrowUp')
        await p.keyboard.up(bank)
      }
      await el('star-rescue="play"').waitFor({timeout:65000})
      assert.equal(await el('sub-fire').count(),0)
      assert.equal((await state()).step,i)
      completedFlights++
    }
    await flyToLesson(0)
    await stage('play');await el('ready=true').waitFor()
    assert.ok(await el('shoot').evaluate(e=>document.activeElement===e))
    const start=await state()
    assert.equal(start.pilot,id)
    assert.equal(start.step,0)
    const shot=()=>touch?el('shoot').tap():p.keyboard.press('Space')
    const cdp=await p.context().newCDPSession(p)
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    const at=async control=>{const b=await control.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}}
    if(touch){
      const pad=el('stick'),fire=el('shoot')
      const padBox=await pad.boundingBox(),fireBox=await fire.boundingBox()
      assert.ok(padBox.x>=24 && width-(fireBox.x+fireBox.width)>=24,'touch controls stay away from Windows edge gestures')
      assert.ok(height-(padBox.y+padBox.height)>=15,'touch controls stay above the taskbar edge')
      const root=el('star-rescue')
      assert.equal(await root.evaluate(e=>getComputedStyle(e).touchAction),'none')
      const center=await at(pad)
      const stickIsCentered=value=>p.waitForFunction(expected=>(document.querySelector('[data-stick] span')?.style.left==='50%')===expected,value)
      await send('touchStart',[{x:center.x-20,y:center.y,id:8}])
      await stickIsCentered(false)
      await send('touchMove',[{x:1,y:center.y,id:8}])
      await stickIsCentered(true) // Reaching the viewport edge releases the stick.
      await send('touchEnd',[])
      await send('touchStart',[{x:center.x+20,y:center.y,id:9}])
      await stickIsCentered(false)
      await send('touchCancel',[])
      await stickIsCentered(true) // OS cancellation cannot leave steering held.
    }
    const lock=async (target,both=false)=>{
      const index=Number(await target.getAttribute('data-star')??await target.evaluate(e=>Array.from(e.parentElement.querySelectorAll('[data-option]')).indexOf(e)))
      const t=await at(target)
      if(await sky.getAttribute('data-lock')!==String(index)){
        const box=await sky.boundingBox()
        const left=t.x<box.x+Number(await sky.getAttribute('data-x'))*box.width
        const key=left?'ArrowLeft':'ArrowRight'
        const center=await at(el('stick'))
        const hand={x:center.x+(left?-24:24),y:center.y,id:1}
        if(touch)await send('touchStart',[hand])
        else await p.keyboard.down(key)
        try{
          await p.waitForFunction(i=>Number(document.querySelector('.sr-sky')?.getAttribute('data-lock'))===i,index,{timeout:5000})
          if(touch&&both){
            await send('touchMove',[{...center,id:1}])
            await send('touchStart',[{...center,id:1},{...await at(el('shoot')),id:2}])
          }
        }finally{
          if(touch)await send('touchEnd',[])
          else await p.keyboard.up(key)
        }
      }
      const diff=await sky.evaluate(e=>{
        const line=e.querySelector('line')
        const target=e.querySelector('[data-targeted]')?.getBoundingClientRect()
        const box=e.getBoundingClientRect()
        const x=box.left+box.width*(Number(line.getAttribute('x2'))/100)
        const y=box.top+box.height*(Number(line.getAttribute('y2'))/100)
        return target&&x>=target.left-.1&&x<=target.right+.1&&y>=target.top&&y<=target.bottom
      })
      assert.ok(diff,'guide and target overlap')
    }
    const equation=()=>el('problem').innerText()
    const initial=await equation()
    const solve=async()=>{
      const [a,b]=(await equation()).match(/\d+/g).map(Number)
      const line=await equation()
      return line.includes('＋')?a+b:line.includes('−')?a-b:line.includes('×')?a*b:a/b
    }
    if(width===390)await el('aurora="2d"').waitFor()
    else if(process.env.REQUIRE_GL==='1')await el('aurora="3d"').waitFor()
    await p.locator('.sr-radio img').evaluate(e=>e.decode())
    await snap('launch');assert.equal(await el('tick').count(),0);assert.equal((await state()).orbit,null)
    if(width===320)await p.waitForTimeout(30000)
    assert.deepEqual(await state(),start);assert.equal(await equation(),initial)
    const correct=await solve()
    const wrong=p.locator('[data-option]:not([data-option="'+correct+'"])').first()
    await wrong.click()
    assert.deepEqual(await state(),start)
    await lock(wrong,touch)
    if(!touch)await shot()
    await p.locator('.sr-count').waitFor()
    assert.deepEqual(await state(),{...start,stats:{...start.stats,misses:1}});assert.equal(await equation(),initial)
    await snap('hint')
    if(touch)await press(el('pause'));else await p.keyboard.press('Escape')
    await stage('pause')
    assert.ok(await el('resume').evaluate(e=>document.activeElement===e))
    const paused=await state()
    await press(el('exit'));await press(tile);await press(el('resume'))
    await stage('play');await el('ready=true').waitFor();assert.deepEqual(await state(),paused);assert.equal(await equation(),initial)
    if(width===390){assert.equal(await el('aurora="2d"').count(),1)}
    for(let i=0;i<24;i++){
      if(i){
        if(i%6===0)await choose(i/6)
        await stage('flight')
        if(i===18)await snap('bossFlight')
        await flyToLesson(i)
      }
      await stage('play');await el('ready=true').waitFor()
      assert.equal(await el('round').getAttribute('data-round'),i%6>=3?'boss':'lane')
      assert.equal(await el('tick').count(),0)
      const target=el('option="'+await solve()+'"')
      await lock(target)
      if(i===21){await press(el('hint'));await snap('boss');await lock(target);await el('shoot').focus()}
      await shot()
      await stage('shot')
      assert.equal((await state()).step,i+1)
      if(i%6===5){
        await stage('result')
        assert.equal((await state()).phase,'result')
        assert.equal(await el('solved').getAttribute('data-solved'),'6')
        assert.equal(await el('first-try').getAttribute('data-first-try'),i===5?'5':'6')
        if(i===5)await snap('result')
        await press(el('next'))
      }
      if(i%6===5&&i!==23){
        await stage('gear')
        assert.equal(await el('gear').count(),3)
        const before=await state()
        const cards=await el('gear').evaluateAll(items=>Promise.all(items.map(async x=>{
          const img=x.querySelector('img');await img.decode()
          if(!img.src.includes('/gear/'+x.dataset.gear+'.webp'))throw Error('wrong upgrade art')
          return x.dataset.gear
        })))
        assert.equal(new Set(cards).size,3)
        assert.ok(cards.every(k=>!before.kit.includes(k)))
        await press(el('gear').nth(Math.floor(i/6)))
        assert.equal(await el('gear').nth(Math.floor(i/6)).getAttribute('aria-pressed'),'true')
        if(i===5){
          await snap('gear')
          await press(el('gear-cancel'))
          assert.deepEqual(await state(),before)
          assert.ok(await el('gear-apply').isDisabled())
          await press(el('gear').nth(Math.floor(i/6)))
          await press(el('pause'));await stage('pause')
          await press(el('resume'));await stage('gear')
          assert.ok(await el('gear-apply').isDisabled())
          assert.deepEqual((await state()).kit,before.kit)
          await press(el('gear').nth(Math.floor(i/6)))
        }
        if(i===5&&touch){
          const pt=await at(el('gear-apply'))
          await p.touchscreen.tap(pt.x,pt.y)
          await p.touchscreen.tap(pt.x,pt.y)
        }else await press(el('gear-apply'))
        await stage('brief')
        assert.equal((await state()).phase,'brief')
        assert.deepEqual((await state()).kit,[...before.kit,cards[Math.floor(i/6)]])
      }
    }
    assert.equal(completedFlights,24)
    console.log('PASS 24 live flights into math, no fast-forward',width)
    await stage('clear')
    await el('ending').evaluate(i=>i.decode())
    await snap('clear')
    const firstPrint=await el('ending').getAttribute('data-ending')
    assert.notEqual(firstPrint,'dawn')
    await press(el('next-print'))
    await el('ending').evaluate(i=>i.decode())
    assert.notEqual(await el('ending').getAttribute('data-ending'),firstPrint)
    const won=(await state()).book.pages
    assert.ok(won.includes('dawn')&&won.includes('trail'))
    assert.ok(won.includes('ice')&&won.includes('storm'))
    await press(el('gallery'));await stage('album')
    await p.locator('[data-page] img').evaluateAll(list=>Promise.all(list.map(i=>i.decode())))
    assert.equal(await p.locator('[data-page] img').count(),won.length)
    await snap('album')
    await press(el('page=dawn'));await stage('print')
    await el('picture=dawn').evaluate(i=>i.decode())
    await snap('print')
    await press(el('book-back'));await stage('album')
    await press(el('book-back'));await stage('clear')
    for(const e of ['dawn','trail','ice','storm'])assert.ok(assets.some(x=>x.includes('/ending-'+e+'.webp')))
    for(const e of ['escort','stars'])if(!won.includes(e))assert.ok(!assets.some(x=>x.includes('/ending-'+e+'.webp')))

    assert.equal((await state()).kit.length,3)
    await press(el('again'))
    await stage('brief')
    await press(el('op=mix'));await press(el('mix=div'));await snap('mix');await press(el('go'));await stage('flight')
    assert.deepEqual((await state()).mix,['add','sub','div'])
    assert.notEqual((await state()).seed,start.seed)
    assert.deepEqual((await state()).book.pages,won)
    await press(el('pause'));await press(el('exit'));await tile.waitFor()
    assert.deepEqual(await watched(),before)
    console.log('PASS full mission',width,touch)
  }catch(e){
    await p.screenshot({path:output+'/'+width+'-error.png'}).catch(()=>{})
    console.log('failure',errors.slice(0,3), (await p.locator('body').innerText()).slice(0,300))
    throw e
  }finally{await c.close()}
}
try{
  await run(980,740,false,false)
  if(process.env.STORE==='1')await run(390,844,true,true)
  else {
    // The CI matrix splits four full real-time voyages. The default runs them all.
    const widths=[[320,568,true],[568,320,false],[1200,800,false],[390,844,true]]
    const requested=process.env.STAR_VIEWPORT_WIDTH
    const profiles=requested===undefined?widths:widths.filter(([w])=>String(w)===requested)
    assert.ok(profiles.length,'Unknown STAR_VIEWPORT_WIDTH: '+requested)
    for(const [w,h,touch] of profiles)await run(w,h,true,touch)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
