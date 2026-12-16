import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const base=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(base.hostname))
const url=new URL(base);url.searchParams.set('play','star-rescue')
const bundle=await build({stdin:{contents:"export * from './flight';export * from './endingAlbum'",resolveDir:'src/mini-games/star-rescue'},bundle:true,platform:'node',format:'esm',write:false})
const g=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const start=g.expedition(4361,'add',9,'calm','magic-akari')
const kit=[]
for(let step=6;step<=18;step+=6)kit.push(g.offer({...start,step,kit})[0])
const path=['calm','ice','garden','ruins'].map(route=>({route,op:'add',mix:['add','sub'],limit:9}))
const fixture={...start,...path[3],step:24,phase:'result',stars:40,difficulty:'hard',kit,stats:{stars:26,down:0,misses:0,damage:0},book:{...start.book,path,finds:path.map(x=>x.route),pages:['escort']}}
assert(g.decode(JSON.stringify(fixture)))
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--no-sandbox','--mute-audio']})
const native=process.env.EXPECT_ALBUM_ART==='1'
try{
 for(const [width,height] of [[320,568],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,serviceWorkers:'block'})
  const page=await context.newPage()
  const faults=[],newImages=[]
  const timeout=35000
  page.setDefaultTimeout(timeout)
  page.on('pageerror',e=>faults.push(e.message))
  page.on('response',r=>{if(r.url().includes('/images/star-rescue/album/'))newImages.push([r.url().split('/').at(-1),r.status()])})
  await context.addInitScript(({save,key})=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    if(!localStorage.getItem(key))localStorage.setItem(key,save)
  },{key:g.KEY,save:JSON.stringify(fixture)})
  await page.goto(url.href)
  await page.locator('[data-star-rescue="title"] [data-resume]').click()
  await page.locator('[data-star-rescue="result"]').waitFor()
  assert.deepEqual(newImages,[])
  await page.locator('[data-star-rescue="result"] [data-next]').click()
  const first=page.locator('[data-ending="pilot:magic-akari"]')
  await first.waitFor()
  await first.evaluate(img=>img.decode())
  assert.equal(await first.getAttribute('data-postcard-fallback'),native?null:'true')
  if(native) assert.deepEqual(newImages,[['magic-akari.webp',200]])
  if(process.env.STAR_ALBUM_SHOTS){
    await mkdir(process.env.STAR_ALBUM_SHOTS,{recursive:true})
    await page.screenshot({path:process.env.STAR_ALBUM_SHOTS+'/finish-'+width+'.png'})
  }
  await page.locator('[data-next-print]').click()
  await page.locator('[data-ending="feat:starlight"]').waitFor()
  await page.locator('[data-star-rescue="clear"] [data-gallery]').click()
  const album=page.locator('[data-star-rescue="album"]')
  await album.locator('[data-postcard="pilot:magic-akari"]').waitFor()
  assert.equal(await album.locator('[data-postcard]').count(),17)
  assert.equal(await album.locator('[data-postcard="pilot:magic-akari"]').isEnabled(),true)
  assert.equal(await album.locator('[data-postcard="pilot:magic-rei"]').isEnabled(),false)
  await album.locator('[data-album-tab="feats"]').click()
  assert.equal(await album.locator('[data-postcard]').count(),6)
  await album.locator('[data-album-tab="legacy"]').click()
  assert.equal(await album.locator('[data-page]').count(),6)
  assert.equal(await album.locator('[data-page="escort"]').isEnabled(),true)
  if(process.env.STAR_ALBUM_SHOTS){
    await album.locator('[data-album-tab="pilots"]').click()
    await page.screenshot({path:process.env.STAR_ALBUM_SHOTS+'/album-'+width+'.png'})
  }
  await album.locator('[data-book-back]').click()
  await page.locator('[data-switch-pilot]').click()
  await page.locator('[data-pilot="magic-rei"]').click()
  await page.locator('[data-deploy]').click()
  await page.locator('[data-star-rescue="brief"]').waitFor()
  const after=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),g.KEY)
  assert.equal(after.pilot,'magic-rei')
  assert.deepEqual(after.book.album,['pilot:magic-akari','feat:starlight','feat:cartographer','feat:ace'])
  assert(!after.book.albumFresh)
  assert.deepEqual(faults,[])
  if(!native)assert.deepEqual(newImages,[])
  await page.reload()
  await page.locator('[data-star-rescue="title"] [data-gallery]').click()
  await page.locator('[data-album-tab="feats"]').click()
  assert.equal(await page.locator('[data-postcard="feat:starlight"]').isEnabled(),true)
  console.log('PASS album UI',width,native?'generated':'fallback','finale, collection tabs, replay with different pilot, reload, lazy assets')
  await context.close()
 }
}finally{await browser.close()}
