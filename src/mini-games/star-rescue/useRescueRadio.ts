import { useCallback, useEffect, useRef, useState } from 'react'
import type { LanguageMode } from '../../types'
import { assetUrl } from '../../utils/assetPaths'
import { audioService } from '../../services/audioService'
import {crewFor,rescueTranscript,type Line,type RescueCue} from './crewRelay'
import {flightSounds,makeStarSounds,type FlightFX} from './starSounds'
import type {Orbit} from './orbitPhysics'

export {rescueTranscript,type RescueCue} from './crewRelay'
const clamp = (n:number) => Number.isFinite(n) ? Math.min(1,Math.max(0,n)) : 0
// Local Web Audio graph only. No speechSynthesis, changes to global volume,
// interruption of other games' audio, or document-wide media controls.
function makeRadio(show:(s:Line|undefined)=>void,initialSound:boolean) {
  let ctx:AudioContext|undefined, gain:GainNode|undefined
  let source: AudioBufferSourceNode|OscillatorNode|undefined, request:AbortController|undefined
  const synth=makeStarSounds()
  let enabled=initialSound
  let lastRelay=-Infinity, warnedAt=-1, reloadAt=-1
  let level = .65, serial = 0, playing:RescueCue|undefined, lastFire = -Infinity
  let call=0, impacts=0
  let timer:number|undefined
  const cache = new Map<string,AudioBuffer>()
  // A captain's win takes are not evicted by combat chatter.
  const wins = new Map<string,AudioBuffer>()
  // Predecode only this captain's upcoming result call. A separate owner
  // lets flight radio change hands without interrupting the preparation.
  let pending:{url:string;controller:AbortController;ready:Promise<AudioBuffer|undefined>}|undefined
  let preparedFor=''
  function discard(){
    pending?.controller.abort()
    pending=undefined;preparedFor=''
  }
  function prepare(c:AudioContext,url:string){
    if(pending?.url===url)return pending.ready
    pending?.controller.abort()
    const controller=new AbortController()
    const ready=(async()=>{
      try{
        const response=await fetch(assetUrl(url),{signal:controller.signal})
        if(!response.ok||controller.signal.aborted)return
        const buffer=await c.decodeAudioData(await response.arrayBuffer())
        if(controller.signal.aborted)return
        if(wins.size>=2)wins.clear()
        wins.set(url,buffer)
        return buffer
      }catch{/* The result itself can retry a failed warm-up. */}
    })()
    pending={url,controller,ready}
    void ready.then(()=>{if(pending?.controller===controller)pending=undefined})
    return ready
  }
  const volume = () => level && audioService.canPlayConversationVoice() ? clamp(audioService.getVoiceVolume()) * level : 0
  function hush(){
    request?.abort();request=undefined
    if(source){source.onended=null;try{source.stop()}catch{/* Already ended. */}source.disconnect();source=undefined}
  }
  const soundLevel=()=>{
    if(!enabled||document.hidden)return 0
    const audio=audioService.getRhythmAudioState()
    return audio.active?clamp(audio.sfxVolume):0
  }
  function play(kind:FlightFX){
    try{synth.play(ctx,kind,soundLevel()*(source ? .65:1))}catch{/* Silent fallback. */}
  }
  function cancel(){
    serial++;clearTimeout(timer);hush();playing=undefined;show(undefined)
  }
  function stop(){
    cancel();discard();synth.stop()
  }
  function unlock(){
    if(!volume()&&!soundLevel())return
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new AudioContext()
        const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter()
        high.type='highpass';high.frequency.value=210
        low.type='lowpass';low.frequency.value=5100
        gain=ctx.createGain()
        gain.connect(high).connect(low).connect(ctx.destination)
      }
      // Must run inline in the first launch/interaction handler, before fetch.
      if(ctx.state!=='running')void ctx.resume().catch(()=>{})
    }catch{/* Captions remain usable without an audio device. */}
  }
  function cue(event:RescueCue, lines:Line[],step:number){
    if(!lines.length||document.hidden)return
    const now=performance.now()
    unlock()
    if(event==='answer')play('launch')
    if(event==='correct')play('correct')
    if(event===playing)return
    const stage=Math.floor(step/3)
    if(event==='damage'){
      if(playing||now-lastRelay<4300)return
      lastRelay=now
      impacts++
    }
    if(event==='danger'||event==='down'){
      if(playing||now-lastRelay<6400)return
      if(event==='danger'){
        if(warnedAt===stage)return
        warnedAt=stage
      }else{
        if(reloadAt===stage)return
        reloadAt=stage
      }
      lastRelay=now
    }
    // Never cut into the reply or announce a stale call on every key repeat.
    if(event==='correct'&&playing)return
    if(event==='fire'||event==='answer'){
      if(playing||now-lastFire<4800)return
      lastFire=now
      if(event==='fire')call++
    }
    if(event==='intro'){call=impacts=0;lastRelay=lastFire=warnedAt=reloadAt=-1e6}
    clearTimeout(timer);hush();playing=event
    const token=++serial
    function next(){
      if(token!==serial)return
      const line=lines.shift()
      if(!line){playing=undefined;show(undefined);return}
      show(line)
      const start=performance.now()
      const finish=()=>{if(token!==serial)return;if(event==='result')discard();hush();next()}
      // Results are stationary and dismissible. Decode may be much slower
      // than the caption duration on busy devices. Keep a finite watchdog,
      // not a 4-second race between decode and the old caption timer.
      const victory=event==='result'&&!!line.url&&!!ctx&&!!gain&&!!volume()
      const deadline=victory?11000:line.duration
      timer=window.setTimeout(finish,deadline)
      const c=ctx, out=gain
      if(!c||!out||!volume())return
      out.gain.value=volume()
      if(!line.url)return
      const controller=new AbortController()
      request=controller
      const url=line.url
      void (async()=>{
        try{
          let buffer=victory?wins.get(url):cache.get(url)
          if(!buffer&&victory){
            buffer=await prepare(c,url)
            if(!buffer)return
          }
          if(!buffer){
            const response=await fetch(assetUrl(url),{signal:controller.signal})
            if(!response.ok)return
            buffer=await c.decodeAudioData(await response.arrayBuffer())
            if(controller.signal.aborted)return
            if(cache.size>=10)cache.clear()
            cache.set(url,buffer)
          }
          if(token!==serial||controller.signal.aborted||!volume()||document.hidden||c.state!=='running')return
          if(victory&&performance.now()-start>=deadline)return
          const voice=c.createBufferSource()
          voice.buffer=buffer;voice.connect(out);source=voice
          // Leave a full readable beat for the pilot's result subtitle even
          // when the original recording is shorter than four seconds.
          const wait=victory?4000:Math.max(0,1150-(performance.now()-start))
          voice.onended=()=>{
            if(token!==serial||source!==voice)return
            clearTimeout(timer)
            timer=window.setTimeout(finish,Math.max(80,wait-buffer.duration*1000))
          }
          voice.start()
          clearTimeout(timer)
          timer=window.setTimeout(finish,Math.max(wait,buffer.duration*1000)+350)
        }catch{/* Unsupported codec, missing asset or cancelled transfer: use subtitle timer. */}
      })()
    }
    next()
  }
  return {
    say(event:RescueCue,pilot:string,language:LanguageMode|undefined,seed:number,step:number){
      cue(event,rescueTranscript(pilot,event,language,seed,step,call),step)
    },stop,
    resetPilot(){stop();wins.clear()},
    quiet(){
      discard();hush()
      if(!soundLevel())synth.stop()
    },
    setSound(value:boolean){
      enabled=value
      if(!enabled)synth.stop()
      else unlock()
    },
    lesson(){
      if(playing==='danger'||playing==='damage'||playing==='down'||playing==='fire')cancel()
      synth.stop()
    },
    frame(prev:Orbit,next:Orbit,step:number,pilot:string,language:LanguageMode|undefined,seed:number){
      // Radio steps are pairs of questions. The first boss leg shares its
      // radio step with the last approach, so verify the real boss as well.
      if(next.total===1200&&step%3!==0&&!document.hidden){
        const stage=Math.floor(step/3)+1
        const key=pilot+':'+seed+':'+stage
        if(preparedFor!==key&&(step%3===2||prev.objects.some(o=>o.kind==='boss'))&&volume()){
          if(!ctx)unlock()
          preparedFor=key
          const url=rescueTranscript(pilot,'result',language,seed,stage*3)[0]?.url
          if(ctx&&url&&!wins.has(url))void prepare(ctx,url)
        }
      }
      const events=flightSounds(prev,next)
      if(!events||document.hidden)return
      if(events.shot)play('launch')
      if(events.down)play(events.boss?'finish':'pop')
      if(events.danger||events.down){
        const event=events.danger?'danger':'down'
        if(events.danger&&next.total===1200){
          cue('damage',rescueTranscript(pilot,'damage',language,seed,step,impacts),step)
        }else{
          cue(event,rescueTranscript(pilot,event,language,seed,step),step)
        }
      }else if(events.shot&&!playing&&performance.now()-lastFire>=4800&&next.total-next.tick>180){
        // A pilot can answer after the opening exchange even if the button
        // stays down. No queue of calls is allowed to spill into a lesson.
        cue('fire',rescueTranscript(pilot,'fire',language,seed,step,call),step)
      }
    },
    setVolume(v:number){
      level=clamp(v)
      if(!level){discard();hush()}
      else {unlock();if(gain)gain.gain.value=volume()}
    },
    dispose(){
      serial++;clearTimeout(timer);discard();hush();synth.stop();cache.clear();wins.clear()
      if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{})
      ctx=undefined;gain=undefined;playing=undefined
    }
  }
}

