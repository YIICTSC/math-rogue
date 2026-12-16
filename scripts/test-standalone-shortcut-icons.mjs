import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = new URL(process.env.APP_URL || 'http://127.0.0.1:4197/')
assert(['127.0.0.1','localhost','yiictsc.github.io'].includes(base.hostname))
const restrictedBuild = process.env.STORE === '1'
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--mute-audio']})
async function check(query, expected, {wrapper=false, managed=false}={}){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 try{
  await ctx.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base.origin&&r.request().method()==='GET'?r.continue():r.abort())
  await ctx.addInitScript(({wrapper,managed})=>{
   if(window!==top||!/^https?:$/.test(location.protocol))return
   if(wrapper) window.learningRogue={isElectron:true,getWindowState:async()=>({isFullScreen:false})}
   if(managed)localStorage.setItem('learning_rogue_management_profile_v1','{"organizationId":"test"}')
  },{wrapper,managed})
  const p=await ctx.newPage()
  await p.goto(new URL(query,base).href,{waitUntil:'domcontentloaded'})
  await p.locator('#startup-status').waitFor({state:'detached',timeout:90000})
  const pageIcon = id=>p.locator('#'+id).evaluate(el=>el.href)
  const manifest=await pageIcon('shortcut-manifest')
  if(!expected){
   assert.equal(manifest,new URL('manifest.webmanifest',base).href)
   for(const id of ['shortcut-favicon','shortcut-touch-icon']){
    assert.match(await pageIcon(id),/\/apple-touch-icon(?:-[\w-]+)?\.png$/)
   }
   assert.equal(await p.locator('#shortcut-apple-title').getAttribute('content'),'学習ローグ')
   return
  }
  assert.equal(manifest,new URL('manifest-'+expected+'.webmanifest',base).href)
  assert.equal(await pageIcon('shortcut-favicon'),new URL('shortcut-icons/'+expected+'-192.png',base).href)
  assert.equal(await pageIcon('shortcut-touch-icon'),new URL('shortcut-icons/'+expected+'-180.png',base).href)
  const name=await p.locator('#shortcut-apple-title').getAttribute('content')
  assert(expected==='arduboy'?name==='GAKURO POCKET':/レスキュー|Star Rescue/.test(name))
  const res=await ctx.request.get(manifest)
  assert(res.ok())
  const m=await res.json()
  const launch=new URL(expected==='arduboy'?'gakuro-pocket.html':'?play='+expected,base).href
  assert.equal(new URL(m.id,manifest).href,new URL('?play='+expected,base).href)
  assert.equal(new URL(m.start_url,manifest).href,launch)
  assert.equal(new URL(m.scope,manifest).href,base.href)
  assert.equal(m.display,'standalone')
  for(const n of [180,192,512]){
   const item=m.icons.find(x=>x.sizes===n+'x'+n)
   if(n!==180)assert(item?.purpose.split(' ').includes('maskable'))
   const raw=await ctx.request.get(new URL('shortcut-icons/'+expected+'-'+n+'.png',base).href)
   assert(raw.ok())
   assert.match(raw.headers()['content-type'],/image\/png/)
   const b=await raw.body()
   assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
   assert.equal(b.readUInt32BE(16),n); assert.equal(b.readUInt32BE(20),n)
  }
 }finally{await ctx.close()}
}
try {
 await check('',null)
 if(restrictedBuild){
  for(const key of ['star-rescue','arduboy'])await check('?play='+key,null)
 }else{
  await check('?play=star-rescue','star-rescue')
  await check('?play=arduboy','arduboy')
  await check('gakuro-pocket.html','arduboy')
  await check('?adminDebug=1&miniGame=star-rescue#test','star-rescue')
  await check('?play=arduboy&play=arduboy',null)
  await check('?play=arduboy&adminDebug=1',null)
  await check('?play=arduboy',null,{wrapper:true})
  await check('?play=arduboy','arduboy',{managed:true})
 }
 console.log('PASS regular and dedicated shortcut icons, exact isolated launch URLs, independently identified manifests and real PNG dimensions')
}finally{await browser.close()}
