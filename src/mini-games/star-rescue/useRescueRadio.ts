import { useCallback, useEffect, useRef, useState } from 'react'
import type { LanguageMode } from '../../types'
import { assetUrl } from '../../utils/assetPaths'
import { audioService } from '../../services/audioService'
import { PAPER_BRIDGE_LINES, PAPER_VOICE_MS, paperBridgeVoice } from '../../data/paperPlaneBridge'
import { PAPER_BRIDGE_TEXT } from '../../data/paperPlaneBridgeText'
import { DUNGEON_CHRONICLE_VOICE_ACTORS as actors } from '../../data/dungeonChronicleVoiceActors'

export type RescueCue = 'intro' | 'fire' | 'correct' | 'wave' | 'boss' | 'clear'
type Line = { text:string; url?:string; duration:number }
type Brief = 'shoot' | 'equip' | 'ultimate'
// Match the original cast and line rotation in scripts/dungeons-chronicles/prepare-voices.py.
// These shorter calls are preferable to interrupting a bridge line on rapid fire.
const calls: Record<Brief, string[][]> = {
  shoot: [
    ['ねらいは ここ！','Right here!'], ['しゃせん よし！','All clear!'],
    ['そこを とおす！','Through there!'], ['まっすぐに！','Straight ahead!']
  ],
  equip: [
    ['これで いこう。','Ready to go.'], ['にあうかな。','How do I look?'],
    ['たよりにする。','Counting on it.'], ['そなえは できた。','All set.']
  ],
  ultimate: [
    ['この やくそくに！','For our promise!'], ['ここを きりひらく！','Make a way!'],
    ['みんなの あしたへ！','For our future!'], ['いま、ちからを あわせて！','Together, now!']
  ]
}

export function rescueTranscript(id:string, event:RescueCue, language?:LanguageMode): Line[] {
  const en = language === 'ENGLISH'
  const name = (control:boolean) => en ? control ? 'Base: ' : 'Pilot: ' : control ? 'かんせい：' : 'きちょう：'
  const index = actors.findIndex(actor=>actor === id && /^(high-school|magic)-/.test(actor))
  if (event === 'correct') return [{text:name(true)+(en?'Correct!':'せいかい！'), duration:390}]
  if (index < 0) return [] // Never substitute another speaker for an unknown pilot.
  const bridge = (who:string, key:string):Line => {
    const k = who+'/'+key, clip = paperBridgeVoice(who,key)
    const translation = PAPER_BRIDGE_TEXT[k]
    const line = en ? translation?.en : translation?.hira
    return {text:name(who!==id)+(line||PAPER_BRIDGE_LINES[who][key]),url:clip?.path,duration:PAPER_VOICE_MS[k]}
  }
  const pilot = (action:Brief):Line => ({
    text:name(false)+calls[action][index%4][en?1:0],
    url:'sfx/dungeons-chronicles/'+id+'/'+action+'.ogg',duration:2100
  })
  switch(event){
    case 'intro': {
      const key = PAPER_VOICE_MS[id+'/launch'] < PAPER_VOICE_MS[id+'/launch2'] ? 'launch' : 'launch2'
      return [bridge('PL_BROADCAST','launch'),bridge(id,key)]
    }
    case 'fire': return [pilot('shoot')]
    case 'wave': return [bridge('PL_HEALTH','win'),pilot('equip')]
    case 'boss': return [bridge('PL_BROADCAST','ready3'),pilot('ultimate')]
    case 'clear': return [bridge(id,'win2')]
  }
}

