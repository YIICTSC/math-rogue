import {useEffect,useRef,useState} from 'react';
import {CalendarDays,Music2} from 'lucide-react';
import type {Season} from './engine';

type Words=readonly [string,string,string];
type Activity=Readonly<{prompt:Words;choices:readonly [Words,Words,Words];correct:0|1|2;tip:Words}>;
export const ORCHARD_KEEPER={x:6,z:2.32,color:'#957447'} as const;
export const orchardGuideOpen=(hour:number)=>hour>=8&&hour<18;
export const ORCHARD_GUIDE:Readonly<Record<Season,Activity>>={
 spring:{prompt:['植えた苗を果樹に育てるには？','How do you help a new sapling grow?','うえた なえを そだてるには？'],choices:[['同じ日に2回水をやる','Water twice on the same day','おなじ ひに 2かい みずを やる'],['別々の日に1回ずつ水をやる','Water once on each of two different days','べつべつの ひに 1かいずつ みずを やる'],['実を2個あげる','Give it two fruit','みを 2こ あげる']],correct:1,tip:['この島では、別々の日にお世話すると果樹に育ちます。','On this island a sapling grows after watering on two different days.','この しまでは、べつの ひに おせわすると きに なるよ。']},
 summer:{prompt:['「収穫できます」と出た木から果物を取りたい。まずどこへ行く？','Where do you go to pick fruit from a tree marked Ready?','「しゅうかく できるよ」の きを みつけたら、まず どこへ いく？'],choices:[['その木の隣','Beside the tree','その きの となり'],['苗売り場','The nursery','なえうりば'],['園の出口','The exit','かじゅえんの でぐち']],correct:0,tip:['木の隣まで歩くと、その木の収穫ボタンが出ます。','Walk beside the tree to reveal its harvest button.','きの となりまで あるくと、その きの しゅうかくボタンが でるよ。']},
 autumn:{prompt:['収穫した木からもう一度果物を取りたい。どうする？','How can you harvest from the same tree again?','おなじ きから もういちど みを とるには？'],choices:[['木を抜く','Remove the tree','きを ぬく'],['すぐ収穫を連打する','Press Harvest repeatedly now','いま すぐ しゅうかくを くりかえす'],['数日待って実が育つのを確かめる','Wait for the fruit to grow back','なんにちか まって みが そだつのを みる']],correct:2,tip:['実はまた育ちます。必要な日数は果物の種類で違います。','Fruit grows back. The number of days depends on the variety.','みは また そだつよ。かかる ひは くだものの しゅるいで ちがうよ。']},
 winter:{prompt:['持っている果物から同じ種類の苗を増やすには？','How can you make another sapling from fruit you have?','もっている みと おなじ しゅるいの なえを ふやすには？'],choices:[['果物を1個食べる','Eat one fruit','みを 1こ たべる'],['苗売り場に同じ実を2個持っていく','Bring two of the same fruit to the nursery','なえうりばに おなじ みを 2こ もっていく'],['違う果物を1個ずつ植える','Plant one of two different fruit','ちがう みを 1こずつ うえる']],correct:1,tip:['同じ実2個で苗を増やせます。この案内だけでは何も消費しません。','Two matching fruit yield a sapling. This guide does not consume anything.','おなじ み 2こで なえを ふやせるよ。この あんないでは なにも へらないよ。']},
};
const melody=[60,67,64,69,67,72,69,65,62,64,60] as const;
export function IslandOrchardGuide({season,lang,sound,active}:{season:Season;lang:0|1|2;sound:boolean;active:boolean}){
 const [answer,choose]=useState<number>(),[playing,setPlaying]=useState(false);
 const ctxRef=useRef<AudioContext|null>(null);
 const stop=()=>{const ctx=ctxRef.current;ctxRef.current=null;if(ctx)void ctx.close().catch(()=>{});};
 useEffect(()=>()=>stop(),[]);
 useEffect(()=>{if(!sound||!active){stop();setPlaying(false);}},[sound,active]);
 useEffect(()=>{
  const hide=()=>{if(document.hidden){stop();setPlaying(false);}};
  document.addEventListener('visibilitychange',hide);
  return ()=>document.removeEventListener('visibilitychange',hide);
 },[]);
 const toggle=()=>{
  if(ctxRef.current){stop();setPlaying(false);return;}
  if(!sound||!active||document.hidden)return;
  try{
   const ctx=new AudioContext();ctxRef.current=ctx;setPlaying(true);
   const end=()=>{if(ctxRef.current===ctx){stop();setPlaying(false);}};
   const start=ctx.currentTime+.05;
   melody.forEach((note,i)=>{
    const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=start+i*.36;
    oscillator.type=i%3===0?'triangle':'sine';
    oscillator.frequency.value=440*2**((note-69)/12);
    gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.033,t+.035);
    gain.gain.exponentialRampToValueAtTime(.001,t+.45);
    oscillator.connect(gain).connect(ctx.destination);oscillator.start(t);oscillator.stop(t+.46);
    if(i===melody.length-1)oscillator.onended=end;
   });
   void ctx.resume().catch(end);
  }catch{stop();setPlaying(false);}
 };
 const {prompt,choices,correct,tip}=ORCHARD_GUIDE[season];
 return <details className="island-shop-season" data-orchard-guide={season}>
  <summary><CalendarDays size={16} aria-hidden="true"/><strong>{['実りの案内','Fruit-growing guide','みのりの あんない'][lang]}</strong></summary>
  <p>{prompt[lang]}</p><div className="island-path-tools">{choices.map((option,i)=><button type="button" key={i} disabled={!active} data-orchard-guide-answer={i} aria-pressed={answer===i} onClick={()=>choose(i)}>{option[lang]}</button>)}</div>
  {answer!==undefined&&<p role="status" data-orchard-guide-result={answer===correct?'correct':'retry'}>{answer===correct?tip[lang]:['もう一度、木のお世話を考えてみよう。','Think about how the orchard works and try again.','もういちど きの おせわを かんがえよう。'][lang]}</p>}
  <button type="button" data-orchard-music aria-pressed={playing} disabled={!sound||!active} onClick={toggle}><Music2 size={16} aria-hidden="true"/>{(playing?['曲を止める','Stop theme','きょくを とめる']:['果樹園の曲を聴く','Play orchard theme','かじゅえんの きょくを きく'])[lang]}</button>
 </details>;
}
