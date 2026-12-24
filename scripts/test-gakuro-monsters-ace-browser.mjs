/**
 * Real HTML audio proof using the production Monsters scope and normal game
 * entry. Every cue is decoded in an isolated hook fixture; the normal game
 * also exercises scene transitions and valid saved-state entrances.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mkdtemp,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs'

const variant=process.env.MONSTERS_ACE_VARIANT||'ogg'
const packed=variant==='android'
const forceMp3=variant==='fallback'||packed
const ios=variant==='ios'
const expectedExt=variant==='ogg'?'ogg':'mp3'
const output=process.env.MONSTERS_ACE_QA_OUTPUT?resolve(process.env.MONSTERS_ACE_QA_OUTPUT):await mkdtemp(join(tmpdir(),'monsters-ace-browser-'))
await mkdir(output,{recursive:true})
const prefix='/bgm-new/monsters/ace/'
const segment='bgm-new/monsters/ace/'
const fileNames=['01-title','02-field','03-battle','04-rival','05-school','06-forest','07-water',
 '08-mine','09-city','10-volcano','11-snow','12-stars','13-dragon','14-forest-night','15-lab',
 '16-school-cup','17-shop','18-study','19-boss','20-final-boss','21-capture','22-victory',
 '23-defeat','24-ending']
const fixture='/__monsters-ace-music'
const saveKey='learning_rogue.gakuro-monsters.v1'
let server,browser,origin,packState
const downloaded=new Map()
const dedicated=(cue)=>segment+cue+'.mp3'
const fixturePlugin={name:'monsters-ace-proof',configureServer(vite){
 vite.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html')
   res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-monsters-ace.tsx"></script>'))
 })
}}
const audioApi=async(p,method,args=[])=>p.evaluate(async({method,args,base})=>{
 const {audioService:a}=await import(new URL('src/services/audioService.ts',base).href)
 return await a[method](...args)
},{method,args,base:origin})
const options=async p=>audioApi(p,'getCurrentBgmPlayback')
const game=p=>p.locator('[data-gakuro-monsters]')
const screen=(p,page)=>p.locator('[data-gakuro-monsters="'+page+'"]')
const button=(p,name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
const click=(p,name,scope=p)=>button(p,name,scope).click()
function sourcePath(cue){
 if(packed)return '/_qa-android/audio-common/'+[...downloaded].find(([,f])=>f===segment+cue+'.mp3')?.[0]
 return (expectedExt==='ogg'?'/web-audio':'')+prefix+cue+'.'+expectedExt
}
async function episode(p,cue,legacy){
 const path=sourcePath(cue)
 assert(!path.endsWith('/undefined'),'known packed audio path for '+cue)
 await p.waitForFunction(({path})=>{
  const active=[...new Set(window.__monstersMedia.filter(({media,source})=>
   media.loop && media.currentSrc===source && !media.paused && !media.muted && media.readyState>=2
  ).map(({media})=>media))]
  return active.length===1 && new URL(active[0].currentSrc).pathname.endsWith(path)
   && active[0].duration>100 && active[0].currentTime>0
 },{path},{timeout:45000})
 const selection=await options(p)
 assert.equal(selection.options?.newModeAsset,dedicated(cue))
 if(legacy)assert.equal(selection.type,legacy)
}
async function noDedicated(p){
 await p.waitForFunction(async({base,prefix,packedPaths})=>{
  const {audioService:a}=await import(new URL('src/services/audioService.ts',base).href)
  return !a.getCurrentBgmPlayback()?.options?.newModeAsset &&
   !window.__monstersMedia.some(({media,source})=>media.loop&&media.currentSrc===source&&
     !media.paused&&!media.muted&&(source.includes(prefix)||packedPaths.includes(new URL(source).pathname)))
 },{base:origin,prefix,packedPaths:packed?fileNames.map(sourcePath):[]},{timeout:30000})
}
async function newContext(){
 const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'})
 const paths=[],responses=new Set(),errors=[]
 await context.route(/^https?:\/\//,async route=>{
  const url=new URL(route.request().url())
  if(url.origin!==new URL(origin).origin)return route.abort()
  const path=url.pathname
  if(forceMp3&&path.includes(prefix)&&path.endsWith('.ogg'))return route.abort('failed')
  if(packed&&path.startsWith('/_qa-android/audio-common/')){
    const file=downloaded.get(path.split('/').at(-1))
    if(!file)return route.fulfill({status:404})
    return route.fulfill({path:resolve('public',file),contentType:'audio/mpeg'})
  }
  return route.continue()
 })
 await context.addInitScript(({packState})=>{
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
  localStorage.setItem('pixel_spire_problem_set_view_v1','standard')
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
  localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
  localStorage.setItem('learning_rogue.gakuro-monsters.field-display','2d')
  if(packState)localStorage.setItem('learning_rogue_android_asset_packs_v1',JSON.stringify(packState))
  window.__monstersMedia=[]
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
    const source=this.currentSrc||this.src
    if(source)window.__monstersMedia.push({media:this,source})
    return play.apply(this,args)
  }
 },{packState})
 const p=await context.newPage()
 p.setDefaultTimeout(45000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>paths.push(new URL(r.url()).pathname))
 p.on('response',r=>{if(r.ok())responses.add(new URL(r.url()).pathname)})
 await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'))
 return {p,context,paths,responses,errors}
}
async function playEveryCue(){
 const {p,context,paths,responses,errors}=await newContext()
 try{
  await p.goto(origin+fixture.slice(1)+'?probe=1',{waitUntil:'domcontentloaded'})
  await p.locator('[data-qa-host-audio]').click()
  await p.locator('[data-qa-start-probe]').click()
  for(const cue of fileNames){
    await p.locator('[data-qa-cue="'+cue+'"]').click()
    await p.locator('[data-qa-monsters-probe="'+cue+'"]').waitFor()
    await episode(p,cue)
    assert(responses.has(sourcePath(cue)),'actual successful media response: '+cue)
  }
  if(forceMp3)for(const cue of fileNames){
    const oggIndex=paths.findIndex(path=>path.endsWith(prefix+cue+'.ogg'))
    const mp3Index=paths.indexOf(sourcePath(cue))
    assert(oggIndex>=0 && mp3Index>oggIndex,'OGG request failed before matching MP3 fallback: '+cue)
  }
  if(ios)assert(!paths.some(path=>path.includes(prefix)&&path.endsWith('.ogg')),'iOS distribution never requests the removed OGG tree')
  if(packed)assert(fileNames.every(cue=>responses.has(sourcePath(cue))),'Android downloaded pack delivers every exact MP3')
  // Exercise global preferences on an already-playing actual HTML media element.
  if(variant==='ogg'){
    await p.locator('[data-qa-cue="02-field"]').click()
    await episode(p,'02-field','school_psyche')
    await audioApi(p,'setBgmVolume',[0])
    await p.waitForFunction(()=>window.__monstersMedia.some(({media,source})=>source.includes('/02-field.ogg')&&!media.paused&&media.muted))
    await audioApi(p,'setBgmVolume',[.62]);await episode(p,'02-field')
    await audioApi(p,'toggleMute')
    await p.waitForFunction(()=>window.__monstersMedia.some(({media,source})=>source.includes('/02-field.ogg')&&!media.paused&&media.muted))
    await audioApi(p,'toggleMute');await episode(p,'02-field')
    for(const mode of ['OLD','STUDY','OSCILLATOR']){
      await audioApi(p,'setBgmMode',[mode]);await noDedicated(p)
      if(mode!=='STUDY'){
        // The old school -> map transition used one regional source. Changing
        // only the NEW cue must not restart it, even on genuine HTML audio.
        await p.waitForFunction(()=>window.__monstersMedia.some(({media,source})=>
          media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&
          source.includes('/bgm/school_psyche.')&&media.currentTime>0))
        await p.evaluate(()=>{
          const row=window.__monstersMedia.findLast(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&source.includes('/bgm/school_psyche.'))
          window.__monstersLegacy={...row,count:window.__monstersMedia.filter(r=>r.source===row.source).length,at:row.media.currentTime}
        })
      }
      await p.locator('[data-qa-cue="05-school"]').click();await noDedicated(p)
      await p.locator('[data-qa-cue="02-field"]').click();await noDedicated(p)
      if(mode==='STUDY'){
        assert(await p.evaluate(()=>!window.__monstersMedia.some(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted)))
      }else{
        assert(await p.evaluate(()=>{
         const {media,source,count,at}=window.__monstersLegacy
         return media.currentSrc===source&&!media.paused&&!media.muted&&(media.currentTime>=at||media.duration-at<2) &&
          window.__monstersMedia.filter(r=>r.source===source).length===count
        }),mode+' region source identity and position remain continuous')
      }
      await audioApi(p,'setBgmMode',['NEW']);await episode(p,'02-field','school_psyche')
    }
    await audioApi(p,'handleAppBackground')
    await p.waitForFunction(()=>!window.__monstersMedia.some(({media,source})=>source.includes('/monsters/ace/')&&!media.paused&&!media.muted&&media.loop))
    await audioApi(p,'handleAppForeground')
    await episode(p,'02-field')
  }
  await click(p,'Exit soundtrack probe')
  await p.locator('[data-qa-start-probe]').waitFor()
  await noDedicated(p)
  assert.equal((await options(p))?.type,'menu')
  assert.deepEqual(errors,[])
  console.log('PASS',variant,'all 24 actual media decodes, matching source, single active BGM, host restore')
 }catch(error){
  console.log('FAIL cue fixture',variant,(await p.locator('[data-qa-monsters-probe]').getAttribute('data-qa-monsters-probe',{timeout:1500}).catch(()=>null)),await options(p).catch(()=>null),paths.filter(x=>x.includes('monsters/ace/')||x.includes('/_qa-android/')).slice(-12),errors)
  await p.screenshot({path:join(output,variant+'-cue-failure.png')}).catch(()=>{})
  throw error
 }finally{await context.close()}
}
async function chooseProblem(p){
 const title=screen(p,'title')
 const heading=p.getByRole('heading',{name:'モード選択',exact:true})
 // The main application has the ordinary problem selector. The test-only
 // list/router adapter already supplies the chosen addition mode.
 await title.or(heading).waitFor({timeout:45000})
 if(await heading.isVisible()){
   await click(p,'計算',p.locator('.mode-category-list'))
   await click(p,/1(?:ケタ|けた)のたし算/)
   await click(p,'この条件で開始')
 }
 await title.waitFor()
}
async function openGame(p,full=false,alreadyLoaded=false){
 if(!alreadyLoaded)await p.goto(full?origin:origin+fixture.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
 if(full){
   const list=button(p,'ミニゲーム')
   await list.waitFor({timeout:85000})
   for(let tries=0;tries<4;tries++){
     await dismissWebPlayLimitNotice(p)
     for(const name of ['あとで','後で','あとで決める','ランキングに参加しない']){
      const b=button(p,name);if(await b.isVisible())await b.click().catch(()=>{})
     }
     if(await p.locator('[data-mini-game-id=GAKURO_MONSTERS]').isVisible())break
     await list.click().catch(()=>{})
     if(await p.locator('[data-mini-game-id=GAKURO_MONSTERS]').waitFor({timeout:2500}).then(()=>true,()=>false))break
   }
 }else await p.locator('[data-qa-host-audio]').click()
 const card=p.locator('[data-mini-game-id=GAKURO_MONSTERS]')
 await card.waitFor();assert.equal(await card.getAttribute('data-mini-game-locked'),null)
 await card.click();await chooseProblem(p);await episode(p,'01-title','menu')
}
async function stage(p,data){
 // Close the previous game before writing the next isolated QA save.
 await p.goto(origin+fixture.slice(1),{waitUntil:'domcontentloaded'})
 await p.locator('[data-qa-host-audio]').waitFor()
 await p.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key:saveKey,data})
 await openGame(p,false,true);await click(p,'つづきから');await screen(p,'field').waitFor()
}
async function leaveJournalForTitle(p){
 if(!await button(p,'タイトルへ').isVisible())await p.getByText('設定・保存',{exact:true}).click()
 await click(p,'タイトルへ');await screen(p,'title').waitFor()
}
const regions=['school','forest','water','mine','city','volcano','snow','stars','dragon']
const regionCues=['05-school','06-forest','07-water','08-mine','09-city','10-volcano','11-snow','12-stars','13-dragon']
async function validJourney(region,extra={}){
 const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
 const s=bio.start('ember')
 for(const id of ['silk','leaf','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,
  wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain'],
  region,x:region==='school'?4:2,y:5,...extra})
 if(extra.diel)bio.rest(s,extra.diel.time,extra.diel.sky)
 assert(bio.valid(s),'valid actual saved journey for '+region+' '+JSON.stringify(extra))
 return s
}
async function solveQuiz(p){
 const q=screen(p,'quiz')
 for(let i=0;i<3;i++){
   const question=q.locator('[data-gamepad-initial-scope="math-challenge-'+i+'"] .basic-challenge-question h3')
   await question.waitFor()
   const board=q.locator('[data-gamepad-initial-scope^="unit-board-"]')
   if(i===0)await board.waitFor({state:'visible',timeout:1000}).catch(()=>{})
   if(await board.isVisible())await board.locator('[data-gamepad-zone=unit-board-return]').click()
   const [a,b]=((await question.innerText()).match(/\d+/g)||[]).map(Number)
   assert.match(await question.innerText(),/\+/)
   await click(p,String(a+b),q)
 }
}
async function realUi(){
 const {p,context,errors}=await newContext()
 try {
  // Real main-app route and problem selector, no debug flag.
  await openGame(p,true)
  await click(p,'はじめから');await screen(p,'intro').waitFor()
  await episode(p,'01-title')
  await click(p,'この子と出発');await screen(p,'field').waitFor();await episode(p,'05-school')
  await click(p,'地図');await screen(p,'route').waitFor();await episode(p,'02-field')
  await click(p,'‹ 戻る');await screen(p,'field').waitFor();await episode(p,'05-school')
  await click(p,'手帳');await screen(p,'journal').waitFor();await episode(p,'05-school')
  await leaveJournalForTitle(p);await episode(p,'01-title')
  await click(p,'学習ローグへ戻る');await noDedicated(p)
  console.log('PASS actual main title -> minigame list -> question choice -> Monsters title, field, route, journal, exit')
  // Isolated normal selector/router saves: visit all nine places through Continue.
  await p.goto(origin+fixture.slice(1),{waitUntil:'domcontentloaded'})
  for(let i=0;i<regions.length;i++){
   await stage(p,await validJourney(regions[i]))
   await episode(p,regionCues[i])
   console.log('PASS actual field',regions[i],regionCues[i])
  }
  await stage(p,await validJourney('forest',{diel:{time:'night',sky:'clear',logs:[]}}));await episode(p,'14-forest-night')
  await click(p,'手帳');await screen(p,'journal').waitFor();await episode(p,'14-forest-night')
  console.log('PASS nine real field regions and forest night via verified legal saved journeys')
  // The room buttons use actual contextual entry rather than synthetic navigation.
  for(const [position,page,cue] of [[{x:2,y:2},'lab','15-lab'],[{x:6,y:2},'shop','17-shop']]){
    await stage(p,await validJourney('school',position))
    await click(p,'調べる');await screen(p,page).waitFor();await episode(p,cue)
    console.log('PASS real facility',page,cue)
  }
  // Real challenge routes and ending from eligible championship save.
  await stage(p,await validJourney('school',{x:12,y:2}))
  await click(p,'調べる');await screen(p,'school').waitFor();await episode(p,'16-school-cup')
  await click(p,'交流戦を始める');await screen(p,'battle').waitFor();await episode(p,'19-boss')
  await stage(p,await validJourney('school'))
  await click(p,'手帳');await screen(p,'journal').waitFor()
  if(!await button(p,'共同研究ノート').isVisible())await p.getByText('ほかの研究も見る',{exact:true}).click()
  await click(p,'共同研究ノート');await screen(p,'rivals').waitFor()
  await click(p,'対戦を始める');await screen(p,'battle').waitFor();await episode(p,'04-rival')
  await stage(p,await validJourney('school',{cup:7}))
  await click(p,'手帳');await click(p,'全国生物研究選手権');await screen(p,'cup').waitFor();await episode(p,'16-school-cup')
  await click(p,'試合を始める');await screen(p,'battle').waitFor();await episode(p,'20-final-boss')
  for(let turn=0;turn<100&&await screen(p,'battle').count();turn++){
    if(await screen(p,'battle').locator('.gm-battle[inert]').count())break
    await click(p,'ターン終了').catch(async e=>{if(await screen(p,'battle').isVisible()&&!await screen(p,'battle').locator('.gm-battle[inert]').count())throw e})
  }
  await screen(p,'result').waitFor();await episode(p,'23-defeat')
  await stage(p,await validJourney('school',{cup:8}))
  await click(p,'手帳');await click(p,'優勝の記録');await screen(p,'ending').waitFor();await episode(p,'24-ending')
  console.log('PASS lab/shop/rival/captain/championship/final defeat/awards on actual game routes')
  // An entirely new valid school save: actual observation and net catch.
  const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
  await stage(p,bio.start('ember'))
  // The first interaction can expose the hidden creature, the second opens
  // its observation. Keep the normal discovery gate rather than bypass it.
  for(let n=0;n<3&&await screen(p,'field').count();n++)await p.locator('[data-field-action=observe]').click()
  await screen(p,'observe').waitFor()
  await episode(p,'05-school')
  await click(p,'葉の下から見守る');await click(p,'網を構える');await screen(p,'net').waitFor()
  await click(p,'昆虫網');await click(p,'静かに一歩')
  assert.match(await button(p,'網を振る').innerText(),/100%/)
  await click(p,'網を振る');await click(p,'仲間を見る')
  await screen(p,'quiz').or(screen(p,'result')).waitFor()
  if(await screen(p,'quiz').isVisible()){await episode(p,'18-study');await solveQuiz(p)}
  await screen(p,'result').waitFor();await episode(p,'21-capture')
  // Ordinary real battle and its three actual questions.
  const training=bio.start('ember');Object.assign(training.roster[0],{xp:30,battleWins:2,bond:2})
  assert(bio.valid(training))
  await stage(p,training)
  for(let n=0;n<3&&await screen(p,'field').count();n++)await p.locator('[data-field-action=battle]').click()
  await screen(p,'battle').waitFor();await episode(p,'03-battle')
  for(let turn=0;turn<90&&!await screen(p,'quiz').count()&&!await screen(p,'result').count();turn++){
    if(await screen(p,'battle').locator('.gm-battle[inert]').count())break
    const atk=p.locator('.gm-hand button:enabled').filter({has:p.locator('strong[data-factor]')})
    try{if(await atk.count())await atk.first().click();else await click(p,'ターン終了')}
    catch(e){if(!await screen(p,'quiz').or(screen(p,'result')).isVisible())throw e}
  }
  await screen(p,'quiz').waitFor();await episode(p,'18-study','math')
  await solveQuiz(p);await screen(p,'result').waitFor();await episode(p,'22-victory','reward')
  await click(p,'フィールドへ');await screen(p,'field').waitFor();await episode(p,'05-school')
  await click(p,'手帳');await screen(p,'journal').waitFor();await leaveJournalForTitle(p);await episode(p,'01-title')
  await click(p,'学習ローグへ戻る');await noDedicated(p)
  assert.deepEqual(errors,[])
  console.log('PASS actual capture, attack, three questions, victory, field return, and exit restoration')
 }catch(error){
  console.log('FAIL actual game UI',await game(p).getAttribute('data-gakuro-monsters',{timeout:1500}).catch(()=>null),await options(p).catch(()=>null),(await p.locator('body').innerText().catch(()=>'' )).slice(0,3500),errors)
  await p.screenshot({path:join(output,'actual-ui-failure.png')}).catch(()=>{})
  throw error
 }finally{await context.close()}
}
try{
 server=await createServer({configFile:'./vite.config.ts',cacheDir:join(output,'vite'),logLevel:'error',
  server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null},plugins:[fixturePlugin]})
 await server.listen()
 origin=server.resolvedUrls.local[0]
 if(!origin.endsWith('/'))origin+='/'
 if(packed){
   const manifest=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8'))
   const assets=await server.ssrLoadModule('/src/utils/assetPaths.ts')
   for(const f of manifest.packs['audio-common'].files)downloaded.set(assets.getAndroidAssetLocalFileName(f.path),f.path)
   packState={rootUrl:new URL('/_qa-android',origin).href,installedVersions:{'audio-common':manifest.packs['audio-common'].version}}
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 await playEveryCue()
 if(variant==='ogg')await realUi()
}finally{await browser?.close();await server?.close()}
