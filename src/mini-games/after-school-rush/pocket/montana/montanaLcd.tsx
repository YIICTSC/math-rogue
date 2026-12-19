import {hasLcdKana,lcdKanaPath,lcdKanaWidth} from '../lcdKana';
import {trialReturned,type CardTable} from './montanaPort';
export type Language='ja'|'en';
export type Palette='original'|'pocket';
export type DeckMode='title'|'select'|'hint'|'limit'|'play'|'win'|'end'|'pause'|'loading'|'error';
export const deckWords={
 title:['モンタナ','MONTANA'],select:['ふだをえらぶ','SELECT DECK'],free:['フリー','FREE PLAY'],hint:['ヒント','HINTS'],
 limit:['かいすう','DEALS LIMIT'],yes:['あり','ON'],no:['なし','OFF'],win:['クリア','CLEAR'],end:['おしまい','NO DEALS'],
 pause:['ていし','PAUSED'],loading:['よみこみ','LOADING'],error:['もういちど','RETRY'],help:['ヒント','HINT'],
} as const;
type Word=keyof typeof deckWords;
const more:Record<string,readonly string[]>={
 'モ':['1111110','0010000','0010000','1111111','0010000','0010000','0001110'],
 'ナ':['0001000','0001000','1111111','0001000','0001000','0010000','1100000'],
 'フ':['1111110','0000010','0000010','0000100','0001000','0010000','1100000'],
 'ヒ':['1000000','1000000','1001110','1110000','1000000','1000000','0111110'],
 'ン':['1000000','0100000','0000001','0000010','0000100','1001000','0110000'],
 'ふ':['0010000','0001000','0001000','0010000','1001101','1000101','0011001'],
 'だ':['0010101','1111000','0010110','0100000','0100100','0101000','1000110'],
 'を':['0010000','1111110','0100000','0111010','1100100','1001000','0111110'],
 'え':['0011000','0000100','1111110','0000100','0011000','0100101','1000010'],
 'ら':['0011100','0000010','1000000','1000000','1111100','0000010','0111100'],
 'ぶ':['0010101','0001000','0001000','0010000','1001101','1000101','0011001'],
 'か':['0010001','0010001','1111001','0010100','0100100','0100100','1001000'],
};
export const missingDeckKana=()=>Object.values(deckWords).filter(([j])=>[...j].some(c=>!hasLcdKana(c)&&!Object.hasOwn(more,c))).map(([j])=>j);
function kana(label:string,x:number,y:number){
 let d='';
 [...label].forEach((c,i)=>{
  if(hasLcdKana(c))d+=lcdKanaPath(c,x+i*8,y);
  else more[c]?.forEach((r,dy)=>[...r].forEach((px,dx)=>{if(px==='1')d+=`M${x+i*8+dx} ${y+dy}h1v1h-1z`;}));
 });
 return d;
}
const ranks:Record<string,string[]>={
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],
 '3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],
 '6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],
 '9':['111','101','111','001','111'],'J':['111','001','001','101','111'],'Q':['111','101','101','111','001'],
 'K':['101','110','100','110','101'],
};
const suits=['M0 2h1V1h1V0h1v3H0z','M1 0h1v1h1v1H2v1H1V2H0V1h1z',
 'M1 0h1v1h1v1H2v1H1V2H0V1h1zM0 0h.5v.5H0zM2.5 2.5H3V3h-.5z','M1 0h2v1H2v2H1V2H0V1h1z'];
