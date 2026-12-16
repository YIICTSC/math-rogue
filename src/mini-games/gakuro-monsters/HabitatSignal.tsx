import React from 'react'
import type {HabitatKind,HabitatSite} from './habitats'
import './habitatSignal.css'

export type HabitatTime='dawn'|'day'|'dusk'|'night'
const details:Record<HabitatKind,readonly[string,string,HabitatTime]> = {
 'dry-fossil':["水が引いた石の道","Dry stone track",'night'], 'sluice-star':["水車と門の星","Wheel and the gate’s star",'dusk'],
 'petal-rune':["花びらの光と石板","Petal light on stone",'night'], 'wing-rune':["羽と水面の逆さ模様","Inverted wing patterns",'dusk'],
 'dew':['朝露','Dew','dawn'], 'leaf-shade':['葉陰','Leaf shade','day'],
 'shade-glow':['木陰の光','Shade glow','night'], 'leaf-litter':['落ち葉','Leaf litter','dusk'],
 'slow-water':['ゆるい波紋','Slow ripples','day'], 'rapids':['白いしぶき','White spray','day'],
 'mineral-seam':['しま模様と鉱石','Striped rock','dusk'], 'burrow-tracks':['三本のつめあと','Three claw marks','day'],
 'lamp-path':['電球を通る線','Path through the lamp','dusk'],
 'return-loop':['電池への帰り道','Return to the battery','day'],
 'cool-pool':['冷たい日陰の岩','Cool shaded rock','dawn'],
 'warm-tracks':['暖かい岩の足あと','Tracks on warm rock','dusk'],
 'snow-stop':['雪だまりの止まり跡','Tracks ending in snow','dawn'], 'frost-bridge':['岸の青い石','Blue stone by the bank','day'],
}

