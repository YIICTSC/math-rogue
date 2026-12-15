import React from 'react'
import type {HabitatKind,HabitatSite} from './habitats'
import './habitatSignal.css'

export type HabitatTime='dawn'|'day'|'dusk'|'night'
const details:Record<HabitatKind,readonly[string,string,HabitatTime]> = {
 'dew':['朝露','Dew','dawn'], 'leaf-shade':['葉陰','Leaf shade','day'],
 'shade-glow':['木陰の光','Shade glow','night'], 'leaf-litter':['落ち葉','Leaf litter','dusk'],
 'slow-water':['ゆるい波紋','Slow ripples','day'], 'rapids':['白いしぶき','White spray','day'],
}

export function habitatAppearance(kind:HabitatKind,time:HabitatTime){
 const [ja,en,peak]=details[kind]
 return {ja,en,peak,highlight:peak===time}
}
const shapes:Record<HabitatKind,React.ReactNode>={
 'dew':<><path d="M-18 5Q0 0 18 5M-10 10L0 2L10 10"/><path className="gm-habitat-motion" d="M0-14C-4-9-7-5-5-2A5.5 5.5 0 0 0 5-2C7-5 4-9 0-14Z" fill="#a7efff"/></>,
 'leaf-shade':<><path d="M-17 5Q-15-12 10-10Q17 7-6 9ZM-15 6L9-7" fill="#376b4d"/><path className="gm-habitat-motion" d="M-4 0L-5-6M1-2L6 2"/></>,
 'shade-glow':<><path d="M-13 8Q-6-4 0 7Q7-7 14 8"/><g className="gm-habitat-motion"><path d="M-10-11L-7-7L-10-3L-13-7ZM7-14L10-10L7-6L4-10Z" fill="#fff2a0"/></g></>,
 'leaf-litter':<><path d="M-16 6Q-15-8-2-5Q-1 5-16 6ZM1 7Q-3-4 11-7Q19 4 1 7Z" fill="#a46a45"/><path className="gm-habitat-motion" d="M-12 4L-6-2M3 5L10-3M12 8L16 9"/></>,
 'slow-water':<><ellipse cx="0" cy="3" rx="17" ry="8"/><ellipse className="gm-habitat-motion" cx="0" cy="2" rx="9" ry="4"/><circle cy="-5" r="2" fill="currentColor"/></>,
 'rapids':<><path d="M-18 8L-10 1L-3 6L5-3L12 1L18-6M-15 13L-7 8L1 11L7 5L14 6"/><path className="gm-habitat-motion" d="M-8-4L-10-8M0-5L1-10M9-8L13-12"/></>,
}

export default function HabitatSignal({site,time,observed=false,english=false,compact=false}:{
 site:HabitatSite;time:HabitatTime;observed?:boolean;english?:boolean;compact?:boolean
}){
 const tone=habitatAppearance(site.kind,time)
 const label=(english?tone.en:tone.ja)+(observed?(english?' · Recorded':' · 記録済み'):'')
 return <span className="gm-habitat-signal" data-kind={site.kind} data-highlight={tone.highlight} data-observed={observed} data-compact={compact} aria-label={label}>
  <svg viewBox="-22 -18 44 36" aria-hidden="true">{shapes[site.kind]}</svg><span className="gm-habitat-caption">{label}</span>
 </span>
}
