import {isElementaryProtagonist,rpgProtagonist} from '../three/protagonistCatalog';
import { residentVoiceMoras } from './residentVoiceSynth';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { World } from './engine';
import { socialLineText, type SocialLine } from './social';
import { DEFAULT_CONVERSATION_VOICE, defaultHeroVoice, defaultResidentVoice } from './conversationVoice';
import { speakConversation, stopConversationSpeech, unlockConversationSpeech } from './conversationSpeech';
import { residentAccentScope, residentChibiProfile, ResidentChibiSpeaker, speakResidentChibi } from './residentChibi';

function holdCaption(signal:AbortSignal){
  return new Promise<void>(resolve=>{
    if(signal.aborted)return resolve();
    const finish=()=>{clearTimeout(timer);signal.removeEventListener('abort',finish);resolve();};
    const timer=setTimeout(finish,1600);
    signal.addEventListener('abort',finish,{once:true});
  });
}
export default function useConversationVoice(world: World | null, selfId: string, enabled: boolean, language: string, encounterTarget?:string|null, session?:object|null) {
  const latest = useRef(world); latest.current = world;
  const allowed = useRef(enabled); allowed.current = enabled;
  const seen = useRef(new Set<string>()), room = useRef<{id:string;session?:object|null}>({id:''}), unlocked = useRef(false);
  const playing=useRef<AbortController|null>(null);
  const engine=useRef<ResidentChibiSpeaker|null>(null);
  const encounter=useRef(encounterTarget);
  const closedEncounter=useRef<{target:string;at:number}|undefined>(undefined);
  const [line, setLine] = useState<SocialLine>();
  function stop(){
    if(playing.current){
      playing.current.abort();
      playing.current=null;
      stopConversationSpeech();
    }
  }
  useEffect(() => {
    const unlock = () => {
      if (!allowed.current || document.hidden) return;
      unlocked.current = true;
      const explicitDevice=Object.values(latest.current?.players||{}).some(p=>p.memory?.conversationVoice?.engine==='device')||latest.current?.town?.customResidents?.some(r=>r.voice?.engine==='device');
      unlockConversationSpeech(language==='ENGLISH'||explicitDevice?'device':'original');
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  }, [language]);
  const talks = world?.social?.talks;
  useEffect(() => {
    if (room.current.id !== selfId || room.current.session!==session) {
      room.current = {id:selfId,session};
      seen.current = new Set((talks || []).map(t => t.id));
      closedEncounter.current=undefined;
      stop(); setLine(undefined);
    }
    const pending = (talks || []).filter(t => t.people.includes(selfId) && !seen.current.has(t.id));
    // Keep a bounded deduplication window, including server history on reconnect.
    seen.current = new Set((talks || []).map(t => t.id));
    const talk = pending.at(-1);
    if (!enabled || !unlocked.current || !talk || document.hidden || Date.now() - talk.at > 5000 || Date.now() < talk.at - 1000) return;
    // A delayed host reply for a just-closed encounter must never start reading
    // on the map. Other conversations (including family) keep their old route.
    const closed=closedEncounter.current;
    if(encounterTarget && !talk.people.includes(encounterTarget))return;
    if(!encounterTarget && closed && talk.people.includes(closed.target) && talk.at <= closed.at+1000 && Date.now()-closed.at<5000)return;
    stop();
    const controller=new AbortController(), signal=controller.signal;
    playing.current=controller;
    const current=()=>playing.current===controller&&!signal.aborted;
    void (async () => {
      for (const item of talk.lines) {
        if (!current()) return;
        setLine(item);
        const speaker = latest.current?.players[item.speaker];
        const town=latest.current?.town;
        const resident=town?.people[item.speaker];
        const custom=town?.customResidents?.find(r=>r.id===item.speaker);
        const config = speaker?.memory?.conversationVoice || custom?.voice || (speaker
          ? defaultHeroVoice(speaker.hero?.voice.theme ?? speaker.profile?.visualTheme ?? 'elementary', speaker.hero?.voice.heroId ?? speaker.profile?.character ?? '')
          : resident ? defaultResidentVoice(item.speaker, resident.personality) : DEFAULT_CONVERSATION_VOICE);
        // Respect the actual selected character, not the room theme, gender, or saved voice preset.
        const silent = speaker && isElementaryProtagonist(rpgProtagonist(speaker.profile,Boolean(speaker.hero)));
        if (silent || (!speaker&&!resident) || !config.enabled) await holdCaption(signal);
        else if (!speaker && resident && custom?.voice?.engine!=='device') {
          engine.current??=new ResidentChibiSpeaker();
          const family=!!town?.families?.some(f=>f.id===item.speaker);
          // Only the authored canon cast gets the new exact dictionary scope.
          // Created residents, families and learned text retain the previous fallback.
          const accentScope=residentAccentScope(item.speaker,custom,family);
          const result=await speakResidentChibi(engine.current,residentChibiProfile(item.speaker,resident.personality,custom,family),item,signal,accentScope);
          if(result==='cancelled')return;
          // On a model/reading failure keep the text and continue, but never
          // substitute the former mechanical voice for a Chibi resident.
          if(result==='unavailable')await holdCaption(signal);
        } else {
          // Preserve player settings, including explicit device speech for a
          // user-created resident. The built-in cast no longer uses this path.
          const readable = item.speech || item.hiragana || socialLineText(item, language);
          const kana = config.engine !== 'device' ? [item.speech, item.hiragana].find(text => text && residentVoiceMoras(text)) : undefined;
          const completed = await speakConversation(language === 'ENGLISH' ? socialLineText(item, language) : kana || readable, config, language);
          if (!completed) return;
        }
        if (!current()) return;
      }
    })().catch(()=>{/* A voice renderer failure must not interrupt the game. */}).finally(()=>{
      if(current()) { playing.current=null;setLine(undefined); }
    });
  }, [talks, selfId, enabled, language, encounterTarget, session]);
  useLayoutEffect(() => {
    if(encounter.current!==encounterTarget){
      if(encounter.current)closedEncounter.current={target:encounter.current,at:Date.now()};
      encounter.current=encounterTarget;
      if(encounterTarget)closedEncounter.current=undefined;
    }
    stop();setLine(undefined);
    return stop;
  }, [enabled, language, encounterTarget, session]);
  useEffect(() => {
    const hide = () => { if (document.hidden) { stop(); setLine(undefined); } };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide);stop();engine.current?.dispose();engine.current=null; };
  }, []);
  return line;
}
