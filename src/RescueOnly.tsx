import React, { useEffect, useRef, useState } from 'react';
import { useXboxControllerNavigation } from './hooks/useXboxControllerNavigation';
import { deferredScreen } from './utils/deferredScreen';
import { getDailyPlayTime, getLocalDateString, isAssignmentDeadlineActive, saveDailyPlayTime, WEB_PLAY_LIMIT_SECONDS } from './utils/webPlayRules';
import type { AssignmentPayload, LanguageMode } from './types';

// Read only the same local limits/preferences as the main Web app. Do not
// initialize its storage, profile, assignment APIs, timers or debug switches.
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function json(key: string) {
  try { return JSON.parse(read(key) || 'null'); } catch { return null; }
}
const en = read('pixel_spire_language_mode_v1') === 'ENGLISH';
const language: LanguageMode = en ? 'ENGLISH' : read('pixel_spire_language_mode_v1') === 'HIRAGANA' ? 'HIRAGANA' : 'JAPANESE';
function restriction(seconds = getDailyPlayTime()) {
  if (json('learning_rogue_management_profile_v1') || isAssignmentDeadlineActive(json('pixel_spire_current_assignment_v1') as AssignmentPayload | null))
    return en ? 'This link is unavailable during assigned or managed learning.' : 'かだい・がくしゅうかんり中は このリンクから あそべません。';
  if (seconds >= WEB_PLAY_LIMIT_SECONDS)
    return en ? 'Today’s play time is up.' : 'きょうの あそべる じかんは おわりました。';
  return '';
}

function useReady() {
  useEffect(() => {
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event('learning-rogue-ready')));
    return () => cancelAnimationFrame(frame);
  }, []);
}
type StandaloneMode = 'star-rescue' | 'arduboy' | 'inside-line';
function Notice({message,mode}: {message: string;mode:StandaloneMode}) {
  useReady();
  return <div role="status" data-rescue-restricted={mode==='star-rescue'?'':undefined} data-arduboy-restricted={mode==='arduboy'?'':undefined} style={{padding:'2rem',textAlign:'center'}}>
    <h1>{mode==='inside-line'?'インサイドライン':document.title}</h1><p>{message}</p>
  </div>;
}

const Flight = deferredScreen<{onPlayingChange:(playing:boolean)=>void}>(async () => {
  const [{ default: StarRescue }, { audioService }] = await Promise.all([
    import('./mini-games/star-rescue/StarRescue'), import('./services/audioService')
  ]);
  const settings = json('pixel_spire_app_settings_v1');
  const volume = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
  const mode = settings?.bgmMode || read('pixel_spire_bgm_mode_v1');
  audioService.setBgmMode(mode === 'STUDY' || mode === 'OLD' ? mode : 'NEW');
  audioService.setBgmVolume(volume(settings?.bgmVolume));
  audioService.setVoiceVolume(volume(settings?.voiceVolume));
  audioService.setSfxVolume(volume(settings?.seVolume));
  function Game({onPlayingChange}: {onPlayingChange:(playing:boolean)=>void}) {
    useReady();
    useXboxControllerNavigation();
    useEffect(() => {
      const unlock = () => { void audioService.unlockAudio().catch(() => undefined); };
      const visibility = () => {
        if (document.hidden) audioService.handleAppBackground();
        else void audioService.handleAppForeground();
      };
      const gestures = ['pointerdown', 'touchend', 'keydown'];
      for (const key of gestures) window.addEventListener(key, unlock, { capture:true, passive:true });
      document.addEventListener('visibilitychange', visibility);
      return () => {
        for (const key of gestures) window.removeEventListener(key, unlock, true);
        document.removeEventListener('visibilitychange', visibility);
        audioService.stopBGM();
      };
    }, []);
    return <StarRescue languageMode={language} onPlayingChange={onPlayingChange}/>;
  }
  return { default: Game };
}, { startup:true });

const Pocket = deferredScreen<{onPlayingChange:(playing:boolean)=>void}>(async () => {
  const {default: ArduboySimulator} = await import('./mini-games/arduboy/ArduboySimulator');
  function Game({onPlayingChange}: {onPlayingChange:(playing:boolean)=>void}) {
    useReady();
    return <ArduboySimulator languageMode={language} standalone onPlayingChange={onPlayingChange}/>;
  }
  return {default:Game};
}, {startup:true});

const Inside = deferredScreen<{onPlayingChange:(playing:boolean)=>void;inviteCode?:string}>(async () => {
  const {default:InsideLine} = await import('./mini-games/inside-line/InsideLine');
  function Game({onPlayingChange,inviteCode}:{onPlayingChange:(playing:boolean)=>void;inviteCode?:string}) {
    useReady();
    return <InsideLine languageMode={language} direct inviteCode={inviteCode} onPlayingChange={onPlayingChange}/>;
  }
  return {default:Game};
}, {startup:true});

export default function RescueOnly({mode='star-rescue',inviteCode}:{mode?:StandaloneMode;inviteCode?:string}) {
  const [message, setMessage] = useState(() => restriction());
  const [playing, setPlaying] = useState(false);
  const clock = useRef({date:getLocalDateString(), seconds:Number(getDailyPlayTime()) || 0});
  useEffect(() => {
    // The daily allowance is the only host value this entry may write.
    // Re-read before each tick. If another tab spent this second, use its
    // value rather than charging twice or overwriting it with a stale count.
    let observed = Number(getDailyPlayTime()) || 0;
    const check = (tick = false) => {
      const date = getLocalDateString();
      const current = Number(getDailyPlayTime()) || 0;
      const sameDay = clock.current.date === date;
      let seconds = sameDay ? Math.max(current, clock.current.seconds) : current;
      if (tick && playing && !document.hidden && (!sameDay || current <= observed) && !restriction(seconds)) {
        saveDailyPlayTime(++seconds);
      }
      if (tick) observed = seconds;
      clock.current = {date,seconds};
      setMessage(restriction(seconds));
    };
    let active = true;
    const tick = () => { if (active) check(true); };
    const refresh = () => check();
    const timer = window.setInterval(() => {
      if (playing && !document.hidden && navigator.locks) {
        void navigator.locks.request('learning-rogue:daily-play', tick).catch(tick);
      } else check(true);
    }, 1000);
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [playing]);
  const pocket = mode === 'arduboy';
  const inside = mode === 'inside-line';
  const Root = pocket || inside ? 'div' : 'main';
  return <Root data-rescue-only={mode==='star-rescue'?'':undefined} data-inside-only={inside?'':undefined} data-arduboy-only={pocket?'':undefined} style={{height:'100dvh',width:'100%',overflow:'hidden',background:'#07152e',color:'white'}}>
    {message ? <Notice message={message} mode={mode}/> : inside ? <Inside onPlayingChange={setPlaying} inviteCode={inviteCode}/> : pocket ? <Pocket onPlayingChange={setPlaying}/> : <Flight onPlayingChange={setPlaying}/>}
  </Root>;
}
