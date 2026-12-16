import type { Orbit } from './orbitPhysics'

export type FlightFX='launch'|'pop'|'finish'|'correct'

// Only new objects or a confirmed change in the physics counters are audible.
// A held button during cooldown, hit flash or resumed frame must not chirp.
export function flightSounds(a:Orbit,b:Orbit){
  if(a.tick>=b.tick)return
  const shot=b.next>a.next&&b.objects.some(o=>o.id>=a.next&&o.kind==='bolt')
  const down=b.down>a.down
  const boss=down&&a.objects.some(o=>o.kind==='boss')&&!b.objects.some(o=>o.kind==='boss')
  const danger=b.hits>a.hits
  if(shot||down||danger)return {shot,down,boss,danger}
}

// Hand-authored pastel synth tones. Frequencies in Hz, offsets and tails in s.
// Each shot has a quick rising charge and a softer falling glissando.
// The low "pop" resolves to a small bell; a boss adds a high fifth.
type Tone=[OscillatorType,number,number,number,number,number]
const notes:Record<FlightFX,Tone[]>={
  launch:[['sine',400,1130,.032,0,.060],['triangle',840,255,.083,.018,.052]],
  pop:[['sine',244,68,.161,0,.120],['sine',740,988,.136,.035,.047]],
  finish:[['sine',226,56,.260,0,.130],['triangle',493,659,.205,.033,.057],['sine',880,988,.187,.120,.045]],
  correct:[['sine',660,660,.116,0,.063],['sine',880,880,.154,.095,.063]]
}
export function makeStarSounds(){
  const voices=new Set<OscillatorNode>()
  const last=new Map<FlightFX,number>()
  function stop(){
    for(const voice of voices){
      voice.onended=null
      try{voice.stop()}catch{/* already finished */}
      voice.disconnect()
    }
    voices.clear();last.clear()
  }
  function play(c:AudioContext|undefined,kind:FlightFX,level:number){
    if(!c||c.state!=='running'||!Number.isFinite(level)||level<=0)return
    const now=c.currentTime
    if(now-(last.get(kind)??-Infinity)<(kind==='launch'?.09:.16))return
    if(voices.size+notes[kind].length>8){
      if(kind==='finish')stop()
      else return
    }
    last.set(kind,now)
    for(const [type,from,to,length,delay,gain] of notes[kind]){
      const t=now+delay
      const note=c.createOscillator(),env=c.createGain()
      note.type=type;note.frequency.setValueAtTime(from,t)
      note.frequency.exponentialRampToValueAtTime(to,t+length)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(gain*Math.min(1,level),t+.005)
      env.gain.exponentialRampToValueAtTime(.00001,t+length)
      env.gain.linearRampToValueAtTime(0,t+length+.003)
      note.connect(env).connect(c.destination)
      voices.add(note)
      note.onended=()=>{note.disconnect();env.disconnect();voices.delete(note)}
      note.start(t);note.stop(t+length+.004)
    }
  }
  return {play,stop}
}
