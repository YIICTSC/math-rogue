import {useCallback,useEffect,useRef,useState} from 'react';
import {KotobaSpeaker,type TutorialAccentScope} from '../kotoba-life/chibi';
import {playConversationSamples,unlockConversationSpeech} from '../../rpg/conversationSpeech';
import {audioService} from '../../services/audioService';
import {tutorialHosts,type TutorialHostId} from './tutorialHosts';
const KEY='learning-rogue:card-club-tutorial:voice:v1';
export const primeTutorialVoice=()=>{unlockConversationSpeech('original');}
type VoiceState='idle'|'preparing'|'speaking'|'unavailable'|'muted';
export function useTutorialVoice(host:TutorialHostId,reading:string,context?:string,accentScope?:TutorialAccentScope){
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(KEY)!=='0';}catch{return true;}});
 const [state,setState]=useState<VoiceState>('idle');
 const [replay,setReplay]=useState(0);
 const speaker=useRef<KotobaSpeaker|null>(null);
 const active=useRef<{controller:AbortController,rendering:boolean}|null>(null);
 const stop=useCallback(()=>{
  const job=active.current;
  if(job){active.current=null;job.controller.abort();if(job.rendering){speaker.current?.dispose();speaker.current=null;}}
 },[]);
 useEffect(()=>()=>{stop();speaker.current?.dispose();speaker.current=null;},[stop]);
 useEffect(()=>{
  stop();
  if(!enabled||!audioService.canPlayConversationVoice()||document.hidden){setState('muted');return;}
  const job={controller:new AbortController(),rendering:true};active.current=job;
  const signal=job.controller.signal;
  const info=tutorialHosts[host];setState('preparing');
  const cancelIfMuted=()=>{if(!audioService.canPlayConversationVoice()||document.hidden){stop();setState('muted');}};
  const watch=setInterval(cancelIfMuted,75);
  window.addEventListener('learning-rogue:sports-voice-muted',cancelIfMuted);
  document.addEventListener('visibilitychange',cancelIfMuted);
  const run=async()=>{
   try{
    const engine=speaker.current??=new KotobaSpeaker();
    const clip=await engine.render(info.actor,reading,signal,context,accentScope);
    job.rendering=false;
    if(signal.aborted||active.current!==job)return;
    if(!clip||!clip.audio.length||!clip.sampleRate){setState('unavailable');return;}
    if(!audioService.canPlayConversationVoice()||document.hidden){setState('muted');return;}
    setState('speaking');
    const rate='rate' in info?info.rate:1;
    const complete=await playConversationSamples(()=>({...clip,rate:clip.rate*rate}),signal);
    if(!signal.aborted&&active.current===job)setState(complete?'idle':audioService.canPlayConversationVoice()?'unavailable':'muted');
   }catch{if(!signal.aborted&&active.current===job)setState('unavailable');}
   finally{if(active.current===job)active.current=null;}
  };
  void run();
  return ()=>{clearInterval(watch);window.removeEventListener('learning-rogue:sports-voice-muted',cancelIfMuted);document.removeEventListener('visibilitychange',cancelIfMuted);if(active.current===job)stop();};
 },[host,reading,context,accentScope,enabled,replay,stop]);
 function toggle(){primeTutorialVoice();stop();setEnabled(old=>{const next=!old;try{localStorage.setItem(KEY,next?'1':'0');}catch{}return next;});}
 function replayLine(){primeTutorialVoice();stop();setReplay(x=>x+1);}
 return {enabled,state,toggle,replayLine,stop};
}
