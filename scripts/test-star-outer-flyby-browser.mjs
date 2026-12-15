// Play the dedicated game with synthetic saves. No private data, no debug.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(origin.hostname))
origin.searchParams.set('play','star-rescue')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--mute-audio']})
const routes=['storm','vein','ice','garden','rings','forge','mist','flare']
const requested=(process.env.STAR_FLYBY_ROUTES||routes.join(',')).split(',')
const shots=process.env.STAR_FLYBY_SHOTS
if(shots)await mkdir(shots,{recursive:true})
for(const route of requested)assert(routes.includes(route))
const secret=['mist','flare']
const key='learning_rogue.star-rescue.v1'
async function run(route,lite){
 const c=await browser.newContext({viewport:lite?{width:390,height:844}:{width:844,height:390},hasTouch:lite,reducedMotion:lite?'reduce':'no-preference',serviceWorkers:'block'})
 const errors=[]
 try{
  await c.addInitScript(({route,key,lite,secret})=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    localStorage.setItem(key,JSON.stringify({
      book:{pages:[],fresh:[],path:[],guide:[],picks:[],secrets:secret.includes(route)?[route]:[]},
      pilot:'high-school-warrior',assist:false,x:.5,y:.76,seed:4361,op:'add',limit:9,mix:['add','sub'],
      pace:'calm',step:0,kit:[],phase:'brief',stars:0,down:0,route,orbit:null,pool:5,difficulty:'safe',voyage:6
    }))
    if(lite){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)}}
  },{route,key,lite,secret})
  await c.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort())
  const page=await c.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(65000)
  const state=name=>page.locator('[data-star-rescue="'+name+'"]')
  await page.goto(origin.href,{waitUntil:'domcontentloaded'})
  await state('title').waitFor()
  await state('title').locator('[data-resume]').click()
  await state('brief').waitFor()
  await state('brief').locator('[data-go]').click()
  await state('flight').waitFor()
  const layer=page.locator('[data-flyby-terrain="'+route+'"]')
  await layer.waitFor({state:'attached'})
  assert.equal(await page.locator('[data-total]').getAttribute('data-total'),'1200')
  const hashes=[]
  const capture=async tick=>{
    await page.waitForFunction(t=>Number(document.querySelector('[data-tick]')?.dataset.tick)>=t,tick)
    const f=await layer.evaluate(e=>{
      const vertices=[...e.querySelectorAll('polygon')].map(p=>p.getAttribute('points'))
      return {vertices,hasNaN:vertices.some(p=>/NaN|Infinity/.test(p))}
    })
    assert(f.vertices.length>0&&f.vertices.length<=116&&!f.hasNaN)
    hashes.push(f.vertices.join('|'))
    if(shots&&!secret.includes(route))await page.screenshot({path:shots+'/'+route+'-'+(lite?'lite-':'')+tick+'.png'})
  }
  await capture(90);await capture(415);await capture(850)
  assert.equal(new Set(hashes).size,lite?1:3,'motion should freeze only for reduced motion')
  await state('play').waitFor()
  assert.equal(await page.locator('[data-flyby-terrain]').count(),0)
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  assert.equal(saved.route,route);assert.equal(saved.step,0);assert.equal(saved.orbit,null)
  assert.deepEqual(errors,[])
  console.log('PASS route flyby',secret.includes(route)?'secret':route,lite?'reduced':'moving')
 }finally{await c.close()}
}
try{
 await Promise.all(requested.map(r=>run(r,false)))
 if(requested.includes('ice'))await run('ice',true)
}finally{await browser.close()}
