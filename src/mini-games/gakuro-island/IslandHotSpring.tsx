import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Waves} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {type IslandPoint,type IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {SPRING_FEATURES,SPRING_HOURS,SPRING_NAME,SPRING_SEASONS,SPRING_STATIONS,SPRING_STEPS,SPRING_POSTCARDS,type SpringStep} from './islandSpringData';
import {springRound,type SpringAnswers,type SpringResult} from './islandSpringActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import './islandMuseumDinosaur.css';
import './islandHotSpring.css';

const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};

const messages:Record<SpringResult,readonly [string,string,string]>={
 prepared:['準備できました。','Ready!','じゅんびが できたよ。'],
 'not-yet':['かけ湯、お湯の模型、足湯の順に進みましょう。','Visit the rinse station, model, then footbath.','かけゆ、もけい、あしゆ の じゅんに いこう。'],
 wrong:['案内を見直して、もう一度試しましょう。','Read the hint and try again.','あんないを みて もういちど やろう。'],
 'too-far':['体験台の前まで歩いてください。','Walk up to a station first.','たいけんだいの まえまで あるこう。'],
 closed:['体験時間は10:00〜21:00です。','Activities are open from 10:00 to 21:00.','たいけんは 10じから 21じまで。'],
 stale:['島の日付が変わりました。今日の体験を始められます。','A new island day has begun. Try today’s activity.','あたらしい ひに なったよ。きょうの たいけんを しよう。'],
 already:['この季節の絵はがきは記録済みです。','This season’s postcard is already in your collection.','この きせつの はがきは もっているよ。'],
 recorded:['季節の絵はがきを記録しました。','Seasonal postcard saved.','きせつの はがきを きろくしたよ。'],
 unavailable:['今は体験できません。','The bathhouse is unavailable right now.','いまは たいけん できないよ。'],
 'save-failed':['保存できませんでした。その場で保存をやり直せます。','Could not save. You can try saving again.','ほぞんできなかったよ。もういちど ほぞんできるよ。'],
};

