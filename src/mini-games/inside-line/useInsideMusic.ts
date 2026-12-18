import {useEffect,useRef} from 'react';
import {audioService,type BgmPlaybackOptions} from '../../services/audioService';
import {insideMusicCue} from './insideMusic';
import type {Phase} from './insideMatch';

const options:BgmPlaybackOptions={mode:'NEW',theme:'elementary'};
const title=insideMusicCue('entry');
const titleOptions:BgmPlaybackOptions={...options,mode:'OLD'};
function directPreferences(){
 try{
  const settings=JSON.parse(localStorage.getItem('pixel_spire_app_settings_v1')||'null');
  const mode=settings?.bgmMode??localStorage.getItem('pixel_spire_bgm_mode_v1');
  audioService.setBgmMode(mode==='STUDY'||mode==='OLD'?mode:'NEW');
  if(typeof settings?.seVolume==='number'&&Number.isFinite(settings.seVolume))
    audioService.setSfxVolume(Math.max(0,Math.min(1,settings.seVolume)));
  if(typeof settings?.bgmVolume==='number'&&Number.isFinite(settings.bgmVolume))
    audioService.setBgmVolume(Math.max(0,Math.min(1,settings.bgmVolume)));
 }catch{/* A blocked storage session still gets the regular defaults. */}
}
export function useInsideMusic(direct:boolean,phase:Phase|'entry',found:boolean){
 const scope=useRef<ReturnType<typeof audioService.acquireBgmScene>|null>(null);
 const cue=insideMusicCue(phase,found);
 const selection=phase==='entry'?titleOptions:options;
 useEffect(()=>{
  const unlock=()=>{void audioService.unlockAudio().catch(()=>{});};
  const visibility=()=>{if(document.hidden)audioService.handleAppBackground();else void audioService.handleAppForeground();};
  if(direct){
   directPreferences();
   window.addEventListener('pointerdown',unlock,{capture:true,passive:true});
   window.addEventListener('keydown',unlock,{capture:true});
   document.addEventListener('visibilitychange',visibility);
  }
  const release=audioService.acquireBgmScene(title,titleOptions,28);
  scope.current=release;
  return ()=>{
   scope.current=null;
   release();
   if(direct){
    window.removeEventListener('pointerdown',unlock,true);
    window.removeEventListener('keydown',unlock,true);
    document.removeEventListener('visibilitychange',visibility);
   }
  };
 },[direct]);
 useEffect(()=>{scope.current?.update(cue,selection);},[cue,selection,direct]);
}

/** Notify only on entering this client's own turn, not repeated network snapshots. */
export function useInsideTurnSound(turn:'question'|'answer'|undefined){
 const previous=useRef<typeof turn>(undefined);
 useEffect(()=>{
  if(turn&&previous.current!==turn)audioService.playSound('buff');
  previous.current=turn;
 },[turn]);
}
