import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer as netServer } from 'node:net'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import { createServer as createViteServer } from 'vite'

const out = resolve(process.env.QA_OUTPUT || 'tmp/monsters-online-match')
const key = 'learning_rogue.gakuro-monsters.v1'
const p2p=process.env.QA_MONSTERS_HOST==='1'
let signaling
const routePath = '/gakuro-monsters-battle'
const drafts = [
  { starter: 'ヒバナリ', species: ['ember','silk'], xp: [190,20] },
  { starter: 'アワヒレ', species: ['aqua','leaf','spark'], xp: [30,10,20] },
]
const allowed = url => ['127.0.0.1', 'localhost'].includes(url.hostname)
const control = (page, suffix) => page.locator('[data-monsters-online-'+suffix+']')
const mode = (page, value) => page.locator('[data-monsters-online-mode="'+value+'"]')
const screen = (page, id) => page.locator('[data-gakuro-monsters="'+id+'"]')
const button = (page, name, scope=page) => scope.getByRole('button',{name,exact:typeof name==='string'}).first()
const stored = page => page.evaluate(k=>localStorage.getItem(k), key)
const toggleState = value => value===null?null:JSON.parse(value)
let vite, server, browser, guestBrowser, serverLog=''
let host,guest
const players=[]
// Inspect the real service and decoded media without modifying either. The two
// test profiles are isolated; BGM choices never enter the match packets.
const prepareAudio=async a=>a.page.evaluate(async()=>{window.qaOnlineAudio??=(await import('/src/services/audioService.ts')).audioService})
const audio=async(a,method,args=[])=>{await prepareAudio(a);return a.page.evaluate(async({method,args})=>await window.qaOnlineAudio[method](...args),{method,args})}
async function score(a,cue){
 await prepareAudio(a)
 await a.page.waitForFunction(cue=>{
  const b=window.qaOnlineAudio
  const h=b.currentHtmlAudio,p=b.getCurrentBgmPlayback()
  const path=h?.currentSrc?new URL(h.currentSrc).pathname:''
  return p?.options?.newModeAsset==='bgm-new/monsters/ace/'+cue+'.mp3'&&p.loop&&b.getBgmMode()==='NEW'&&
   h?.readyState>=2&&!h.paused&&!h.muted&&h.duration>100&&h.currentTime>0&&
   path.includes('/bgm-new/monsters/ace/'+cue+'.')&&b.activeBgmHtmlAudios.size===1&&!b.foregroundRecoveryPromise&&!document.hidden
 },cue,{timeout:45000})
}
async function legacy(a,mode){
 await prepareAudio(a)
 await a.page.waitForFunction(mode=>{
  const b=window.qaOnlineAudio
  const p=b.getCurrentBgmPlayback(),h=b.currentHtmlAudio
  if(b.getBgmMode()!==mode||p?.type!=='menu'||p.options?.newModeAsset)return false
  if(mode==='STUDY')return !b.currentSource&&!b.currentHtmlAudio&&!b.timerID
  return Boolean(b.currentSource?.buffer||(h?.readyState>=2&&!h.paused&&!h.muted&&h.currentSrc.includes('/bgm/menu.')))
 },mode,{timeout:30000})
}
async function remember(a){
 await prepareAudio(a)
 // Snapshot inside the synchronous ready predicate. A pending media-element
 // decode has the same playback generation, but no runnable playhead yet.
 await a.page.waitForFunction(()=>{
  const b=window.qaOnlineAudio,h=b.currentHtmlAudio,source=h??b.currentSource
  if(b.foregroundRecoveryPromise||document.hidden||b.ctx?.state!=='running'||
    !(h?.readyState>=2&&!h.paused&&!h.muted&&h.currentTime>0||!h&&b.currentSource?.buffer))return false
  window.qaScoreBefore={generation:b.playbackGeneration,source,at:h?.currentTime??0,
    lifecycle:b.appLifecycleGeneration,url:h?.currentSrc??'',mode:b.getBgmMode()}
  return true
 })
}
async function continuous(a){
 const receipt=await a.page.evaluate(()=>{
  const b=window.qaOnlineAudio
  const old=window.qaScoreBefore,h=b.currentHtmlAudio
  return {before:old.generation,after:b.playbackGeneration,sameSource:old.source===(h??b.currentSource),
    beforeAt:old.at,afterAt:h?.currentTime??0,duration:h?.duration??0,beforeUrl:old.url,afterUrl:h?.currentSrc??'',
    beforeLifecycle:old.lifecycle,afterLifecycle:b.appLifecycleGeneration,documentHidden:document.hidden,
    beforeMode:old.mode,afterMode:b.getBgmMode(),recovery:!!b.foregroundRecoveryPromise,paused:h?.paused,
    samePlayhead:!h||(h.currentTime+.05>=old.at||h.duration-old.at<2)}
 })
 assert(receipt.before===receipt.after&&receipt.sameSource&&receipt.samePlayhead,
  'a turn/revision/legacy scene with the same song must not restart it: seat='+a.seat+' '+JSON.stringify(receipt))
}
async function muteRoundTrip(a){
 const before=await audio(a,'getBgmVolume')
 await remember(a)
 await audio(a,'setBgmVolume',[0])
 await a.page.waitForFunction(()=>window.qaOnlineAudio.currentHtmlAudio?.muted)
 await audio(a,'setBgmVolume',[.57]);await score(a,'04-rival')
 await audio(a,'toggleMute')
 await a.page.waitForFunction(async()=>{const {audioService:b}=await import('/src/services/audioService.ts');return b.currentHtmlAudio?.muted})
 await audio(a,'toggleMute');await score(a,'04-rival')
 await continuous(a);await audio(a,'setBgmVolume',[before])
}

