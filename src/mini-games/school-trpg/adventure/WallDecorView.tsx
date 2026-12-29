import {assetUrl} from '../../../utils/assetPaths';
import {WALL_DECOR,type WallDecorId,type WallFace} from './wallDecor';

export function WallDecorView({art,face,horizontal}:{art:WallDecorId;face:WallFace;horizontal:boolean}){
 const entry=WALL_DECOR[art],painting=entry.type==='painting',portrait=entry.type==='portrait';
 // Screen-readable artwork is projected onto either wall axis. Unlike the
 // masonry mirror, the picture itself is never mirrored by the transform.
 return <g data-wall-decoration={art} data-wall-decoration-face={face} data-wall-decoration-axis={horizontal?'horizontal':'vertical'}
  transform={horizontal?'matrix(1 .5 0 1 -40 0)':'matrix(1 -.5 0 1 0 20)'} pointerEvents="none">
  {portrait?<>
   <rect x="9" y="-38" width="23" height="30" rx=".9" fill="#1f2521" opacity=".56" transform="translate(1.5 1.5)"/>
   <rect x="8.5" y="-38" width="23" height="30" rx=".7" fill="#644326" stroke="#291f1c" strokeWidth=".75"/>
   <rect x="10" y="-36.5" width="20" height="27" fill="#c9a973" stroke="#e6d0a1" strokeWidth=".65"/>
   <image href={assetUrl('sprites/'+entry.art)} x="11" y="-35.5" width="18" height="24" preserveAspectRatio="xMidYMid meet"/>
   <path d="M9 -37h22M9 -37v28" stroke="#e8c689" strokeWidth=".75" fill="none"/>
  </>:painting?<>
   <rect x="4.5" y="-34" width="32" height="23" rx=".9" fill="#1f2521" opacity=".56" transform="translate(1.5 1.5)"/>
   <rect x="4" y="-34" width="32" height="23" rx=".7" fill="#644326" stroke="#291f1c" strokeWidth=".75"/>
   <rect x="5.5" y="-32.5" width="29" height="20" fill="#c9a973" stroke="#e6d0a1" strokeWidth=".65"/>
   <image href={assetUrl('sprites/'+entry.art)} x="7" y="-31.5" width="26" height="18" preserveAspectRatio="xMidYMid slice"/>
   <path d="M5 -33h30M5 -33v21" stroke="#e8c689" strokeWidth=".75" fill="none"/>
  </>:<>
   <path d="M9 -35h22v22l-11 4-11-4z" fill="#283d4b" stroke="#ab8759" strokeWidth=".8"/>
   <path d="M7 -35H33M9 -12l11 4 11-4" stroke="#d7b474" strokeWidth="1.4" fill="none"/>
   <image href={assetUrl('sprites/'+entry.art)} x="10" y="-33.5" width="20" height="20" preserveAspectRatio="xMidYMid meet"/>
  </>}
 </g>;
}
