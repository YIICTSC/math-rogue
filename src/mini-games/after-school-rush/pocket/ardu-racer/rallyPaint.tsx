import {lcdKanaWidth,lcdKanaPath,hasLcdKana} from '../lcdKana';
import type {RallyFrame,Track} from './rallyPort';
export type Language='ja'|'en';
export type Mode='intro'|'select'|'count'|'drive'|'pause'|'clear'|'timeout'|'loading'|'error';
export type Palette='original'|'pocket';
export const rallyWords={
 intro:['スタート','START'],select:['コース','COURSE'],count:['よーい','READY'],pause:['ていし','PAUSED'],
 clear:['クリア','CLEAR'],timeout:['おしまい','TIME OUT'],loading:['よみこみ','LOADING'],error:['もういちど','RETRY'],
} as const;
export const missingRallyKana=()=>Object.values(rallyWords).filter(([j])=>!hasLcdKana(j)).map(([j])=>j);
const schemes=[
 ['#263b32','#9ec2a3','#80ae77','#ffd18f','#b2e2e5'],['#253746','#b4c6d2','#7998aa','#eeb387','#a4d3ea'],
 ['#2b2b3e','#c3bad5','#9695b2','#e9b180','#cfb2ec'],['#3a3929','#d1cba4','#aca579','#ffe391','#a2e3d3'],
 ['#323342','#c4c4dc','#979cba','#ffe6ab','#a9d6ff'],['#3b302d','#e0c9ba','#bf9f8e','#ffe48b','#b8e6c5'],
];
const round=(v:number)=>Number(v.toFixed(2));
export function formatClock(ms:number){return (Math.floor(ms/100)/10).toFixed(1);}
const title=(j:string,e:string,l:Language)=>l==='ja'?j:e;
export function RallyLCD({frame,track,mode,language,palette,count,selected,trial}:{
 frame:RallyFrame|null;track?:Track;mode:Mode;language:Language;palette:Palette;count:number;selected:number;trial:boolean}){
 const mono=palette==='original',id=mode==='select'?selected:frame?.stage??0;
 const [fields,road,contours,accent,secondary]=schemes[id]??schemes[0];
 const paper=mono?'#000':fields,ink=mono?'#fff':'#fff9e9',cold=mono?ink:secondary,gateColor=mono?ink:accent;
 const lane=mono?paper:road,edge=mono?ink:contours,scene=track?.points??[];
 const pre=mode==='select',scale=pre?.086:.48,cx=pre?35:64,cy=pre?34:35;
 const px=pre?320:(frame?.x??320),py=pre?320:(frame?.y??320);
 const at=(x:number,y:number)=>[round(cx+(x-px)*scale),round(cy+(y-py)*scale)] as const;
 const roadPath=scene.length?scene.map(([x,y],i)=>(i===0?'M':'L')+at(x,y).join(',')).join(' ')+ ' Z':'';
 const shade= Array.from({length:58},(_,i)=>{
  const [x,y]=at(25+(i*83+id*17)%600,25+(i*127-id*11+660)%600);
  return x>=0&&x<=128&& y>=0&&y<=64?`M${x} ${y}v${i%3+1}m2 0v-1`:'';
 }).join('');
 const word=mode==='drive'?null:rallyWords[mode];
 const statusWidth=word?language==='ja'?lcdKanaWidth(word[0]):word[1].length*4:0;
 const progress=trial?2:(scene.length*(track?.laps??1));
 const atGate=scene.length>0?scene[frame?.gate??1]??scene[1]:null;
 const direction=atGate&&frame?Math.atan2(atGate[1]-frame.y,atGate[0]-frame.x):0;
 const showRoad=!!roadPath;
 const arrowX=125,arrowY=22;
 return <svg className="ar-lcd" viewBox="0 0 128 64" role="img"
    aria-label={title('試験車ラリー 128×64','Research Rally 128×64',language)} data-ar-palette={palette}>
  <path fill={paper} d="M0 0h128v64H0z"/>
  <path stroke={edge} opacity={mono?.42:.65} d={shade} fill="none" strokeWidth=".65" shapeRendering="crispEdges"/>
  {showRoad&&<>
   <path stroke={edge} fill="none" strokeWidth={(track?.road??31)*2*scale+2} strokeLinejoin="round" strokeLinecap="round" d={roadPath}/>
   <path stroke={lane} fill="none" strokeWidth={(track?.road??31)*2*scale} strokeLinejoin="round" strokeLinecap="round" d={roadPath}/>
   <path stroke={mono?ink:fields} strokeOpacity=".55" fill="none" strokeWidth={pre?.5:.85} strokeDasharray={pre?'1 1':'4 5'} d={roadPath}/>
   {scene.map(([x,y],i)=>{
     const [sx,sy]=at(x,y);if(sx< -20||sx>148||sy< -18||sy>84)return null;
     const nxt=!pre&&i===(frame?.gate??1),isStart=i===0;
     return <g key={i} transform={`translate(${sx} ${sy})`} data-ar-checkpoint={i} data-ar-next={nxt||undefined}>
      <circle r={pre?1.1:nxt?4.6:2.3} fill={nxt?paper:lane} stroke={nxt?gateColor:edge}
        strokeDasharray={nxt?'2 1':undefined} strokeWidth={nxt?1.25:.7}/>
      {nxt&&<path fill={gateColor} d="M-1.1 0l1.1 1.1 1.1-1.1L0-1.1z"/>}
      {isStart&&!pre&&<path fill={cold} d="M-2 -2h1v1h-1z M0 -2h1v1H0z M-1 -1h1v1h-1z M1 -1h1v1H1z M-2 0h1v1h-1z M0 0h1v1H0z"/>}
     </g>;
   })}
  </>}
  {!pre&&frame&&<>
    <g data-ar-car="true" transform={`translate(${cx} ${cy}) rotate(${round(frame.heading*180/Math.PI)})`}>
     {frame.offRoad&&<path fill={edge} d="M-5 4h1v1h-1z M3 4h1v1H3z M-6 6h1v.8h-1z M5 6h1v.8H5z"/>}
     <path fill={paper} stroke={paper} strokeWidth="1.7" d="M-3 3h6v-5L1.5-5h-3L-3-2z"/>
     <path fill={gateColor} stroke={ink} strokeWidth=".7" d="M-2.5 3h5v-4.5L1.2-4.4h-2.4L-2.5-1.5z"/>
     <path fill={paper} d="M-1.6-.5h3.2v1.3h-3.2z M-.8-4h1.6v.7H-.8z"/>
    </g>
    <path fill={paper} stroke={edge} strokeWidth=".55" d="M.5.5h33v9h-33z M90.5.5h37v9h-37z"/>
    <text x="3" y="7" fontSize="6" fontWeight="750" fill={ink}>{formatClock(frame.ms)}s</text>
    <text x="124" y="7" fontSize="6" fontWeight="750" fill={ink} textAnchor="end">{Math.min(frame.total,progress)}/{progress}</text>
    {atGate&&mode==='drive'&&<g transform={`translate(${arrowX} ${arrowY}) rotate(${round(direction*180/Math.PI)})`}>
      <path fill={gateColor} stroke={paper} strokeWidth=".8" d="M2.4 0l-3-2v4z"/></g>}
    <path fill={paper} stroke={edge} strokeWidth=".55" d="M.5 57.5h32V63H.5z"/>
    <path fill={frame.speed<0?cold:gateColor} d={`M2 59h${round(Math.abs(frame.speed)*5.5)}v2.5H2z`}/>
  </>}
  {mode==='select'&&<text x="97" y="45" fontSize="10" fontWeight="800" fill={ink} textAnchor="middle">{selected+1}/{6}</text>}
  {word&&<g data-ar-word={mode}>
   <path fill={paper} stroke={edge} strokeWidth=".7" d={pre?'M69 .7h58v23H69z':'M32.5 19.5h63v24h-63z'}/>
   {language==='ja'?<path fill={ink} data-ar-ja={word[0]} d={lcdKanaPath(word[0],Math.round((pre?98:64)-statusWidth/2),pre?7:23)}/>: 
    <text fill={ink} x={pre?98:64} y={pre?15:30} textAnchor="middle" fontWeight="800" fontSize="7">{word[1]}</text>}
   <text fill={cold} x={pre?98:64} y={pre?21:40} textAnchor="middle" fontWeight="800" fontSize="7">
    {mode==='count'?count:mode==='clear'?formatClock(frame?.finished??0)+'s':mode==='pause'||mode==='select'||mode==='intro'?'A':''}
   </text>
  </g>}
 </svg>;
}
