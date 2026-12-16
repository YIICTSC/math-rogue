import {useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import {audioService,type BgmPlaybackOptions} from '../../services/audioService'

export type RescueMusicScene='title'|'calm'|'storm'|'vein'|'boss'|'study'|'ending'|'pause'
type Bus=Pick<typeof audioService,'acquireBgmScene'|'acquireBgmSilence'|'setBgmDuckMultiplier'>
type Track='paper_plane_setup'|'star_tide_sky'|'paper_plane_battle'|'victory'
const key='learning_rogue.star-rescue.music.v1'
const read=()=>{try{return localStorage.getItem(key)!=='off'}catch{return true}}
const subscribe=(change:()=>void)=>audioService.subscribeBgmEnabled(change)
const available=()=>audioService.getBgmMode()!=='STUDY'&&audioService.getBgmVolume()>0

// One lease per game. Math is a quiet passage of the same track, not a new
// request on each question. Do not pause the shared context (SFX use it too).
export function createRescueScore(bus:Bus){
  let lease:ReturnType<Bus['acquireBgmScene']>|undefined
  let unsilence:(()=>void)|undefined
  let track:Track='star_tide_sky', last='', level=1
  function duck(n:number){
    if(n!==level){level=n;bus.setBgmDuckMultiplier(n)}
  }
  function update(scene:RescueMusicScene,enabled:boolean,speaking:boolean){
    if(scene==='pause'){
      unsilence??=bus.acquireBgmSilence()
      if(lease&&enabled)return
      enabled=false
    }
    if(scene==='title')track='paper_plane_setup'
    else if(scene==='ending')track='victory'
    else if(scene==='boss')track='paper_plane_battle'
    else if(scene!=='pause'&&scene!=='study')track='star_tide_sky'
    else if(scene==='study'&&track!=='paper_plane_battle')track='star_tide_sky'
    const volume=scene==='study'?(track==='paper_plane_battle' ? .075 : .16):
      track==='paper_plane_battle' ? .52 : track==='victory' ? .68 : .74
    // STUDY is the host's silent mode. Keep ownership even when disabled,
    // so a delayed menu playback cannot become audible in this game.
    const next=enabled?track:'silent'
    if(enabled)duck(volume*(speaking ? .5 : 1))
    if(next!==last){
      const options:BgmPlaybackOptions={
        mode:enabled?'NEW':'STUDY',
        theme:track==='star_tide_sky'?'star-tide':'elementary'
      }
      if(lease)lease.update(track,options)
      else lease=bus.acquireBgmScene(track,options,35)
      last=next
    }
    if(!enabled)duck(1)
    if(scene!=='pause'&&unsilence){unsilence();unsilence=undefined}
  }
  function dispose(){
    lease?.();lease=undefined;last=''
    duck(1)
    unsilence?.();unsilence=undefined
  }
  return {update,dispose}
}

export function useRescueMusic(scene:RescueMusicScene,speaking:boolean){
  const [wanted,setWanted]=useState(read)
  const allowed=useSyncExternalStore(subscribe,available,()=>false)
  const enabled=wanted&&allowed
  const owner=useRef<ReturnType<typeof createRescueScore>|null>(null)
  useLayoutEffect(()=>()=>{
    owner.current?.dispose()
    owner.current=null
  },[])
  useEffect(()=>{
    // Queue after passive effects so StrictMode can cancel its probe first.
    let current=true
    queueMicrotask(()=>{
      if(!current)return
      owner.current??=createRescueScore(audioService)
      owner.current.update(scene,enabled,speaking)
    })
    return ()=>{current=false}
  },[scene,enabled,speaking])
  function toggle(){
    if(!allowed)return
    setWanted(!wanted)
    try{localStorage.setItem(key,wanted?'off':'on')}catch{/* session only */}
  }
  return {enabled,available:allowed,toggle}
}
