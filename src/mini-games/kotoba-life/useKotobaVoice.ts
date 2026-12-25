import {useEffect,useRef,useState} from 'react';
import {KotobaSpeaker} from './chibi';
import {audioService} from '../../services/audioService';
import {playConversationSamples,speakConversation,stopConversationSpeech,conversationSpeechSupported,unlockConversationSpeech} from '../../rpg/conversationSpeech';
import {residentVoiceMoras} from '../../rpg/residentVoiceSynth';
import type {DialogueLine,LearnedWord} from './model';
import type {CharacterId,NpcId} from './data';
import {VOICES,kotobaReading} from './voice';
export function useKotobaVoice({line,characterId,npcId,words,enabled,voiceEnabled,languageMode,utteranceKey}:{line?:DialogueLine;characterId:CharacterId;npcId?:NpcId|null;words:LearnedWord[];enabled:boolean;voiceEnabled:boolean;languageMode:string;utteranceKey:string}){
 const [replayCount,setReplay]=useState(0);
 const [visibility,setVisibility]=useState(()=>({visible:!document.hidden,revision:0}));
 const {visible,revision}=visibility;
 const [result,setResult]=useState<{key:string;phase:'playing'|'finished';played:boolean}>();
 const [speaker]=useState(()=>new KotobaSpeaker());
 useEffect(()=>()=>speaker.dispose(),[speaker]);
 const generation=useRef(0);const supported=conversationSpeechSupported();
 const reading=line?kotobaReading(line.text.ja,words):null;
 const unreadable=languageMode!=='ENGLISH'&&!!line&&line.speaker!=='narrator'&&(!reading||!residentVoiceMoras(reading));
 const key=JSON.stringify([utteranceKey,replayCount,revision,languageMode,characterId,npcId,reading,line?.text.ja,line?.text.en]);
 const eligible=enabled&&visible&&voiceEnabled&&!!line&&line.speaker!=='narrator'&&!unreadable&&supported;
 // Count visibility events even if hide/show are batched in one React render.
 // A cancelled clip must never leave the same utterance pending forever.
 useEffect(()=>{const update=()=>setVisibility(prev=>({visible:!document.hidden,revision:prev.revision+1}));document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 useEffect(()=>{const unlock=()=>unlockConversationSpeech(languageMode==='ENGLISH'?'device':'original');window.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('keydown',unlock);return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);};},[languageMode]);
 useEffect(()=>{
  const token=++generation.current;
  if(!eligible||!line||document.hidden){setResult(undefined);return;}
  stopConversationSpeech();setResult({key,phase:'playing',played:false});
  const actor=line.speaker==='npc'&&npcId?npcId:characterId;
  const config=VOICES[actor];
  const controller=new AbortController();
  const {signal}=controller;
  const play=async()=>{
    if(!config.enabled||!audioService.canPlayConversationVoice()) return false;
    if(languageMode==='ENGLISH') return speakConversation(line.text.en,config,languageMode);
    const clip=await speaker.render(actor,reading!,signal,line.text.ja);
    if(signal.aborted) return false;
    if(clip) return playConversationSamples(()=>clip,signal);
    return speakConversation(reading!,config,languageMode);
  };
  void play().catch(()=>false).then(played=>{if(generation.current===token&&!signal.aborted)setResult({key,phase:'finished',played});});
  const hide=()=>{if(document.hidden){generation.current++;controller.abort();stopConversationSpeech();setResult(undefined);}};
  document.addEventListener('visibilitychange',hide);
  return()=>{generation.current++;controller.abort();stopConversationSpeech();document.removeEventListener('visibilitychange',hide);};
 },[eligible,key,speaker]);
 // A completion issued by the old line must never mark the new line as read.
 const matching=result?.key===key;
 const phase=!eligible?'idle':matching?(result?.phase??'pending'):'pending';
 return {phase,speaking:phase==='playing',finished:phase==='idle'||phase==='finished',played:eligible&&matching&&!!result?.played,visible,unreadable,supported,replay:()=>{unlockConversationSpeech(languageMode==='ENGLISH'?'device':'original');setReplay(n=>n+1);}};
}

