import type {VoyageLandmarkKind} from './islandVoyageLandmarks';

/** Shared compact illustration for low-quality maps and enlarged field notes. */
export function IslandVoyageLandmarkArt({kind}:{kind:VoyageLandmarkKind}){
 const stone='#928991',light='#e8cea3',blue='#8ed9ed',violet='#b68bf0',ink='#4c4153',gold='#ffe487';
 switch(kind){
  case 'footprint':return <g fill="#513646" stroke="#f2c399" strokeWidth=".04"><path d="M-.16 .38Q-.39 .19-.33 .05L-.53-.32Q-.50-.45-.38-.40L-.13-.13-.07-.55Q.04-.64.13-.52L.14-.15.42-.43Q.54-.41.55-.28L.31.07Q.36.25.14.40Z"/><circle cy=".12" r=".08" fill="#ecd5b3"/></g>;
  case 'fossilWall':return <g><rect x="-.64" y="-.45" width="1.28" height=".9" rx=".1" fill={ink}/><path d="M-.62-.18.63-.27v.31L-.62.14Z" fill={light}/><path d="M-.62.26.62.14v.18L-.62.38Z" fill={stone}/><path d="M-.38.00-.18-.06.00-.06.20-.11.36-.08m-.55.02-.02.11m.20-.13v.12m.17-.17.04.11" fill="none" stroke="#fff8dd" strokeWidth=".072"/></g>;
  case 'runeArch':case 'gate':return <g><path d="M-.64 .50v-.86l.15-.13h.98l.15.13v.86h-.25v-.73h-.78v.73z" fill={kind==='runeArch'?'#555390':stone} stroke="#eee4c6" strokeWidth=".042"/>{kind==='runeArch'&&<text y="-.294" textAnchor="middle" fill={gold} fontSize=".22">☾ ★ ☾</text>}</g>;
  case 'crystal':return <g stroke="#fae3ff" strokeWidth=".04"><path d="M-.34 .39-.28-.04-.14-.23-.01-.03-.04.49Z" fill={blue}/><path d="M-.16 .28-.15-.29.09-.61.33-.29.25.47Z" fill={violet}/><path d="M.17 .41.25.00.43-.15.55.04.46.47Z" fill={blue}/></g>;
  case 'telescope':return <g><path d="M-.25.46.02-.05.31.46M.02-.02v.53" fill="none" stroke={wood} strokeWidth=".1"/><path d="M-.36.05-.42-.17.46-.49.50-.20Z" fill={blue} stroke="#324959" strokeWidth=".055"/><ellipse cx=".47" cy="-.34" rx=".09" ry=".16" fill="#fff3a9"/></g>;
  case 'starDial':return <g><circle r=".52" fill="#254861" stroke={gold} strokeWidth=".045"/><path d="M0-.38.09-.11.37 0 .11.09 0 .37-.1.1-.38 0-.1-.11Z" fill={gold}/><text y="-.53" textAnchor="middle" fill="#fff" fontSize=".23">N</text></g>;
  case 'lantern':case 'beacon':return <g><rect x="-.075" y="-.45" width=".15" height=".93" fill={stone}/><path d="m-.30-.34.12-.14h.36l.12.14v.36h-.60z" fill={ink}/><rect x="-.22" y="-.33" width=".44" height=".26" rx=".06" fill={gold}/><path d="M-.53-.18h.17m.72 0h.17" stroke={gold} strokeWidth=".05"/></g>;
  case 'tidePool':return <g><ellipse rx=".61" ry=".37" fill={stone} stroke="#e4c69a" strokeWidth=".052"/><ellipse rx=".48" ry=".24" fill="#4a899f"/><path d="M-.3.07Q-.1-.11.07.04Q.21.14.33.00" fill="none" stroke={blue} strokeWidth=".045"/><circle cx=".17" cy="-.055" r=".09" fill="#f9edbd"/></g>;
 }
}
const wood='#745639';
