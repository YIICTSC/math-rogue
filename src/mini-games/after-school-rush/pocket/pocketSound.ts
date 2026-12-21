import { useEffect, useRef, useState } from 'react';
import { resumeGameAudio, runWhenGameAudioReady } from '../../../services/webAudioSession';
import { nativeDestination, usePocketNativeAudio } from './nativeAudio';

const PREFIX = 'math-rogue-pocket-sound:';
const changed = 'math-rogue-pocket-sound-change';
type Preference = {id:string; enabled:boolean};
export function readPocketSound(id:string) {
  try { return localStorage.getItem(PREFIX+id) !== 'off'; }
  catch { return true; }
}
export function usePocketSoundPreference(id:string) {
  const [enabled, update] = useState(() => readPocketSound(id));
  const current = useRef(enabled);
  function apply(on:boolean) { current.current=on; update(on); }
  useEffect(() => {
    apply(readPocketSound(id));
    const receive = (event:Event) => {
      const pref=(event as CustomEvent<Preference>).detail;
      if(pref?.id===id) apply(pref.enabled);
    };
    const crossTab=(event:StorageEvent)=>{if(event.key===PREFIX+id||event.key===null)apply(readPocketSound(id));};
    window.addEventListener(changed,receive);
    window.addEventListener('storage',crossTab);
    return()=>{window.removeEventListener(changed,receive);window.removeEventListener('storage',crossTab);};
  },[id]);
  const setEnabled=(on:boolean)=>{
    apply(on);
    try { localStorage.setItem(PREFIX+id,on?'on':'off'); } catch { /* Session preference still works. */ }
    window.dispatchEvent(new CustomEvent<Preference>(changed,{detail:{id,enabled:on}}));
  };
  return {enabled,current,setEnabled};
}

export type PocketNote = readonly [hz:number, endHz:number, seconds:number, gain?:number, delay?:number, waveform?:OscillatorType];
const gestures = ['pointerdown','pointerup','touchend','keydown','click'];

/** Per-cabinet effects only. No app tracks and no audio assets are played here. */
export function usePocketEffects(id:string, paused=false, level=1) {
  const pref=usePocketSoundPreference(id);
  const scope=usePocketNativeAudio();
  const live=useRef({paused,level}); live.current={paused,level};
  const context=useRef<AudioContext|null>(null), output=useRef<GainNode|null>(null);
  const canPlay=()=>pref.current.current&&!live.current.paused&&live.current.level>0&&(!scope||scope.canPlayEffects());
  function close(){
    output.current?.disconnect();output.current=null;
    const c=context.current;context.current=null;
    if(c&&c.state!=='closed')void c.close().catch(()=>{});
  }
  function prime(){
    if(!canPlay()||document.hidden)return;
    try {
      const Ctor=window.AudioContext??(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!Ctor)return;
      if(!context.current){
        const c=new Ctor(), bus=c.createGain();
        bus.connect(nativeDestination(scope,c));
        context.current=c;output.current=bus;
        // Always execute the iOS silent prime inside the real activating input.
        void resumeGameAudio(c,true,canPlay);
      } else if(context.current.state!=='running')void resumeGameAudio(context.current,true,canPlay);
    } catch { /* unavailable audio must not affect game input */ }
  }
  function notes(...steps:PocketNote[]){
    const c=context.current,bus=output.current;
    if(!c||!bus||!steps.length||!canPlay())return;
    runWhenGameAudioReady(c,()=>{
      if(c!==context.current)return;
      for(const [from,to,seconds,gain=.05,delay=0,wave='triangle'] of steps){
        try {
          const t=c.currentTime+delay, osc=c.createOscillator(), env=c.createGain();
          osc.type=wave;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+seconds*.65);
          env.gain.setValueAtTime(gain*Math.min(1,live.current.level),t);
          env.gain.exponentialRampToValueAtTime(.0001,t+seconds);
          osc.connect(env).connect(bus);osc.onended=()=>{osc.disconnect();env.disconnect();};osc.start(t);osc.stop(t+seconds+.006);
        } catch { /* stale iOS output; next trusted input will recover */ }
      }
    },canPlay);
  }
  useEffect(()=>{
    const wake=(event:Event)=>{if(event.isTrusted)prime();};
    for(const type of gestures)window.addEventListener(type,wake,{capture:true,passive:true});
    return()=>{for(const type of gestures)window.removeEventListener(type,wake,true);close();};
  },[id,scope]);
  useEffect(()=>{
    // The opening button may still own activation; waiting until a gameplay
    // gesture is the fallback on browsers that revoke it after navigation.
    if(pref.enabled&&!paused&&navigator.userActivation?.isActive)prime();
    if(!pref.enabled)close();
  },[pref.enabled,paused]);
  return {...pref,notes};
}
