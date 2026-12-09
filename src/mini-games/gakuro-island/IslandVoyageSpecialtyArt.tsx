import type {VoyageSpecialtyKind} from './islandVoyageSpecialties';

export function IslandVoyageSpecialtyArt({kind,picked=false}:{kind:VoyageSpecialtyKind;picked?:boolean}){
 if(picked)return <g><circle r=".32" fill="#947e72" stroke="#fff7df" strokeWidth=".035"/><path d="m-.13 0 .09 .09 .18-.19" fill="none" stroke="#fff5cc" strokeWidth=".055"/></g>;
 return <g stroke="#543d54" strokeWidth=".04" strokeLinejoin="round">
  <circle cy=".09" r=".38" fill="#fff0b2" stroke="#88625a"/>
  {kind==='apple'?<><path d="M0-.11C-.38-.32-.43.19-.15.29Q-.05.37 0 .31Q.12.37.19.27C.42.06.27-.31 0-.11Z" fill="#e3ae53"/><path d="M0-.10.015-.245Q.13-.37.28-.31Q.23-.22.01-.19" fill="#678953"/></>:
   kind==='wing'?<><ellipse rx=".15" ry=".252" fill="#ac7250"/><path d="M-.02-.23.036-.075-.04.02.013.148M-.14-.10h-.11m.40 0h.11m-.42.17h-.12m.43.0h.13" fill="none"/></>:
   kind==='pollen'?<><path d="M-.15.27.16-.17M-.04.13-.22.018M.05.0.26.061" fill="none" stroke="#518253" strokeWidth=".09"/><circle cx=".17" cy="-.164" r=".115" fill="#e69cad"/><circle cx="-.22" cy=".014" r=".086" fill="#f4b7cb"/></>:
   kind==='mineral'?<><path d="M-.27.14.012-.27.25-.13.14.25-.035.31Z" fill="#afc8cb"/><path d="M-.21.107.079-.056.217-.087M-.17.19.151.02M.014-.247.059-.053.04.25" fill="none" stroke="#fffaf0"/></>:
   <><rect width=".47" height=".45" x="-.235" y="-.225" rx=".07" fill="#e9c297"/><path d="M-.17-.035Q-.14-.21 0-.21Q.14-.21.168-.035Q.07.016 0-.002Q-.09.016-.17-.035ZM0 .003v.17m-.081-.006h.162" fill="none" stroke="#764341" strokeWidth=".052"/><path d="M-.124.099v.038m.237-.038v.035" stroke="#764341"/></>}
 </g>;
}
