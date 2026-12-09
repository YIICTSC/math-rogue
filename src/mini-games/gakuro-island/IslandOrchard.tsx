import type {IslandReward} from './islandActionFeedback';
import {IslandSvgReward} from './IslandRewardBubble';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,Apple,Droplets,Shovel,Sprout} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandFacilityNotes} from './IslandFacilityMenu';
import type {OrchardPlot} from './islandOrchardRoomMeshes';
import {FRUIT,FRUITS,ORCHARD_COUNTER,ORCHARD_ENTRY,ORCHARD_SITES,fruitStage,type Fruit} from './orchardData';
import {orchardNearby,orchardWalkable,type OrchardAction,type OrchardCode} from './orchardActions';
import {IslandOrchardGuide,ORCHARD_KEEPER,orchardGuideOpen} from './IslandOrchardGuide';
import './islandOrchard.css';
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices:Record<OrchardCode,readonly [string,string,string]>={
 done:['果樹園の記録を保存しました。','Orchard saved.','かじゅえんを ほぞんしたよ。'],
 far:['苗売り場か植え穴の隣へ歩いてください。','Walk beside the nursery or a planting bed.','なえうりばか うえあなの となりへ あるこう。'],
 money:['島コインが足りません。','Not enough Island coins.','しまコインが たりないよ。'],
 stock:['苗か果物が足りません。','Not enough saplings or fruit.','なえか くだものが たりないよ。'],
 space:['持ち物に空きがありません。','There is no space in your bag.','もちものに あきが ないよ。'],
 tool:['工作台でじょうろを作ってください。','Craft a watering can at the workshop.','こうさくだいで じょうろを つくろう。'],
 wait:['日を変えてお世話してください。','Come back on a new island day.','つぎの ひに また おせわしよう。'],
 unavailable:['今はこの作業ができません。','That action is not available.','いまは この おせわが できないよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できなかったため、果樹園も持ち物もそのままです。','Could not save. The orchard and bag are unchanged.','ほぞん できなかったので かじゅえんも もちものも そのままです。'],
};
type Props={sound?:boolean;lowQuality?:boolean;controlsPaused?:boolean;reward?:IslandReward;state:IslandState;lang:0|1|2;onAction:(p:IslandPoint,a:OrchardAction)=>OrchardCode;onBack:()=>void};
export function IslandOrchard({state,lang,onAction,onBack,reward,lowQuality,controlsPaused,sound=false}:Props){

 const exitThroughDoor=useIslandIndoorDoor(ORCHARD_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(ORCHARD_ENTRY),pose=useRef<IslandPoint>(ORCHARD_ENTRY);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [clear,setClear]=useState(false),[notice,setNotice]=useState<OrchardCode>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const paused=clear||Boolean(controlsPaused);
 useEffect(()=>{
  if(paused)return;
  let frame=0,last=performance.now();
  const release=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||
      (e.target instanceof HTMLElement&&e.target.closest('select,input,textarea')))return;
   e.preventDefault();pressed.current.add(e.code);
  };
  const next=(now:number)=>{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let x=0,z=0;
   for(const code of pressed.current){x+=keys[code][0];z+=keys[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,orchardWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const {day,hour,season}=getConditions(state),cell=movementCell(p),guideOpen=orchardGuideOpen(hour);
 const plots=useMemo(()=>ORCHARD_SITES.map((_,i):OrchardPlot=>{
  const tree=state.orchard?.trees[i];
  return tree?{fruit:tree.fruit,stage:fruitStage(tree,day)}:{stage:'empty'};
 }),[state.orchard,day]);
 const site=ORCHARD_SITES.findIndex(s=>orchardNearby(p,s)),nursery=orchardNearby(p,ORCHARD_COUNTER),t=state.orchard?.trees[site];
 const [choice,choose]=useState<Fruit>('apple');
 const act=(a:OrchardAction)=>{const r=onAction(pose.current,a);setNotice(r);if(r==='done')setClear(false);};
 const badge=(id:number)=>{
  const tree=state.orchard?.trees[id];
  if(!tree)return L('空き','Empty','あき');
  const stage=fruitStage(tree,day);
  return stage==='ripe'?L('収穫できます','Ready to pick','しゅうかく できるよ'):stage==='sapling'?L('水やり '+tree.watered+'/2','Watered '+tree.watered+'/2','みずやり '+tree.watered+'/2'):L('実が育っています','Fruit growing','みが そだっているよ');
 };
 return <section className="island-orchard" data-island-orchard data-orchard-position={cell.x+','+cell.z} data-orchard-pose={p.x.toFixed(3)+','+p.z.toFixed(3)}>
 <div className="orchard-map">
  <strong><Sprout size={19}/>{L('こもれび果樹園','Sunbeam Orchard','こもれび かじゅえん')}</strong>
  <IslandRetailRoom3d kind="orchard" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear}
   look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={guideOpen} active={site} orchard={plots} reward={reward}
   lowQuality={lowQuality} label={L('果樹と苗売り場の3D果樹園','3D orchard with fruit trees and a nursery','くだものの きと なえうりばの 3Dかじゅえん')} fallback={
  <svg className="orchard-field" viewBox="0 0 280 280" role="img" aria-label={L('果樹園の地図','Orchard map','かじゅえんの ちず')}>
   <rect width="280" height="280" fill="#b9d49b" rx="14"/>
   {Array.from({length:49},(_,id)=>{const x=id%7,z=Math.floor(id/7);return <rect key={id} x={x*40+1} y={z*40+1} width="38" height="38" rx="5" fill={x===3||z===2||z===5?'#e9d6a3':(x+z)%2?'#afca91':'#c0dca0'}/>;})}
   {Array.from({length:7},(_,i)=><g key={i} opacity=".5">
    <path d={'M4 '+(i*40+16)+'l4 -5 3 5m253 1l3-6 4 5'} fill="none" stroke="#679662" strokeWidth="1.5"/>
    <circle cx="15" cy={i*40+12} r="2" fill="#fff3c7"/><circle cx="270" cy={i*40+9} r="2" fill="#fff3c7"/>
   </g>)}
   <g transform="translate(260 140)"><rect x="-17" y="-17" width="34" height="34" rx="6" fill="#9e633e"/><path d="M-19-11h38v10h-38z" fill="#f3c178"/><path d="M-15-10v8m10-8v8m10-8v8m10-8v8" stroke="#e59363" strokeWidth="4"/><path d="M0 10v-6m0 3q-7 -6 -7 -2q2 4 7 4m0 -2q7 -6 7 -2q-2 4-7 4" fill="#bbdb9e" stroke="#bbdb9e"/></g>
   {guideOpen&&<g data-orchard-keeper-map aria-hidden="true" transform={'translate('+(ORCHARD_KEEPER.x*40+20)+' '+(ORCHARD_KEEPER.z*40+20)+')'}>
    <ellipse cy="9" rx="10" ry="4" fill="#737950"/><rect x="-8" y="0" width="16" height="11" rx="5" fill={ORCHARD_KEEPER.color}/>
    <circle cy="-3" r="7" fill="#e9b894"/><path d="M-9-6h18m-12-1v-4h6v4" stroke="#745332" strokeWidth="3" fill="none"/>
   </g>}
   {ORCHARD_SITES.map((s,i)=>{const tree=state.orchard?.trees[i],stage=tree?fruitStage(tree,day):null;return <g key={i} transform={'translate('+(s.x*40+20)+' '+(s.z*40+20)+')'}>
    <ellipse cy="9" rx="18" ry="12" fill={site===i?'#fff1b1':'#906941'} stroke={site===i?'#51764d':'#b28b5a'} strokeWidth="2"/>
    {!tree?<path d="M-10 7h20M-8 12h16" stroke="#d1a776" strokeWidth="2" strokeLinecap="round"/>:stage==='sapling'?
    <g><path d="M0 9V-10" stroke="#706142" strokeWidth="3"/><ellipse cx="-4" cy="-5" rx="6" ry="3" fill="#5f9d55" transform="rotate(30 -4 -5)"/><ellipse cx="4" cy="-9" rx="6" ry="3" fill="#75aa62" transform="rotate(-30 4 -9)"/></g>:
    <g><rect x="-3" y="-9" width="6" height="21" rx="2" fill="#865e3e"/><path d="M-14-4Q-21-20-7-21Q0-33 10-21Q24-19 15-5Q9 4 0-3Q-8 4-14-4Z" fill="#548552"/><path d="M-12-8Q-16-19-5-19Q3-26 11-17Q17-14 14-9Q8-6 2-8Q-6-4-12-8Z" fill="#75a965"/>
     {stage==='ripe'&&[[-9,-10],[3,-17],[9,-7]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.4" fill={FRUIT[tree.fruit].color} stroke="#fbe1a0" strokeWidth=".65"/>)}</g>}
   </g>;})}
   <path d="M128 272v-12q12-19 24 0v12" stroke="#8b6543" strokeWidth="3" fill="none"/>
   <IslandIndoorMarker avatar={state.avatar} lang={lang} x={p.x*40+20} z={p.z*40+20}/>
   {reward&&<IslandSvgReward reward={reward} x={p.x*40+20} y={Math.max(26,p.z*40+4)}/>}
  </svg>}/>
  <IslandStick disabled={paused} label={L('果樹園を歩く','Walk in the orchard','かじゅえんを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
 </div>
 <div className="orchard-controls">
  <IslandFacilityNotes><p>{L('果樹園の日付','Orchard day','かじゅえんの ひづけ')} {day}</p></IslandFacilityNotes>
  <p>{L('別々の日に2回水をやると木に成長。収穫後も島の日数でまた実がなります。','Water on two different days. Mature trees regrow fruit after harvest.','べつの ひに 2かい みずを やろう。とった あとも また みが なるよ。')}</p>
  <ul className="orchard-ledger">{ORCHARD_SITES.map((_,i)=><li key={i} data-orchard-site={i} data-stage={state.orchard?.trees[i]?fruitStage(state.orchard.trees[i],day):'empty'} aria-current={site===i?'location':undefined}>
   <span>{i+1}. {state.orchard?.trees[i]?FRUIT[state.orchard.trees[i].fruit].names[lang]:L('植え穴','Planting bed','うえあな')}</span><small>{badge(i)}</small>
  </li>)}</ul>
  {nursery&&<div className="orchard-actions" data-orchard-nursery><h3>{L('苗売り場','Nursery','なえうりば')}</h3>
   <small data-orchard-keeper={guideOpen?'present':'away'}>{guideOpen?L('案内係：こなつ','Guide: Konatsu','あんないがかり：こなつ'):L('案内 8:00〜18:00。苗の購入とお世話はいつでもできます。','Guide: 8:00–18:00. Buying and tending remain available.','あんないは 8じから18じ。なえや おせわは いつでも できるよ。')}</small>
   {guideOpen&&<IslandOrchardGuide key={season} season={season} lang={lang} active={!paused} sound={sound}/>}
   {FRUITS.map(f=><div key={f} className="orchard-choice"><b>{FRUIT[f].names[lang]}</b>
    <button type="button" data-orchard-buy={f} onClick={()=>act({kind:'buy',fruit:f,day})}>{L('苗を買う','Buy sapling','なえを かう')} · {FRUIT[f].cost}</button>
    <button type="button" data-orchard-propagate={f} disabled={state.inventory[f]<2} onClick={()=>act({kind:'propagate',fruit:f,day})}>{L('実2個で苗を増やす','Grow a sapling from 2 fruit','み 2こで なえを ふやす')}</button>
   </div>)}
  </div>}
  {site>=0&&!nursery&&<div className="orchard-actions" data-orchard-actions={site}>
   <h3>{L('植え穴','Planting bed','うえあな')} {site+1}</h3>
   {t?<div className="orchard-buttons">
    {t.watered<2&&<button type="button" data-orchard-water disabled={t.lastWater===day||clear} onClick={()=>act({kind:'water',site,day})}><Droplets size={16}/>{L('水をやる','Water tree','みずを やる')}</button>}
    {fruitStage(t,day)==='ripe'&&<button type="button" data-orchard-harvest disabled={clear} onClick={()=>act({kind:'harvest',site,day})}><Apple size={16}/>{L('実を3個とる','Pick 3 fruit','みを 3こ とる')}</button>}
    {!clear?<button type="button" onClick={()=>{stop();setClear(true);}}><Shovel size={16}/>{L('木を片付ける','Remove this tree','きを かたづける')}</button>:
     <div className="orchard-confirm"><p>{L('木は苗に戻りません。片付けますか？','The sapling will not be returned. Remove the tree?','なえは もどらないよ。かたづける？')}</p><button type="button" onClick={()=>act({kind:'clear',site,day})}>{L('片付ける','Remove tree','かたづける')}</button><button type="button" onClick={()=>setClear(false)}>{L('やめる','Cancel','やめる')}</button></div>}
   </div>:<div className="orchard-buttons"><select aria-label={L('苗の種類','Sapling type','なえの しゅるい')} value={choice} onChange={e=>choose(e.target.value as Fruit)}>{FRUITS.map(f=><option key={f} value={f}>{FRUIT[f].names[lang]} ({state.inventory[FRUIT[f].sapling]})</option>)}</select>
    <button type="button" data-orchard-plant disabled={!state.inventory[FRUIT[choice].sapling]} onClick={()=>act({kind:'plant',fruit:choice,site,day})}><Sprout size={16}/>{L('苗を植える','Plant sapling','なえを うえる')}</button></div>}
  </div>}
  {site<0&&!nursery&&<p className="orchard-tip">{L('苗売り場か植え穴の隣へ歩いてください。','Walk beside the nursery or a planting bed.','なえうりばか うえあなの となりへ あるこう。')}</p>}
  <p role="status" className="orchard-notice">{notice&&notices[notice][lang]}</p>
  <button type="button" data-orchard-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('工作台へ戻る','Back to workshop','こうさくだいへ もどる')}</button>
 </div>
 </section>;
}
