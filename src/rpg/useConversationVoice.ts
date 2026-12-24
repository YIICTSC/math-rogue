import {isElementaryProtagonist,rpgProtagonist} from '../three/protagonistCatalog';
import { residentVoiceMoras } from './residentVoiceSynth';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { World } from './engine';
import { socialLineText, type SocialLine } from './social';
import { DEFAULT_CONVERSATION_VOICE, defaultHeroVoice, defaultResidentVoice } from './conversationVoice';
import { speakConversation, stopConversationSpeech, unlockConversationSpeech } from './conversationSpeech';
export default function useConversationVoice(world: World | null, selfId: string, enabled: boolean, language: string) {
  const latest = useRef(world); latest.current = world;
  const allowed = useRef(enabled); allowed.current = enabled;
  const seen = useRef(new Set<string>()), room = useRef(''), generation = useRef(0), unlocked = useRef(false);
  const [line, setLine] = useState<SocialLine>();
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
    if (room.current !== selfId) { room.current = selfId; seen.current = new Set((talks || []).map(t => t.id)); generation.current++; stopConversationSpeech(); setLine(undefined); }
    const pending = (talks || []).filter(t => t.people.includes(selfId) && !seen.current.has(t.id));
    for (const talk of talks || []) seen.current.add(talk.id);
    // Keep a bounded deduplication window, including server history on reconnect.
    seen.current = new Set((talks || []).map(t => t.id));
    const talk = pending.at(-1);
    if (!enabled || !unlocked.current || !talk || Date.now() - talk.at > 5000 || Date.now() < talk.at - 1000) return;
    const token = ++generation.current;
    stopConversationSpeech();
    void (async () => {
      for (const item of talk.lines) {
        if (token !== generation.current) return;
        setLine(item);
        const speaker = latest.current?.players[item.speaker];
        const resident=latest.current?.town?.people[item.speaker];
        const config = speaker?.memory?.conversationVoice || latest.current?.town?.customResidents?.find(r=>r.id===item.speaker)?.voice || (speaker
          ? defaultHeroVoice(speaker.hero?.voice.theme ?? speaker.profile?.visualTheme ?? 'elementary', speaker.hero?.voice.heroId ?? speaker.profile?.character ?? '')
          : resident ? defaultResidentVoice(item.speaker, resident.personality) : DEFAULT_CONVERSATION_VOICE);
        // Respect the actual selected character, not the room theme, gender, or saved voice preset.
        const silent = speaker && isElementaryProtagonist(rpgProtagonist(speaker.profile,Boolean(speaker.hero)));
        if (!silent && (speaker || latest.current?.town?.people[item.speaker]) && config.enabled) {
          const readable = item.speech || item.hiragana || socialLineText(item, language);
          const kana = config.engine !== 'device' ? [item.speech, item.hiragana].find(text => text && residentVoiceMoras(text)) : undefined;
          const completed = await speakConversation(language === 'ENGLISH' ? socialLineText(item, language) : kana || readable, config, language);
          if (!completed) { if (token === generation.current) setLine(undefined); return; }
        } else await new Promise(resolve => setTimeout(resolve, 1600));
        if (token !== generation.current) return;
      }
      setLine(undefined);
    })();
  }, [talks, selfId, enabled, language]);
  useLayoutEffect(() => {
    generation.current++; stopConversationSpeech(); setLine(undefined);
    return () => { generation.current++; stopConversationSpeech(); };
  }, [enabled, language]);
  useEffect(() => {
    const hide = () => { if (document.hidden) { generation.current++; stopConversationSpeech(); setLine(undefined); } };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); generation.current++; stopConversationSpeech(); };
  }, []);
  return line;
}
