import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Music2} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import './islandCounterRoom.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
export type CounterView={lowQuality?:boolean;sound:boolean;paused:boolean};
const seasons={spring:0,summer:1,autumn:2,winter:3} as const;
export function IslandCounterRoom({kind,state,lang,open,sound,paused,lowQuality,children}:CounterView&{
 kind:'bank'|'post';state:IslandState;lang:0|1|2;open:boolean;children:React.ReactNode;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang],bank=kind==='bank';
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const season=seasons[getConditions(state).season],target=bank?8+season*3:season%3;
 const [answer,setAnswer]=useState<number>();
 useEffect(()=>{setAnswer(undefined);},[season,active,paused,open]);
 const signs=bank?[L('窓口','Teller','まどぐち'),L('展示','Display','てんじ'),L('数え方の練習','Counting practice','かぞえかた')]:
  [L('差し出し','Outgoing mail','てがみを おくる'),L('仕分け棚','Sorting shelves','しわけだな'),L('仕分けの練習','Sorting practice','しわけの れんしゅう')];
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=(bank?[60,64,67,72,69,67,64,60]:[65,69,72,74,72,69,67,65]),start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*(bank ? .29 : .24);
    o.type=bank?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.042,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.48);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.50);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}});
  }catch{stopTheme();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(paused)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]')){clear();return;}if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 const routes=[L('● 丸','● Circle','● まる'),L('▲ 三角','▲ Triangle','▲ さんかく'),L('■ 四角','■ Square','■ しかく')];
 const picked=bank?[target-1,target,target+1]:[0,1,2];
 const first=3+season;
 return <div className="island-counter-room" data-counter-kind={kind} data-counter-station={active} data-counter-pose={point.x.toFixed(3)+','+point.z.toFixed(3)}>
  <div className="island-counter-stage">
   <IslandRetailRoom3d kind={kind} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} point={point} active={active} progress={open?1:0} lowQuality={lowQuality}
    label={bank?L('銀行の金庫と窓口','Bank vault and counters','ぎんこうの きんこと まどぐち'):L('郵便局の仕分け棚と窓口','Post office shelves and counters','ゆうびんきょくの しわけだなと まどぐち')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('施設の平面図','Facility floor plan','しせつの ちず')}>
     <rect width="350" height="270" rx="14" fill={bank?'#e3ddaa':'#eac7ac'}/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={49} width="50" height="46" rx="8" fill={active===i?'#884635':bank?'#477e71':'#a9554d'}/><text x={x*50+25} y={78} textAnchor="middle" fill="#fff7e4">{i+1}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <ol className="island-counter-signs">{signs.map((text,i)=><li key={i} aria-current={active===i?'step':undefined}>{i+1}. {text}</li>)}</ol>
   <IslandStick disabled={paused} label={L('施設の中を歩く','Walk through the room','しせつの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-counter-content">
   <div className="island-counter-extra">
    <p>{active===2&&open?L('季節の練習。持ち物や記録は変わりません。','Seasonal practice. It does not change your inventory or records.','きせつの れんしゅう。もちものと きろくは かわらないよ。'):L('室内を歩いて見学できます。窓口はパネルから操作できます。','Explore the room on foot. Use the panel for counter services.','なかを あるいて みられるよ。まどぐちの そうさは パネルから。')}</p>
    {active===2&&open&&<div data-counter-practice>
     <h3>{bank?L('コインは全部でいくつ？','How many coins in all?','コインは ぜんぶで いくつ？'):L('この手紙はどの棚へ？','Which shelf takes this letter?','この てがみは どの たなへ？')}</h3>
     <p>{bank?first+' + '+(target-first):routes[target]}</p>
     <div className="island-counter-choices">{picked.map(value=><button key={value} type="button" disabled={paused} data-counter-answer={value} onClick={()=>setAnswer(value)}>{bank?value:routes[value]}</button>)}</div>
     {answer!==undefined&&<p role="status" data-counter-result={answer===target?'match':'retry'}>{answer===target?L('ぴったり！','Correct!','ぴったり！'):L('もう一度確かめよう。','Take another look.','もう いちど たしかめよう。')}</p>}
    </div>}
    <button type="button" data-counter-theme disabled={!sound||paused} onClick={theme} aria-pressed={playing}><Music2 size={16}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('施設の曲を聴く','Play the room theme','しせつの きょくを きく')}</button>
   </div>
   {children}
  </div>
 </div>;
}
