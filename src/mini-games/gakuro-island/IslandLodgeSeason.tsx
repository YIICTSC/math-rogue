import {useEffect,useRef,useState} from 'react';
import {Image,Music2} from 'lucide-react';
import type {Season} from './engine';

type Words=readonly [string,string,string];
type Swatch=Readonly<{title:Words;color:string;accent:string}>;
export const lodgeConciergeOpen=(hour:number)=>hour>=8&&hour<20;
export const LODGE_POSTCARD_SEASONS:Record<Season,readonly [Swatch,Swatch,Swatch]>={
 spring:[{title:['朝の花畑','Dawn meadow','あさの はなばたけ'],color:'#efb7bb',accent:'#fff1b6'},
  {title:['若葉の小道','New-leaf trail','わかばの こみち'],color:'#a5c989',accent:'#f3df92'},
  {title:['春の雨あがり','After the spring rain','はるの あめあがり'],color:'#a9cde0',accent:'#f7e0ee'}],
 summer:[{title:['青い入り江','Blue inlet','あおい いりえ'],color:'#64b2c1',accent:'#fff0b8'},
  {title:['浜辺の夕焼け','Beach sunset','はまべの ゆうやけ'],color:'#eb9c73',accent:'#ffe6af'},
  {title:['夏の木陰','Summer shade','なつの こかげ'],color:'#7db293',accent:'#c5e1ad'}],
 autumn:[{title:['落ち葉の散歩道','Fallen-leaf path','おちばの さんぽみち'],color:'#d79558',accent:'#f9df95'},
  {title:['実りの夕暮れ','Harvest dusk','みのりの ゆうぐれ'],color:'#ad7563',accent:'#f6c383'},
  {title:['秋晴れの岬','Clear autumn cape','あきばれの みさき'],color:'#8db5c8',accent:'#f6d196'}],
 winter:[{title:['雪明かり','Snow glow','ゆきあかり'],color:'#bfcde2',accent:'#f9f7e6'},
  {title:['窓辺のランプ','Window lantern','まどべの ランプ'],color:'#c78662',accent:'#f8df97'},
  {title:['冬の星空','Winter stars','ふゆの ほしぞら'],color:'#6177af',accent:'#f4efc4'}],
};
const tune=[62,65,69,72,69,65,67,64,62,57,62] as const;
export function IslandLodgeSeason({lang,season,enabled,sound,selected,onChoose}:{
 lang:0|1|2;season:Season;enabled:boolean;sound:boolean;selected:0|1|2|null;onChoose:(choice:0|1|2)=>void;
}){
 const [playing,setPlaying]=useState(false),ctx=useRef<AudioContext|null>(null);
 const stop=()=>{const audio=ctx.current;ctx.current=null;if(audio)void audio.close().catch(()=>{});};
 const stopDisplay=()=>{stop();setPlaying(false);};
 useEffect(()=>{if(!enabled||!sound)stopDisplay();},[enabled,sound]);
 useEffect(()=>{
  const hide=()=>{if(document.hidden)stopDisplay();};
  document.addEventListener('visibilitychange',hide);
  return()=>{document.removeEventListener('visibilitychange',hide);stop();};
 },[]);
 const play=()=>{
  if(ctx.current){stopDisplay();return;}
  if(!enabled||!sound||document.hidden)return;
  try{
   const audio=new AudioContext();ctx.current=audio;setPlaying(true);
   const finish=()=>{if(ctx.current===audio)stopDisplay();};
   const start=audio.currentTime+.035;
   tune.forEach((note,i)=>{
    const voice=audio.createOscillator(),gain=audio.createGain(),t=start+i*.41;
    voice.type=i%4===0?'triangle':'sine';voice.frequency.value=440*2**((note-69)/12);
    gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.038,t+.05);
    gain.gain.exponentialRampToValueAtTime(.001,t+.59);voice.connect(gain).connect(audio.destination);
    voice.start(t);voice.stop(t+.60);if(i===tune.length-1)voice.onended=finish;
   });void audio.resume().catch(finish);
  }catch{stopDisplay();}
 };
 const swatches=LODGE_POSTCARD_SEASONS[season];
 return <details className="island-shop-season island-lodge-season" data-lodge-season={season} onToggle={e=>{if(!e.currentTarget.open)stopDisplay();}}>
  <summary><Image size={17} aria-hidden="true"/><strong>{['ロビーの季節飾り','Seasonal lobby display','ロビーの きせつかざり'][lang]}</strong></summary>
  <p>{['好きな景色を選ぶと、受付横の額に飾れます。ここだけのお試しで、宿帳や持ち物は変わりません。','Choose a scene for the frame beside the desk. This preview does not change your guest book or bag.','すきな けしきを えらぶと、うけつけの よこの がくに かざれるよ。やどちょうや もちものは かわらないよ。'][lang]}</p>
  <div className="island-lodge-actions">{([0,1,2] as const).map(i=><button key={i} type="button" data-lodge-scene-option={i} disabled={!enabled}
   aria-pressed={selected===i} onClick={()=>onChoose(i)}><span className="island-lodge-scene-swatch" aria-hidden="true" style={{backgroundColor:swatches[i].color,borderColor:swatches[i].accent}}/>{swatches[i].title[lang]}</button>)}</div>
  {selected!==null&&<p role="status" data-lodge-display-result={selected}>{['飾った景色：','Now on display: ','かざった けしき：'][lang]}{swatches[selected].title[lang]}</p>}
  <button type="button" data-lodge-season-music disabled={!enabled||!sound} aria-pressed={playing} onClick={play}><Music2 size={16} aria-hidden="true"/>
   {(playing?['曲を止める','Stop theme','きょくを とめる']:['宿の曲を聴く','Play lodge theme','やどの きょくを きく'])[lang]}</button>
 </details>;
}
