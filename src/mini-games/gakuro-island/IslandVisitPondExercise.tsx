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
 const insects=(board??offer)?.activity==='insects';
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
 const insectLabel=complete?L('2人で虫をつかまえた！','You caught two insects together!','ふたりで むしを つかまえたよ！'):
  board&&board.anglers<2?L('2人以上の参加を待っています。','Waiting for at least two bug catchers.','ふたりいじょうの さんかを まっているよ。'):
  cue==='waiting'?L('虫が飛んでいるよ。花に止まるのを待とう。','The insect is flying. Wait for it to land on a flower.','むしが とんでいるよ。はなに とまるのを まとう。'):
  cue==='bite'?L('今だ！ 虫が花に止まった！','Now! The insect landed!','いまだ！ むしが はなに とまったよ！'):
  cue==='missed'?L('虫がにげた。もう一度そっと近づこう。','The insect flew away. Approach again!','むしが にげたよ。もういちど そっと ちかづこう。'):
  cue==='caught'?L('虫をつかまえた！ 仲間を待とう。','Caught one! Wait for a friend.','むしを つかまえたよ！ なかまを まとう。'):
  role==='host'?L('仲間が花に止まった虫を網でつかまえます。','Guests swing the net when the insect lands.','なかまが はなに とまった むしを あみで つかまえるよ。'):
  L('そっと近づいて、あみの準備をしよう。','Approach softly and ready the net.','そっと ちかづいて、あみの じゅんびを しよう。');
 const fishLabel=complete?L('2人でつれた！','You caught two fish together!','ふたりで つれた！'):
  board&&board.anglers<2?L('2人以上の参加を待っています。','Waiting for at least two anglers.','ふたりいじょうの さんかを まっているよ。'):
  cue==='waiting'?L('ウキが浮いています。合図を待とう。','The float is waiting. Watch for the bite.','うきが ういているよ。あいずを まとう。'):
  cue==='bite'?L('今だ！ ウキが沈んだ！','Now! The float dipped!','いまだ！ うきが しずんだ！'):
  cue==='missed'?L('魚がにげた。もう一度投げよう。','The fish got away. Cast again!','さかなが にげたよ。もういちど なげよう。'):
  cue==='caught'?L('つれた！ 仲間の成功を待とう。','Caught one! Wait for a friend’s catch.','つれた！ なかまを まとう。'):
  role==='host'?L('参加者がウキの合図を見て釣ります。','Guests watch the float and reel when it dips.','さんかした ひとが うきを みて つるよ。'):
  L('さあ、ウキを投げよう。','Cast your line to start.','さあ、うきを なげよう。');
 return <fieldset className="island-visit-pond" data-island-visit-pond={complete?'complete':board?cue??'hosting':offer?'offered':'inactive'}>
  <legend>{insects?L('いっしょに虫取り','Catching insects together','いっしょに むしとり'):board||offer?L('いっしょに池釣り','Fishing at the pond','いっしょに いけづり'):L('池釣り・虫取り','Fishing and insect catching','いけづり・むしとり')}</legend>
  {!board&&(role==='host'?<>
   <p>{L('池で釣るか、花畑で虫をつかまえるか選べます。友だち2人で1匹ずつ目指します。','Choose a fishing pond or a bug-catching meadow. Two friends catch one each.','いけで つり、はなばたけで むしとり。ふたりで いっぴきずつ あつめよう。')}</p>
   <div className="island-visit-pond-controls">
    <button type="button" onClick={()=>act({type:'pond-start'})}>{L('共同釣りを始める','Start fishing together','いっしょに つりを はじめる')}</button>
    <button type="button" onClick={()=>act({type:'insect-start'})}>{L('共同虫取りを始める','Start catching insects together','いっしょに むしとりを はじめる')}</button>
   </div>
  </>:offer&&<>
   <p>{insects?L('花に止まった虫をあみでつかまえよう。島の持ち物や記録には追加されません。','Net the insect when it lands. This does not change your island items or records.','はなに とまった むしを あみで つかまえよう。しまの もちものや きろくは かわらないよ。'):L('合図に合わせて魚を釣ろう。島の持ち物や記録には追加されません。','Reel in at the signal. This does not change your island items or records.','あいずに あわせて つろう。しまの もちものや きろくは かわらないよ。')}</p>
   <button type="button" onClick={()=>act({type:'pond-join',round:offer.round,attempt:offer.attempt})}>{insects?L('共同虫取りに参加','Join the insect-catching activity','いっしょに むしとりに さんか'):L('共同釣りに参加','Join the fishing activity','いっしょに つりに さんか')}</button>
  </>)}
  {board&&<>
   <div className="island-visit-pond-water" aria-hidden="true">
    <svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice">
     {insects?<Meadow cue={cue} complete={complete}/>:<>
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
     </>}
    </svg>
   </div>
   <p className="island-visit-pond-count" data-pond-count={board.catches}>{insects?L('つかまえた虫','Insects caught','つかまえた むし'):L('みんなの釣果','Team catches','みんなの つれた かず')}: {board.catches}/2</p>
   <p className="island-visit-pond-cue" data-pond-cue role="status" aria-live="polite" aria-atomic="true" tabIndex={-1} ref={progress}>{insects?insectLabel:fishLabel}</p>
   <div className="island-visit-pond-controls">
    {role==='guest'&&<button type="button" disabled={!actionable} data-pond-action onClick={()=>
     act({type:pull?'pond-reel':'pond-cast',round:board.round,attempt:board.attempt,turn:board.turn})}>
     {insects?(pull?L('あみを振る','Swing the net','あみを ふる'):L('そっと近づく','Approach softly','そっと ちかづく')):pull?L('引き上げる','Reel in','ひきあげる'):L('ウキを投げる','Cast line','うきを なげる')}
    </button>}
    <button type="button" onClick={()=>role==='host'?act({type:'pond-stop'}):act({type:'pond-leave',round:board.round,attempt:board.attempt})}>
     {insects?(role==='host'?L('共同虫取りを終了','End insect-catching activity','いっしょに むしとりを おわる'):L('共同虫取りだけをやめる','Leave insect-catching activity only','むしとりだけを やめる')):role==='host'?L('共同釣りを終了','End fishing activity','いっしょに つりを おわる'):L('共同釣りだけをやめる','Leave fishing activity only','つりだけを やめる')}
    </button>
   </div>
  </>}
 </fieldset>;
}

