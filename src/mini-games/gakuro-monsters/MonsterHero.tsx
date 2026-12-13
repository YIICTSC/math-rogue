import { useState, type CSSProperties } from 'react'
import { assetUrl } from '../../utils/assetPaths'

export const HERO_ID = 'high-school-caretaker'
export const HERO_ART = 'sprites/high-school/characters/1.webp'
const idle = `sprites/wandering-student/${HERO_ID}.webp`
const walk = `sprites/dungeons1/actions/${HERO_ID}.webp`

type Motion = {dx: number; dy: number; moving: boolean}

// Dungeons 1 sheets: S, N, E, W, SE, SW, NE, NW; only Dungeons 2 swaps SE/SW.
// Do not import the dungeon simulation or write to its shared pose state.
export function heroFacing(dx: number, dy: number) {
  if (dy > 0) return dx > 0 ? 4 : dx < 0 ? 5 : 0
  if (dy < 0) return dx > 0 ? 6 : dx < 0 ? 7 : 1
  return dx < 0 ? 3 : dx > 0 ? 2 : 0
}

const sheet: CSSProperties = {
  position: 'absolute', maxWidth: 'none', maxHeight: 'none',
  imageRendering: 'pixelated', pointerEvents: 'none', userSelect: 'none'
}

export default function MonsterHero({dx, dy, moving}: Motion) {
  const [hasWalk, setWalk] = useState(false)
  const [noIdle, setNoIdle] = useState(false)
  const [noArt, setNoArt] = useState(false)
  const face = heroFacing(dx, dy)
  const stepping = moving && hasWalk
  return <span aria-hidden="true" data-hero={HERO_ID} style={{
    position: 'relative', display: 'block', width: '100%', height: '100%',
    overflow: 'hidden', pointerEvents: 'none'
  }}>
    <style>{`
      @keyframes gm-hero-steps { to { transform: translateY(-25%); } }
      @media (prefers-reduced-motion: no-preference) {
        [data-hero="high-school-caretaker"] > .gm-step { animation: gm-hero-steps 260ms steps(2,end) infinite; }
      }
    `}</style>
    {!noIdle ? <img alt="" draggable={false} src={assetUrl(idle)} onError={() => setNoIdle(true)}
      style={{...sheet, visibility: stepping ? 'hidden' : 'visible', clipPath: face >= 4 ? 'inset(52% 0 0)' : undefined, width:'400%',height:'200%',
        left:`${-(face%4)*100}%`, top: face < 4 ? 0 : '-100%'}} /> :
      !stepping && (!noArt ?
        <img alt="" src={assetUrl(HERO_ART)} onError={() => setNoArt(true)} style={{width:'100%',height:'100%',objectFit:'contain'}}/> :
        <span style={{position:'absolute',inset:'24%',borderRadius:'50%',background:'#208569',border:'3px solid #fff',boxShadow:'0 2px 3px #18252d'}}/>)}
    {/* Scale 96px walk cells 1.5x about center, just like D1. Footline = 96.9% for both sheets. */}
    <img alt="" draggable={false} src={assetUrl(walk)} className={stepping ? 'gm-step' : undefined}
      onLoad={()=>setWalk(true)} onError={()=>setWalk(false)}
      style={{...sheet, visibility: stepping ? 'visible' : 'hidden', width:'1200%',height:'1200%',
        left:`${-25-face*150}%`,top:'-25%'}} />
  </span>
}
