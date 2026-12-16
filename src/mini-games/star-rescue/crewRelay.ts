import { battleCalls } from './battleCalls'
import type { LanguageMode } from '../../types'
import { PAPER_BRIDGE_LINES, PAPER_DEPUTY_NAMES, PAPER_DEPUTY_ENGLISH, PAPER_VOICE_MS, paperBridgeVoice } from '../../data/paperPlaneBridge'
import { PAPER_BRIDGE_TEXT } from '../../data/paperPlaneBridgeText'
import { DUNGEON_CHRONICLE_VOICE_ACTORS as actors } from '../../data/dungeonChronicleVoiceActors'

export type RescueCue = 'intro' | 'fire' | 'damage' | 'answer' | 'correct' | 'wave' | 'boss' | 'clear' | 'danger' | 'down' | 'result'
export type Line = { text:string; url?:string; duration:number; speaker?:string; name?:string }
const deputies=Object.keys(PAPER_DEPUTY_NAMES)
// The launch seed is already saved. Use an independent stream, never consume
// a draw from the course, question or gear RNG. A stride coprime to 26 means
// that all four legs have a different first officer, even after a reload.
export function crewFor(seed:number,step:number){
  let value=Math.imul(seed^(seed>>>16),0x7feb352d)
  value=Math.imul(value^(value>>>15),0x846ca68b)
  value=(value^(value>>>16))>>>0
  const stride=[5,7,9,11][value>>>30]
  const stage=Math.floor(Math.max(0,Math.min(11,step))/3)
  return deputies[(value+stage*stride)%deputies.length]
}

// Exact short pilot calls and cast rotation in dungeons-chronicles/prepare-voices.py.
const calls=[
  ['ねらいは ここ！','Right here!'], ['しゃせん よし！','All clear!'],
  ['そこを とおす！','Through there!'], ['まっすぐに！','Straight ahead!']
]
export function rescueTranscript(id:string,event:RescueCue,language?:LanguageMode,seed=1,step=0,call=0):Line[]{
  const en=language==='ENGLISH'
  const index=actors.findIndex(actor=>actor===id&&/^(high-school|magic)-/.test(actor))
  if(index<0)return []
  const officer=crewFor(seed,step)
  const pilotTag=en?'Pilot: ':'きちょう：'
  const crewName=en?PAPER_DEPUTY_ENGLISH[officer]:language==='HIRAGANA'?'のりくみいん':PAPER_DEPUTY_NAMES[officer]
  const bridge=(who:string,key:string):Line=>{
    const k=who+'/'+key,clip=paperBridgeVoice(who,key),translation=PAPER_BRIDGE_TEXT[k]
    const text=(en?translation?.en:translation?.hira)||PAPER_BRIDGE_LINES[who][key]
    return {
      text:(who===id?pilotTag:en?'Crew: ':crewName+'：')+text,
      speaker:who,name:who===id?undefined:crewName,
      url:clip?.path,duration:PAPER_VOICE_MS[k]||2800
    }
  }
  const answer=(request:string,response:string)=>[bridge(id,request),bridge(officer,response)]
  switch(event){
    case 'intro': {
      const shorter=PAPER_VOICE_MS[id+'/launch']<PAPER_VOICE_MS[id+'/launch2']?'launch':'launch2'
      return answer(shorter,(seed&1)?'launch2':'launch')
    }
    case 'wave':return step<6?answer('move2','move'):answer('load','load')
    case 'danger':return answer('move2','move2')
    // A single drone is not the end of a whole mission. Confirm the next shot instead.
    case 'down':return answer('load','ready4')
    case 'boss':return answer('encounter2','ready3')
    case 'result': {
      // V5's completed legs arrive as radio steps 3, 6, 9 and 12. Keep
      // homecoming lines for the end and avoid the next-route variant
      // on the last leg when the same actor has a neutral victory line.
      const last=step>=12
      const alternate=(Math.floor(step/3)+seed)%2===0
      const first=PAPER_BRIDGE_LINES[id].win
      const second=PAPER_BRIDGE_LINES[id].win2
      const usable=(text:string)=>!text.includes(last?'次の航路':'帰ろう')
      const key=usable(second)&&(!usable(first)||alternate)?'win2':'win'
      const line=bridge(id,key)
      return [{...line,duration:Math.max(4000,line.duration)}]
    }
    case 'clear':return answer('win2',(seed&2)?'win':'win2')
    case 'damage':
    case 'fire': {
      // Count accepted calls, not attempts. The two types rotate independently.
      // No draw is consumed from the run, lesson or equipment generator.
      const choices=battleCalls[id]?.filter(s=>s.event===event)
      if(!choices?.length)return []
      const {ja,hira,en:translation,url,duration}=choices[call%choices.length]
      return [{speaker:id,text:pilotTag+(en?translation:language==='HIRAGANA'?hira:ja),url,duration}]
    }
    case 'answer':return [{speaker:id,text:pilotTag+calls[index%4][en?1:0],
      url:'sfx/dungeons-chronicles/'+id+'/shoot.ogg',duration:2100}]
    case 'correct':return [{text:en?'Correct!':'せいかい！',duration:650}]
  }
}
