import {SurfaceFlyby} from './SurfaceFlyby'
import SubFx from './SubFx'
import {SubButton,SubRack,DropLabel} from './SubRack'
import {charge,setSub} from './auxiliary'
import PlanetHorizon from './PlanetHorizon'
import Hull from './Hull'
import {courseHint} from './skyCourse'
import './survey.css'
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react'
import type {LanguageMode} from '../../types'
import {assetUrl} from '../../utils/assetPaths'
import {bridgePortrait,PAPER_CAPTAINS} from '../../components/PaperPlaneBridge'
import {trans} from '../../utils/textUtils'
import StarRescueStage from './StarRescueStage'
import {useCockpit} from './useCockpit'
import {useRescueRadio} from './useRescueRadio'
import {checkHull,durability,hull,nextStage,retryStage,tried,decode, replay, depart, engage, equip, KEY, lane, expedition, span, bossRound, radioStep, modes, question, radius, shoot, targetAt, wave} from './flight'
import type {Flight, Replay, Kit, Limit, MathOp, Op, Pace, Route} from './flight'
import {allPostcards} from './endingAlbum'
import type {AlbumPhoto} from './VoyageBook'
import {useRescueMusic} from './useRescueMusic'
import {Gallery,Finish} from './VoyageBook'
import {activePairs,fly,loan,pairs} from './orbitPhysics'
import OrbitLayer from './OrbitLayer'
import './orbit.css'
import './expeditionTitle.css'
import WorldAtlas from './WorldAtlas'
import GearDock from './GearDock'

const art=(id:string)=>assetUrl('images/star-rescue/'+id+'.webp')
const symbols:Record<Kit,string>={wing:'⋔',magnet:'∩',prism:'◆',scout:'✦',pierce:'⇑',cool:'»',shield:'⬡',frost:'❄',
  seeker:'◎',burst:'3',orb:'●',ricochet:'↔',nova:'☆',drill:'▽',medic:'＋',net:'#',veil:'◇',beacon:'?',turbo:'▲',twin:'2'}
const signs:Record<MathOp,string>={add:'＋',sub:'−',mul:'×',div:'÷'}
const restore=()=>{try{return decode(localStorage.getItem(KEY))}catch{return null}}
const seed=()=>Math.floor(Math.random()*0xffffffff)+1

// Rows wrap in groups of five, so the child can check each addend or count
// what is left. Removed objects are crossed out, not just recolored.
function Counters({op,a,b}:{op:Op;a:number;b:number}){
  if(op==='mul'||op==='div'){
    const dots=op==='mul'?a:a/b
    return <div className="sr-count sr-table" aria-hidden="true">
      {Array.from({length:b},(_,i)=><span key={i}>{'●'.repeat(dots)}</span>)}
    </div>
  }
  const row=(n:number,tail=0)=><span className="sr-beads">
    {Array.from({length:n},(_,i)=><i key={i} data-off={i>=n-tail||undefined}>{i>=n-tail?'×':''}</i>)}
    {!n&&<b>0</b>}
  </span>
  return <div className="sr-count" aria-hidden="true">
    {row(a,op==='sub'?b:0)}
    {op==='add'&&<><b>＋</b>{row(b)}</>}
  </div>
}

