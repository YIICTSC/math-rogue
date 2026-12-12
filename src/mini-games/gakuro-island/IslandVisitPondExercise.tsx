import {useEffect,useRef} from 'react';
import type {IslandVisitPondAction,IslandVisitPondView} from './islandVisitWire';
import './islandVisitPond.css';

type Lang=0|1|2;
export function IslandVisitPondExercise({lang,role,game,act}:{
 lang:Lang;role:'host'|'guest';game?:IslandVisitPondView;act:(action:IslandVisitPondAction)=>void;
}){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const board=game?.type==='pond-board'?game:null,offer=game?.type==='pond-offer'?game:null;
 const joined=!!board, cue=board?.cue;
 const progress=useRef<HTMLParagraphElement>(null);
 const wasOffered=useRef(false);
 useEffect(()=>{
  if(offer)wasOffered.current=true;
  else if(role==='guest'&&joined&&wasOffered.current){progress.current?.focus();wasOffered.current=false;}
 },[offer,joined,role]);
 if(!board&&!offer&&role==='guest')return null;
 const complete=board?.catches===2;
 const pull=cue==='waiting'||cue==='bite';
 const actionable=board&&role==='guest'&&board.anglers>=2&&!complete&&cue!=='caught';
 const lineLabel=complete?L('2人でつれた！','You caught two fish together!','ふたりで つれた！'):
  board&&board.anglers<2?L('2人以上の参加を待っています。','Waiting for at least two anglers.','ふたりいじょうの さんかを まっているよ。'):
  cue==='waiting'?L('ウキが浮いています。合図を待とう。','The float is waiting. Watch for the bite.','うきが ういているよ。あいずを まとう。'):
  cue==='bite'?L('今だ！ ウキが沈んだ！','Now! The float dipped!','いまだ！ うきが しずんだ！'):
  cue==='missed'?L('魚がにげた。もう一度投げよう。','The fish got away. Cast again!','さかなが にげたよ。もういちど なげよう。'):
  cue==='caught'?L('つれた！ 仲間の成功を待とう。','Caught one! Wait for a friend’s catch.','つれた！ なかまを まとう。'):
  role==='host'?L('参加者がウキの合図を見て釣ります。','Guests watch the float and reel when it dips.','さんかした ひとが うきを みて つるよ。'):
  L('さあ、ウキを投げよう。','Cast your line to start.','さあ、うきを なげよう。');
 return <fieldset className="island-visit-pond" data-island-visit-pond={complete?'complete':board?cue??'hosting':offer?'offered':'inactive'}>
  <legend>{L('いっしょに池釣り','Fishing at the pond','いっしょに いけづり')}</legend>
  {!board&&(role==='host'?<>
   <p>{L('来島した友だちが1匹ずつ、2人で成功を目指します。','Two visiting friends try to catch a fish each.','きた ともだちが ひとり いっぴき、ふたりで つろう。')}</p>
   <button type="button" onClick={()=>act({type:'pond-start'})}>{L('共同釣りを始める','Start fishing together','いっしょに つりを はじめる')}</button>
  </>:offer&&<>
   <p>{L('合図に合わせて魚を釣ろう。島の持ち物や記録には追加されません。','Reel in at the signal. This does not change your island items or records.','あいずに あわせて つろう。しまの もちものや きろくは かわらないよ。')}</p>
   <button type="button" onClick={()=>act({type:'pond-join',round:offer.round,attempt:offer.attempt})}>{L('共同釣りに参加','Join the fishing activity','いっしょに つりに さんか')}</button>
  </>)}
  {board&&<>
   <div className="island-visit-pond-water" aria-hidden="true">
    <svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice">
     <path d="M0 0H320V23Q284 33 250 20T158 21T80 18T0 25Z" fill="#446c59"/>
     <path d="M0 104Q28 88 67 100T135 103T216 105T320 95V112H0Z" fill="#5d7854"/>
     <g fill="none" stroke="#b6e7dd" strokeLinecap="round" opacity=".65">
      <path d="M28 48H68M96 32H114M224 59H282M86 70H105M229 37H250M19 76H46M249 79H270"/>
      <ellipse cx="160" cy="64" rx={cue==='bite'?43:27} ry={cue==='bite'?11:7}/>
     </g>
     <g fill="#b7ca82"><ellipse cx="73" cy="48" rx="11" ry="5"/><ellipse cx="254" cy="53" rx="12" ry="6"/></g>
     <path d="M296 14Q222 3 159 43" fill="none" stroke="#f5e3b0" strokeWidth="1.5" opacity={pull?1:0}/>
     {pull&&<g data-pond-float={cue}><ellipse cx="160" cy={cue==='bite'?66:54} rx="8" ry="9" fill="#f6f7de" stroke="#324249" strokeWidth="1.4"/>
      <path d={cue==='bite'?'M152 66h16a8 9 0 1 1-16 0':'M152 54h16a8 9 0 1 1-16 0'} fill="#f16f57"/></g>}
     {(complete||cue==='caught')&&<path d="M133 53Q165 25 189 53Q164 81 133 53L117 64V41Z" fill="#f6d688" stroke="#324249" strokeWidth="2"/>}
    </svg>
   </div>
   <p className="island-visit-pond-count" data-pond-count={board.catches}>{L('みんなの釣果','Team catches','みんなの つれた かず')}: {board.catches}/2</p>
   <p className="island-visit-pond-cue" data-pond-cue role="status" aria-live="polite" aria-atomic="true" tabIndex={-1} ref={progress}>{lineLabel}</p>
   <div className="island-visit-pond-controls">
    {role==='guest'&&<button type="button" disabled={!actionable} data-pond-action onClick={()=>
     act({type:pull?'pond-reel':'pond-cast',round:board.round,attempt:board.attempt,turn:board.turn})}>
     {pull?L('引き上げる','Reel in','ひきあげる'):L('ウキを投げる','Cast line','うきを なげる')}
    </button>}
    <button type="button" onClick={()=>role==='host'?act({type:'pond-stop'}):act({type:'pond-leave',round:board.round,attempt:board.attempt})}>
     {role==='host'?L('共同釣りを終了','End fishing activity','いっしょに つりを おわる'):L('共同釣りだけをやめる','Leave fishing activity only','つりだけを やめる')}
    </button>
   </div>
  </>}
 </fieldset>;
}