const clamp = (n:number) => Number.isFinite(n) ? Math.min(1,Math.max(0,n)) : 0
// Local Web Audio graph only. No speechSynthesis, changes to global volume,
// interruption of other games' audio, or document-wide media controls.
function makeRadio(show:(s:string)=>void) {
  let ctx:AudioContext|undefined, gain:GainNode|undefined
  let source: AudioBufferSourceNode|OscillatorNode|undefined, request:AbortController|undefined
  let level = .65, serial = 0, playing:RescueCue|undefined, lastFire = -Infinity
  let timer:number|undefined
  const cache = new Map<string,AudioBuffer>()
  const volume = () => level && audioService.canPlayConversationVoice() ? clamp(audioService.getVoiceVolume()) * level : 0
  function hush(){
    request?.abort();request=undefined
    if(source){source.onended=null;try{source.stop()}catch{/* Already ended. */}source.disconnect();source=undefined}
  }
  function stop(){
    serial++;clearTimeout(timer);hush();playing=undefined;lastFire=-Infinity;show('')
  }
  function unlock(){
    if(!volume())return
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
  function cue(event:RescueCue, lines:Line[]){
    if(!lines.length||document.hidden)return
    const now=performance.now()
    if(event==='fire'&&(playing||now-lastFire<4200))return
    // Success is already visible in the HUD. Never cut a line or announce a stale success.
    if(event==='correct'&&playing)return
    if(event===playing)return
    if(event==='fire')lastFire=now
    clearTimeout(timer);hush();playing=event
    const token=++serial
    unlock()
    function next(){
      if(token!==serial)return
      const line=lines.shift()
      if(!line){playing=undefined;show('');return}
      show(line.text)
      const start=performance.now()
      const finish=()=>{if(token!==serial)return;hush();next()}
      timer=window.setTimeout(finish,line.duration)
      const c=ctx, out=gain
      if(!c||!out||!volume())return
      out.gain.value=volume()
      if(!line.url){
        // Two-note rescue confirmation. Keep the on-screen line if sound is off.
        try{
          const ping=c.createOscillator(),env=c.createGain(),t=c.currentTime
          ping.frequency.value=660;ping.frequency.setValueAtTime(880,t+.095)
          env.gain.value=0;env.gain.linearRampToValueAtTime(.12,t+.012);env.gain.linearRampToValueAtTime(0,t+.235)
          ping.connect(env).connect(out);source=ping;ping.start(t);ping.stop(t+.24)
        }catch{/* Captions only. */}
        return
      }
      const controller=new AbortController()
      request=controller
      const url=line.url
      void (async()=>{
        try{
          let buffer=cache.get(url)
          if(!buffer){
            const response=await fetch(assetUrl(url),{signal:controller.signal})
            if(!response.ok)return
            buffer=await c.decodeAudioData(await response.arrayBuffer())
            if(controller.signal.aborted)return
            if(cache.size>=10)cache.clear()
            cache.set(url,buffer)
          }
          if(token!==serial||controller.signal.aborted||!volume()||document.hidden||c.state!=='running')return
          const voice=c.createBufferSource()
          voice.buffer=buffer;voice.connect(out);source=voice
          const wait=Math.max(0,1150-(performance.now()-start))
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
    cue,stop,hush,
    setVolume(v:number){
      level=clamp(v)
      if(!level)hush()
      else {unlock();if(gain)gain.gain.value=volume()}
    },
    dispose(){
      serial++;clearTimeout(timer);hush();cache.clear()
      if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{})
      ctx=undefined;gain=undefined;playing=undefined
    }
  }
}

export function useRescueRadio(id:string, languageMode?:LanguageMode){
  const [caption,setCaption]=useState('')
  const [volume,setLevel]=useState(.65)
  const radio=useRef<ReturnType<typeof makeRadio>|null>(null)
  if(!radio.current)radio.current=makeRadio(setCaption)
  const engine=radio.current
  useEffect(()=>{engine.stop()},[engine,id])
  const cue=useCallback((event:RescueCue)=>engine.cue(event,rescueTranscript(id,event,languageMode)),[engine,id,languageMode])
  const setVolume=useCallback((v:number)=>{engine.setVolume(v);setLevel(clamp(v))},[engine])
  useEffect(()=>{
    const hide=()=>{if(document.hidden)engine.stop()}
    window.addEventListener('blur',engine.stop)
    window.addEventListener('pagehide',engine.stop)
    window.addEventListener('learning-rogue:sports-voice-muted',engine.hush)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('blur',engine.stop)
      window.removeEventListener('pagehide',engine.stop)
      window.removeEventListener('learning-rogue:sports-voice-muted',engine.hush)
      document.removeEventListener('visibilitychange',hide)
      engine.dispose()
    }
  },[engine])
  return {cue,stop:engine.stop,volume,setVolume,caption}
}