export default function StarRescue({onExit,languageMode,onPlayingChange}:{onExit?:()=>void;languageMode?:LanguageMode;onPlayingChange?:(playing:boolean)=>void}){
  const t=(ja:string,en:string)=>languageMode==='ENGLISH'?en:ja
  const [run,setRun]=useState<Flight|null>(restore)
  const [gallery,setGallery]=useState(false)
  const [detail,setDetail]=useState<AlbumPhoto|null>(null)
  const [chart,setChart]=useState(false)
  const [home,setHome]=useState(true)
  const [fresh,setFresh]=useState(false)
  const [picking,setPicking]=useState(false)
  const [pilot,setPilot]=useState(run?.pilot??PAPER_CAPTAINS[0].id)
  const [chapter,setChapter]=useState(pilot.startsWith('magic-')?'magic':'high-school')
  const [assist,setAssist]=useState(run?.assist??false)
  const [trail,light]=useState(false)
  const [missedSky,setMissedSky]=useState(false)
  const [lightMode,setLightMode]=useState(false)
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const radio=useRescueRadio(pilot,languageMode,run?.seed,run?radioStep(run):0)
  const captain=PAPER_CAPTAINS.find(h=>h.id===pilot)!
  const captainName=trans(captain.name,languageMode??'JAPANESE')
  const photoName=(id:string)=>trans(PAPER_CAPTAINS.find(h=>h.id===id)?.name??'',languageMode??'JAPANESE')
  const sfx=<button data-sfx="" aria-pressed={radio.sound} onClick={radio.toggleSound}>SE {radio.sound?'ON':'OFF'}</button>
  const voice=<button data-voice="" aria-pressed={radio.volume>0} onClick={()=>radio.setVolume(radio.volume?0:.65)}>
    {t('こえ','Voice')} {radio.volume?'ON':'OFF'}
  </button>
  const [op,setOp]=useState<Op>(run?.op??'add')
  const [limit,setLimit]=useState<Limit>(run?.limit??5)
  const [mix,setMix]=useState<MathOp[]>(run?.mix??['add','sub'])
  const [route,setRoute]=useState<Route>(run?.route??'calm')
  const [pace,setPace]=useState<Pace>(run?.pace??'calm')
  const [offline,setOffline]=useState(false)
  const [paused,pause]=useState(false)
  const [hint,setHint]=useState(false)
  const [miss,setMiss]=useState<number>()
  const [beam,fire]=useState<number>()
  const root=useRef<HTMLDivElement>(null)
  const [full,setFull]=useState(false)
  const [noFullscreen,hideRequest]=useState(false)
  useEffect(()=>{
    function sync(){
      setFull(document.fullscreenElement===root.current)
      // Pressing Space after changing the display should fire, not undo it.
      root.current?.querySelector<HTMLButtonElement>('[data-shoot]')?.focus({preventScroll:true})
    }
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  function expand(){
    if(!root.current)return
    if(document.fullscreenElement===root.current)void document.exitFullscreen().catch(()=>{})
    else if(!document.fullscreenElement)void root.current.requestFullscreen().catch(()=>hideRequest(true))
  }
  const [levels,showLevels]=useState(false)
  const [rack,showRack]=useState(false)
  const page=rack?'specials':levels?'difficulty':gallery?(detail?'print':'album'):chart?'combos':picking?'captain':home||!run?'title':paused?'pause':run.phase
  const playing=!home&&!paused&&run?.phase!=='clear'
  useEffect(()=>{
    onPlayingChange?.(playing)
    return ()=>onPlayingChange?.(false)
  },[playing,onPlayingChange])
  const busy=beam!==undefined
  const studying=page==='play'&&!busy
  // A new equation always begins closed, including after a pause/reload.
  // Even in reduced motion, reading time and the fresh-press rule are equal.
  const [readyStep,markReady]=useState<number|null>(null)
  const ready=studying&&readyStep===run?.step
  useLayoutEffect(()=>{
    markReady(null)
    if(!studying||!run)return
    const step=run.step
    const timer=window.setTimeout(()=>markReady(step),pace==='calm'?1700:1300)
    return ()=>window.clearTimeout(timer)
  },[studying,run?.step,pace])
  useEffect(()=>{
    if(!studying||!run||run.pool!==5||run.step%6!==3)return
    radio.cue('boss')
  },[studying,run?.step])
  const scene=paused?'pause':home?'title':busy||page==='play'?'study':run?.phase==='clear'?'ending':
    run&&bossRound(run)?'boss':!run?'title':run.route==='flare'||run.route==='storm'||run.route==='forge'?'storm':
    run.route==='vein'||run.route==='rings'?'vein':'calm'
  const music=useRescueMusic(scene,Boolean(radio.caption))
  const soundButton=<button data-music="" aria-pressed={music.enabled} aria-label={music.enabled?t('BGMを とめる','Music off'):t('BGMを つける','Music on')}
    disabled={!music.available} onClick={music.toggle}>♫ {music.available?music.enabled?'ON':'OFF':t('なし','Off')}</button>
  const current=useRef(run)
  const subRequest=useRef(false)
  function requestSub(){
    const r=current.current
    if(open&&r?.orbit?.aux&&!r.orbit.fx&&!charge(r.orbit.aux,r.step))subRequest.current=true
  }
  const held=useRef(false)
  const pending=useRef(false)
  const release=()=>{held.current=false;pending.current=false;subRequest.current=false}
  const open=page==='flight'&&!busy
  const flying=page==='play'||open
  const cockpit=useCockpit(run??{x:.5,y:.76},pace,open||ready,trigger,open,release)
  const {location,stick}=cockpit
  const locked=useRef(false)
  useLayoutEffect(()=>{locked.current=busy},[busy,run])
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReduced(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const kitNames:Record<Kit,[string,string]>={
    wing:[t('ひろがる','Spread'),t('３ほうこうに うつ','Fire in 3 directions')],
    magnet:[t('じしゃく','Magnet'),t('ほしを ひきよせる','Pull stars closer')],
    prism:[t('プリズム','Prism'),t('たおすと ほし２ばい','Double defeat stars')],
    scout:[t('おとも','Scout'),t('みぎからも うつ','A buddy fires too')],
    shield:[t('バリア','Barrier'),t('ながく まもる','Longer shield')],
    pierce:[t('パワー','Power'),t('つよさ２ばい','Double power')],
    cool:[t('れんしゃ','Rapid'),t('２ばい はやく うつ','Twice as fast')],
    frost:[t('こおり','Ice'),t('てきが おそい','Slower enemies')],
    seeker:[t('レーダー','Seeker'),t('たまが てきを おう','Shots chase foes')],
    burst:[t('３れん','Burst'),t('１かいで ３ぱつ','3 shots per tap')],
    orb:[t('おおだま','Orb'),t('たまが おおきくなる','Larger shots')],
    ricochet:[t('はねかえし','Bounce'),t('かべで はねる たま','Fire bank shots')],
    nova:[t('はなび','Nova'),t('あたると まわりも こうげき','Splash on hit')],
    drill:[t('ドリル','Drill'),t('いわを １ぱつで こわす','Break rocks in one hit')],
    medic:[t('きゅうご','Medic'),t('ほしを とると バリア','Stars give shields')],
    net:[t('あみ','Net'),t('ひろく ほしを とれる','Wider star catch')],
    veil:[t('はごろも','Veil'),t('ちかくの てきの たまを けす','Erase nearby shots')],
    beacon:[t('アンテナ','Beacon'),t('？が ひろがる・とると★３','Wide ? ring: +3 stars')],
    turbo:[t('ブースト','Turbo'),t('たまが はやく とぶ','Faster shots')],
    twin:[t('ツイン','Twin'),t('よこに ２はつ たす','Two parallel shots')],

  }
  const labels:Record<Op,string>={add:t('たしざん','Addition'),sub:t('ひきざん','Subtraction'),mul:t('かけざん','Multiply'),div:t('わりざん','Divide'),mix:t('ミックス','Mix')}
  const routeNames:Record<Route,[string,string]>={
    calm:[t('月のうみ','Moon bay'),t('いわ すくなめ','Few rocks')],
    storm:[t('いなずま','Storm'),t('２き ずつ','Drone pairs')],
    vein:[t('ほしの川','Star stream'),t('ほしの れつ','Star trail')],
    mist:[t('にじのきり','Iris mist'),t('ふたごの ほし','Twin stars')],
    flare:[t('たいようの庭','Sun garden'),t('よこぎる いわ','Crossing rocks')],
    ice:[t('すいしょう','Crystal'),t('こおりと ほし','Ice & stars')],
    garden:[t('星のもり','Grove'),t('ちょうが ゆれる','Flutterers')],
    ruins:[t('いせき','Ruins'),t('たての てき','Armored foes')],
    rings:[t('星のわ','Rings'),t('まわる てき','Orbiters')],
    forge:[t('ようがん','Forge'),t('とびこむ てき','Divers')],
  }
  // A finger which accepted an upgrade must not also launch the new stage.
  // A real, fresh press is required on the new sheet. Reject rapid repeats
  // at the SAME point, without slowing an intentional tap elsewhere.
  const landed=useRef<{x:number;y:number;at:number;fresh:boolean}|null>(null)
  function armSheet(e:React.PointerEvent){
    const last=landed.current
    if(!last)return
    last.fresh=e.isPrimary && !(performance.now()-last.at<430&&Math.hypot(last.x-e.clientX,last.y-e.clientY)<24)
    if(!last.fresh)last.at=performance.now()
  }
  function checkSheet(e:React.MouseEvent){
    const last=landed.current
    if(!last)return
    if(e.detail!==0&&!last.fresh){e.preventDefault();e.stopPropagation()}
    else landed.current=null
  }
  function remember(next:Flight){
    current.current=next;setRun(next)
    try{localStorage.setItem(KEY,JSON.stringify(next));setOffline(false)}
    catch{setOffline(true)}
  }
  function start(){
    const key=seed()
    const next={...expedition(key===run?.seed?key%0xffffffff+1:key,op,limit,pace,pilot,assist),mix:mix.length>1?mix:[...modes],route}
    next.book.secrets=[...(run?.book.secrets??[])]
    if(run?.book.finds)next.book.finds=[...run.book.finds]
    next.book.pages=[...(run?.book.pages??[])]
    if(run?.book.album?.length)next.book.album=[...run.book.album]
    cockpit.reset(next)
    remember(next)
    setHome(false);setPicking(false);setFresh(false);pause(false)
    setHint(false);setMiss(undefined);setMissedSky(false)
  }
  const effects=[
    t('ひだりからも うつ','Fire on both sides'),
    t('ひろった ほしも ２ばい','Picked-up stars double too'),
    t('ふせいだ たまが ほしに','Blocked shots become stars'),
    t('はやくて つよさ３の ひかり','Fast shots with 3 power')
  ]
  const extras=run?.voyage===6&&<button data-sub-open="" onClick={()=>showRack(true)}>{t('サブ','Specials')} · {(run.orbit?.aux??run.aux)?.owned.length??0}</button>
  function combinations(r:Flight){
    const active=activePairs(r.kit,route)
    const borrowed=loan(route)
    return <section className="sr-armory" data-armory="">
      <div className="sr-hud">
        <button data-first="" data-chart-back="" data-armory-back="" onClick={()=>setChart(false)}>‹ {t('もどる','Back')}</button>
        <h2>{t('いまの そうび','Your equipment')} · {r.kit.length}/3</h2>{extras}
      </div>
      <div className="sr-owned">
        {!r.kit.length&&<p data-empty-kit="">{t('まだ そうびは ないよ。ステージを クリアして １つ えらぼう！','Clear a stage to choose your first upgrade.')}</p>}
        {r.kit.map(k=><article key={k} data-owned-gear={k}>
          <img alt="" src={art('gear/'+k)}/>
          <span><b>{kitNames[k][0]}</b><small>{kitNames[k][1]}</small></span>
        </article>)}
      </div>
      <aside data-loan={borrowed}><span>
        <b>{routeNames[route][0]} · {t('かしだし','Loan')}: {kitNames[borrowed][0]}</b>
        <small>{r.kit.includes(borrowed)?t('おなじ そうびは １つぶん','Already equipped; does not stack.'):kitNames[borrowed][1]}</small>
        {active.map(i=><small key={i}>★ {pairs[i].map(k=>kitNames[k][0]).join(' + ')} · {effects[i]}</small>)}
      </span></aside>
    </section>
  }
  function prepare(next:Flight){
    setMix(next.mix);setOp(next.op);setRoute(next.route);setLimit(next.limit)
    remember(next)
  }
  function restart(mode:Replay){
    if(!run)return
    radio.stop()
    const next=replay(run,mode,seed())
    cockpit.reset(next)
    prepare(next)
    setMissedSky(false);setMiss(undefined);setHint(false)
  }
  function leave(){
    showRack(false);radio.stop()
    if(onExit){onExit();return}
    // The standalone link has no parent menu. Reuse the live save, even
    // where storage is unavailable, and hand music back to this title.
    cockpit.clear();fire(undefined);setHint(false);setMiss(undefined)
    pause(false);showLevels(false);cancelSetup();setHome(true)
  }
  function rest(){
    if(home||!run||run.phase==='clear'||paused)return
    radio.stop();cockpit.clear()
    remember({...(current.current??run),...cockpit.pos.current})
    showLevels(false);pause(true)
  }
  function togglePause(){if(paused)pause(false);else rest()}
  function cancelSetup(){
    if(run){
      setPilot(run.pilot);setChapter(run.pilot.startsWith('magic-')?'magic':'high-school')
      setMix(run.mix);setRoute(run.route)
      setPace(run.pace);setOp(run.op);setLimit(run.limit);setAssist(run.assist)
    }
    setFresh(false)
  }
  useEffect(()=>{
    if(home||run?.phase==='clear'||paused)return
    function hidden(){if(document.hidden)rest()}
    window.addEventListener('blur',rest)
    document.addEventListener('visibilitychange',hidden)
    return ()=>{window.removeEventListener('blur',rest);document.removeEventListener('visibilitychange',hidden)}
  },[home,run?.phase,paused])
  // The free-flight interval and the lesson never run concurrently. Carry
  // fractional render time between frames, but not across a pause or a new sky.
  function challenge(){
    const r=current.current
    if(!open||!r?.orbit)return
    radio.lesson();release();light(false)
    const next=engage({...r,...cockpit.pos.current})
    cockpit.reset(next);remember(next)
    setMissedSky(false)
  }
  useLayoutEffect(()=>{
    if(!open)return
    let frame=0,previous=performance.now(),elapsed=0
    function tick(now:number){
      if(document.hidden)return
      const r=current.current
      if(!r?.orbit)return
      elapsed+=Math.min(r.voyage===6?60:6,Math.max(0,(now-previous)*.06));previous=now
      let o=r.orbit
      while(elapsed>=1&&o.tick<o.total){
        const before=o
        o=fly(o,r,{...cockpit.pos.current,held:held.current||pending.current,sub:subRequest.current})
        subRequest.current=false
        radio.frame(before,o,radioStep(r))
        pending.current=false;elapsed--
        if(durability(r.difficulty,r.voyage)&&o.hits){
          const hit={...r,orbit:o},end=checkHull(hit)
          if(hit!==end){
            cockpit.reset(end);release();light(false);radio.stop()
            remember(end);return
          }
        }
      }
      if(o!==r.orbit){
        const next={...r,...cockpit.pos.current,orbit:o}
        current.current=next
        if(o.tick>=o.total){challenge();return}
        if(o.aux?.owned.length!==r.orbit.aux?.owned.length||(o.fx&&(!r.orbit.fx||r.orbit.fx.age>o.fx.age))||o.hits!==r.orbit.hits||o.surveyed!==r.orbit.surveyed||o.signal!==r.orbit.signal||o.picked!==r.orbit.picked||Math.floor(o.tick/60)!==Math.floor(r.orbit.tick/60))remember(next)
        else setRun(next)
      }
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[open])
  useEffect(()=>{
    if(!trail)return
    const id=window.setTimeout(()=>light(false),250)
    return ()=>clearTimeout(id)
  },[trail])
  function trigger(){
    if(!run||(!open&&!ready)||busy||locked.current)return
    if(open){
      if(!held.current)radio.cue('fire')
      held.current=true;pending.current=true
      return
    }
    const r={...run,...cockpit.pos.current}
    const q=question(r.seed,r.step,r.op,r.limit,r.mix)
    const {index}=targetAt(r.x,q.options.length,r.assist)
    light(true)
    if(index<0){setMissedSky(true);return}
    setMissedSky(false)
    const n=q.options[index]
    if(n!==q.answer){radio.stop();const reviewed=tried(run);if(reviewed!==run)remember(reviewed);setMiss(n);setHint(true);return}
    locked.current=true
    cockpit.clear();radio.cue('answer')
    fire(n);setHint(false);setMiss(undefined)
    const next=shoot(r,n)
    if(next.phase==='play')cockpit.reset(next)
    remember(next)
  }
  // Correct shots are saved before the visual feedback. Pause never advances a question.
  useEffect(()=>{
    if(!busy||paused)return
    const sound=window.setTimeout(()=>radio.cue(run?.phase==='clear'?'clear':'correct'),370)
    const id=window.setTimeout(()=>{
      if(run?.phase==='result')radio.cue('result')
      fire(undefined)
    },pace==='calm'?1450:850)
    return ()=>{clearTimeout(id);clearTimeout(sound)}
  },[busy,paused,pace])
  useLayoutEffect(()=>{
    if(!root.current||busy&&!paused)return
    const next=root.current.querySelector<HTMLButtonElement>('[data-aim]:not(:disabled),[data-first]')
    next?.focus({preventScroll:true})
    root.current.scrollTop=0
    // Mobile browsers can clear focus when the tapped start button unmounts.
    const frame=requestAnimationFrame(()=>{
      if(document.activeElement===document.body&&next?.isConnected)next.focus({preventScroll:true})
    })
    return ()=>cancelAnimationFrame(frame)
  },[page,busy,fresh,run?.step,detail])

  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
      // Space pressed before arrival would otherwise activate a newly
      // focused button on keyup. Never carry it across the boundary.
      if((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement&&e.target.hasAttribute('data-shoot')){
        if(e.key===' '&&(open||ready))return
        e.preventDefault();e.stopPropagation()
        if(e.key==='Enter'&&!e.repeat){trigger();held.current=false}
        return
      }
      if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation()
        if(!e.repeat){
          if(document.fullscreenElement===root.current){expand();return}
          if(rack)showRack(false)
          else if(levels)showLevels(false)
          else if(gallery){if(detail)setDetail(null);else setGallery(false)}
          else if(chart)setChart(false)
          else if(picking)setPicking(false)
          else if(page==='title'||page==='clear')leave()
          else togglePause()
        }
        return
      }
      if(open&&(e.code==='KeyX'||e.key.toLowerCase()==='x')){
        e.preventDefault();e.stopPropagation()
        if(!e.repeat)requestSub()
        return
      }
      if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();return}
      if(flying&&e.key==='Tab'&&e.target instanceof HTMLButtonElement){
        const edge=e.shiftKey?'data-pause':'data-shoot'
        if(e.target.hasAttribute(edge)){
          const other=root.current?.querySelector<HTMLButtonElement>(e.shiftKey?'[data-shoot]':'[data-pause]')
          if(other){e.preventDefault();other.focus();return}
        }
      }
      if(flying)return
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
      const nodes=Array.from(root.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[])
      const targets=nodes.filter(el=>el.hasAttribute('data-aim'))
      const buttons=targets.length?targets:nodes
      if(!buttons.length)return
      e.preventDefault();e.stopPropagation()
      const pos=buttons.indexOf(document.activeElement as HTMLButtonElement)
      const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
      buttons[pos<0?0:(pos+delta+buttons.length)%buttons.length].focus()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  })

  const back=onExit&&<button data-exit="" onClick={leave}>‹ {t('もどる','Exit')}</button>
  const speed=(k:Pace)=>t(k==='calm'?'ゆっくり':'ふつう',k==='calm'?'Calm':'Cruise')
  const paceButtons=<div className="sr-row">
    {(['calm','cruise'] as const).map(k=><button key={k} aria-pressed={pace===k}
      onClick={()=>{setPace(k);if(paused&&run)remember({...run,pace:k})}}>{speed(k)}</button>)}
  </div>
  const saved=run&&run.phase!=='clear'&&!fresh
  const title=<div className="sr-bridge">
    <div className="sr-poster"><img data-title-card="" src={art('squad-title')} alt="" draggable={false}/></div>
    <nav>
      <div>{back}{sfx}{soundButton}</div>
      <h1><span>{t('けいさん シューティング','MATH SHOOTER')}</span>{t('ほしのレスキューたい','Star Rescue')}</h1>
      <div><button data-light="" aria-pressed={lightMode} onClick={()=>setLightMode(!lightMode)}>{lightMode?'2D':'3D'}</button>
        <button data-gallery="" onClick={()=>setGallery(true)}>{t('アルバム','Album')} {(run?.book.pages.length??0)+(run?.book.album?.length??0)}/{6+allPostcards.length}</button></div>
    </nav>
    {saved?<section>
      <div>{captainName}　<span>STAGE 0{wave(run)+1} · ★ {run.stars}</span></div>
      <button onClick={()=>setFresh(true)}>{t('はじめから','New flight')}</button>
      <button className="sr-go" data-first="" data-resume="" onClick={()=>{cockpit.reset(run);setHome(false)}}>▶ {t('つづきから','Continue')}</button>
    </section>:<section>
      <div>{t('とぶ はやさ','Flight speed')}<small>{fresh?t('あたらしく はじめると まえの ぼうけんは きえるよ','Starting replaces your run.'):t('やさしいは HP 10','Easy: 10 HP')}</small></div>
      {paceButtons}
      {fresh&&<button onClick={cancelSetup}>{t('やめる','Cancel')}</button>}
      <button className="sr-go" data-launch="" data-first="" onClick={()=>setPicking(true)}>▶ {t('ひとを えらぶ','Choose a pilot')}</button>
    </section>}
  </div>

  const pilotPicker=<section className="sr-picker">
    <div className="sr-hud">
      <button onClick={()=>setPicking(false)}>‹ {t('もどる','Back')}</button>
      {(['high-school','magic'] as const).map(k=><button key={k} data-chapter={k} aria-pressed={chapter===k}
        onClick={()=>{setChapter(k);if(!pilot.startsWith(k+'-'))setPilot(PAPER_CAPTAINS.find(h=>h.id.startsWith(k+'-'))!.id)}}>{k==='magic'?t('まほう','Magic'):t('こうこう','School')}</button>)}
      {voice}
    </div>
    <div className="sr-pilots">
      {PAPER_CAPTAINS.filter(h=>h.id.startsWith(chapter+'-')).map(h=>
        <button key={h.id} data-pilot={h.id} aria-pressed={pilot===h.id} onClick={()=>setPilot(h.id)}>
          <img src={bridgePortrait(h.id)} alt=""/>
          <span>{trans(h.name,languageMode??'JAPANESE')}</span>
        </button>)}
    </div>
    <div className="sr-pilot-go">
      <span>{captainName}</span>
      <button className="sr-go" data-first="" data-deploy="" onClick={start}>▶ {t('しゅっぱつ','Take off')}</button>
    </div>
  </section>
  const assistButton=<button data-assist="" aria-pressed={assist} onClick={()=>{
    setAssist(!assist)
    if(paused&&run)remember({...run,assist:!assist})
  }}>{t('ねらいを おてつだい','Aim assist')} {assist?'ON':'OFF'}</button>
  function message(text:string){
    return <div className="sr-radio" data-crew={radio.crew}>
      <img src={radio.portrait || bridgePortrait(pilot,busy?'command':run?.phase==='clear'?'win':'normal')} alt=""/>
      <div><small>{radio.name||captainName} · RADIO</small><span role="status">{text||t('じぶんの ペースで いこう！','Fly at your own pace!')}</span></div>
    </div>
  }
  function mission(r:Flight){
    if(paused)return <div className="sr-settings">
      <h2>{t('ひとやすみ','Paused')}</h2>
      {r.stats&&<Hull run={r}/>}
      {paceButtons}
      <div className="sr-row">{voice}{sfx}{soundButton}</div>
      <div className="sr-row">{assistButton}{extras}</div>
      <button data-first="" data-resume="" className="sr-go" onClick={togglePause}>▶ {t('つづける','Resume')}</button>
      <button data-exit="" onClick={leave}>{onExit
          ?offline?t('ほぞんせず おわる','Exit unsaved'):t('ほぞんして おわる','Save and exit')
          :offline?t('タイトルへ','Title'):t('ほぞんして タイトルへ','Save and return to title')}</button>
    </div>
    // While showing a shot, retain the old equation and the old shield positions.
    const step=r.step-Number(busy)
    const stage=busy?Math.floor(step/span(r)):wave(r)
    const boss=bossRound(r,step)
    const summary=<span className="sr-score">★ {r.stars+(r.orbit?.stars??0)}</span>
    const ranks={safe:t('やさしい','Easy'),hard:t('むずかしい','Hard'),extreme:t('エクストリーム','Extreme')}
    if(levels)return <section className="sr-settings sr-levels">
      <h2>{t('とぶ むずかしさ','Flight difficulty')}</h2>
      <small>{t('けいさんの まちがいは ダメージなし','Wrong answers never hurt.')}</small>
      {(['safe','hard','extreme'] as const).map(k=><button data-level-set={k} data-first={r.difficulty===k?'':undefined}
        key={k} aria-pressed={r.difficulty===k} onClick={()=>{
          remember({...r,difficulty:k});showLevels(false)
        }}>{ranks[k]}<small>{k==='safe'&&r.voyage!==6?t('ダメージなし','No damage'):'HP '+durability(k,r.voyage)+(k==='extreme'?t('・たま 多め',' · extra shots'):'')}</small></button>)}
    </section>
    if(!busy&&(r.phase==='result'||r.phase==='crash')&&r.stats){
      const won=r.phase==='result'
      const firstTry=6-r.stats.misses.toString(2).replaceAll('0','').length
      const solved=won?6:r.step%6
      const again=()=>{
        if(current.current!==r)return
        radio.stop()
        const next=won?nextStage(r):retryStage(r)
        cockpit.reset(next);prepare(next)
      }
      return <section className="sr-report">
        <div className="sr-report-title"><span>STAGE 0{stage+1} · {routeNames[r.route][0]}</span>
          <button data-pause="" onClick={togglePause}>❚❚ {t('やすむ','Pause')}</button></div>
        <div className="sr-report-content">
          <div className="sr-report-pilot">
            <img alt="" src={bridgePortrait(pilot,won?'win':'normal')}/>
            <strong>{captainName}</strong>
            <p role="status">{won?radio.caption||t('ステージ クリア！','Stage clear!'):t('この ステージを もういちど！','Try the same stage again!')}</p>
          </div>
          <div className="sr-report-card">
            {!won&&<Hull run={r}/>}
            <h2>{won?t('ステージ クリア！','Stage clear!'):t('HP 0 · きちへ きかん','HP 0 · Back at base')}</h2>
            <strong data-solved={solved}>{t('せいかい','Correct')}　{solved} / 6</strong>
            <span>{labels[r.op]} · {t('みち','Path')} {Math.min(3,solved)}/3 · {t('ボス','Boss')} {Math.max(0,solved-3)}/3</span>
            {won&&<span data-first-try={firstTry}>{t('１かいで せいかい','First try')}　{firstTry} / 6</span>}
            {won?<span>{t('たおした','Cleared')} × {r.down-r.stats.down}　★ +{r.stars-r.stats.stars}</span>:
              <span>{r.difficulty==='safe'?t('こんどは すきまを ぬけよう','Look for the gaps!'):t('つぎは やさしいも えらべるよ','You can switch to Easy.')}</span>}
          </div>
        </div>
        <button data-first="" className="sr-go" data-next={won?'':undefined} data-retry={!won?'':undefined}
          onClick={again}>{won?(r.step===24?t('フィナーレへ','Finale'):t('そうびを えらぶ','Choose gear')):t('もういちど','Try again')} ›</button>
      </section>
    }
    const hud=<div className="sr-hud">
      <strong>{boss?'BOSS '+(1+step%3)+'/3':'STAGE 0'+(stage+1)}</strong>
      {(open||studying||busy)&&r.stats&&durability(r.difficulty,r.voyage)>0?<Hull run={r}/>:summary}
      {r.phase==='brief'&&r.difficulty?<button data-level="" aria-label={t('むずかしさ：','Level: ')+ranks[r.difficulty]} onClick={()=>showLevels(true)}>{ranks[r.difficulty]} ›</button>:
        <span className="sr-kit">{r.kit.map(k=><b key={k} title={kitNames[k][0]}>{symbols[k]}</b>)}</span>}
      <button data-pause="" onClick={togglePause}>❚❚ {t('やすむ','Pause')}</button>
      {flying&&document.fullscreenEnabled&&!noFullscreen&&(!document.fullscreenElement||full)&&
        <button data-fullscreen="" aria-label={full?t('全画面を おわる','Leave full screen'):t('全画面','Full screen')} onClick={expand}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={full?'M3 9H9V3M15 3V9H21M3 15H9V21M15 21V15H21':'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15'}/>
          </svg>
        </button>}
    </div>
    if(!busy&&r.phase==='clear')return <Finish t={t} pilotName={photoName} flight={r} restart={restart} radio={radio.caption}
      view={()=>setGallery(true)} switchPilot={()=>{radio.stop();setHome(true);setPicking(true)}} back={()=>{radio.stop();setHome(true)}}/>
    if(!busy&&r.phase==='brief'){
      const tables=op==='mul'||op==='div'||(op==='mix'&&mix.some(m=>m==='mul'||m==='div'))
      const onlyTables=tables&&(op!=='mix'||mix.every(m=>m==='mul'||m==='div'))
      const range:Limit[]=onlyTables?[5,9]:[5,9,10,20]
      return <section className="sr-brief" onPointerDownCapture={armSheet} onClickCapture={checkSheet}>
        {hud}
        <div className="sr-order">
          <div>
            <h2>{t('けいさんを えらぶ','Math for this stage')}</h2>
            <div className="sr-row">{([...modes,'mix'] as const).map(k=><button key={k} data-op={k} aria-label={labels[k]} aria-pressed={op===k} onClick={()=>setOp(k)}>
              {k==='mix'?t('ミックス','Mix'):signs[k]}</button>)}</div>
            {op==='mix'&&<div className="sr-row">{modes.map(m=><button key={m} data-mix={m} aria-label={labels[m]} aria-pressed={mix.includes(m)}
              onClick={()=>setMix(v=>v.includes(m)?v.filter(x=>x!==m):[...v,m])}>{signs[m]}</button>)}</div>}
            <small>{op==='mix'?mix.length<2?t('２つ いじょう えらんでね','Choose at least two'):
              r.pool===5?t('３もん ＋ ボス３もん','3 + 3 boss questions'):t('えらんだ中から ３もん','3 problems from your choices'):labels[op]+(r.pool===5?t(' ３もん ＋ ボス３もん',' 3 + 3 boss'):' × 3')}</small>
            <div className="sr-row">{range.map(n=><button key={n} data-limit={n} aria-pressed={n===(onlyTables&&limit!==5?9:limit)} onClick={()=>setLimit(n)}>
              {onlyTables?n+t('のだんまで','× table'):n===9?t('１けた','1 digit'):n+t('まで',' max')}</button>)}</div>
            {tables&&<small>{t('× ÷ は ','× ÷: ')}{limit===5?5:9}{t('のだんまで・あまりなし','× tables, no remainder')}</small>}
          </div>
          <WorldAtlas pilot={r} route={route} worlds={routeNames} names={kitNames} combo={!!activePairs(r.kit,route).length}
            select={k=>{setRoute(k);remember({...r,route:k})}} pair={()=>setChart(true)} t={t}/>
        </div>
        <button className="sr-go" data-go="" data-first="" disabled={op==='mix'&&mix.length<2}
          onClick={()=>{
            const next=depart(r,op,onlyTables&&limit!==5?9:limit,mix.length<2?['add','sub']:mix,route)
            setLimit(next.limit);setMix(next.mix)
            cockpit.reset(next);remember(next)
            radio.cue(boss?'boss':stage===0?'intro':'wave')
          }}>▶ {t('しゅっぱつ','Launch')}</button>
      </section>
    }
    if(!busy&&r.phase==='gear')return <>{hud}
      <GearDock run={r} names={kitNames} caption={radio.caption} t={t} accept={(kit,e)=>{
        if(current.current!==r)return
        landed.current={x:e.clientX,y:e.clientY,at:performance.now(),fresh:false}
        prepare(equip(r,kit))
      }}/>
    </>
    const q=question(r.seed,step,r.op,r.limit,r.mix)
    const count=q.options.length
    const {aim,index}=targetAt(location.x,count,r.assist)
    const aligned=index>=0
    const hintText:Record<MathOp,string>={
      add:t('まるを かぞえよう','Count the circles'),sub:t('× を のぞいて かぞえよう','Count circles without a cross'),
      mul:t('ぜんぶで いくつ？','Count all dots'),div:t('１れつに いくつ？','Dots in one row?')
    }
    const waiting=!open&&!ready&&!busy
    const controls=<div className="sr-controls">
      <div data-stick="" className="sr-stick" {...cockpit.stickProps} aria-hidden="true">
        <span style={{left:(50+stick.x*29)+'%',top:(50+stick.y*29)+'%'}}/>
      </div>
      <div className="sr-middle">
        {open?<><DropLabel r={r} t={t}/><SubButton r={r} t={t} art={art} launch={requestSub}/></>:<>
          <b data-aim-status="" aria-live="polite">{waiting?t('よんでね','Read first'):!aligned?'←　→':busy?'✓ '+beam:t('◎ ねらい中 ','◎ Aim ')+q.options[index]}</b>
          <button data-hint="" disabled={!ready} aria-pressed={hint} onClick={()=>{setHint(v=>!v);setMiss(undefined)}}>? {t('ヒント','Hint')}</button>
        </>}
      </div>
      <button data-shoot="" data-first="" aria-disabled={busy||waiting}
        onPointerDown={e=>{
          if(e.button===0&&!held.current){e.preventDefault();if(waiting||busy)return;e.currentTarget.setPointerCapture(e.pointerId);trigger()}
        }}
        onPointerUp={()=>{held.current=false}} onLostPointerCapture={()=>{held.current=false}} onPointerCancel={release}
        onClick={e=>{if(e.detail===0){trigger();held.current=false}}}>
        <span>◎</span>{t('シュート','Shoot')}
      </button>
    </div>
    if(open&&r.orbit){
      const o=r.orbit
      const signal=!r.book.secrets.includes('mist')||r.kit.includes('beacon')
      const discovery=(o.signal&&!r.book.secrets.includes('mist'))||(o.picked&&!r.book.secrets.includes('flare'))
      return <div className="sr-flight sr-free" data-route-sky={r.route}>
        {hud}
        <div className="sr-sector"><h2>{boss?'BOSS':routeNames[r.route][0]}<span>{1+r.step%3}/3</span></h2></div>
        <div className="sr-clue">
          <p data-survey={o.surveyed||undefined} data-found={discovery||undefined}>{r.voyage===6&&o.tick>=180?
            o.surveyed&&o.tick<824?t('◇ たんさ かんりょう！','◇ Scan complete!'):courseHint(o.tick,t,r.route)
            :discovery?t('みちを はっけん！','New path!'):signal&&o.tick>=100?t('？の わに はいろう','Fly into ?'):o.shield?t('バリアで あんしん','Shield on'):o.tick<100?t('① スティックで うごく','① Move with the stick'):
            o.tick<235?t('② おしつづけて うつ','② Hold shoot'):t('★ を とろう','Fly into stars')}</p>
          <progress max={o.total} value={o.tick} aria-label={t('けいさん まで','Until math')}/>
          <small>{t('たおした','Cleared')} × {o.down}</small>
        </div>
        <div className="sr-sky" data-x={location.x} data-y={location.y} data-tick={o.tick} data-total={o.total}>
          <StarRescueStage x={location.x} y={location.y} bank={stick.x} flight lowPower={lightMode} reducedMotion={reduced}/>
          {o.fx&&<SubFx {...o.fx} lowPower={lightMode} reduced={reduced}/>}
          <OrbitLayer lowPower={lightMode} large={r.kit.includes('orb')} wide={r.kit.includes('beacon')} probe={signal&&!o.signal&&(r.voyage!==6||o.tick<270)?r.step:undefined} tick={o.tick} route={r.route} x={location.x} y={location.y} shield={o.shield>0} companion={r.kit.includes('scout')} reduced={reduced} objects={o.objects}/>
        </div>
        {message(radio.caption||t('WASD・矢印で うごく　スペースで うつ','WASD or arrows · Space to fire'))}
        {controls}
      </div>
    }
    return <div className="sr-flight" data-ready={ready} data-round={boss?'boss':'lane'}>
      {hud}
      <div className="sr-crown">
        <img src={art(boss?'boss':'drone')} alt={boss?t('ボス','Boss'):t('ドローン','Drone')}/>
        <div>
          <div className="sr-shields" aria-hidden="true">{[0,1,2].map(n=><i key={n} data-open={n<(step%3+Number(busy))||undefined}/>)}</div>
          <h2 data-problem="">{q.a} {signs[q.op]} {q.b} ＝ {busy?q.answer:'?'}</h2>
        </div>
      </div>
      <div className="sr-clue" role="status">
        {busy?<b>✓ {boss&&step%3===2?t('ボスを クリア！','Boss cleared!'):t('せいかい！','Correct!')}</b>:
          waiting?<b>{boss?t('ボスの もんだい','Boss question'):t('しきを よもう','Read the sum')}</b>:hint?
          <><p>{miss!==undefined?t('× おしい！ ','× Try again! '):''}{hintText[q.op]}</p>
          <Counters op={q.op} a={q.a} b={q.b}/></>:
          <p>{!aligned?(missedSky?t('もうすこし よこに うごこう','Move a little to the side'):t('① スティックで ねらおう','① Move the stick to aim')):t('こたえに あわせて シュート','Aim at your answer, then shoot')}</p>}
      </div>
      <div className="sr-sky" data-x={location.x} data-y={location.y} data-aim-x={aim} data-lock={waiting?-1:index}>
        <StarRescueStage x={location.x} y={location.y} bank={stick.x} aimX={aim}
          aimY={.20} shot={trail||busy} lowPower={lightMode} reducedMotion={reduced}/>
        {q.options.map((n,i)=><span key={i} className="sr-shield" aria-hidden={waiting||undefined} data-option={n} data-targeted={(!waiting&&index===i)||undefined}
          data-hit={n===beam||undefined} style={{left:lane(i,count)*100+'%',top:'20%',width:radius(count)*200+'%'}}>{n}</span>)}
      </div>
      {message(radio.caption||t('じかんは たっぷり あるよ','Take your time.'))}
      {controls}
    </div>
  }

  // Hidden art is never resolved from the save, only from accepted routes.
  const world=page==='brief'?'chart':run&&(flying||busy)?run.route:null
  return <div data-gamepad-live={flying||busy&&!paused?'star-rescue':undefined} data-world={world||undefined} data-flight-touch={flying&&!paused||undefined} ref={root} className="sr-root" data-wide={flying||busy||undefined} data-offline={offline||undefined}
    data-star-rescue={busy&&!paused?'shot':page} data-pace={pace}
    onContextMenu={flying&&!paused?e=>e.preventDefault():undefined}
    style={{backgroundImage:'linear-gradient(0deg,#050d2244,#07153326),url("'+art(world?'world/'+world:'space')+'")'}}>
    {open&&run?.orbit&&((run.route==='calm'||run.route==='ruins')?
      <SurfaceFlyby returning={bossRound(run)} route={run.route} tick={run.orbit.tick} x={location.x} y={location.y}
        lowPower={lightMode} reduced={reduced} backdrop={art(run.route==='calm'?'world/coast':'world/valley')}/>
      :<PlanetHorizon route={run.route} tick={run.orbit.tick} x={location.x} y={location.y}
      lowPower={lightMode} reduced={reduced} boss={bossRound(run)} backdrop={art('world/'+run.route+'-vista')}/>)}
    <div className="sr-shell">
      {rack&&run?<SubRack r={run} t={t} art={art} back={()=>showRack(false)} choose={k=>{
        const next=setSub(run,k);if(next!==run)remember(next)
      }}/>:gallery?<Gallery t={t} pilotName={photoName} pages={run?.book.pages??[]} postcards={run?.book.album??[]} initial={run?.phase==='clear'?'pilots':'legacy'} initialPilot={pilot} detail={detail} show={setDetail}
        close={()=>{if(detail)setDetail(null);else setGallery(false)}}/>:
        chart&&run?combinations(run):picking?pilotPicker:home||!run?title:mission(run)}
    </div>
    {offline&&<div role="alert" className="sr-alert">{t('ほぞん できません。このまま あそべます','Save unavailable. Play can continue.')}</div>}
  </div>
}
