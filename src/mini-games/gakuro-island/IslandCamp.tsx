import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,TentTree} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {type IslandPoint,type IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {CAMP_FEATURES,CAMP_HOURS,CAMP_NAME,CAMP_SEASONS,CAMP_STATIONS,CAMP_STEPS,CAMP_WATCH,type CampStep} from './islandCampData';
import {campRound,type CampAnswers,type CampResult} from './islandCampActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import './islandMuseumDinosaur.css';
import './islandCamp.css';

const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
const messages:Record<CampResult,readonly [string,string,string]>={
 prepared:['準備できました。','Ready!','じゅんび できたよ。'],
 'not-yet':['テント、明かり、見晴らし台の順に進みましょう。','Visit the tent, the light, then the lookout.','テント、あかり、みはらしだいの じゅんに いこう。'],
 wrong:['もう一度、見本をよく見て選びましょう。','Look at the examples and try again.','もういちど よく みて えらぼう。'],
 'too-far':['体験したい場所まで歩きましょう。','Walk up to a station first.','たいけん する ばしょまで あるこう。'],
 closed:['体験時間は8:00〜20:00です。','Activities are open from 8:00 to 20:00.','たいけんは 8じから 20じまで。'],
 stale:['島の日付が変わりました。今日の体験を始められます。','A new island day has begun. Try today’s camp.','あたらしい ひに なったよ。きょうの たいけんを しよう。'],
 already:['この季節のスタンプは記録済みです。','This season’s stamp is already in your journal.','この きせつの スタンプは きろくずみだよ。'],
 recorded:['キャンプ手帳に季節のスタンプを押しました。','Seasonal camp stamp saved.','きせつの スタンプを キャンプてちょうに おしたよ。'],
 unavailable:['今は体験できません。','Camping is unavailable right now.','いまは たいけん できないよ。'],
 'save-failed':['保存できませんでした。体験はそのままで保存をやり直せます。','Could not save. Your completed activity is ready to retry.','ほぞん できなかったよ。もういちど ほぞん できるよ。'],
};
const choices={
 tent:[['slope','斜面','Slope','さか'],['flat','平らな芝生','Flat grass','たいらな しばふ'],['puddle','水たまり','Puddle','みずたまり']],
 light:[['mirror','鏡','Mirror','かがみ'],['leaf','葉っぱ','Leaf','はっぱ'],['lantern','ランタン','Lantern','ランタン']],
} as const;

export function IslandCamp({state,lang,paused,lowQuality,sound,onStep,onFinish}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onStep:(p:IslandPoint,key:string,step:CampStep,v:string,answers:CampAnswers)=>CampResult;
 onFinish:(p:IslandPoint,key:string,answers:CampAnswers)=>CampResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const [draft,setDraft]=useState<{key:string;answers:CampAnswers}>({key:'',answers:{}}),[notice,setNotice]=useState<CampResult>();
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const round=campRound(state),look=CAMP_WATCH[round.season],active=CAMP_STATIONS.findIndex((_,i)=>atRetailStand(point,i)),task=CAMP_STEPS[active];
 const expected=draft.key===round.key?draft.answers:{},stage=Object.keys(expected).length;
 const stamped=state.campJournal?.seasons??[],recorded=stamped.includes(round.season),seasonIndex=CAMP_SEASONS.indexOf(round.season);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 useEffect(()=>setNotice(undefined),[round.key,active]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[55,62,67,69,71,69,67,62,55],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.27;
    o.type=i%3===0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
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
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.10,v.z*dt*3.10))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.10,v.z*dt*3.10,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 function choose(step:CampStep,v:string){
  const code=onStep(pos.current,round.key,step,v,expected);setNotice(code);
  if(code==='prepared')setDraft({key:round.key,answers:{...expected,[step]:v}});
 }
 return <section className="island-dino-wing island-camp" data-island-camp data-camp-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-camp-step={task??'none'} data-camp-stage={stage} data-camp-stamps={stamped.length}>
  <div className="island-dino-stage"><b>{CAMP_NAME[lang]}</b>
   <IslandRetailRoom3d kind="camp" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={stage+8*look.count+64*seasonIndex} lowQuality={lowQuality}
    label={L('テントと見晴らし台のある3Dキャンプ場','3D campsite with a tent and lookout','テントと みはらしだいの 3Dキャンプじょう')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('キャンプ場の平面図','Campground map','キャンプじょうの ちず')}>
     <rect width="350" height="270" rx="14" fill="#aaba73"/><path d="M12 170h326v42H12zM155 85h40v173h-40z" fill="#e5cc90"/>
     {CAMP_STATIONS.map((p,i)=><g key={i}><rect x={p.x*50+4} y={p.z*45+3} width="42" height="42" rx="9" fill={active===i?'#ffe49c':'#6c8e75'}/><text x={p.x*50+25} y={p.z*45+29} textAnchor="middle" fontSize="20" fill="#193428">{['△','☀','★'][i]}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('キャンプ場を歩く','Walk around camp','キャンプじょうを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>{CAMP_HOURS[0]}:00–{CAMP_HOURS[1]}:00</b><b><TentTree size={16}/>{L('キャンプ手帳','Camp journal','キャンプてちょう')} {stamped.length}/4</b></div>
   <p>{L('案内係のなぎ：テントと明かりを準備したら、季節の見晴らし台へ。','Guide Nagi: Set up your tent and light, then visit the seasonal lookout.','あんないの なぎ：テントと あかりの あとは、きせつの みはらしだいへ。')}</p>
   <ul className="island-camp-steps">{CAMP_STEPS.map((name,i)=><li key={name} aria-current={task===name?'step':undefined}><span>{expected[name]?'✓':i+1}</span>{CAMP_FEATURES[i][lang]}</li>)}</ul></IslandFacilityNotes>
   {!round.open?<p data-camp-closed>{messages.closed[lang]}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-camp-result={notice} role="status">{messages[notice][lang]}</p>} lang={lang} rows={CAMP_FEATURES.map(label=>label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:!task?<p>{messages['too-far'][lang]}</p>:<div className="island-dino-card">
    <h3>{CAMP_FEATURES[active][lang]}</h3>
    {task==='tent'?<p>{L('テントを置ける、平らでぬれていない場所はどこ？','Which place is level and dry enough for the tent?','テントを おける たいらで ぬれていない ばしょは どこ？')}</p>:
     task==='light'?<p>{L('薄暗くなった足元を明るくする道具はどれ？','Which of these will light the path as it gets dark?','くらくなった みちを てらす どうぐは どれ？')}</p>:
     <><p>{L('見晴らし台の観察：数はいくつ？','Count what you can see from the lookout.','みはらしだいで みえる かずは いくつ？')} {look.name[lang]}</p>
     <div className="island-camp-watch" role="img" aria-label={L(look.name[0]+'が'+look.count+'つ',look.count+' '+look.name[1],look.name[2]+'が '+look.count+'つ')}>{Array.from({length:look.count},(_,i)=><span key={i} aria-hidden="true" style={{color:look.color}}>{look.sign}</span>)}</div></>}
    <div className="island-path-tools">{task==='watch'?[2,3,4,5].map(n=><button key={n} type="button" data-camp-answer={n} disabled={paused} aria-pressed={expected.watch===String(n)} onClick={()=>choose('watch',String(n))}>{n}</button>):
     choices[task].map(row=><button key={row[0]} type="button" data-camp-answer={row[0]} aria-pressed={expected[task]===row[0]} disabled={paused} onClick={()=>choose(task,row[0])}>{row[lang+1]}</button>)}</div>
    {task==='watch'&&<button type="button" data-camp-save disabled={paused||stage!==3||recorded} onClick={()=>setNotice(onFinish(pos.current,round.key,expected))}>{recorded?L('この季節は記録済み','Season already recorded','きろくずみ'):L('季節のスタンプを記録','Save seasonal stamp','きせつの スタンプを きろく')}</button>}
   </div>
   }</IslandFacilityMenu>


   <p className="island-camp-journal">{CAMP_SEASONS.map(s=><span key={s} data-stamped={stamped.includes(s)}>{stamped.includes(s)?'✓ ':''}{FARM_SEASON_NAMES[s][lang]}</span>)}</p>
   <button type="button" data-camp-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('潮風のテーマを聴く','Play the Sea Breeze theme','しおかぜの おんがくを きく')}</button>
  </div>
 </section>;
}
