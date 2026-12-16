import {memo} from 'react'
import type {Wing} from './orbitPhysics'

// Original high-contrast silhouettes. All use the same collision ellipse as
// a basic drone. Secondary markings disambiguate shapes even in grayscale.
const shapes={
  moth:['#91ffdf','M50 30 Q5 -3 5 29 Q4 53 34 51 Q1 81 23 92 L50 71 77 92 Q99 81 66 51 Q96 53 95 29 Q95 -3 50 30Z',
    'M26 32 41 44 26 48 M74 32 59 44 74 48 M50 14 V80'],
  shell:['#f3c575','M50 4 81 14 94 39 85 75 50 96 15 75 6 39 19 14Z',
    'M11 41 50 19 89 41 M16 60 50 81 84 60 M50 20V79'],
  dart:['#ff8868','M50 96 5 21 42 34 50 6 58 34 95 21Z',
    'M24 35 50 74 76 35'],
  turret:['#e7a4ff','M26 10H74L91 27V86H67V68H33V86H9V27Z',
    'M23 76V31H77V76 M40 18H60'],
  satellite:['#8cc9ff','M48 19 62 33 89 8 96 17 72 43 81 59 61 80 45 71 18 95 7 87 32 58 20 45Z',
    'M30 43 52 28 71 51 50 72Z M17 20 26 29 M72 73 82 83'],
  kite:['#e7fd76','M5 48 28 12 50 34 72 12 95 48 72 85 50 65 28 85Z',
    'M30 25 20 48 30 71 M70 25 80 48 70 71'],
  diver:['#ffb14d','M50 95 20 66 5 5 35 30 50 10 65 30 95 5 80 66Z',
    'M19 30 31 63 50 80 69 63 81 30'],
  porter:['#8af4ff','M5 24H30V11H70V24H95V75H76V88H24V75H5Z',
    'M24 27 V69H76V27 M8 43H22 M78 43H92']
} as const

export default memo(function WingDrone({wing,hp}:{wing:Wing;hp:number}){
  const [color,outline,marks]=shapes[wing]
  return <svg data-enemy={wing} viewBox="0 0 100 100" style={{display:'block',width:'100%',height:'100%'}}
    strokeLinejoin="round" strokeLinecap="round">
    <path d={outline} fill={color} stroke="#fff" strokeWidth="5"/>
    <path d={marks} stroke="#241c54" strokeWidth="8" fill="none"/>
    <ellipse cx="50" cy="47" rx="20" ry="14" fill="#291738" stroke="#fff" strokeWidth="4"/>
    <circle cx="50" cy="46" r="7" fill="#ff6f7e"/>
    <path d="M46 43h5" stroke="#fff" strokeWidth="4"/>
    {wing==='shell'&&Array.from({length:hp},(_,i)=><rect key={i} x={26+i*17} y="68" width="14" height="9" rx="2" fill="#fff8b4" stroke="#48223c" strokeWidth="3"/>)}
  </svg>
})
