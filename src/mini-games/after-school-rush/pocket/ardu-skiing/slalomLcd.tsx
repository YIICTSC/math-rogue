import {lcdKanaWidth,lcdKanaPath,hasLcdKana} from '../lcdKana';
import type {SlalomFrame} from './slalomPort';
export type Language='ja'|'en';
export type Palette='original'|'pocket';
export type Mode='title'|'course'|'count'|'play'|'pause'|'finish'|'loading'|'error';
export const skiWords={
 title:['スキー','ARDU SKIING'],course:['コース','COURSE'],count:['よーい','READY'],pause:['ていし','PAUSED'],
 win:['クリア','CLEAR'],miss:['おしまい','FINISH'],finish:['きろく','RESULT'],loading:['よみこみ','LOADING'],error:['もういちど','RETRY'],
} as const;
const extra:Record<string,readonly string[]>={
 'キ':['0010000','1111110','0010000','0001000','1111111','0001000','0001000'],
 'き':['0010000','1111110','0010000','1111110','0000010','0100000','0011100'],
 'ろ':['0111110','0000010','0011000','0111110','0000010','0000010','0111100'],
};
export const missingSkiKana=()=>Object.values(skiWords).filter(([j])=>[...j].some(c=>!hasLcdKana(c)&&!Object.hasOwn(extra,c))).map(([j])=>j);
function kana(word:string,x:number,y:number){
 let d='';
 [...word].forEach((c,i)=>{
   if(hasLcdKana(c))d+=lcdKanaPath(c,x+i*8,y);
   else extra[c]?.forEach((row,dy)=>[...row].forEach((px,dx)=>{if(px==='1')d+=`M${x+i*8+dx} ${y+dy}h1v1h-1z`;}));
 });
 return d;
}
const tones=[
 ['#d8eef1','#f7f9f2','#6d98ad','#2c526d','#be594c'],
 ['#d9efdf','#edf8ee','#8ab3ad','#37646b','#bf6a39'],
 ['#aebce3','#e7effa','#797ab3','#374a73','#b44465'],
 ['#dbe4e7','#f8f4eb','#91a4ae','#435965','#b15e3a'],
 ['#c8e0f1','#f6faff','#7faab9','#315b84','#ab3f47'],
 ['#f8dce0','#f6f7fb','#b8a3c3','#644f7e','#ae4b49'],
];
const n=(v:number)=>Math.round(v*10)/10;
export function clockText(ticks:number){
 const sec=Math.max(0,Math.ceil(ticks/40));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
export function SlalomLCD({frame,mode,language,palette,selection,count,embedded}:{
 frame:SlalomFrame|null;mode:Mode;language:Language;palette:Palette;selection:number;count:number;embedded:boolean;
}){
 const mono=palette==='original',id=mode==='course'?selection:frame?.course??0;
 const [sky0,snow0,ridge0,ink0,flag0]=tones[id]??tones[0];
 const sky=mono?'#fff':sky0,snow=mono?'#fff':snow0,ridge=mono?'#000':ridge0,ink=mono?'#000':ink0,flag=mono?'#000':flag0;
 const time=frame?.ticks??0,x=frame?.x??150,gate=frame?.gate??150;
 const slope=frame?.depth??18,marks=frame?.attempts??0,passes=frame?.passes??0,event=frame?.event??0,points=frame?.points??0;
 const p=Math.min(1,Math.max(0,(slope-18)/45)),gateY=18+45*Math.pow(p,1.27);
 const at=(world:number,t:number)=>64+(world-x)*(.052+.8*t*t);
 const skyline=(x-150)*.032;
 const left=at(gate,p),right=at(gate+48,p),scale=.34+.69*p;
 const word=mode==='play'?null:mode==='finish'?(embedded?(passes>=2?'win':'miss'):'finish'):mode;
 const w=word?skiWords[word]:null;
 const label=language==='ja'?'スキー 128×64':'Ardu Skiing 128×64';
 const pine=(slot:number)=>{
  const t=((time+slot*39)%158)/158,h=3+8*t,treeY=18+48*t*t;
  const world=slot%2===0?29+((slot*23+id*9)%48):246+((slot*17+id*6)%37);
  const tx=at(world,t);if(tx< -6||tx>134)return null;
  return <path key={slot} d={`M${n(tx)} ${n(treeY-h)}l${n(h*.46)} ${n(h*.83)}h${n(-h*.37)}v${n(h*.17)}h${n(-h*.18)}v${n(-h*.17)}h${n(-h*.37)}z`}
   fill={ink} opacity={mono?1:.9}/>;
 };
 function pole(px:number,rightSide:boolean){
  const bend=frame?.pole===(rightSide?2:1)?rightSide?31:-31:0;
  const tag=rightSide?'M0 -9h5v4H0z M2 -8h1v1H2z M3 -7h1v1H3z':'M0 -9l5 2-5 2z';
  return <g transform={`translate(${n(px)} ${n(gateY)}) rotate(${bend}) scale(${n(scale)})`} data-sk-pole={rightSide?'right':'left'}>
   <path d="M0 0v-10" stroke={rightSide?ink:flag} strokeWidth="1" fill="none"/>
   <path d={tag} fill={rightSide?(mono?'#fff':snow):flag} stroke={rightSide?ink:flag} strokeWidth=".75"/>
  </g>;
 }
 return <svg role="img" aria-label={label} viewBox="0 0 128 64" className="ski-lcd" data-sk-palette={palette}>
   <rect width="128" height="64" fill={sky}/>
   {!mono&&<ellipse cx={102-id*8} cy="7" rx="5.5" ry="4.5" fill={snow} opacity=".9"/>}
   <path transform={`translate(${n(-skyline)} 0)`} stroke={ridge} strokeWidth={mono?.75:0} fill={mono?snow:ridge}
    d={id%3===0?'M-10 22L15 11l9 3L38 4l15 12 10-5 11 5 16-12 15 9 10-6 23 12v5H-10z':
      id%3===1?'M-10 22L12 7l18 10 11-5 15 7L71 5l11 8 13-2 10-8 14 10 19 3v9H-10z':
      'M-10 22L6 15 15 11l11 2L48 4l12 9 15-5 8 4 13-8 16 12 26-2v10H-10z'}/>
   <path d="M0 22q30-5 64-1q34-4 64 1v42H0z" fill={snow}/>
   <path stroke={ridge} opacity={mono?.68:.8} fill="none" strokeWidth=".6"
    d={`M${n(at(38,.1))} 21Q${n(at(29,.44))} 35 ${n(at(14,1))} 64M${n(at(260,.1))} 21Q${n(at(276,.44))} 35 ${n(at(286,1))} 64`}/>
   {Array.from({length:8},(_,i)=>{
    const phase=((time+i*19)%144)/144,yy=21+43*phase*phase,dc=1+phase*2.5;
    const xx=at(29+i*35+(i%2)*8,phase);
    if(xx<0||xx>128)return null;
    return <path key={i} stroke={ridge} opacity={mono?.64:.66} strokeWidth=".55" fill="none" d={`M${n(xx)} ${n(yy)}h${n(dc)}`}/>;
   })}
   {Array.from({length:7},(_,i)=>pine(i))}
   {pole(left,false)}{pole(right,true)}
   {p>.2&&<path d={`M${n(left+1)} ${n(gateY+1)}H${n(right-1)}`} stroke={ridge} strokeWidth=".55" fill="none" strokeDasharray="1 2"/>}
   <g transform={`translate(64 53) rotate(${frame&&frame.turn*12||0})`} data-sk-skier="true">
    <path d="M-5 2l-2 8M5 2l2 8" stroke={ink} strokeWidth=".7" fill="none"/>
    <path d="M-4 0l-1 8q0 2-1 2M4 0l1 8q0 2 1 2" stroke={ink} strokeWidth="1.35" fill="none"/>
    <path d="M-2 1l-1 4M2 1l1 4" stroke={ink} strokeWidth="1.6"/>
    <path d="M-3-3h6v5h-6z" fill={flag} stroke={ink} strokeWidth=".7"/>
    <path d="M-1-6h2l1 1v2h-4v-2z" fill={ink}/>
    {!mono&&<path d="M-2-1h4v1h-4z" fill={snow}/>}
   </g>
   {frame&&<>
    <path d="M1 1h24v10H1z M100 1h27v10h-27z" stroke={ink} strokeWidth=".55" fill={snow}/>
    <text x="4" y="8" fontSize="6.5" fontWeight="800" fill={ink}>{embedded?passes+'/'+Math.max(0,3):clockText(frame.duration-time)}</text>
    <text x="124" y="8" textAnchor="end" fontSize="6.5" fontWeight="800" fill={ink}>{points>=0?'+':''}{points}</text>
    {event!==0&&mode==='play'&&<path data-sk-outcome={event} transform="translate(76 46)" fill="none" stroke={event>0?ink:flag}
      strokeWidth="1.2" d={event>0?'M0 2l2 2 4-5':'M0 0l5 5M0 5l5-5'}/>}
    {(left<0||right>128)&&mode==='play'&&<path stroke={ink} d={left<0?'M7 27l-4 3 4 3':'M121 27l4 3-4 3'} fill="none" strokeWidth="1.2"/>}
   </>}
   {w&&<g data-sk-screen={mode}>
     <path d="M29 19h70v26H29z" stroke={ink} fill={snow} strokeWidth=".8"/>
     {language==='ja'?<path data-sk-lcd-ja={w[0]} data-sk-word={word} fill={ink} d={kana(w[0],Math.round(64-lcdKanaWidth(w[0])/2),23)}/>:
     <text x="64" y="29.5" textAnchor="middle" fontSize="6.8" fontWeight="800" fill={ink} data-sk-word={word}>{w[1]}</text>}
     <text x="64" y="40" fill={ink} textAnchor="middle" fontSize="7" fontWeight="800">
      {mode==='count'?count:mode==='course'?`${selection+1} / 6`:mode==='finish'?embedded?`${passes}/${marks}`:`${points>=0?'+':''}${points}`:mode==='title'?'A':''}
     </text>
   </g>}
 </svg>;
}
