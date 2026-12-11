import {useState} from 'react';
import {VISIT_TERRAIN_COLORS,type VisitViewMap} from './islandVisitPanelState';
import type {IslandVisitTreasureAction,IslandVisitTreasureView} from './islandVisitWire';

type Board=Extract<IslandVisitTreasureView,{type:'treasure-board'}>;
type Lang=0|1|2;
export function IslandVisitTreasureExercise({lang,role,game,map,act}:{
 lang:Lang;role:'host'|'guest';game?:IslandVisitTreasureView;map?:VisitViewMap;act:(action:IslandVisitTreasureAction)=>void;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [wrong,setWrong]=useState('');
 const board=game?.type==='treasure-board'?game:null;
 const offer=game?.type==='treasure-offer'?game:null;
 if(role==='guest'&&!board&&!offer)return null;
 const stateKey=board?board.round+':'+board.attempt+':'+board.phase:'';
 return <fieldset className="island-visit-treasure" data-island-visit-treasure={board?.phase??(offer?'offered':'inactive')}>
  <legend>{L('島の宝さがし（開発試験）','Island treasure hunt (development trial)','しまの たからさがし（おためし）')}</legend>
  {!board?<><p>{L('地図と手がかりから箱を1つ探し、もう1人が同じ箱を見つけると成功です。参加は任意で、記録や景品は残りません。',
   'Use the map clue to find a chest. A second guest must independently find the same chest. Joining is optional; no rewards or records are saved.',
   'ちずと ヒントで はこを ひとつ さがそう。ふたりが おなじ はこを みつけたら せいこう。ごほうびや きろくは のこらないよ。')}</p>
   {role==='host'?<>
    {game?.type==='treasure-status'&&game.status==='too-small'&&<p role="status">{L('歩いて行ける場所が足りません。見学の範囲を広げて試してください。','There are too few reachable places. Try a larger visit area.','あるいて いける ばしょが たりないよ。みえる はんいを ひろげてね。')}</p>}
    <button type="button" onClick={()=>{setWrong('');act({type:'treasure-start'});}}>{L('宝さがしを始める','Start treasure hunt','たからさがしを はじめる')}</button>
   </>:offer&&<button type="button" onClick={()=>{setWrong('');act({type:'treasure-join',round:offer.round,attempt:offer.attempt});}}>{L('宝さがしに参加','Join treasure hunt','たからさがしに さんか')}</button>}
  </>:<>
   {board.attempt>1&&<p className="island-visit-treasure-note" data-treasure-updated="">{L('答え合わせの段階が更新されました。今の案内を確認してください。','The confirmation step was refreshed. Follow the instructions below.','たしかめる じゅんばんが かわったよ。いまの あんないを みてね。')}</p>}
   <p role="status" aria-live="polite" aria-atomic="true">{board.phase==='complete'
    ?L('2人で宝箱を見つけました！','Two guests found the treasure chest!','ふたりで たからばこを みつけたよ！')
    :board.action==='wait'?L('答えを受け付けました。もう1人の答え合わせを待っています。','Your answer is recorded. Waiting for another guest to check the clue.','こたえを うけつけたよ。もう ひとりの こたえを まってね。')
    :board.action==='confirm'?L('手がかりを読んで、同じ箱を自分で確かめてください。','Read the clue and choose a chest to confirm the find yourself.','ヒントを よんで、はこを じぶんで たしかめてね。')
    :board.action==='guess'?L('手がかりに合う箱を1つ選んでください。','Pick one chest that matches the clue.','ヒントに あう はこを ひとつ えらんでね。')
    :board.phase==='confirm'?L('答え合わせを待っています。','Waiting for confirmation.','こたえあわせを まっているよ。')
    :L('ゲストが手がかりから箱を探しています。','The guests are solving the clue.','ゲストが ヒントで はこを さがしているよ。')}</p>
   {role==='guest'&&board.phase!=='complete'&&<TreasureClueMap board={board} map={map} lang={lang}/>}
   {role==='guest'&&wrong===stateKey&&<p role="alert">{L('その箱は手がかりと違います。方角とマス数を数え直してみましょう。','That chest does not match the clue. Check the direction and count the squares again.','その はこは ちがうよ。むきと マスの かずを もういちど みてね。')}</p>}
   {role==='guest'&&(board.action==='guess'||board.action==='confirm')&&<div className="island-visit-treasure-choices">
    {board.candidates.map(p=><button type="button" key={p.id} data-treasure-choice={p.id} onClick={()=>{
     if(p.x!==board.clue.origin.x+board.clue.east||p.z!==board.clue.origin.z+board.clue.south){setWrong(stateKey);return;}
     setWrong('');act({type:board.action==='guess'?'treasure-guess':'treasure-confirm',round:board.round,attempt:board.attempt,candidate:p.id});
    }}>{L(`箱 ${p.id}`,`Chest ${p.id}`,`はこ ${p.id}`)}</button>)}
   </div>}
   <button type="button" onClick={()=>{setWrong('');if(role==='host')act({type:'treasure-stop'});
    else act({type:'treasure-leave',round:board.round,attempt:board.attempt});}}>
    {role==='host'?L('宝さがしを終了','End treasure hunt','たからさがしを おわる'):L('宝さがしだけをやめる','Leave treasure hunt only','たからさがしだけを やめる')}</button>
  </>}
 </fieldset>;
}

function TreasureClueMap({board,map,lang}:{board:Board;map?:VisitViewMap;lang:Lang}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const {origin,east,south}=board.clue,candidates=board.candidates,tiles=[origin,...candidates];
 const left=Math.min(...tiles.map(p=>p.x)),right=Math.max(...tiles.map(p=>p.x));
 const top=Math.min(...tiles.map(p=>p.z)),bottom=Math.max(...tiles.map(p=>p.z));
 const width=right-left+1,height=bottom-top+1;
 const step=(delta:number,positive:readonly string[],negative:readonly string[])=>delta===0?'':lang===1?
  `${Math.abs(delta)} ${Math.abs(delta)===1?'square':'squares'} ${(delta>0?positive:negative)[lang]}`:`${(delta>0?positive:negative)[lang]}${Math.abs(delta)}マス`;
 const horizontal=step(east,['東に','east','ひがしに'],['西に','west','にしに']);
 const vertical=step(south,['南に','south','みなみに'],['北に','north','きたに']);
 const direction=[horizontal,vertical].filter(Boolean).join(L('、',', then ','、'));
 const mark=(point:{x:number;z:number},id:number)=><g key={id} data-treasure-map-marker={id} data-x={point.x} data-z={point.z}>
  <circle cx={point.x+.5} cy={point.z+.5} r=".37" fill={id?'#4a2e24':'#154b7d'} stroke="white" strokeWidth=".05"/>
  <text x={point.x+.5} y={point.z+.52} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize=".44">{id||'S'}</text>
 </g>;
 return <div>
  <p data-treasure-clue=""><strong>{L(`手がかり：S（出発点）から ${direction}。`,`Clue: From S (start), go ${direction}.`,`ヒント：S（スタート）から ${direction}。`)}</strong></p>
  <p className="island-visit-treasure-note">{L('上が北、右が東。','North is up; east is right.','うえが きた、みぎが ひがし。')}</p>
  <svg className="island-visit-treasure-map" viewBox={`${left} ${top} ${width} ${height}`} role="img" aria-label={L('宝箱と出発点の地図','Treasure map with chests and the start','たからばこと スタートの ちず')}>
   {Array.from({length:width*height},(_,i)=>{
    const x=left+i%width,z=top+Math.floor(i/width),terrain=map?.terrain[z*map.width+x];
    return <rect key={i} x={x} y={z} width="1" height="1" fill={terrain?VISIT_TERRAIN_COLORS[terrain]:'#e7dcc1'} stroke="#55492f" strokeWidth=".028"/>;
   })}
   {mark(origin,0)}
   {candidates.map(p=>mark(p,p.id))}
  </svg>
  <details><summary>{L('箱の位置を文字で見る','Show chest positions in text','はこの ばしょを もじで みる')}</summary>
   <ol>{tiles.map((p,id)=><li key={id}>{L(
    `${id?'箱 '+id:'S'}：左から ${p.x-left+1}、上から ${p.z-top+1}`,
    `${id?'Chest '+id:'S'}: column ${p.x-left+1}, row ${p.z-top+1}`,
    `${id?'はこ '+id:'S'}：ひだりから ${p.x-left+1}、うえから ${p.z-top+1}`)}</li>)}</ol>
  </details>
 </div>;
}
