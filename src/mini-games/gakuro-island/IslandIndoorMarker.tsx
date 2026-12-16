import {useState} from 'react';
import {islandAvatar,islandHeroName} from './islandHeroes';
import {islandIndoorPortraitUrl} from './islandIndoorAvatar';

/** Places the selected protagonist on the actual walking marker in 2D rooms. */
export function IslandIndoorMarker({avatar:raw,lang,x,z,scale=1}:{avatar:unknown;lang:0|1|2;x:number;z:number;scale?:number}){
 const avatar=islandAvatar(raw),src=islandIndoorPortraitUrl(avatar),[failed,setFailed]=useState<string>();
 const hero=avatar!=='islander',name=hero?islandHeroName(avatar,lang):'';
 return <g transform={`translate(${x} ${z}) scale(${scale})`} data-island-room-avatar={avatar}>
  {hero&&<title>{name}</title>}
  <ellipse cy="9" rx="10" ry="4" fill="#584639" opacity=".3"/>
  {hero&&src&&failed!==src?<image href={src} x="-11" y="-19" width="22" height="29" preserveAspectRatio="xMidYMax meet" onError={()=>setFailed(src)}/>:<>
   <circle cy="3" r="9" fill={hero?'#594778':'#347568'} stroke="#ffefca" strokeWidth="1.5"/>
   {hero?<text x="0" y="6" textAnchor="middle" fill="#fff5de" fontSize="9">{[...name][0]}</text>:<>
    <circle cy="-6" r="7" fill="#e8b78e"/><path d="M-7-8q7-9 14 0l-7 2z" fill="#543b31"/>
   </>}
  </>}
 </g>;
}