export function IslandHotSpring({state,lang,paused,lowQuality,sound,onStep,onFinish}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onStep:(p:IslandPoint,key:string,step:SpringStep,v:string,answers:SpringAnswers)=>SpringResult;
 onFinish:(p:IslandPoint,key:string,answers:SpringAnswers)=>SpringResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const [draft,setDraft]=useState<{key:string;answers:SpringAnswers}>({key:'',answers:{}}),[notice,setNotice]=useState<SpringResult>();
 const [mix,setMix]=useState({key:'',warm:0,cool:0});
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const round=springRound(state),card=SPRING_POSTCARDS[round.season],active=SPRING_STATIONS.findIndex((_,i)=>atRetailStand(point,i)),task=SPRING_STEPS[active];
 const expected=draft.key===round.key?draft.answers:{},stage=Object.keys(expected).length;
 const dose=mix.key===round.key?mix:{key:round.key,warm:0,cool:0};
 const recordedSeasons=state.springJournal?.seasons??[],recorded=recordedSeasons.includes(round.season),seasonIndex=SPRING_SEASONS.indexOf(round.season);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 useEffect(()=>setNotice(undefined),[round.key,active]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[60,64,67,72,69,67,64,62,60],start=ctx.currentTime+.06;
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
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 function choose(step:SpringStep,v:string){
  const code=onStep(pos.current,round.key,step,v,expected);setNotice(code);
  if(code==='prepared')setDraft({key:round.key,answers:{...expected,[step]:v}});
 }
 return <section className="island-dino-wing island-camp island-hot-spring" data-island-hot-spring data-spring-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-spring-step={task??'none'} data-spring-stage={stage} data-spring-postcards={recordedSeasons.length}>
  <div className="island-dino-stage"><b>{SPRING_NAME[lang]}</b>
   <IslandRetailRoom3d kind="hotSpring" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={stage+8*seasonIndex} lowQuality={lowQuality}
    label={L('かけ湯台と石の足湯がある温泉の3D室内','3D bathhouse with a stone footbath','かけゆだいと いしの あしゆが ある おんせん')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('温泉の平面図','Bathhouse floor plan','おんせんの ちず')}>
     <rect width="350" height="270" rx="14" fill="#ccb990"/><path d="M12 151h326v40H12zM155 88h40v170h-40z" fill="#e9dbb7"/>
     {SPRING_STATIONS.map((p,i)=><g key={i}><rect x={p.x*50} y={p.z*45} width="50" height="48" rx="13" fill={active===i?'#ffe49c':'#6b9d99'}/><text x={p.x*50+25} y={p.z*45+31} textAnchor="middle" fontSize="21" fill="#234d50">{['●','+','♨'][i]}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('温泉の中を歩く','Walk around the bathhouse','おんせんの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>{SPRING_HOURS[0]}:00–{SPRING_HOURS[1]}:00</b><b><Waves size={16}/>{L('温泉の絵はがき','Bathhouse postcards','おんせんの はがき')} {recordedSeasons.length}/4</b></div>
   <p>{L('番台のゆの：かけ湯のあと、お湯の模型と石の足湯を楽しんでいってね。','Yuno at the desk: Rinse first, then try the model and visit the stone footbath.','ばんだいの ゆの：かけゆの あと、もけいと いしの あしゆを たのしんでね。')}</p>
   <ul className="island-camp-steps">{SPRING_STEPS.map((name,i)=><li key={name} aria-current={task===name?'step':undefined}><span>{expected[name]?'✓':i+1}</span>{SPRING_FEATURES[i][lang]}</li>)}</ul></IslandFacilityNotes>
   {!round.open?<p data-spring-closed>{messages.closed[lang]}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-spring-result={notice} role="status">{messages[notice][lang]}</p>} lang={lang} rows={SPRING_FEATURES.map(label=>label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:!task?<p>{messages['too-far'][lang]}</p>:<div className="island-dino-card">
    <h3>{SPRING_FEATURES[active][lang]}</h3>
    {task==='wash'?<>
     <p>{L('みんなで使う足湯に入る前は、何をする？','What should you do before using a shared footbath?','みんなで つかう あしゆの まえに、なにを する？')}</p>
     <div className="island-path-tools">
      <button type="button" data-spring-answer="run" disabled={paused} onClick={()=>choose('wash','run')}>{L('すぐに足湯に入る','Go straight to the footbath','すぐに あしゆに はいる')}</button>
      <button type="button" data-spring-answer="rinse" disabled={paused} onClick={()=>choose('wash','rinse')}>{L('足を洗う','Rinse your feet','あしを あらう')}</button>
     </div></>:task==='blend'?<>
     <p>{L('模型の札どおりに、お湯と水のメモリをそろえよう。数字は模型の目盛りで、実際の温度ではありません。','Match the warm and cool water levels on the model. These are model marks, not actual temperatures.','もけいの ふだと おなじ めもりに しよう。すうじは ほんものの おんどでは ないよ。')}</p>
     <div className="island-spring-model">
      {(['warm','cool'] as const).map(side=><div key={side} data-level={side}>
       <b>{side==='warm'?L('お湯','Warm','おゆ'):L('水','Cool','みず')} {dose[side]} / {card[side]}</b>
       <meter min="0" max="5" value={dose[side]} aria-label={side==='warm'?L('お湯の目盛り','Warm level','おゆの めもり'):L('水の目盛り','Cool level','みずの めもり')}/>
       <div>{([-1,1] as const).map(delta=><button type="button" key={delta} data-spring-meter={side+(delta>0?'+':'-')} disabled={paused||(delta>0?dose[side]>=5:dose[side]<=0)} onClick={()=>setMix({...dose,[side]:dose[side]+delta})}
        aria-label={(side==='warm'?L('お湯','Warm water','おゆ'):L('水','Cool water','みず'))+(delta>0?' +1':' −1')}>{delta>0?'+':'−'}</button>)}</div>
      </div>)}
     </div>
     <button type="button" data-spring-mix disabled={paused} onClick={()=>choose('blend',dose.warm+':'+dose.cool)}>{L('目盛りを確かめる','Check the levels','めもりを たしかめる')}</button>
    </>:<>
     <p>{L('湯けむりのそばでひとやすみ。今の季節の絵はがきを選ぼう。','Rest by the steam and choose the postcard for this season.','ゆけむりの そばで ひとやすみ。いまの きせつの はがきを えらぼう。')} <b>{FARM_SEASON_NAMES[round.season][lang]}</b></p>
     <div className="island-spring-postcards">{SPRING_SEASONS.map(season=><button key={season} type="button" data-spring-answer={season} disabled={paused} onClick={()=>choose('rest',season)} aria-pressed={expected.rest===season}>
      <span aria-hidden="true" style={{color:SPRING_POSTCARDS[season].color}}>{SPRING_POSTCARDS[season].mark}</span>{SPRING_POSTCARDS[season].name[lang]}</button>)}</div>
     <button type="button" data-spring-save disabled={paused||stage!==3||recorded} onClick={()=>setNotice(onFinish(pos.current,round.key,expected))}>{recorded?L('この季節は記録済み','Season already recorded','きろくずみ'):L('絵はがきを記録する','Save the postcard','はがきを きろくする')}</button>
    </>}
   </div>
   }</IslandFacilityMenu>


   <p className="island-camp-journal">{SPRING_SEASONS.map(s=><span key={s} data-stamped={recordedSeasons.includes(s)}>{recordedSeasons.includes(s)?'✓ ':''}{FARM_SEASON_NAMES[s][lang]}</span>)}</p>
   <button type="button" data-spring-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('湯けむりの曲を聴く','Play the Misty Stone theme','ゆけむりの おんがくを きく')}</button>
  </div>
 </section>;
}
