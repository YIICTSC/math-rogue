import {useEffect,useRef,useState} from 'react';
import {KotobaSpeaker} from './chibi';
import {audioService} from '../../services/audioService';
import {playConversationSamples,speakConversation,stopConversationSpeech,conversationSpeechSupported,unlockConversationSpeech} from '../../rpg/conversationSpeech';
import {residentVoiceMoras} from '../../rpg/residentVoiceSynth';
import type {DialogueLine,LearnedWord} from './model';
import type {CharacterId,NpcId} from './data';
import {VOICES,kotobaReading} from './voice';
export function useKotobaVoice({line,characterId,npcId,words,enabled,voiceEnabled,languageMode,utteranceKey}:{line?:DialogueLine;characterId:CharacterId;npcId?:NpcId|null;words:LearnedWord[];enabled:boolean;voiceEnabled:boolean;languageMode:string;utteranceKey:string}){
 const [speaking,setSpeaking]=useState(false),[finished,setFinished]=useState(true),[replayCount,setReplay]=useState(0);
 const [speaker]=useState(()=>new KotobaSpeaker());
 useEffect(()=>()=>speaker.dispose(),[speaker]);
 const generation=useRef(0);const supported=conversationSpeechSupported();
 const reading=line?kotobaReading(line.text.ja,words):null;
 const unreadable=languageMode!=='ENGLISH'&&!!line&&line.speaker!=='narrator'&&(!reading||!residentVoiceMoras(reading));
 useEffect(()=>{const unlock=()=>unlockConversationSpeech(languageMode==='ENGLISH'?'device':'original');window.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('keydown',unlock);return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);};},[languageMode]);
 useEffect(()=>{
  const token=++generation.current;stopConversationSpeech();setSpeaking(false);setFinished(true);
  if(!enabled||!voiceEnabled||!line||line.speaker==='narrator'||document.hidden||unreadable)return;
  setFinished(false);setSpeaking(true);
  const actor=line.speaker==='npc'&&npcId?npcId:characterId;
  const config=VOICES[actor];
  const controller=new AbortController();
  const {signal}=controller;
  const play=async()=>{
    if(languageMode==='ENGLISH') return speakConversation(line.text.en,config,languageMode);
    if(!config.enabled||!audioService.canPlayConversationVoice()) return false;
    const clip=await speaker.render(actor,reading!,signal);
    if(signal.aborted) return false;
    if(clip) return playConversationSamples(()=>clip,signal);
    return speakConversation(reading!,config,languageMode);
  };
  void play().finally(()=>{if(generation.current===token){setSpeaking(false);setFinished(true);}});
  const hide=()=>{if(document.hidden){generation.current++;controller.abort();stopConversationSpeech();setSpeaking(false);setFinished(true);}};
  document.addEventListener('visibilitychange',hide);
  return()=>{generation.current++;controller.abort();stopConversationSpeech();document.removeEventListener('visibilitychange',hide);};
 },[enabled,voiceEnabled,utteranceKey,replayCount,languageMode,characterId,npcId,unreadable,reading,speaker]);
 return {speaking,finished,unreadable,supported,replay:()=>{unlockConversationSpeech();setReplay(n=>n+1);}};
}