async function waitFor(description, fn, timeout=25000){
  const end=Date.now()+timeout
  while(Date.now()<end){
    const result=await fn()
    if(result)return result
    await delay(90)
  }
  throw new Error('Timed out: '+description)
}
async function getPort(){
  const temp=netServer()
  temp.listen(0,'127.0.0.1')
  await once(temp,'listening')
  const port=temp.address().port
  await new Promise(ok=>temp.close(ok))
  return port
}
async function snapshot(a,name){
  await a.page.screenshot({path:join(out,name+'.png')})
}
async function begin(a,appURL){
  const {page}=a
  await page.goto(appURL,{waitUntil:'domcontentloaded',timeout:90000})
  await button(page,'ミニゲーム').waitFor({timeout:85000})
  const notice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')})
  if(await notice.isVisible())await button(page,'わかった！',notice).click()
  for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await button(page,label).isVisible())await button(page,label).click()
  await button(page,'ミニゲーム').click()
  await page.locator('[data-mini-game-id=GAKURO_MONSTERS]').click()
  await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
  await button(page,'計算',page.locator('.mode-category-list')).click()
  await button(page,/1(?:ケタ|けた)のたし算/).click()
  const start=button(page,'この条件で開始')
  if(await start.isVisible())await start.click()
  await screen(page,'title').waitFor({timeout:25000})
}
async function buildPlayer(seat,appURL,viewport){
  // Different Chromium processes represent two independent devices, not two
  // tabs whose focus changes can legitimately trigger app foreground recovery.
  const context = await (seat===0?browser:guestBrowser).newContext({viewport,locale:'ja-JP',serviceWorkers:'block',hasTouch:seat===1,isMobile:seat===1})
  // Do not fetch any third-party service during the disposable match proof.
  await context.route('**/*',route=>{
    const address=new URL(route.request().url())
    return ['http:','https:'].includes(address.protocol)&&!allowed(address)?route.abort():route.continue()
  })
  await context.routeWebSocket('**/*',socket=>{
    if(allowed(new URL(socket.url())))return socket.connectToServer()
    return socket.close({code:1008,reason:'Loopback QA only'})
  })
  await context.addInitScript(({p2p,seat})=>{
    if(p2p){
      window.qaMonsterRtc={incoming:[],outgoing:[],channels:0}
      const q=window.qaMonsterRtc
      const capture=(raw,list)=>{try{const packet=JSON.parse(raw);if(['create','join','ready','start','move','state','room','closed','guest-left'].includes(packet.type))list.push(packet)}catch{}}
      const NativeEvent=window.MessageEvent
      if(seat===0)window.MessageEvent=new Proxy(NativeEvent,{construct(target,args){if(args[0]==='message')capture(args[1]?.data,q.incoming);return new target(...args)}})
      const Native=window.RTCPeerConnection
      window.RTCPeerConnection=new Proxy(Native,{construct(target,args){
       const pc=new target(...args)
       const intercept=c=>{q.channels++;const send=c.send.bind(c);c.send=data=>{capture(data,q.outgoing);return send(data)};if(seat===1)c.addEventListener('message',e=>capture(e.data,q.incoming));return c}
       pc.addEventListener('datachannel',e=>intercept(e.channel))
       const create=pc.createDataChannel.bind(pc);pc.createDataChannel=(...data)=>intercept(create(...data));return pc
      }})
    }
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
    localStorage.setItem('pixel_spire_bgm_mode_v1','NEW')
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
    localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
  },{p2p,seat})
  const page=await context.newPage()
  page.setDefaultTimeout(18000)
  const a={context,page,seat,errors:[],opened:[],incoming:[],outgoing:[]}
  players.push(a)
  page.on('pageerror',e=>a.errors.push(e.message))
  page.on('websocket',socket=>{
    const url=new URL(socket.url())
    if(url.pathname!==routePath)return
    a.opened.push(url.href)
    socket.on('framereceived',e=>{try{a.incoming.push(JSON.parse(String(e.payload)))}catch{}})
    socket.on('framesent',e=>{try{a.outgoing.push(JSON.parse(String(e.payload)))}catch{}})
  })
  await begin(a,appURL)
  await button(page,'はじめから',screen(page,'title')).click()
  await button(page,drafts[seat].starter,screen(page,'intro')).click()
  await button(page,'この子と出発',screen(page,'intro')).click()
  await screen(page,'field').waitFor()
  const initial=toggleState(await stored(page))
  assert.equal(initial.roster[0].id,drafts[seat].species[0])
  assert.equal(initial.squad.length,1)
  // Speed up training and capture with a valid disposable save fixture after first start.
  // The two page contexts do not share browser storage; production save is never touched.
  initial.roster[0].xp=drafts[seat].xp[0]
  initial.roster[0].nickname='QA-PRIVATE-'+seat
  const team=drafts[seat]
  initial.roster.push(...team.species.slice(1).map((id,i)=>({id,xp:team.xp[i+1],bond:0,pick:0,nature:0})))
  initial.squad=team.species.map((_,i)=>i)
  initial.caught=[...new Set([...initial.caught,...team.species])]
  initial.seen=[...new Set([...initial.seen,...team.species])]
  await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key,value:initial})
  a.before=await stored(page)
  await begin(a,appURL)
  await control(page,'entry').click()
  await mode(page,'entry').waitFor()
  await score(a,'01-title')
  const decisions=await page.evaluate(async()=>{
    const {onlineBattleAceCue:m}=await import('/src/mini-games/gakuro-monsters/MonstersOnlineBattle.tsx')
    return [m(undefined),m({phase:'playing',seat:0,winner:null}),m({phase:'finished',seat:0,winner:null}),m({phase:'finished',seat:0,winner:0}),m({phase:'finished',seat:1,winner:0})]
  })
  assert.deepEqual(decisions,[undefined,'04-rival','01-title','22-victory','23-defeat'],'draw is neutral, neither win nor loss music')
  const party=await page.locator('[data-monsters-online-partner]').allTextContents()
  assert.equal(party.length,drafts[seat].species.length,(await mode(page,'entry').innerText()))
  for(const [i,xp] of drafts[seat].xp.entries())assert(party[i].includes('Lv. '+(1+xp/10)))
  assert.equal(a.opened.length,0,'Opening the entry never initiates a battle connection')
  return a
}
const sync=async a=>{
 if(p2p){
  const {incoming,outgoing,channels}=await a.page.evaluate(()=>window.qaMonsterRtc)
  Object.assign(a,{incoming,outgoing,channels})
 }
}
const latest=a=>a.incoming.findLast(packet=>packet.type==='state'&&packet.state)?.state
const active=(state,seat)=>state.players[seat].team[state.players[seat].active]
const selfActive=a=>a.page.locator('[data-monsters-online-team="self"] [data-monsters-online-active]')
const rivalActive=a=>a.page.locator('[data-monsters-online-team="foe"] [data-monsters-online-active]')
async function consensus(description,match){
  return waitFor(description,async()=>{
    await Promise.all([sync(host),sync(guest)])
    const left=latest(host),right=latest(guest)
    if(!left||!right||left.revision!==right.revision||!match(left,right))return false
    assert.deepEqual(left.players,right.players,'Different viewers must observe identical public battle state')
    return [left,right]
  })
}
function checkProjection(a,types){
  const packet=a.outgoing.find(message=>types.includes(message.type))
  assert(packet,'Missing setup frame')
  assert.deepEqual(packet.team,drafts[a.seat].species.map((id,i)=>({id,level:1+drafts[a.seat].xp[i]/10})))
  assert(!JSON.stringify(packet).includes('QA-PRIVATE-'),'Private save fields must not be sent')
}
await mkdir(out,{recursive:true})
try{
  const wsPort=await getPort()
  const wsBase='http://127.0.0.1:'+wsPort
  const signPort=await getPort()
  if(p2p){
   signaling=spawn(process.execPath,['--input-type=module','-e',`import{PeerServer}from'peer';PeerServer({host:'127.0.0.1',port:${signPort},path:'/monsters'},()=>process.send('ready'));`],{stdio:['ignore','ignore','inherit','ipc']})
   await Promise.race([once(signaling,'message'),delay(12000).then(()=>{throw Error('PeerServer readiness timeout')})])
  }
  process.env.VITE_ENABLE_DEBUG_FEATURES='true'
  process.env.VITE_WEB_PRELOAD_ENABLED='false'
  process.env.VITE_ONLINE_SERVER_URL=wsBase
  vite=await createViteServer({
    cacheDir:join(out,'vite-cache'),
    logLevel:'error',
    define:{'import.meta.env.VITE_ONLINE_SERVER_URL':JSON.stringify(wsBase),...(p2p?{'import.meta.env.VITE_RPG_PEER_HOST':'"127.0.0.1"','import.meta.env.VITE_RPG_PEER_PORT':JSON.stringify(String(signPort)),'import.meta.env.VITE_RPG_PEER_PATH':'"/monsters"','import.meta.env.VITE_RPG_PEER_SECURE':'"false"','import.meta.env.VITE_TENNIS_ICE_SERVERS':'"[]"'}:{})},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  })
  await vite.listen()
  const appOrigin='http://127.0.0.1:'+vite.httpServer.address().port
  const launchURL=new URL('/',appOrigin)
  launchURL.searchParams.set('adminDebug','1')
  if(!p2p){
  server=spawn(process.execPath,['--preserve-symlinks-main','server/dist/index.mjs'],{
    env:{...process.env,PORT:String(wsPort),ALLOWED_ORIGINS:appOrigin},stdio:['ignore','pipe','pipe'],
  })
  for(const stream of [server.stdout,server.stderr])stream.setEncoding('utf8').on('data',s=>{serverLog=(serverLog+s).slice(-5000)})
  await waitFor('local Monsters match server readiness',async()=>{
    if(server.exitCode!==null)throw new Error('Server exited with '+server.exitCode+'. Run pnpm run server:build before the test.\n'+serverLog)
    return fetch(wsBase+'/health').then(r=>r.json()).then(body=>!!body.features?.monstersBattle).catch(()=>false)
  },12000)
  }
  const launchOptions={
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-webgl','--autoplay-policy=no-user-gesture-required','--mute-audio'],
  }
  browser=await chromium.launch(launchOptions)
  guestBrowser=await chromium.launch(launchOptions)
  host=await buildPlayer(0,launchURL.href,{width:1280,height:800})
  guest=await buildPlayer(1,launchURL.href,{width:568,height:320})
  if(!p2p)await host.page.locator('[data-monsters-online-transport="server"]').click()
  await control(host.page,'host').click()
  await mode(host.page,'room').waitFor()
  const code=(await control(host.page,'code').innerText()).trim()
  assert.match(code,p2p?/^[0-4][0-9]{5}$/:/^S-[A-Z0-9]{6}$/)
  await control(guest.page,'code-input').fill(code)
  await control(guest.page,'join').tap()
  await mode(guest.page,'room').waitFor()
  await Promise.all([sync(host),sync(guest)])
  if(!p2p)checkProjection(host,['create'])
  checkProjection(guest,['join'])
  for(const a of [host,guest]){
    assert.equal(a.opened.length,p2p?0:1)
    if(p2p)assert(a.channels>0,'a real RTC data channel was created')
    else assert.equal(new URL(a.opened[0]).host,new URL(wsBase).host)
    assert.equal((await control(a.page,'code').innerText()).trim(),code)
  }
  await control(host.page,'ready').click()
  await control(guest.page,'ready').tap()
  await control(host.page,'start').click()
  await Promise.all([mode(host.page,'battle').waitFor(),mode(guest.page,'battle').waitFor()])
  await Promise.all([score(host,'04-rival'),score(guest,'04-rival')])
  await muteRoundTrip(host)
  await audio(guest,'setBgmMode',['STUDY']);await legacy(guest,'STUDY')
  await audio(guest,'setBgmMode',['NEW']);await score(guest,'04-rival')
  await Promise.all([remember(host),remember(guest)])
  const [started]=await consensus('start visible on both sides',(left,right)=>left.phase==='playing'&&right.phase==='playing'&&left.turn===0)
  for(const a of [host,guest]){
    const opposing=1-a.seat
    await selfActive(a).locator('xpath=self::*[@data-monsters-online-active="'+drafts[a.seat].species[0]+'"]').waitFor()
    await rivalActive(a).locator('xpath=self::*[@data-monsters-online-active="'+drafts[opposing].species[0]+'"]').waitFor()
    assert.equal(started.players[a.seat].team[0].level,1+drafts[a.seat].xp[0]/10)
    assert(!JSON.stringify(a.incoming).includes('QA-PRIVATE-'))
  }
  assert.match(await control(host.page,'turn').innerText(),/あなたの番/)
  assert.match(await control(guest.page,'turn').innerText(),/相手の番/)
  const attacking=started.hand.findIndex(card=>card.damage>0&&card.damage<active(started,1).hp&&card.cost<=started.players[0].energy)
  assert(attacking>=0,'Expected a playable attack card')
  await control(host.page,'card').nth(attacking).click()
  const [afterAttack]=await consensus('real attack changes guest HP and is replicated',
    left=>left.revision>started.revision&&active(left,1).hp<active(started,1).hp)
  assert(afterAttack.log.length>started.log.length)
  await Promise.all([continuous(host),continuous(guest)])
  await Promise.all([snapshot(host,'online-match-host'),snapshot(guest,'online-match-guest')])
  if(afterAttack.turn===0){
    await control(host.page,'pass').click()
    await consensus('guest turn after host passes',left=>left.revision>afterAttack.revision&&left.turn===1)
  }
  await waitFor('guest turn label',async()=>/あなたの番/.test(await control(guest.page,'turn').innerText()))
  await guest.page.locator('[data-monsters-online-switch="1"]').tap()
  let [current]=await consensus('switch to trained reserve and end turn',left=>left.turn===0&&active(left,1).id==='leaf')
  await rivalActive(host).locator('xpath=self::*[@data-monsters-online-active="leaf"]').waitFor()
  await selfActive(guest).locator('xpath=self::*[@data-monsters-online-active="leaf"]').waitFor()

  // Real controls only: the guest passes while the stronger fire starter
  // knocks out the grassy reserve, leaving two valid replacements.
  for(let n=0;n<45&&current.phase==='playing'&&current.pendingReplacement===null;n++){
    const side=current.turn===0?host:guest
    const view=latest(side)
    const revision=current.revision
    await side.page.locator('[data-monsters-online-revision="'+revision+'"]').waitFor()
    const attacks=view.hand.map((card,i)=>({card,i}))
      .filter(({card})=>card.damage>0&&card.cost<=view.players[view.seat].energy)
      .sort((a,b)=>b.card.damage-a.card.damage)
    if(side===host&&attacks.length)await control(host.page,'card').nth(attacks[0].i).click()
    else await control(side.page,'pass').click()
    const [next]=await consensus('legal game action updates both clients',left=>left.revision>revision)
    current=next
  }
  assert.equal(current.pendingReplacement,1,'KO must pause for the defeated player to select a replacement')
  assert.equal(current.turn,1)
  assert.equal(current.players[1].active,1,'Defeated active remains displayed until selection')
  assert.equal(active(current,1).hp,0)
  assert(current.players[1].team[0].hp>0&&current.players[1].team[2].hp>0,'Both bench choices must be alive')
  await host.page.locator('[data-monsters-online-replacement="foe"]').waitFor()
  await guest.page.locator('[data-monsters-online-replacement="self"]').waitFor()
  for(const side of [host,guest]){
    assert.equal(latest(side).hand.length,0)
    assert.equal(await side.page.locator('button:enabled').and(side.page.locator('[data-monsters-online-card],[data-monsters-online-pass],[data-monsters-online-switch]')).count(),0)
  }
  assert.equal(await control(host.page,'replace').count(),0)
  assert.equal(await control(guest.page,'replace').count(),2)
  await Promise.all([snapshot(host,'online-match-ko-waiting'),snapshot(guest,'online-match-ko-choice')])
  const koRevision=current.revision
  const selectReserve=guest.page.locator('[data-monsters-online-replace="2"]')
  await selectReserve.tap()
  const [replaced]=await consensus('the second living reserve enters and selection retains the choosing side turn',
    left=>left.revision>koRevision&&left.pendingReplacement===null&&left.turn===1&&active(left,1).id==='spark')
  assert.equal(replaced.players[1].active,2)
  await rivalActive(host).locator('xpath=self::*[@data-monsters-online-active="spark"]').waitFor()
  await selfActive(guest).locator('xpath=self::*[@data-monsters-online-active="spark"]').waitFor()
  assert.match(await control(guest.page,'turn').innerText(),/あなたの番/)
  await Promise.all([continuous(host),continuous(guest)])
  // OLD and the existing oscillator-mode legacy selection both retain menu.
  // Finishing the actual match must not restart that same old source.
  await audio(host,'setBgmMode',['OLD']);await legacy(host,'OLD')
  await audio(guest,'setBgmMode',['OSCILLATOR']);await legacy(guest,'OSCILLATOR')
  await Promise.all([remember(host),remember(guest)])
  await control(guest.page,'forfeit').tap()
  await control(guest.page,'confirm-forfeit').tap()
  await Promise.all([mode(host.page,'result').waitFor(),mode(guest.page,'result').waitFor()])
  const [result]=await consensus('both clients receive the authoritative winner',
    (left,right)=>left.phase==='finished'&&right.phase==='finished'&&left.winner===0&&right.winner===0)
  assert.equal(result.winner,0)
  assert.match(await control(host.page,'result').innerText(),/勝利/)
  assert.match(await control(guest.page,'result').innerText(),/敗北/)
  await legacy(host,'OLD');await legacy(guest,'OSCILLATOR')
  await Promise.all([continuous(host),continuous(guest)])
  await Promise.all([audio(host,'setBgmMode',['NEW']),audio(guest,'setBgmMode',['NEW'])])
  await Promise.all([score(host,'22-victory'),score(guest,'23-defeat')])
  await snapshot(host,'online-match-result')
  for(const a of [host,guest]){
    assert.equal(await stored(a.page),a.before,'Battle result must not modify adventure progress')
    assert.deepEqual(a.errors,[])
  }
  for(const side of [host,guest]){
    await button(side.page,'‹ 戻る',mode(side.page,'result')).click()
    await screen(side.page,'title').waitFor();await score(side,'01-title')
  }
  // Start a separate room from the same two untouched adventure saves. Only
  // the host selects a rule; the guest receives it from the real room server.
  for(const side of [host,guest]){
    await begin(side,launchURL.href)
    side.incoming.length=0
    side.outgoing.length=0
    side.opened.length=0
    await control(side.page,'entry').click()
    await mode(side.page,'entry').waitFor()
  }
  if(!p2p)await host.page.locator('[data-monsters-online-transport="server"]').click()
  await control(host.page,'level-rule').selectOption('equalized')
  await control(host.page,'host').click()
  await mode(host.page,'room').waitFor()
  const fairCode=(await control(host.page,'code').innerText()).trim()
  await control(guest.page,'code-input').fill(fairCode)
  await control(guest.page,'join').tap()
  await mode(guest.page,'room').waitFor()
  for(const side of [host,guest]){
    await side.page.locator('[data-monsters-online-room-level-rule="equalized"]').waitFor()
    assert.equal(side.opened.length,p2p?0:1)
  }
  if(!p2p)assert.equal(host.outgoing.find(p=>p.type==='create')?.levelRule,'equalized')
  assert.equal(guest.outgoing.find(p=>p.type==='join')?.levelRule,undefined)
  await Promise.all([sync(host),sync(guest)])
  if(!p2p)checkProjection(host,['create'])
  checkProjection(guest,['join'])
  await control(host.page,'ready').click()
  await control(guest.page,'ready').tap()
  await control(host.page,'start').click()
  await Promise.all([mode(host.page,'battle').waitFor(),mode(guest.page,'battle').waitFor()])
  await Promise.all([score(host,'04-rival'),score(guest,'04-rival')])
  const [fair]=await consensus('host rule brings every monster to the same battle level',left=>left.phase==='playing')
  assert(fair.players.every(player=>player.team.every(mon=>mon.level===10)))
  assert(fair.players[0].team[0].maxHp<started.players[0].team[0].maxHp)
  assert(fair.players[1].team[0].maxHp>started.players[1].team[0].maxHp)
  for(const side of [host,guest]){
    assert.match(await selfActive(side).innerText(),/Lv\. 10/)
    assert.match(await rivalActive(side).innerText(),/Lv\. 10/)
    await side.page.locator('[data-monsters-online-room-level-rule="equalized"]').waitFor()
    assert.equal(await stored(side.page),side.before,'Equalized battle stats must not overwrite the trained team')
    assert.deepEqual(side.errors,[])
  }
  await snapshot(guest,'online-match-equalized')
  if(p2p){
   assert.equal(guest.opened.length,0,'PeerJS signaling was used, not the authoritative WebSocket endpoint')
   await host.context.close()
   await guest.page.getByRole('alert').filter({hasText:/ホスト(が退出|通信が切断)/}).waitFor({timeout:28000})
   await mode(guest.page,'entry').waitFor();await score(guest,'01-title')
  }
  console.log('PASS two real isolated game clients → trained parties → invite room → two ready → host start → attack/turn → teammate switch → real KO waits → chosen reserve → forfeit result → second room with equalized levels; no save mutations; real score title/rival/win/loss on both, global modes, mute, uninterrupted turns/legacy result, parent title restore, neutral draw')
}catch(error){
  for(const a of players) {
    await snapshot(a,'online-match-failure-'+a.seat).catch(()=>{})
    console.error('seat',a.seat,'last frame',JSON.stringify(latest(a)),'page errors',a.errors)
  }
  console.error('Loopback match server log:',serverLog)
  throw error
}finally{
  await guestBrowser?.close()
  await browser?.close()
  await vite?.close()
  signaling?.kill()
  if(server?.exitCode===null){
    server.kill()
    await Promise.race([once(server,'exit'),delay(1500)])
  }
}