export function habitatAppearance(kind:HabitatKind,time:HabitatTime){
 const [ja,en,peak]=details[kind]
 return {ja,en,peak,highlight:peak===time}
}
const shapes:Record<HabitatKind,React.ReactNode>={
 'dry-fossil':<><path d="M-20 10L-12 7H-3L4 11M-18 4L-12 1H-4"/><rect x="8" y="-2" width="9" height="9"/><path className="gm-habitat-motion" d="M-11-4Q-15-12-6-13Q0-13 2-8Q3-3-2-2Q-7-1-8-5Q-9-9-5-9Q-2-9-3-6"/></>,
 'sluice-star':<><path d="M-20 7L-15 4L-11 8M-19 12L-14 8L-10 12M7 12V-6L17-6V12"/><circle cx="-3" cy="3" r="7"/><path d="M-10 3H4M-3-4V10M-8-2L2 8M2-2L-8 8"/><path className="gm-habitat-motion" d="M12-5L16 0L12 5L8 0Z" fill="#f8dc92"/></>,
 'petal-rune':<><path d="M-18 10L-12 1H12L18 10Z" fill="#52446b"/><path d="M-9-3Q-19-8-11-13Q-4-13-2-5M9-3Q19-8 11-13Q4-13 2-5"/><path className="gm-habitat-motion" d="M-4 8L0 2L4 8Z"/></>,
 'wing-rune':<><path d="M-16 0Q-19-9-9-10L1-3L10-10Q19-8 17 0M-20 2H20"/><rect x="-13" y="6" width="5" height="5"/><path className="gm-habitat-motion" d="M2 6H12L7 12Z"/></>,
 'dew':<><path d="M-18 5Q0 0 18 5M-10 10L0 2L10 10"/><path className="gm-habitat-motion" d="M0-14C-4-9-7-5-5-2A5.5 5.5 0 0 0 5-2C7-5 4-9 0-14Z" fill="#a7efff"/></>,
 'leaf-shade':<><path d="M-17 5Q-15-12 10-10Q17 7-6 9ZM-15 6L9-7" fill="#376b4d"/><path className="gm-habitat-motion" d="M-4 0L-5-6M1-2L6 2"/></>,
 'shade-glow':<><path d="M-13 8Q-6-4 0 7Q7-7 14 8"/><g className="gm-habitat-motion"><path d="M-10-11L-7-7L-10-3L-13-7ZM7-14L10-10L7-6L4-10Z" fill="#fff2a0"/></g></>,
 'leaf-litter':<><path d="M-16 6Q-15-8-2-5Q-1 5-16 6ZM1 7Q-3-4 11-7Q19 4 1 7Z" fill="#a46a45"/><path className="gm-habitat-motion" d="M-12 4L-6-2M3 5L10-3M12 8L16 9"/></>,
 'slow-water':<><ellipse cx="0" cy="3" rx="17" ry="8"/><ellipse className="gm-habitat-motion" cx="0" cy="2" rx="9" ry="4"/><circle cy="-5" r="2" fill="currentColor"/></>,
 'rapids':<><path d="M-18 8L-10 1L-3 6L5-3L12 1L18-6M-15 13L-7 8L1 11L7 5L14 6"/><path className="gm-habitat-motion" d="M-8-4L-10-8M0-5L1-10M9-8L13-12"/></>,
 'mineral-seam':<><path d="M-20 11L-17-9L-5-14L6-9L12 7L5 12Z" fill="#594351"/><path d="M-17 1L-4-8M-17 7L2-5M-9 9L5-1"/><ellipse cx="14" cy="10" rx="6" ry="2.4"/><path className="gm-habitat-motion" d="M14-6L17-1L14 4L11-1Z" fill="#ffc264"/></>,
 'burrow-tracks':<><path d="M-19 8C-14 8-11-1-5-4C1-7 6-6 11-1L17 8Z" fill="#62432f"/><path d="M-13 12L-5 5M-5 13L3 6M3 14L11 7"/><path className="gm-habitat-motion" d="M-6-7L-8-10M2-9V-13M9-7L12-10"/></>,
 'lamp-path':<><path d="M-19 2H-11L-4-7H-1M7-7H11L15 2H20M-11 2L-7 9H11L15 2" /><path d="M0-7H6M1-5L2-3H4L5-5"/><circle cx="3" cy="-7" r="4" fill="#9e6020"/><path className="gm-habitat-motion" d="M2-13V-15M8-11L10-13" /></>,
 'return-loop':<><path d="M-5-8H-15Q-19-8-19-3V6Q-19 10-15 10H14Q18 10 18 6V-4Q18-8 14-8H5M-10 2H-4M1 2H8M-3-13V-3M3-11V-5"/><circle cx="-14" cy="7" r=".8" fill="currentColor"/><circle cx="-9" cy="7" r=".8" fill="currentColor"/><circle cx="10" cy="7" r=".8" fill="currentColor"/></>,
 'cool-pool':<><ellipse cx="1" cy="8" rx="19" ry="5"/><path d="M-15 6L-10-2L-2-5L3 6Z" fill="#365161"/><path className="gm-habitat-motion" d="M9 3Q5 0 10-3Q14-5 10-8M15 3Q12 0 16-3" /></>,
 'warm-tracks':<><path d="M-20 10L-12 4L-3 8L5 3L17 7L20 11Z" fill="#6a473c"/><path d="M-16 3L-12-1L-9 3L-12 6Z" fill="#594942"/><path d="M-4 3L0-1L3 3L0 6Z" fill="#f0cc84"/><path d="M7-3L11-7L14-3L11 0Z" fill="#f0cc84"/><path className="gm-habitat-motion" d="M12-10L14-13" /></>,
 'snow-stop':<><path d="M-20 7L-12 5L-5 6M-20 11L-12 9L-7 10M-4 12Q-5 6 1 4Q5-1 10 3Q17 1 20 11Z" fill="#52728c"/><g className="gm-habitat-motion" fill="#e4f5ff"><ellipse cx="4" cy="7" rx="1.9" ry="1.25"/><ellipse cx="10" cy="8" rx="1.9" ry="1.25"/></g></>,
 'frost-bridge':<><path d="M-11-14Q-16-6-11 0Q-7 7-12 14M10-14Q6-6 11 1Q16 7 10 14" /><path d="M-17-7L-13-5L-14 1L-20 2L-21-2Z" fill="#568cbd"/><path d="M-9 1L8 1L11 7L-8 8Z" fill="#638caa"/><path className="gm-habitat-motion" d="M0-9V-3M-3-6H3"/></>,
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