const setting='learning_rogue.star-rescue.sfx.v1'
const readSound=()=>{try{return localStorage.getItem(setting)!=='off'}catch{return true}}

export function useRescueRadio(id:string, languageMode?:LanguageMode,seed=1,step=0){
  const [line,setLine]=useState<Line>()
  const [sound,setSound]=useState(readSound)
  const [volume,setLevel]=useState(.65)
  const radio=useRef<ReturnType<typeof makeRadio>|null>(null)
  if(!radio.current)radio.current=makeRadio(setLine,sound)
  const engine=radio.current
  useEffect(()=>{engine.resetPilot()},[engine,id])
  const cue=useCallback((event:RescueCue)=>engine.say(event,id,languageMode,seed,step),[engine,id,languageMode,seed,step])
  const frame=useCallback((a:Orbit,b:Orbit,n:number)=>engine.frame(a,b,n,id,languageMode,seed),[engine,id,languageMode,seed])
  const toggleSound=useCallback(()=>{
    engine.setSound(!sound);setSound(!sound)
    try{localStorage.setItem(setting,sound?'off':'on')}catch{/* This launch only. */}
  },[engine,sound])
  const setVolume=useCallback((v:number)=>{engine.setVolume(v);setLevel(clamp(v))},[engine])
  useEffect(()=>{
    const hide=()=>{if(document.hidden)engine.stop()}
    window.addEventListener('blur',engine.stop)
    window.addEventListener('pagehide',engine.stop)
    window.addEventListener('learning-rogue:sports-voice-muted',engine.quiet)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('blur',engine.stop)
      window.removeEventListener('pagehide',engine.stop)
      window.removeEventListener('learning-rogue:sports-voice-muted',engine.quiet)
      document.removeEventListener('visibilitychange',hide)
      engine.dispose()
    }
  },[engine])
  const speaker=line?.speaker?.startsWith('PL_')?line.speaker:undefined
  const portrait=speaker?assetUrl('sprites/paper-plane/pilots/'+speaker+'.webp'):undefined
  return {cue,stop:engine.stop,volume,setVolume,caption:line?.text??'',sound,toggleSound,frame,
    lesson:engine.lesson,crew:crewFor(seed,step),speaker,portrait,name:line?.name}
}
