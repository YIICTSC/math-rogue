/** Actual battle controls, real Web Audio graph and native media playback.
 * The disposable profile is never a user's save; the fault modes only reject
 * the transient technique media in this test, not the recorded fallback. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mkdtemp,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs'

const variant=process.env.MONSTER_MOVE_VARIANT||'web'
const baseline=variant.startsWith('baseline'),backup=variant.includes('backup'),ios=variant.includes('ios'),packed=variant.includes('android')
const output=resolve(process.env.MONSTER_MOVE_QA_OUTPUT||await mkdtemp(join(tmpdir(),'monster-move-audio-')))
await mkdir(output,{recursive:true})
const fixture='/__monster-move-audio'
const saveKey='learning_rogue.gakuro-monsters.v1'
const plugin={name:'monster-move-proof',configureServer(vite){vite.middlewares.use(fixture,async(_req,res)=>{
 res.setHeader('Content-Type','text/html');res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-monsters-ace.tsx"></script>'))
})}}
const packMap=new Map(),fallbackNames=new Set()
let server,browser,origin,packState,bio
const screen=(p,page)=>p.locator('[data-gakuro-monsters="'+page+'"]')
const button=(p,name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
const click=(p,name,scope=p)=>button(p,name,scope).click()
const api=(p,method,args=[])=>p.evaluate(async({method,args})=>{const {audioService}=await import('/src/services/audioService.ts');return await audioService[method](...args)},{method,args})
const hand=p=>screen(p,'battle').locator('.gm-hand button:enabled')
const attack=p=>hand(p).filter({has:p.locator('strong[data-factor]')})
const weak=p=>hand(p).filter({has:p.locator('strong[data-factor="1.25"]')})

async function context(){
 const c=await browser.newContext({viewport:ios?{width:844,height:390}:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'})
 const responses=new Set(),errors=[]
 await c.route(/^https?:\/\//,async route=>{
  const url=new URL(route.request().url())
  if(url.origin!==new URL(origin).origin)return route.abort()
  if(packed&&url.pathname.includes('/bgm-new/monsters/ace/')&&url.pathname.endsWith('.ogg'))return route.abort('failed')
  if(packed&&url.pathname.startsWith('/_qa-android/audio-common/')){
   const file=packMap.get(url.pathname.split('/').at(-1))
   if(!file)return route.fulfill({status:404})
   return route.fulfill({path:resolve('public',file),contentType:'audio/mpeg'})
  }
  return route.continue()
 })
 await c.addInitScript(({backup,ios,packed,packState,fallbackNames})=>{
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
  localStorage.setItem('pixel_spire_problem_set_view_v1','standard')
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
  localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
  localStorage.setItem('learning_rogue.gakuro-monsters.field-display','2d')
  if(packState)localStorage.setItem('learning_rogue_android_asset_packs_v1',JSON.stringify(packState))
  const q=window.__moveAudio={events:[],bgm:[],cries:[],blocked:0}
  const edges=new WeakMap(),connect=AudioNode.prototype.connect,sourceStart=AudioBufferSourceNode.prototype.start
  AudioNode.prototype.connect=function(dest,...args){const targets=edges.get(this)||[];targets.push(dest);edges.set(this,targets);return connect.call(this,dest,...args)}
  const pathGain=(node,ctx,seen=new Set(),gain=1)=>{
   if(node===ctx.destination)return gain
   if(seen.has(node))return undefined
   const next=new Set(seen);next.add(node)
   const value=node instanceof GainNode?node.gain.value:1
   for(const edge of edges.get(node)||[]){const g=pathGain(edge,ctx,next,gain*value);if(g!==undefined)return g}
  }
  const stats=arr=>{let peak=0,energy=0;for(const x of arr){peak=Math.max(peak,Math.abs(x));energy+=x*x}return {peak,rms:Math.sqrt(energy/arr.length)}}
  AudioBufferSourceNode.prototype.start=function(...args){
   const b=this.buffer,technique=b?.sampleRate===24000&&b.length>100&&b.duration<.8
   // Simulate the browser refusing a buffer start in the Android-fallback
   // profile only, without replacing the actual file decode/playback.
   if(technique&&backup)throw new DOMException('QA rejected transient PCM start','NotSupportedError')
   const result=sourceStart.apply(this,args)
   if(technique){
    const ctx=this.context,pcm=stats(b.getChannelData(0)),gain=pathGain(this,ctx)
    const event={type:'buffer',...pcm,gain,outputRms:pcm.rms*(gain??0),analyzedPeak:0,ended:false,at:performance.now(),started:ctx.currentTime}
    q.events.push(event)
    const analyzer=ctx.createAnalyser();analyzer.fftSize=256
    const quiet=ctx.createGain();quiet.gain.value=0
    connect.call(this,analyzer);connect.call(analyzer,quiet);connect.call(quiet,ctx.destination)
    const samples=new Float32Array(analyzer.fftSize)
    const poll=setInterval(()=>{analyzer.getFloatTimeDomainData(samples);event.analyzedPeak=Math.max(event.analyzedPeak,stats(samples).peak);event.elapsed=ctx.currentTime-event.started},8)
    this.addEventListener('ended',()=>{event.ended=true;clearInterval(poll);try{analyzer.disconnect();quiet.disconnect()}catch{}},{once:true})
   }
   return result
  }
  const blobs=new Map(),create=URL.createObjectURL.bind(URL)
  URL.createObjectURL=function(blob){const url=create(blob);if(blob.type==='audio/wav')blobs.set(url,blob);return url}
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   const url=this.currentSrc||this.src,blob=url.startsWith('blob:')
   const isFallback=/\/sfx\/(gakuro-monsters\/hit|attack-effects\/(critical|drain|poison)|status-effects\/(heal|block))/.test(url)||fallbackNames.includes(new URL(url||location.href).pathname)
   if(blob&&backup){q.blocked++;return Promise.reject(new DOMException('QA denied transient Blob media','NotSupportedError'))}
   if(this.loop){q.bgm.push({media:this,url});return play.apply(this,args)}
   if(url.includes('/sfx/gakuro-monsters/cry/'))q.cries.push({media:this,url})
   if(!blob&&!isFallback)return play.apply(this,args)
   const event={type:blob?'wav':'mp3',src:url,volume:this.volume,progress:0,audible:false,peak:0,outputRms:0,at:performance.now()}
   q.events.push(event)
   if(blob&&blobs.has(url))void blobs.get(url).arrayBuffer().then(ab=>{
    const v=new DataView(ab),arr=new Float32Array((ab.byteLength-44)/2)
    for(let i=0;i<arr.length;i++)arr[i]=v.getInt16(44+i*2,true)/32768
    const r=stats(arr);event.peak=r.peak;event.outputRms=r.rms
   })
   const note=()=>{if(!this.muted&&this.volume>0&&this.readyState>=2&&this.currentTime>0){event.progress=Math.max(event.progress,this.currentTime);event.audible=true;event.volume=this.volume;event.duration=this.duration}}
   const timer=setInterval(note,8)
   this.addEventListener('ended',()=>{note();clearInterval(timer);event.ended=true},{once:true})
   const actual=play.apply(this,args);actual.catch(()=>clearInterval(timer))
   setTimeout(()=>{note();clearInterval(timer)},1100)
   return actual
  }
 },{backup,ios,packed,packState,fallbackNames:[...fallbackNames]})
 const p=await c.newPage();p.setDefaultTimeout(45000)
 p.on('response',r=>{if(r.ok())responses.add(new URL(r.url()).pathname)})
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'))
 return {p,c,responses,errors}
}
async function chooseProblem(p){
 const title=screen(p,'title'),heading=p.getByRole('heading',{name:'モード選択',exact:true})
 await title.or(heading).waitFor({timeout:45000})
 if(await heading.isVisible()){
  await click(p,'計算',p.locator('.mode-category-list'));await click(p,/1(?:ケタ|けた)のたし算/);await click(p,'この条件で開始')
 }await title.waitFor()
}
async function open(p,full=false,already=false){
 if(!already)await p.goto(full?origin:origin+fixture.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
 if(full){
  const list=button(p,'ミニゲーム');await list.waitFor({timeout:85000})
  for(let tries=0;tries<4;tries++){
   await dismissWebPlayLimitNotice(p)
   for(const name of ['あとで','後で','あとで決める','ランキングに参加しない']){const b=button(p,name);if(await b.isVisible())await b.click().catch(()=>{})}
   if(await p.locator('[data-mini-game-id=GAKURO_MONSTERS]').isVisible())break
   await list.click().catch(()=>{})
   if(await p.locator('[data-mini-game-id=GAKURO_MONSTERS]').waitFor({timeout:2500}).then(()=>true,()=>false))break
  }
 }else await p.locator('[data-qa-host-audio]').click()
 await p.locator('[data-mini-game-id=GAKURO_MONSTERS]').click();await chooseProblem(p)
 await api(p,'setSfxVolume',[1]);await api(p,'setBgmVolume',[1])
}
async function stage(p,data){
 assert(bio.valid(data),'test save is valid')
 await p.goto(origin+fixture.slice(1),{waitUntil:'domcontentloaded'})
 await p.locator('[data-qa-host-audio]').waitFor()
 await p.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key:saveKey,data})
 await open(p,false,true);await click(p,'つづきから');await screen(p,'field').waitFor()
}
async function waitBgm(p,cue){
 const selection=await api(p,'getCurrentBgmPlayback')
 // Explicit check below waits for the actual native media element, not only
 // for the selection metadata. Android uses the installed pack URL.
 await p.waitForFunction(({cue,packed,path})=>window.__moveAudio.bgm.some(({media,url})=>media.loop&&!media.paused&&!media.muted&&media.currentTime>0&&
  (packed?new URL(url).pathname===path:url.includes('/'+cue+'.'))),{cue,packed,path:packed?'/'+['_qa-android','audio-common',[...packMap].find(([,f])=>f==='bgm-new/monsters/ace/'+cue+'.mp3')?.[0]].join('/'):undefined},{timeout:50000})
 assert.equal((await api(p,'getCurrentBgmPlayback')).options?.newModeAsset,'bgm-new/monsters/ace/'+cue+'.mp3')
}
const count=p=>p.evaluate(()=>window.__moveAudio.events.length)
const played=e=>e.type==='buffer'?e.analyzedPeak>.005&&e.elapsed>0&&e.gain>0:e.audible&&e.progress>.01
async function action(p,perform,label,{critical=false,level=1}={}){
 const n=await count(p),blocked=await p.evaluate(()=>window.__moveAudio.blocked)
 await perform()
 if(baseline&&backup){
  await p.waitForTimeout(1050)
  const out=await p.evaluate(({n,blocked})=>({events:window.__moveAudio.events.slice(n),denied:window.__moveAudio.blocked-blocked}),{n,blocked})
  assert(out.denied>0,'actual transient media was rejected: '+label)
  assert(!out.events.some(played),'baseline unexpectedly played a fallback')
  console.log('REPRODUCED missing audio:',label,'Blob rejected, no native file output')
  return
 }
 await p.waitForFunction(n=>window.__moveAudio.events.slice(n).some(e=>e.type==='buffer'?e.analyzedPeak>.005&&e.elapsed>0&&e.gain>0:e.audible&&e.progress>.01),n,{timeout:5000})
 const events=await p.evaluate(n=>window.__moveAudio.events.slice(n),n)
 const event=events.find(played);assert(event,label+' real output')
 if(backup){
  assert.equal(event.type,'mp3',label)
  assert(Math.abs(event.volume-.91*.4*level)<.025 && event.duration>0,label+' actual recorded playback level')
  if(critical&&!packed)assert(event.src.includes('/sfx/attack-effects/critical.mp3'),label)
  if(packed){assert(fallbackNames.has(new URL(event.src).pathname),label+' exact installed pack route')}
 }else if(event.type==='buffer'){
  assert(event.peak>0 && event.peak<=.851 && event.gain>0 && event.gain<=.5,label+' controlled graph')
  if(baseline)assert(event.outputRms<.025,label+' baseline SFX buried: '+event.outputRms)
  else {assert(event.outputRms>.022*level,label+' insufficient output after existing gain recovery: '+event.outputRms);assert(Math.abs(event.gain-.91*.4*level)<.025,label+' user SFX level through actual gain graph')}
 }else{
  assert.equal(event.type,'wav');assert(event.peak<=.851&&event.peak>0)
  assert(event.outputRms>.022*level,label+' baked gain output')
 }
 assert.equal(events.filter(played).length,1,label+' one actual move output')
 console.log('PASS',variant,label,JSON.stringify({type:event.type,outputRms:event.outputRms,peak:event.peak,graphGain:event.gain,currentTime:event.progress,volume:event.volume,src:event.src?.includes('blob:')?'blob':event.src?.split('/').at(-1)}))
}
async function silence(p,perform,label){
 const n=await count(p);await perform();await p.waitForTimeout(950)
 const events=await p.evaluate(n=>window.__moveAudio.events.slice(n),n)
 assert(!events.some(played),label+' must not output');console.log('PASS',variant,label)
}
function journey(region='school',extra={}){
 const s=bio.start('ember')
 for(const id of ['silk','leaf','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,
 wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain'],region,x:4,y:5,...extra})
 Object.assign(s.roster[0],{xp:30,battleWins:2,bond:2});bio.equip(s.roster[0],s.study,[3,3,4])
 return s
}
async function enterWild(p){for(let n=0;n<3&&await screen(p,'field').count();n++)await p.locator('[data-field-action=battle]').click();await screen(p,'battle').waitFor();await waitBgm(p,'03-battle')}
async function returnTitle(p){await click(p,'退く');await screen(p,'field').waitFor();await click(p,'手帳')
 if(!await button(p,'タイトルへ').isVisible())await p.getByText('設定・保存',{exact:true}).click()
 await click(p,'タイトルへ');await screen(p,'title').waitFor();await waitBgm(p,'01-title')
 const n=await count(p);await click(p,'学習ローグへ戻る');await p.waitForTimeout(850);assert.equal(await count(p),n)
 assert.equal((await api(p,'getCurrentBgmPlayback')).type,'menu')
}
async function run(){
 const {p,c,responses,errors}=await context()
 try{
  if(variant==='web'){
   // Full actual normal App route from title, question selector and adventure.
   await open(p,true);await click(p,'はじめから');await click(p,'この子と出発');await screen(p,'field').waitFor()
  }else await stage(p,bio.start('ember'))
  await enterWild(p)
  await action(p,()=>attack(p).first().click(),'wild normal card')
  if(baseline)return
  await api(p,'setSfxVolume',[.5]);await p.waitForTimeout(180)
  await action(p,()=>click(p,'ターン終了'),'actual enemy turn at 50% SFX',{level:.5})
  await api(p,'setSfxVolume',[1]);await p.waitForTimeout(180)
  if(await screen(p,'battle').isVisible()&&await attack(p).count())await action(p,()=>attack(p).first().click(),'consecutive card in next turn')
  if(await screen(p,'battle').isVisible()&&!await screen(p,'battle').locator('.gm-battle[inert]').count())await returnTitle(p)
  await stage(p,journey('school',{x:5,y:8}))
  await enterWild(p)
  assert(await weak(p).count(),'elemental weakness visible on real hand')
  await action(p,()=>weak(p).first().click(),'real fire versus grass weakness',{critical:true})
  if(!backup&&!ios&&!packed){
   // Test that the game respects both controls rather than using an
   // uncontrolled compensating sound to disguise muted effects.
   if(await screen(p,'battle').isVisible()&&!await screen(p,'battle').locator('.gm-battle[inert]').count()){
    await api(p,'setSfxVolume',[0]);await silence(p,()=>click(p,'ターン終了'),'SFX zero')
    await api(p,'setSfxVolume',[1])
    if(await screen(p,'battle').isVisible()&&!await screen(p,'battle').locator('.gm-battle[inert]').count()){
     await api(p,'toggleMute');await silence(p,()=>click(p,'ターン終了'),'global mute');await api(p,'toggleMute')
    }
   }
  }
  if(variant==='web'||variant==='steam'){
   // Actual alternative battle entries; every sound is verified after a
   // specific real attack control, not by invoking the audio API directly.
   await stage(p,journey('school',{x:12,y:2}));await click(p,'調べる');await screen(p,'school').waitFor();await click(p,'交流戦を始める');await screen(p,'battle').waitFor();await waitBgm(p,'19-boss')
   await action(p,()=>attack(p).first().click(),'captain attack')
   await api(p,'setBgmMode',['STUDY']);await action(p,()=>click(p,'ターン終了'),'enemy SFX while BGM study-muted');await api(p,'setBgmMode',['NEW'])
   await stage(p,journey());await click(p,'手帳');await screen(p,'journal').waitFor()
   if(!await button(p,'共同研究ノート').isVisible())await p.getByText('ほかの研究も見る',{exact:true}).click()
   await click(p,'共同研究ノート');await screen(p,'rivals').waitFor();await click(p,'対戦を始める');await screen(p,'battle').waitFor();await waitBgm(p,'04-rival')
   await action(p,()=>attack(p).first().click(),'rival actual attack')
   await stage(p,journey('school',{cup:7}));await click(p,'手帳');await click(p,'全国生物研究選手権');await screen(p,'cup').waitFor();await click(p,'試合を始める');await screen(p,'battle').waitFor();await waitBgm(p,'20-final-boss')
   await action(p,()=>attack(p).first().click(),'tournament actual attack')
  }
  if(backup)assert([...responses].some(path=>/\/sfx\/(?:gakuro-monsters\/hit|attack-effects|status-effects)\//.test(path)||fallbackNames.has(path)),'recorded MP3 successful HTTP response')
  assert.deepEqual(errors,[])
 }catch(error){console.log('MOVE SFX FAILURE',variant,error.message,await p.locator('body').innerText().catch(()=>''),await p.evaluate(()=>({events:window.__moveAudio?.events,bgm:window.__moveAudio?.bgm.map(({media,url})=>({url,paused:media.paused,muted:media.muted,time:media.currentTime}))})).catch(()=>[]),errors);await p.screenshot({path:join(output,'failure.png')}).catch(()=>{});throw error}
 finally{await c.close()}
}
try{
 server=await createServer({configFile:'./vite.config.ts',cacheDir:join(output,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null},plugins:[plugin]})
 await server.listen();origin=server.resolvedUrls.local[0];if(!origin.endsWith('/'))origin+='/'
 bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
 if(packed){
  const m=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8')),a=await server.ssrLoadModule('/src/utils/assetPaths.ts')
  for(const file of m.packs['audio-common'].files){
   const name=a.getAndroidAssetLocalFileName(file.path);packMap.set(name,file.path)
   if(/^sfx\/(gakuro-monsters\/hit\/|attack-effects\/(critical|drain|poison)\.mp3|status-effects\/(heal|block)\.mp3)/.test(file.path))fallbackNames.add('/_qa-android/audio-common/'+name)
  }
  packState={rootUrl:new URL('/_qa-android',origin).href,installedVersions:{'audio-common':m.packs['audio-common'].version}}
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 await run()
}finally{await browser?.close();await server?.close()}
