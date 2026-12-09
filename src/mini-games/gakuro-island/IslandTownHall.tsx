import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Clock3,Music2,Landmark} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getIslandForState,ISLAND_FACILITY_NAMES,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {facilityAchievement,FACILITY_MILESTONES} from './islandFacilityConstructionActions';
import {CONSTRUCTIBLE_FACILITIES,facilityTier} from './islandFacilityConstructionData';
import {TOWN_HOURS,TOWN_NAME,TOWN_SEASONS,TOWN_STATIONS,TOWN_IDEAS,TOWN_IDEA_IDS,townOutingKey,TOWN_OUTING_STOPS,type TownIdea} from './islandTownHallData';
import {townVenue,townVenueDoor} from './islandTownOutingActions';
import {townRound,type TownResult} from './islandTownHallActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import './islandMuseumDinosaur.css';
import './islandTownHall.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};

export function IslandTownHall({state,lang,paused,lowQuality,sound,onRecord}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onRecord:(p:IslandPoint,key:string,idea:TownIdea|undefined)=>TownResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const [notice,setNotice]=useState<TownResult>(),[filter,setFilter]=useState<'built'|'ready'|'locked'>('built');
 const round=townRound(state),seasonIndex=TOWN_SEASONS.indexOf(round.season),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const currentIdea=state.townJournal?.plans[round.season];
 const outingDoor=useMemo(()=>currentIdea?townVenueDoor(state,currentIdea):undefined,[state,currentIdea]);
 const count=TOWN_SEASONS.filter(s=>state.townJournal?.plans[s]).length;
 const progress=facilityAchievement(state),world=getIslandForState(state);
 const rows=CONSTRUCTIBLE_FACILITIES.map(id=>({id,door:islandFacilityDoor(world,id),tier:facilityTier(id)}));
 const shown=rows.filter(row=>(row.door?'built':row.tier<=progress.stage?'ready':'locked')===filter);
 const milestones=[
  [L('採集した場所','Gathering locations','あつめた ばしょ'),progress.gathered],
  [L('図鑑の発見','Wild discoveries','ずかんの はっけん'),progress.wild],
  [L('博物館への寄贈','Museum donations','はくぶつかんの きぞう'),progress.donated],
  [L('作った料理','Recipes made','つくった りょうり'),progress.recipes],
  [L('暮らし相談','Island goals','くらしそうだん'),progress.goals],
 ] as const;
 const messages:Record<TownResult,string>={
  recorded:L('掲示板の企画メモを更新しました。','Noticeboard plan updated.','けいじばんの メモを かえたよ。'),
  unchanged:L('同じ内容が記録済みです。','That choice is already saved.','おなじ メモが あるよ。'),
  'too-far':L('掲示板の前まで歩いてください。','Walk to the noticeboard.','けいじばんの まえまで あるこう。'),
  closed:L('役場の受付は8:00〜18:00です。','Town hall is open from 08:00 to 18:00.','やくばは 8じから 18じまで。'),
  stale:L('島の記録が変わりました。開き直してください。','Island records changed. Please reopen.','しまの きろくが かわったよ。ひらきなおしてね。'),
  unavailable:L('今は受け付けできません。','This desk is unavailable right now.','いまは うけつけ できないよ。'),
  'save-failed':L('保存できませんでした。前のメモはそのままです。','Could not save. Your previous plan is intact.','ほぞん できなかったよ。まえの メモは そのまま。'),
 };
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 useEffect(()=>setNotice(undefined),[round.key,active]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[55,62,67,71,69,67,64,62,67],start=ctx.currentTime+.06;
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
 return <section className="island-dino-wing island-camp island-town-hall" data-island-town-hall data-town-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-town-station={active} data-town-plans={count} data-town-current={currentIdea??'none'}>
  <div className="island-dino-stage"><b>{TOWN_NAME[lang]}</b>
   <IslandRetailRoom3d kind="townHall" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={TOWN_IDEA_IDS.findIndex(i=>i===currentIdea)+1} lowQuality={lowQuality}
    label={L('木と緑の時計台がある役場の3D室内','3D town hall with a green civic clock','きと みどりの とけいが ある やくば')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('役場の平面図','Town hall floor plan','やくばの ちず')}>
     <rect width="350" height="270" rx="14" fill="#d8cba6"/><path d="M16 145h318v52H16zM151 50h48v209h-48z" fill="#acc1a7"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#4a7365'}/><text x={x*50+25} y={84} textAnchor="middle" fontSize="19" fill={active===i?'#284237':'#ffecd3'}>{['★','⌂','◇'][i]}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('役場の中を歩く','Walk around town hall','やくばの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>08:00–18:00</b><b><Landmark size={16}/>{L('季節の企画メモ','Seasonal plans','きせつの メモ')} {count}/4</b></div>
   <p>{L('案内係のつむぎ：島の成長や、建物の場所を調べていってね。','Tsumugi at the desk: Have a look at the island’s progress and find your way around.','あんないの つむぎ：しまの せいちょうや、たてものの ばしょを しらべてね。')}</p>
   <ul className="island-camp-steps">{TOWN_STATIONS.map((label,i)=><li key={label[1]} aria-current={active===i?'step':undefined}><span>{i+1}</span>{label[lang]}</li>)}</ul></IslandFacilityNotes>
   {!round.open?<p data-town-closed>{messages.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-town-result={notice} role="status">{messages[notice]}</p>} lang={lang} rows={TOWN_STATIONS.map(label=>label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:active<0?<p>{L('調べたい窓口の前へ歩こう。','Walk to a desk to use it.','しらべたい まどぐちの まえまで あるこう。')}</p>:<div className="island-dino-card">
    <h3>{TOWN_STATIONS[active][lang]}</h3>
    {active===0?<><p><b data-town-score>{progress.score}</b> · {L('段階','Stage','だんかい')} {progress.stage}/4</p>
     <ul className="island-town-milestones">{milestones.map(([label,n])=><li key={label}>{label}<b>{n}</b></li>)}</ul>
     <p>{progress.stage<4?L(`次の施設は達成度 ${FACILITY_MILESTONES[progress.stage+1]} で解禁。`,`Next facilities unlock at ${FACILITY_MILESTONES[progress.stage+1]} points.`,`つぎは たっせいど ${FACILITY_MILESTONES[progress.stage+1]} で たてられるよ。`):L('すべての段階を解禁しました。','All stages unlocked.','ぜんぶの だんかいを すすんだよ。')}</p></>
     :active===1?<><div className="island-path-tools">{(['built','ready','locked'] as const).map((view,i)=><button key={view} data-town-filter={view} aria-pressed={filter===view} onClick={()=>setFilter(view)}>{[L('建設済み','Built','たてた'),L('建設可能','Ready','たてられる'),L('未解禁','Locked','まだ')][i]}</button>)}</div>
       {shown.length?<ul className="island-town-milestones" data-town-directory>{shown.map(row=><li key={row.id} data-town-building={row.id}>{ISLAND_FACILITY_NAMES[row.id][lang]} <b>{row.door?`${row.door.x+1}, ${row.door.z+1}`:filter==='locked'?FACILITY_MILESTONES[row.tier]:''}</b></li>)}</ul>:<p>{L('この一覧はまだ空です。','Nothing in this list yet.','いまは まだ ないよ。')}</p>}
       <p>{L('数字は地図の入口座標です。新設や移設は工作台の施設計画から。','Coordinates show the entrance on the island map. Use the workshop to build or move a facility.','すうじは ちずの いりぐち。たてる・うつす は こうさくだいから。')}</p></>
     :<><p>{L('季節の催しを選んで、会場に行こう。費用はかかりません。','Choose a seasonal outing, then visit its venue. It’s free.','きせつの もよおしを えらんで、かいじょうへ。おかねは いらないよ。')} <b>{FARM_SEASON_NAMES[round.season][lang]}</b></p>
       <div className="island-town-ideas">{TOWN_IDEA_IDS.map(idea=><button key={idea} data-town-idea={idea} aria-pressed={currentIdea===idea} disabled={paused} onClick={()=>setNotice(onRecord(pos.current,round.key,idea))}>{TOWN_IDEAS[idea][seasonIndex][lang]}</button>)}
       {currentIdea&&<button data-town-idea="clear" disabled={paused} onClick={()=>setNotice(onRecord(pos.current,round.key,undefined))}>{L('今季のメモを消す','Clear this season’s note','こんきの メモを けす')}</button>}</div>
       {currentIdea&&(outingDoor?<p data-town-outing-venue={townVenue(currentIdea)}><b>{ISLAND_FACILITY_NAMES[townVenue(currentIdea)][lang]} ({outingDoor.x+1}, {outingDoor.z+1})</b> · {state.townJournal?.outings?.[townOutingKey(round.season,currentIdea)]??0}/{TOWN_OUTING_STOPS}</p>:<p data-town-outing-unbuilt>{L('会場が建ち、入口から入れるようになると参加できます。メモは残ります。','Your note is saved. Join once the venue is built and its entrance is accessible.','メモは のこるよ。かいじょうに はいれる ように なったら さんか できるよ。')}</p>)}
       <ul className="island-town-milestones">{TOWN_SEASONS.map((s,i)=>{const idea=state.townJournal?.plans[s];return <li key={s}>{FARM_SEASON_NAMES[s][lang]}<b>{idea?TOWN_IDEAS[idea][i][lang]:'·'}</b></li>;})}</ul></>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-town-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('役場の曲を聴く','Play the town hall theme','やくばの おんがくを きく')}</button>
  </div>
 </section>;
}
