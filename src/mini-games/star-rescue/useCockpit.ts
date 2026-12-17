import {liveGamepadSurface,readGameplayPad,PAD} from '../../hooks/useGameplayGamepad'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {PointerEvent} from 'react'
import {MIN_X,MAX_X,MIN_Y,MAX_Y} from './flight'
import type {Pace} from './flight'

export type Position={x:number;y:number}
const zero={x:0,y:0}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

export function useCockpit(initial:Position,pace:Pace,enabled:boolean,trigger:()=>void,free=false,releaseFire?:()=>void){
  const [stick,moveStick]=useState(zero)
  const [location,move]=useState({x:initial.x,y:initial.y})
  const pos=useRef(location)
  const keys=useRef(new Set<string>())
  const pointer=useRef<{id:number;target:HTMLDivElement}|null>(null)
  const analog=useRef(zero)
  const frame=useRef(0)
  const last=useRef(0)
  const shoot=useRef(trigger)
  const openSky=useRef(free)
  const releaseShot=useRef(releaseFire)
  const moving=useRef(enabled)
  const speed=useRef(pace)
  useLayoutEffect(()=>{openSky.current=free;releaseShot.current=releaseFire;shoot.current=trigger;moving.current=enabled;speed.current=pace})
  function resetStickPointer(){
    const active=pointer.current
    pointer.current=null;analog.current=zero
    if(active?.target.hasPointerCapture(active.id))active.target.releasePointerCapture(active.id)
  }
  function clear(){
    if(frame.current)cancelAnimationFrame(frame.current)
    frame.current=0
    keys.current.clear();resetStickPointer()
    releaseShot.current?.();moveStick(zero)
  }
  function slide(elapsed:number){
    const k=keys.current
    const dx=Number(k.has('ArrowRight'))-Number(k.has('ArrowLeft'))
    const dy=Number(k.has('ArrowDown'))-Number(k.has('ArrowUp'))
    const {x,y}=k.size?{x:dx,y:dy}:analog.current
    if(k.size)moveStick({x,y})
    const velocity=(speed.current==='calm'?.42:.68)/Math.max(1,Math.hypot(x,y))
    const sky=openSky.current
    pos.current={x:clamp(pos.current.x+x*elapsed*velocity,sky?.13:MIN_X,sky?.87:MAX_X),
      y:clamp(pos.current.y+y*elapsed*velocity,sky?.18:MIN_Y,sky?.84:MAX_Y)}
    move(pos.current)
  }
  function tick(now:number){
    frame.current=0
    if(!moving.current||(!keys.current.size&&pointer.current===null))return
    // Preserve steering speed on slow 3D frames; bound long stalls so a
    // backgrounded or overloaded frame cannot jump across the cockpit.
    slide(Math.max(0,Math.min(.12,(now-last.current)/1000)))
    last.current=now;frame.current=requestAnimationFrame(tick)
  }
  function begin(){
    if(!frame.current){last.current=performance.now();frame.current=requestAnimationFrame(tick)}
  }
  useLayoutEffect(()=>{
    if(!enabled){clear();return}
    const map:Record<string,string>={w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight'}
    const direction=(e:KeyboardEvent)=>map[e.key.toLowerCase()]??e.key
    function key(e:KeyboardEvent){
      if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.key===' '){
        // Leave a focused secondary control accessible by keyboard.
        if(e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-shoot'))return
        e.preventDefault();e.stopPropagation()
        if(!e.repeat)shoot.current()
      }else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(direction(e))){
        e.preventDefault();e.stopPropagation()
        if(e.repeat||keys.current.has(direction(e)))return
        keys.current.add(direction(e))
        if(e.target instanceof HTMLElement)e.target.closest('.sr-root')?.querySelector<HTMLButtonElement>('[data-shoot]')?.focus({preventScroll:true})
        slide(.08);begin()
      }
    }
    function release(e:KeyboardEvent){if(e.key===' ')releaseShot.current?.();if(keys.current.delete(direction(e))&&!keys.current.size)moveStick(analog.current)}
    window.addEventListener('keydown',key,true)
    window.addEventListener('keyup',release,true)
    window.addEventListener('resize',clear)
    window.addEventListener('blur',clear)
    window.addEventListener('pagehide',clear)
    document.addEventListener('fullscreenchange',clear)
    document.addEventListener('visibilitychange',clear)
    return ()=>{
      window.removeEventListener('keydown',key,true)
      window.removeEventListener('keyup',release,true)
      window.removeEventListener('resize',clear)
      window.removeEventListener('blur',clear)
      window.removeEventListener('pagehide',clear)
      document.removeEventListener('fullscreenchange',clear)
      document.removeEventListener('visibilitychange',clear)
      clear()
    }
  },[enabled])

  // A pad already held during the change of scene cannot start a shot.
  // Poll only when a controller is connected, never during a locked lesson.
  useEffect(()=>{
    if(!enabled||typeof navigator.getGamepads!=='function')return
    let timer=0,previous=performance.now(),before:boolean[]|undefined
    let pressing=false,steering=false
    const release=()=>{
      if(pressing)releaseShot.current?.()
      if(steering&&pointer.current===null){analog.current=zero;moveStick(zero)}
      pressing=false;steering=false
    }
    function read(){
      timer=0
      let pad:Gamepad|undefined
      try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')??undefined}catch{release();return}
      if(!pad){release();before=undefined;return}
      const now=performance.now(),live=liveGamepadSurface()
      const state=readGameplayPad(pad,before??[],(now-previous)/1000)
      if(before&&live?.dataset.gamepadLive==='star-rescue'&&moving.current){
        const {buttons,pressed,x,y,dt}=state
        if(pressed[PAD.B]||pressed[PAD.MENU])live.querySelector<HTMLButtonElement>('[data-pause]')?.click()
        else if(pressed[PAD.X]&&!free)live.querySelector<HTMLButtonElement>('[data-hint]')?.click()
        else {
          if(pointer.current===null&&!keys.current.size){
            if(x||y){
              steering=true;analog.current={x,y};moveStick(analog.current);slide(dt)
            }else if(steering){steering=false;analog.current=zero;moveStick(zero)}
          }
          if(pressed[PAD.Y]&&free)live.querySelector<HTMLButtonElement>('[data-sub-fire]')?.click()
          if(pressed[PAD.A]){pressing=true;shoot.current()}
          if(pressing&&!buttons[PAD.A]){pressing=false;releaseShot.current?.()}
        }
      }else release()
      before=state.buttons;previous=now;timer=requestAnimationFrame(read)
    }
    const connect=()=>{if(!timer)read()}
    window.addEventListener('gamepadconnected',connect)
    read()
    return ()=>{
      if(timer)cancelAnimationFrame(timer)
      release()
      window.removeEventListener('gamepadconnected',connect)
    }
  },[enabled,free])

  function steer(e:PointerEvent<HTMLDivElement>){
    if(pointer.current?.id!==e.pointerId)return
    if(e.pointerType==='touch'||e.pointerType==='pen'){
      // Release a finger leaving the actual viewport, not the visible stick.
      // The OS may also interrupt first; pointercancel and blur handle that.
      if(e.clientX<=1||e.clientY<=1||e.clientX>=window.innerWidth-1||e.clientY>=window.innerHeight-1){
        up(e);return
      }
    }
    const box=e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-box.left-box.width/2)/(box.width*.34)
    const y=(e.clientY-box.top-box.height/2)/(box.height*.34)
    const norm=Math.hypot(x,y)
    const scalar=norm<.12?0:1/Math.max(1,norm)
    analog.current={x:x*scalar,y:y*scalar}
    moveStick(analog.current);begin()
  }
  function down(e:PointerEvent<HTMLDivElement>){
    if(!enabled||e.button!==0||pointer.current!==null)return
    e.preventDefault()
    const target=e.currentTarget
    try{target.setPointerCapture(e.pointerId)}catch{return}
    pointer.current={id:e.pointerId,target}
    steer(e)
    slide(.08)
  }
  function up(e:PointerEvent<HTMLDivElement>){
    if(pointer.current?.id!==e.pointerId)return
    resetStickPointer();moveStick(zero)
  }
  function reset(p:Position){clear();pos.current={x:p.x,y:p.y};move(pos.current)}
  return {stick,location,pos,clear,reset,stickProps:{onPointerDown:down,onPointerMove:steer,
    onPointerUp:up,onPointerCancel:up,onLostPointerCapture:up}}
}
