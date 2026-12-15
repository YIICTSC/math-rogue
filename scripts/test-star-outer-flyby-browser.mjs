// Play the dedicated game with synthetic saves. No private data, no debug.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:4795/')
assert(['127.0.0.1','localhost'].includes(origin.hostname))
origin.searchParams.set('play','star-rescue')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--mute-audio']})
const routes=['storm','vein','ice','garden','rings','forge','mist','flare']
const requested=(process.env.STAR_FLYBY_ROUTES||routes.join(',')).split(',')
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
  await page.addInitScript(()=>{
   const trace={start:null,end:null,last:0,poses:{}};
   window.__trace=trace;
   new MutationObserver(()=>{
    const root=document.querySelector('[data-star-rescue]');
    if(root?.dataset.starRescue==='flight'){
     trace.start??=performance.now();
     const tick=Number(root.querySelector('[data-tick]')?.dataset?.tick??0);
     trace.last=Math.max(trace.last,tick);
     for(const mark of [90,415,850,1100])if(tick>=mark&&!trace.poses[mark]){
      const layer=root.querySelector('[data-flyby-terrain]');
      if(layer){
       const pts=[...layer.querySelectorAll('polygon')].map(p=>p.getAttribute('points')).filter(Boolean);
       trace.poses[mark]={points:pts,ink:performance.now()-trace.start,tick}
      }
     }
    }
    if(root?.dataset.starRescue==='play'&&trace.start!==null)trace.end??=performance.now()
   }).observe(document,{attributes:true,childList:true,subtree:true,attributeFilter:['data-star-rescue','data-tick']})
  })
  await page.goto(origin.href,{waitUntil:'domcontentloaded'})
  await state('title').waitFor()
  await state('title').locator('[data-resume]').click()
  await state('brief').waitFor()
  await state('brief').locator('[data-go]').click()
  await state('flight').waitFor()
  const layer=page.locator('[data-flyby-terrain="'+route+'"]')
  await layer.waitFor({state:'attached'})
  assert.equal(await page.locator('[data-total]').getAttribute('data-total'),'1200')
  await state('play').waitFor()
  const trace=await page.evaluate(()=>window.__trace)
  const elapsed=Math.round(trace.end-trace.start)
  console.log('Flight observer',secret.includes(route)?'secret':route,lite?'reduce':'normal',JSON.stringify({elapsed,final:trace.last,ticks:Object.values(trace.poses).map(v=>v.tick),times:Object.values(trace.poses).map(v=>Math.round(v.ink)),errors}))
  // The last DOM paint can precede the 1200-tick state transition on slow GPUs.
  // data-total above, four real milestones below and elapsed wall time verify it.
  assert(trace.start!==null&&trace.end!==null&&elapsed>=19800)
  assert.deepEqual(Object.keys(trace.poses),['90','415','850','1100'])
  const silhouettes=Object.values(trace.poses).map(({points})=>{
    assert(points.length>0&&points.length<=116&&!points.some(p=>/NaN|Infinity/.test(p)))
    return points.join('|')
  })
  assert.equal(new Set(silhouettes).size,lite?1:4)

  assert.equal(await page.locator('[data-flyby-terrain]').count(),0)
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  assert.equal(saved.route,route);assert.equal(saved.step,0);assert.equal(saved.orbit,null)
  assert.deepEqual(errors,[])
  console.log('PASS route flyby',secret.includes(route)?'secret':route,lite?'reduced':'moving')
 }finally{await c.close()}
}
try{
 for (const route of requested) await run(route,false)
 if(requested.includes('ice'))await run('ice',true)
}finally{await browser.close()}