function Meadow({cue,complete}:{cue?:'idle'|'waiting'|'bite'|'missed'|'caught'|null;complete:boolean}){
 const landed=cue==='bite';
 return <>
  <path d="M0 0H320V112H0Z" fill="#d4ead4"/>
  <path d="M0 43Q45 28 85 48T170 46T258 46T320 37V112H0Z" fill="#729865"/>
  <path d="M0 81Q54 68 102 86T181 82T260 78T320 72V112H0Z" fill="#537c50"/>
  <path d="M35 35Q116 7 168 46" fill="none" opacity={cue==='waiting'?.88:0} stroke="#fff5c3" strokeDasharray="3 4"/>
  {[54,106,161,213,264].map((x,i)=><g key={x} transform={'translate('+x+','+(i%2===0?75:88)+')'}>
   <path d="M0 1v16m0-5q-9-4-10-9m10 10q8-5 8-10" stroke="#254d37" strokeWidth="2" fill="none"/>
   <path d="M0-8q9-7 11 2q10 1 6 8Q10 9 0 4Q-10 9-17 2q-4-7 6-8q2-9 11-2Z" fill={i%2===0?'#f7c263':'#e9aaa8'} stroke="#8d7753" strokeWidth="1"/>
   <circle cy="-2" r="3" fill="#785c34"/>
  </g>)}
  {(cue==='waiting'||landed)&&<g data-insect-cue={landed?'landed':'flying'} transform={landed?'translate(162,69)':'translate(110,29)'}>
   {landed&&<path d="M-25-10l-7-5m56 5 7-5M0-14v-9" fill="none" stroke="#fff8ce" strokeWidth="3" strokeLinecap="round"/>}
   <path d="M0 3Q-30 4-15-14Q-7-21 0-4Q7-21 15-14Q30 4 0 3Z" fill="#f5ad5b" stroke="#342b46" strokeWidth="1.5"/>
   <path d="M0 4Q-17 14-14 5Q-8-2 0 3Q8-2 14 5Q17 14 0 4Z" fill="#f4d584" stroke="#342b46" strokeWidth="1.5"/>
   <path d="M0 5v-13m0 1l-4-4m4 4 4-4" stroke="#342b46" strokeWidth="1.5"/>
  </g>}
  {(cue==='caught'||complete)&&<g transform="translate(160,49)" stroke="#284235" strokeWidth="3" fill="none">
   <ellipse rx="19" ry="15" fill="#f4eac7"/><path d="M-15-9l25 18m-5-22L-7 14m22-23L-11 11m28-3 15 12" />
   <path d="M-9 0q-8-8-12-3q-1 7 12 5q12 2 12-5q-4-5-12 3z" fill="#f5ad5b" strokeWidth="1"/>
  </g>}
 </>;
}