const hues=['#b9dc97','#ffd392','#96d9e2','#efa4c2'];
export function rankOf(card:number){return card%13<9?String(card%13+1):['10','J','Q','K'][card%13-9];}
const suitJA=['若葉','結晶','星','ランタン'],suitEN=['Leaf','Crystal','Star','Lantern'];
export function describeCard(card:number,language:Language){
 const list=language==='ja'?suitJA:suitEN;
 return card<0||card>=52?(language==='ja'?'空きマス':'Gap'):`${rankOf(card)} · ${list[Math.floor(card/13)]}`;
}
function digit(r:string,x:number,y:number){
 return [...r].map((c,j)=>(ranks[c]??[]).map((line,dy)=>[...line].map((p,dx)=>p==='1'?`M${x+j*4+dx} ${y+dy}h1v1h-1z`:'').join('')).join('')).join('');
}
function Text({word,l,x,y,fill,center=false}:{word:Word;l:Language;x:number;y:number;fill:string;center?:boolean}){
 const [j,e]=deckWords[word];
 return l==='ja'?<path data-mt-lcd-word={word} data-mt-kana={j}
  d={kana(j,center?Math.round(x-lcdKanaWidth(j)/2):x,y)} fill={fill}/>:
  <text data-mt-lcd-word={word} x={x} y={y+6} fill={fill} textAnchor={center?'middle':undefined} fontSize="6.3" fontWeight="800">{e}</text>;
}
export function MontanaLCD({table,mode,language,palette,selection,trial}:{
 table:CardTable|null;mode:DeckMode;language:Language;palette:Palette;selection:number;trial:boolean;
}){
 const mono=palette==='original',bg=mono?'#000':'#182a24',ink=mono?'#fff':'#fbfae6';
 const paper=mono?'#000':'#2d4235',line=mono?ink:'#96a882',mark=mono?ink:'#eacf8c';
 const state=table?.cards??[],boardVisible=!['title','select','hint','limit','loading','error'].includes(mode);
 const screen=mode==='play'?null:mode==='select'&&selection===6?'free':mode;
 return <svg className="mt-lcd" aria-label={language==='ja'?'モンタナ 128×64 カード盤面':'Montana 128×64 card table'}
    role="img" viewBox="0 0 128 64" data-mt-palette={palette} shapeRendering="crispEdges">
  <rect width="128" height="64" fill={bg}/>
  <path d="M1 1h126v62H1z" stroke={line} fill="none" strokeWidth=".7"/>
  {boardVisible&&<>
   <text x="5" y="9" fontSize="7" fontWeight="800" fill={ink}>{trial?String(trialReturned(table))+'/3':String(table?.matched??0)+'/48'}</text>
   <text x="124" y="9" fontSize="7" textAnchor="end" fill={ink}>{table?.mode===1?(table.deals<0?'∞':table.deals):String((table?.lesson??0)+1).padStart(2,'0')}</text>
   {table?.hinting&&<Text word="help" l={language} x={65} y={3} fill={mark} center/>}
   {state.map((v,i)=>{
    const x=5+(i%13)*9,y=11+Math.floor(i/13)*12,empty=v===98;
    const color=empty?line:mono?ink:hues[Math.floor(v/13)];
    const pointed=table?.cursor===i,hint=table?.hints[i],newly=table?.to===i;
    return <g key={i} transform={`translate(${x} ${y})`} data-mt-cell={i} data-mt-card={v}
      data-mt-cursor={pointed||undefined} data-mt-hint={hint||undefined}>
     <rect x=".5" y=".5" width="8" height="11" rx=".8" fill={empty?bg:paper} stroke={pointed?mark:hint?mark:color}
       strokeOpacity={newly||pointed||hint?1:empty?.48:.68} strokeDasharray={empty?'1 1':undefined} strokeWidth={pointed?1.1:.65}/>
     {empty?<path fill={line} d="M4 5h1v1H4z"/>:
      <><path fill={color} d={digit(rankOf(v),rankOf(v).length===2?1:3,2)}/><path fill={color} transform="translate(3 7.5)" d={suits[Math.floor(v/13)]}/></>}
     {hint&&!pointed&&<path fill={mark} d="M1 1h1v1H1z M7 1h1v1H7z M1 9h1v1H1z M7 9h1v1H7z"/>}
    </g>;
   })}
  </>}
  {screen&&<g data-mt-screen={screen}>
   <path d={boardVisible?'M31 20h66v25H31z':'M12 12h104v40H12z'} fill={bg} stroke={line} strokeWidth=".7"/>
   <Text word={screen} l={language} x={64} y={boardVisible?24:17} fill={ink} center/>
   {(mode==='hint'||mode==='limit')&&<>
     <text x="30" y="40" fontSize="7" fill={mark}>A</text><Text word="yes" l={language} x={39} y={34} fill={ink}/>
     <text x="73" y="40" fontSize="7" fill={mark}>B</text><Text word="no" l={language} x={84} y={34} fill={ink}/>
   </>}
   {mode==='select'&&<text x="64" y="44" textAnchor="middle" fontSize="8" fill={mark}>{selection===6?'A':String(selection+1).padStart(2,'0')+' / 06'}</text>}
   {(mode==='title'||mode==='win'||mode==='end')&&<text x="64" y={boardVisible?41:44} textAnchor="middle" fontSize="7" fill={mark}>A</text>}
  </g>}
 </svg>;
}
