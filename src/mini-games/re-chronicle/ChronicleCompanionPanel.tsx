import {useEffect,useRef,useState} from 'react';
import type {Game} from './simulation';
import {chooseCompanion,companionPerch,companionTrace,greetCompanion,nearCompanionPerch,nearCompanionRest,type CompanionId} from './chronicleCompanions';
import './chronicleCompanions.css';
const words={
 leaflight:['しおり灯','しおりび','Folio Light'],cinderwing:['すす羽','すすはね','Ember Wren'],
 leafhelp:['同じ足場の戦利品を引き寄せる','おなじ あしばの おとしものを よせる','Draws nearby loot along the same ledge'],
 soothelp:['ときどき小さな敵の構えをほどく','ときどき ちいさな てきの かまえを とく','Occasionally interrupts a nearby creature'],
 greet:['声をかける','こえを かける','Befriend'],rest:['同行する精霊','いっしょに いく せいれい','Travel companion'],none:['一人で歩く','ひとりで あるく','Travel alone']
} as const;
function Spirit({id}:{id:CompanionId}){return id==='leaflight'?<g stroke="#173e47" strokeWidth="1.4" strokeLinejoin="round"><path d="M0-3Q-6-11-13-8l5 10 8 4 8-4 5-10Q6-11 0-3Z" fill="#87ebcd"/><path d="M-7-5 0 1l7-6 M0 1v5" fill="none"/><path d="m-2 3 2 9 3-8" fill="#ffcc62"/><circle cx="0" cy="-1" r="1.3" fill="#fff2bd"/></g>:<g stroke="#41273e" strokeWidth="1.4" strokeLinejoin="round"><path d="M-10 3Q-7 7-1 6L5 .5q4 0 5-4l4-1-4-2Q3-12 1-5l-7 2-7-3 3 6Z" fill="#d48b72"/><path d="m-6 1-4-10 10 7-2 5z" fill="#61516a"/><circle cx="7" cy="-5" r="1" fill="#fff4a8"/></g>}
export function ChronicleCompanionPanel({getGame,language}:{getGame:()=>Game|undefined;language?:string}){
 const getter=useRef(getGame);getter.current=getGame;
 const scene=useRef<SVGGElement>(null),trace=useRef<SVGGElement>(null),perch=useRef<SVGGElement>(null);
 const [snapshot,setSnapshot]=useState('');const [,refresh]=useState(0);
 useEffect(()=>{let frame=0,count=0,prev='',stopped=false;
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
 const update=()=>{const g=getter.current();if(g&&!document.hidden){
  const p=g.player,active=g.progress.companions?.active;
  const put=(e:SVGGElement|null,x:number,y:number)=>e?.setAttribute('transform','translate('+(x-g.camera)+' '+(y-g.cameraY)+')');
  const close=companionPerch(g);if(close)put(perch.current,close.x,close.y-12);
  put(scene.current,p.x-19*p.face,p.y-36+(reduced.matches?0:2.2*Math.sin(g.tick*.065)));
  const t=companionTrace(g);if(trace.current){trace.current.style.opacity=t?String((22-(g.tick-t.tick))/22):'0';if(t)put(trace.current,t.x,t.y)}
  if(count++%5===0){const next=[g.progress.room,close?.id,nearCompanionPerch(g),nearCompanionRest(g),active,...(g.progress.companions?.owned??[]),g.viewWidth].join(':');if(next!==prev){prev=next;setSnapshot(next)}}
 }if(!stopped)frame=requestAnimationFrame(update)};update();return()=>{stopped=true;cancelAnimationFrame(frame)}},[]);
 const g=getGame();if(!g)return null;
 const t=(k:keyof typeof words)=>words[k][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const found=companionPerch(g),state=g.progress.companions,active=state?.active;
 const description=(id:CompanionId)=>t(id==='leaflight'?'leafhelp':'soothelp');
 const choose=(id:CompanionId|null)=>{if(chooseCompanion(g,id))refresh(n=>n+1)};
 return <><svg className="rc-companion-scene" viewBox={'0 0 '+g.viewWidth+' 360'} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
 {found&&<g ref={perch}><ellipse rx="15" ry="3" cy="10" fill="#b3e2bf" opacity=".5"/><Spirit id={found.id}/></g>}
 {active&&<><g ref={scene}><Spirit id={active}/></g><g ref={trace} opacity="0" fill="none" stroke={active==='leaflight'?'#b9ebad':'#ffb483'}><path d="M-7 0h4m3-7v4m4 3h4M0 4v3"/></g></>}
 </svg>
 {found&&nearCompanionPerch(g)?<section className="rc-companion-controls" aria-label={t(found.id)}>
 <button type="button" onClick={()=>{greetCompanion(g);refresh(n=>n+1)}}><b>{t(found.id)}</b> · {t('greet')}</button><small>{description(found.id)}</small></section>:
 state&&nearCompanionRest(g)&&<details key={g.progress.room} className="rc-companion-controls" data-snapshot={snapshot}>
 <summary>{t('rest')}: {active?t(active):t('none')}</summary><div className="rc-companion-choices">
 {state.owned.map(id=><button type="button" key={id} aria-pressed={active===id} onClick={()=>choose(id)}>{t(id)}<small>{description(id)}</small></button>)}
 <button type="button" aria-pressed={active===null} onClick={()=>choose(null)}>{t('none')}</button></div></details>}
 </>;
}
