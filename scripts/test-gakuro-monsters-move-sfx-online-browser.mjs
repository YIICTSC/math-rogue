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
let vite, server, browser, serverLog=''
let host,guest
const players=[]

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
  const context = await browser.newContext({viewport,locale:'ja-JP',serviceWorkers:'block',hasTouch:seat===1,isMobile:seat===1})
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
    // Observe an actual rendered technique, not the online packet alone.
    const qAudio=window.qaOnlineMoveAudio=[]
    const targets=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
    AudioNode.prototype.connect=function(dst,...args){const list=targets.get(this)||[];list.push(dst);targets.set(this,list);return connect.call(this,dst,...args)}
    function outputGain(node,context,seen=new Set(),gain=1){
     if(node===context.destination)return gain
     if(seen.has(node))return undefined
     const next=new Set(seen);next.add(node)
     for(const dst of targets.get(node)||[]){const g=outputGain(dst,context,next,gain*(node instanceof GainNode?node.gain.value:1));if(g!==undefined)return g}
    }
    AudioBufferSourceNode.prototype.start=function(...args){
     const result=start.apply(this,args),buf=this.buffer
     if(buf?.sampleRate===24000&&buf.length>100&&buf.duration<.8){
      const context=this.context,gain=outputGain(this,context),data=buf.getChannelData(0)
      let square=0;for(const x of data)square+=x*x
      const event={gain,rms:Math.sqrt(square/data.length)*(gain??0),peak:0,started:context.currentTime};qAudio.push(event)
      const analyser=context.createAnalyser();analyser.fftSize=256;const silent=context.createGain();silent.gain.value=0
      connect.call(this,analyser);connect.call(analyser,silent);connect.call(silent,context.destination)
      const sample=new Float32Array(256)
      const timer=setInterval(()=>{analyser.getFloatTimeDomainData(sample);for(const x of sample)event.peak=Math.max(event.peak,Math.abs(x));event.elapsed=context.currentTime-event.started},8)
      this.addEventListener('ended',()=>{clearInterval(timer);try{analyser.disconnect();silent.disconnect()}catch{}},{once:true})
     }
     return result
    }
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
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
    localStorage.setItem('pixel_spire_problem_set_view_v1','standard')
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
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-webgl'],
  })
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
  for(const side of [host,guest])await side.page.evaluate(async()=>{const {audioService:a}=await import('/src/services/audioService.ts');a.setSfxVolume(1)})
  const attacking=started.hand.findIndex(card=>card.damage>0&&card.damage<active(started,1).hp&&card.cost<=started.players[0].energy)
  assert(attacking>=0,'Expected a playable attack card')
  await control(host.page,'card').nth(attacking).click()
  const [afterAttack]=await consensus('real attack changes guest HP and is replicated',
    left=>left.revision>started.revision&&active(left,1).hp<active(started,1).hp)
  assert(afterAttack.log.length>started.log.length)
  for(const side of [host,guest]){
   await side.page.waitForFunction(()=>window.qaOnlineMoveAudio.some(x=>x.peak>.005&&x.elapsed>0&&x.gain>0&&x.rms>.022),null,{timeout:10000})
   const heard=await side.page.evaluate(()=>window.qaOnlineMoveAudio)
   assert.equal(heard.filter(x=>x.peak>.005&&x.elapsed>0).length,1,'one real output per received remote move')
   assert.equal(await stored(side.page),side.before,'online audio never writes adventure save')
   assert.deepEqual(side.errors,[])
   console.log('PASS online',p2p?'host':'server','seat',side.seat,heard[0])
  }
  if(afterAttack.turn===0){
   await control(host.page,'pass').click()
   await consensus('guest turn after host passes',left=>left.revision>afterAttack.revision&&left.turn===1)
   await new Promise(resolve=>setTimeout(resolve,500))
   for(const side of [host,guest])assert.equal(await side.page.evaluate(()=>window.qaOnlineMoveAudio.length),1,'passing must not replay the preceding technique')
  }
  console.log('PASS both genuine isolated online clients actually played one distinct move, replicated HP and no stale replay')
}catch(error){
  for(const a of players) {
    await snapshot(a,'online-match-failure-'+a.seat).catch(()=>{})
    console.error('seat',a.seat,'last frame',JSON.stringify(latest(a)),'page errors',a.errors)
  }
  console.error('Loopback match server log:',serverLog)
  throw error
}finally{
  await browser?.close()
  await vite?.close()
  signaling?.kill()
  if(server?.exitCode===null){
    server.kill()
    await Promise.race([once(server,'exit'),delay(1500)])
  }
}
