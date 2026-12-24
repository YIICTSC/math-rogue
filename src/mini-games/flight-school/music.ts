import { useEffect, useRef } from 'react';
import { audioService } from '../../services/audioService';
import { createFlightMusicSession, type FlightMusicSelection } from './musicScenes';

export function useFlightMusic({track,theme,asset}:FlightMusicSelection,priority=25){
 const scope=useRef<ReturnType<typeof createFlightMusicSession>|undefined>(undefined);
 useEffect(()=>{
   scope.current??=createFlightMusicSession(
     (type,options,p)=>audioService.acquireBgmScene(type,options,p),
     ()=>audioService.getBgmMode(),priority);
   scope.current.set({track,theme,asset});
 },[track,theme,asset,priority]);
 useEffect(()=>{
   let active=true;
   // Changing global mode can choose a different legacy glider track even
   // while the flight view itself is unchanged. Volume/mute do not restart.
   const unsubscribe=audioService.subscribeNativePocketAudioSettings(
     ()=>queueMicrotask(()=>{if(active)scope.current?.refresh();}));
   return ()=>{active=false;unsubscribe();scope.current?.dispose();scope.current=undefined;};
 },[]);
}
