import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const output='/tmp/expansion-monster-screenshots'
await mkdir(output,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5463,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const cases=[
 ['brickjaw-1','レンチコ',false,840,560],
 ['brickjaw-3','カマドレン',false,840,560],
 ['lavaprawn-3','グツセキエビ',false,844,390],
 ['orbitwing-2','カンテンバネ',false,390,844],
 ['frostmoth-3','ツキシュウマユ',false,844,390],
 ['thunderspine-3','ミョウライリュ',false,390,844],
 ['brickjaw-3','カマドレン',true,390,844],
 ['frostmoth-3','ツキシュウマユ',true,844,390],
]
try{
 for(const [species,name,lite,width,height] of cases){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  const glbRequests=[]
  page.on('request',r=>{if(/\.glb(?:[?#]|$)/i.test(r.url()))glbRequests.push(r.url())})
  try {
   await page.goto('http://127.0.0.1:5463/scripts/fixtures/monsters-expansion-visual-preview.html?id=ex-'+species+'&name='+encodeURIComponent(name)+(lite?'&lite':''),{waitUntil:'domcontentloaded',timeout:60_000})
   const stage=page.locator(lite?'[data-stage="2d"] [data-expansion-badge]':'[data-stage="3d"] canvas')
   try { await stage.waitFor({state:'visible',timeout:18_000}) } catch (error) {
    console.error(errors,await page.title(),await page.locator('body').innerText(),await page.locator('[data-stage]').count())
    await page.screenshot({path:output+'/'+species+'-failed.png'})
    throw error
   }
   const box=await stage.boundingBox()
   assert(box && box.width>100 && box.height>80,species+' visible render area')
   assert.deepEqual(glbRequests,[])
   assert.deepEqual(errors,[])
   await page.screenshot({path:output+'/'+species+'-'+(lite?'2d':'3d')+'.png'})
   console.log(species,lite?'2D':'3D',width,height,'pass')
  } finally { await page.close() }
 }
} finally {await browser.close();await server.close()}
