import {useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,Camera,Check,Flashlight,Gauge,Waves} from 'lucide-react';
import type {IslandState} from './engine';
import type {DeepSeaCode,DeepSeaObservation} from './museumDeepSeaActions';
import {DEEP_SEA_IDS,DEEP_SEA_STOPS,type DeepSeaStop} from './museumDeepSeaData';
import {IslandDeepSeaWindow3d} from './IslandDeepSeaWindow3d';
import './islandMuseumDeepSea.css';

const palette={
 sunlit:['#87cfe0','#28677e','#e7fbdf'],
 twilight:['#203e58','#101d34','#8de8d8'],
 midnight:['#101f36','#060e21','#b5f2dc'],
} as const;
const result:Record<DeepSeaCode,readonly [string,string,string]>={
 recorded:['観察日誌に記録しました。','Observation saved in the log.','かんさつ にっしに きろくしたよ。'],
 already:['この層は記録済みです。','This zone is already recorded.','この そうは もう きろくしたよ。'],
 light:['画面のヒントに合わせて、灯りを切り替えてください。','Use the hint to switch the light before logging the observation.','ヒントを みて、ライトを つけたり けしたり しよう。'],
 unavailable:['ここでは観察を記録できません。','The observation can’t be saved here.','ここでは かんさつを きろく できないよ。'],
 stale:['島の記録が変わりました。開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できなかったため、日誌は変わっていません。','Could not save. The observation log is unchanged.','ほぞん できなかったので、にっしは そのままだよ。'],
};
function SeaWindow({zone,lamp,label}:{zone:DeepSeaStop;lamp:boolean;label:string}){
 const id=useId(),[top,bottom,accent]=palette[zone],moon=zone==='midnight',rays=zone==='sunlit';
 const light=moon&&lamp,mono=moon&&!lamp;
 return <svg className="island-deep-window" viewBox="0 0 440 248" role="img" aria-label={label}>
  <defs>
   <linearGradient id={id+'water'} x2="0" y2="1"><stop stopColor={top}/><stop offset="1" stopColor={bottom}/></linearGradient>
   <linearGradient id={id+'lamp'}><stop stopColor="#f5ecba" stopOpacity=".62"/><stop offset="1" stopColor="#fbf3cf" stopOpacity=".07"/></linearGradient>
   <radialGradient id={id+'glow'}><stop stopColor={accent} stopOpacity=".85"/><stop offset="1" stopColor={accent} stopOpacity="0"/></radialGradient>
  </defs>
  <rect width="440" height="248" rx="17" fill={`url(#${id}water)`}/>
  {rays&&<g fill="#f3ffe8" opacity=".21"><path d="M20 0h68l91 220h-36z"/><path d="M132 0h45l67 187h-21z"/><path d="M278 0h61l65 125h-29z"/></g>}
  <g opacity={rays ? .7 : lamp ? .52 : .22}>
   {Array.from({length:58},(_,i)=><circle key={i} cx={9+(i*71)%421} cy={9+(i*43)%223} r={.6+(i%5)*.32} fill={accent}/>)}
  </g>
  {lamp&&<path d="M115 142L412 58V214Z" fill={`url(#${id}lamp)`}/>}
  {zone==='sunlit'&&<g fill="#c7eee8" stroke="#eff5b5" strokeWidth="1.5">
   {[[273,58],[345,100],[233,106],[316,179],[369,157]].map(([x,y],i)=><g key={x} transform={'translate('+x+' '+y+')'}>
    <circle r={7+i%3*2} fill="#9dd9a1"/><path d="M0-14v28m-14-14h28m-10-10l20 20m0-20l-20 20" opacity=".68"/><circle r="3" fill="#eaffc5"/>
   </g>)}
  </g>}
  {zone==='twilight'&&<g transform="translate(300 120)">
   <path d="M-61 4l-29-22v33L-57 8Q-23 39 21 14Q58-1 35-23Q1-44-55-11Z" fill={lamp?'#b9c6be':'#536380'} stroke="#93aea8" strokeWidth="1.9"/>
   <path d="M-17-20l16-14 12 12m-34 38l13 16 22-17" fill="#738391"/><circle cx="28" cy="-10" r="9" fill="#d6ecd6"/><circle cx="30" cy="-10" r="4" fill="#263346"/>
   {[[-48,7],[-36,12],[-21,15],[-4,16],[14,13],[30,8]].map(([x,y])=><g key={x}>
    {!lamp&&<circle cx={x} cy={y} r="11" fill={`url(#${id}glow)`}/>}
    <circle cx={x} cy={y} r={lamp?2.2:3.6} fill={lamp?'#749e9f':'#99ffce'}/>
   </g>)}
  </g>}
  {moon&&<g transform="translate(315 141)">
   <path d="M-51 18l-39 18v-41l41 5Q-34-42 19-38Q69-37 57 9Q53 38 17 43Q-24 48-51 18Z"
    fill={light?'#51677a':'#151f31'} stroke={light?'#8ea2a7':'#233248'} strokeWidth="2"/>
   <path d="M43-15Q21-29 21-46Q22-68 50-62Q66-60 67-45" fill="none" stroke={light?'#b4bac2':'#39485b'} strokeWidth="3.5" strokeLinecap="round"/>
   <circle cx="67" cy="-45" r="17" fill={`url(#${id}glow)`}/><circle cx="67" cy="-45" r="4.2" fill="#b6ffdc"/>
   {!mono&&<><path d="M27 8Q51 14 57 1Q53 27 25 28Z" fill="#25384c"/><circle cx="38" cy="-13" r="6" fill="#d2cb96"/><circle cx="40" cy="-13" r="3" fill="#293242"/><path d="M-32 20l-9 21 25-16" fill="#5c7484"/></>}
  </g>}
  <g transform="translate(73 151)"><ellipse cx="0" cy="21" rx="41" ry="6" fill="#050f21" opacity=".28"/>
   <path d="M-43 5l-9-17v29l9-8Q-36 22 4 22Q33 20 43 4Q36-18 9-18H-27Q-40-18-43 5Z" fill="#c99b62" stroke="#795d4b" strokeWidth="2"/>
   <rect x="-18" y="-23" width="24" height="9" rx="4" fill="#f6dc9f"/><path d="M-6-23v-14h13" stroke="#a9c9c4" strokeWidth="3" fill="none"/>
   <circle cx="9" cy="2" r="12" fill="#34596b" stroke="#f5e8af" strokeWidth="3"/><circle cx="5" cy="-1" r="3" fill="#a6d9d4"/>
   <circle cx="39" cy="4" r="4" fill={lamp?'#fff0ac':'#8b796d'}/>
  </g>
  <rect x="2" y="2" width="436" height="244" rx="16" stroke="#94beb7" strokeWidth="2" fill="none" opacity=".6"/>
 </svg>;
}
export function IslandMuseumDeepSea({state,lang,onRecord,onBack}:{state:IslandState;lang:0|1|2;onRecord:(a:DeepSeaObservation)=>DeepSeaCode;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [zone,setZone]=useState<DeepSeaStop>('sunlit'),[lamp,setLamp]=useState(false),[notice,setNotice]=useState<DeepSeaCode>();
 const head=useRef<HTMLHeadingElement>(null);useEffect(()=>{head.current?.focus();},[]);
 const stop=DEEP_SEA_STOPS[zone],observed=state.deepSeaLog?.observed??[],ready=lamp===stop.lamp,seen=observed.includes(zone);
 const hint=ready?L('観察できます','Ready to observe','かんさつ できるよ'):stop.lamp?L('ライトを点けて姿を見よう','Switch on the lamp to see its shape','ライトを つけて かたちを みよう'):L('ライトを消して、もともとの光を見よう','Switch off the lamp to see natural light','ライトを けして もとの ひかりを みよう');
 return <section className="island-deep-gallery" data-island-deep-gallery data-deep-zone={zone} data-deep-lamp={lamp}>
  <header><h3 ref={head} tabIndex={-1}><Waves size={19}/>{L('深海観測室','Deep sea observation gallery','しんかい かんそくしつ')}</h3>
   <p>{L('海の光と生き物を比べる、博物館の観察シミュレーターです。','Explore light and life in the museum’s ocean simulator.','うみの ひかりと いきものを くらべる はくぶつかんの もけいだよ。')}</p>
  </header>
  <div className="island-deep-layout">
   <div className="island-deep-view"><div className="island-deep-porthole" role="img" aria-label={stop.subject[lang]}>
     <IslandDeepSeaWindow3d zone={zone} lamp={lamp}/>
     <div className="island-deep-illustration" aria-hidden="true"><SeaWindow zone={zone} lamp={lamp} label={stop.subject[lang]}/></div>
    </div>
    <div className="island-deep-depth"><Gauge size={18}/><strong>{stop.depth} m</strong><span>{stop.names[lang]} · {stop.subject[lang]}</span></div>
   </div>
   <div className="island-deep-controls">
    <div className="island-deep-stops" aria-label={L('観察する深さ','Observation depths','かんさつする ふかさ')}>
     {DEEP_SEA_IDS.map(id=><button type="button" key={id} aria-pressed={zone===id} data-deep-stop={id} onClick={()=>{setZone(id);setNotice(undefined);}}>
      <span>{DEEP_SEA_STOPS[id].names[lang]} · {DEEP_SEA_STOPS[id].depth} m</span>{observed.includes(id)&&<Check size={17} aria-label={L('記録済み','Recorded','きろくずみ')}/>}
     </button>)}
    </div>
    <button type="button" data-deep-toggle-lamp aria-pressed={lamp} onClick={()=>{setLamp(!lamp);setNotice(undefined);}}><Flashlight size={16}/>{lamp?L('ライトを消す','Turn lamp off','ライトを けす'):L('ライトを点ける','Turn lamp on','ライトを つける')}</button>
    <p className="island-deep-hint">{hint}</p>
    <button type="button" data-deep-record disabled={!ready||seen} onClick={()=>setNotice(onRecord({zone,depth:stop.depth,lamp}))}><Camera size={17}/>{seen?L('観察日誌に記録済み','Already in the log','にっしに きろくずみ'):L('観察日誌に記録','Record observation','にっしに きろく')}</button>
   </div>
  </div>
  <div className="island-deep-note" data-deep-observed={observed.length}>
   <p>{stop.note[lang]}</p><small>{L('観察日誌','Observation log','かんさつ にっし')} {observed.length} / 3</small>
   <p role="status" data-deep-result={notice??'idle'}>{notice&&result[notice][lang]}</p>
  </div>
  <button type="button" data-deep-back onClick={onBack}><ArrowLeft size={16}/>{L('博物館に戻る','Back to museum','はくぶつかんに もどる')}</button>
 </section>;
}
