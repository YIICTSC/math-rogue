import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Layers,Mountain,Search} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {GEOLOGY,GEOLOGY_CASES,GEOLOGY_DESK,GEOLOGY_ENTRY,GEOLOGY_IDS,GEOLOGY_MODEL,type GeologyId} from './museumGeologyData';
import {besideGeology,geologyWalkable,type GeologyCode} from './museumGeologyActions';
import {GeologySilhouette,IslandGeologySpecimen} from './IslandGeologySpecimen';
import './islandMuseumGeology.css';
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const noticeText:Partial<Record<GeologyCode,readonly [string,string,string]>>={
 donated:['寄贈して展示しました。','Donated and placed on display.','きぞうした ひょうほんを てんじしたよ。'],
 'save-failed':['保存できなかったため、標本は手元に残っています。','Could not save. The sample is still in your bag.','ほぞんできなかったので、ひょうほんは もちものに あるよ。'],
 stale:['島の記録が変わりました。開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'wrong-site':['寄贈台の隣で渡してください。','Stand beside the donation desk.','きぞうだいの となりで わたしてね。'],
 'no-sample':['まだ標本を持っていません。','You have not found that sample.','まだ ひょうほんを もっていないよ。'],
};
type Props={state:IslandState;lang:0|1|2;paused:boolean;low:boolean;onDonate:(p:IslandPoint,id:GeologyId)=>GeologyCode;onBack:()=>void};
export function IslandMuseumGeology({state,lang,paused,low,onDonate,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(GEOLOGY_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(GEOLOGY_ENTRY),pose=useRef<IslandPoint>(GEOLOGY_ENTRY);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [notice,setNotice]=useState<GeologyCode>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};

 useEffect(()=>{
  if(paused){stop();return;}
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
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,geologyWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const title=useRef<HTMLElement>(null);useEffect(()=>{title.current?.focus();},[]);
 const cell=movementCell(p),desk=besideGeology(p,GEOLOGY_DESK),model=besideGeology(p,GEOLOGY_MODEL);
 const near=GEOLOGY_IDS.find(id=>besideGeology(p,GEOLOGY_CASES[id]));
 const specimens=state.geology?.specimens??{},count=GEOLOGY_IDS.filter(id=>specimens[id]==='displayed').length;
 const [observed,setObserved]=useState<GeologyId>(),[side,turn]=useState(false),[compare,setCompare]=useState(false),[layers,changeLayers]=useState(false);
 const progress=GEOLOGY_IDS.reduce((n,id,i)=>n|(specimens[id]==='displayed'?1<<i:0),layers?8:0);
 const display=near===observed&&observed&&specimens[observed]==='displayed'?observed:undefined;
 return <section className="island-geology" data-island-geology data-geology-pos={cell.x+','+cell.z} data-geology-pose={p.x.toFixed(3)+','+p.z.toFixed(3)}>
  <div className="island-geology-room">
   <strong ref={title} tabIndex={-1}><Mountain size={18}/> {L('岩石・地層展示室','Rocks and layers gallery','がんせき・ちそう てんじしつ')}</strong>
   <IslandRetailRoom3d kind="geology" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear}
    look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} active={near?GEOLOGY_IDS.indexOf(near):-1} progress={progress}
    lowQuality={low} label={L('岩石標本と地層模型がある展示室','Gallery with rock specimens and a sediment model','いわと ちそうの もけいが ある てんじしつ')}
    fallback={<svg className="island-geology-floor" viewBox="0 0 280 240" role="img" aria-label={L('寄贈台と3つの標本ケース、地層模型がある展示室','Gallery with donation desk, three specimen cases and a layers model','きぞうだいと 3つの ひょうほん、ちそうの もけいの ある へや')}>
    <rect width="280" height="240" fill="#b9b8a5" rx="12"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="4" fill={i%2?'#c8cbc0':'#d5d4c0'}/>)}
    <rect x="124" y="31" width="32" height="49" rx="5" fill="#607f72"/><path d="M130 61h20m-20 5h20" stroke="#d1dfc3" strokeWidth="2"/>
    <rect x="121" y="201" width="38" height="38" rx="5" fill="#829b83"/>
    {GEOLOGY_IDS.map(id=>{const q=GEOLOGY_CASES[id];const active=specimens[id]==='displayed';return <g key={id} transform={'translate('+(q.x*40)+' '+(q.z*40)+')'}>
     <rect x="2" y="5" width="36" height="32" rx="6" fill={active?'#8ca694':'#aea995'} stroke={near===id?'#39705a':'#e5ead9'} strokeWidth={near===id?2.4:1.2}/>
     {active&&<svg x="6" y="5" width="28" height="24" viewBox="0 0 100 72"><GeologySilhouette id={id}/></svg>}
     <path d="M8 30h11" stroke="#eeebd6" strokeWidth="2"/>
    </g>;})}
    <g transform="translate(200 160)"><rect x="3" y="5" width="34" height="33" rx="4" fill="#b18664"/><path d="M7 11h26v7H7zm0 9h26v6H7zm0 8h26v5H7z" fill="#efd7ac"/><path d="M7 20h26v6H7z" fill="#d5be85"/></g>
    <g transform={'translate('+(p.x*40+20)+' '+(p.z*40+20)+')'} aria-hidden="true">
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={0} z={0}/>
    </g>
   </svg>}/>
   <IslandStick disabled={paused} label={L('展示室を歩く','Walk in the gallery','てんじしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-geology-content">
   <p>{L('岩・川岸・砂浜で見つけた標本を持ち寄ろう。','Bring samples you find by rocks, rivers and sandy shores.','いわ、かわぎし、すなはまで みつけた ひょうほんを もってこよう。')}</p>
   <ul className="island-geology-list">{GEOLOGY_IDS.map(id=><li key={id} data-geology-sample={id} data-geology-state={specimens[id]??'missing'}>
    <span><b>{GEOLOGY[id].names[lang]}</b><small>{GEOLOGY[id].where[lang]}</small></span>
    <span>{specimens[id]==='displayed'?L('展示中','On display','てんじちゅう'):specimens[id]==='held'?L('持っています','In your bag','もっている'):L('未発見','Undiscovered','みつけていない')}</span>
    {desk&&specimens[id]==='held'&&<button type="button" data-geology-donate={id} onClick={()=>setNotice(onDonate(pose.current,id))}>{L('寄贈する','Donate','きぞうする')}</button>}
   </li>)}</ul>
   {near&&specimens[near]==='displayed'&&<button type="button" data-geology-inspect={near} onClick={()=>{setObserved(near);turn(false);setCompare(false);}}><Search size={16}/>{L('標本を調べる','Inspect specimen','ひょうほんを しらべる')}</button>}
   {display&&<div className="island-geology-observation" data-geology-observed={display}>
    <h4>{GEOLOGY[display].names[lang]}</h4>
    <IslandGeologySpecimen id={display} side={side} low={low}/>
    <button type="button" data-geology-turn aria-pressed={side} onClick={()=>turn(!side)}>{side?L('正面から見る','View from the front','しょうめんから みる'):L('横から見る','View from the side','よこから みる')}</button>
    <p>{GEOLOGY[display].features[lang]} {GEOLOGY[display].reasoning[lang]}</p>
    <small>{L('模型は実物と同じ縮尺ではありません。','Models are not shown at actual scale.','もけいは ほんとうの おおきさとは ちがうよ。')}</small>
    {display!=='sand'&&specimens.angular==='displayed'&&specimens.pebble==='displayed'&&<button type="button" data-geology-compare aria-pressed={compare} onClick={()=>setCompare(!compare)}>{L('角ばった石と丸い石を比べる','Compare angular and rounded stones','かどの ある いしと まるい いしを くらべる')}</button>}
    {compare&&<div className="island-geology-compare">{(['angular','pebble'] as const).map(id=><figure key={id}><GeologySilhouette id={id}/><figcaption>{GEOLOGY[id].names[lang]}</figcaption></figure>)}</div>}
   </div>}
   {model&&<div className="island-geology-layers" data-geology-layers={layers?'settled':'mixed'}>
    <h4><Layers size={16}/> {L('粒が積もる模型','Sediment layers model','つぶが つもる もけい')}</h4>
    <svg viewBox="0 0 226 69" role="img" aria-label={layers?L('下に小石、上に砂が積もる模型','Model with pebbles below sand','したに こいし、うえに すなが つもる もけい'):L('小石と砂が混ざった模型','Model with mixed pebbles and sand','こいしと すなが まざった もけい')}>
     <rect x="1" y="1" width="224" height="67" rx="6" fill="#b8d9d6"/>
     {layers&&<path d="M2 50h222v16H2z" fill="#989584"/>}
     {layers&&<path d="M2 39h222v12H2z" fill="#ccad6c"/>}
     {Array.from({length:23},(_,i)=><circle key={i} cx={9+(i*41)%209} cy={layers?(i%4===0?55+(i%3):41+i%7):18+(i*19)%42} r={i%4===0?4.4:1.65} fill={i%4===0?'#687e7e':'#fff0b7'}/>)}
    </svg>
    <button type="button" data-geology-layer-toggle onClick={()=>changeLayers(!layers)}>{layers?L('粒を混ぜ直す','Mix the grains again','つぶを まぜなおす'):L('粒が沈む様子を見る','Watch the grains settle','つぶが しずむ ようすを みる')}</button>
    <p>{L('この模型では、大きい粒が先に沈んで下に集まります。実際の川では、水の速さや粒の形・重さでも積もり方が変わります。','In this model larger grains settle first. In a real river, water speed, grain shape and density also affect deposits.','この もけいでは、おおきい つぶが さきに しずむよ。ほんとうの かわでは、みずの はやさや つぶの かたち、おもさでも かわるよ。')}</p>
   </div>}
   {!near&&!desk&&!model&&<p>{L('寄贈台やケースの隣まで歩いてみよう。','Walk beside the donation desk or a display case.','きぞうだいや ケースの となりまで あるこう。')}</p>}
   <p data-geology-count={count}>{L('展示標本','Displayed samples','てんじ ひょうほん')} {count}/3</p>
   <p role="status" className="geology-notice">{notice&&noticeText[notice]?.[lang]}</p>
   <button type="button" data-geology-back onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('博物館に戻る','Back to museum','はくぶつかんに もどる')}</button>
  </div>
 </section>;
}
