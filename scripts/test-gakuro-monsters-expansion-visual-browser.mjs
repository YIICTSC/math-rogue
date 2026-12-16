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
 ['brickjaw-1','レンガウロコ・第1形態',false,840,560],
 ['brickjaw-3','レンガウロコ・第3形態',false,840,560],
 ['lavaprawn-3','火山の甲殻種・第3形態',false,844,390],
 ['orbitwing-2','星空の飛翔種・第2形態',false,390,844],
 ['frostmoth-3','雪原の蛾・第3形態',false,844,390],
 ['thunderspine-3','雷のたてがみ・第3形態',false,390,844],
 ['brickjaw-3','レンガウロコ・第3形態',true,390,844],
 ['frostmoth-3','雪原の蛾・第3形態',true,844,390],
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
   await stage.waitFor({state:'visible',timeout:45_000})
   const box=await stage.boundingBox()
   assert(box && box.width>100 && box.height>80,species+' visible render area')
   assert.deepEqual(glbRequests,[])
   assert.deepEqual(errors,[])
   await page.screenshot({path:output+'/'+species+'-'+(lite?'2d':'3d')+'.png'})
   console.log(species,lite?'2D':'3D',width,height,'pass')
  } finally { await page.close() }
 }
} finally {await browser.close();await server.close()}
