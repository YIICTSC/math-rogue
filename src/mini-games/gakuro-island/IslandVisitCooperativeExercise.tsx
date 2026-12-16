import type {IslandVisitCoopAction,IslandVisitCoopView} from './islandVisitWire';

export function IslandVisitCooperativeExercise({lang,role,exercise,act}:{
 lang:0|1|2;role:'host'|'guest';exercise?:IslandVisitCoopView;act:(action:IslandVisitCoopAction)=>void;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const progress=exercise?.type==='coop-progress'?exercise:null;
 if(role==='guest'&&!progress&&!(exercise?.type==='coop-status'&&exercise.status==='offered'))return null;
 return <fieldset data-island-visit-cooperative={progress?'active':role==='guest'?'offered':'inactive'}>
  <legend>{L('地形の協力観察（開発試験）','Cooperative terrain observations (development trial)','ちけいの きょうりょく かんさつ（おためし）')}</legend>
  {progress?<><p role="status" aria-live="polite" aria-atomic="true">{progress.complete
   ?L('すべての観察が完了しました！','All observations are complete!','ぜんぶの かんさつが おわったよ！')
   :L(`観察済み：${progress.checkpoints.filter(p=>p.done).length} / ${progress.checkpoints.length}`,
     `Observations complete: ${progress.checkpoints.filter(p=>p.done).length} / ${progress.checkpoints.length}`,
     `おわった かんさつ：${progress.checkpoints.filter(p=>p.done).length} / ${progress.checkpoints.length}`)}</p>
   <details><summary>{L('観察地点と進み具合','Landmarks and progress','かんさつする ばしょと すすみぐあい')}</summary>
    <ol>{progress.checkpoints.map(p=><li key={p.id}>
     {L(`地点 ${p.id}（${p.x+1}, ${p.z+1}）：${p.observedCount}人`,`Landmark ${p.id} (${p.x+1}, ${p.z+1}): ${p.observedCount} walkers`,`ばしょ ${p.id}（${p.x+1}, ${p.z+1}）：${p.observedCount}にん`)}
    </li>)}</ol>
   </details>
   <button type="button" onClick={()=>act({type:role==='host'?'coop-stop':'coop-leave'})}>
    {role==='host'?L('協力観察を終了','End cooperative observations','きょうりょく かんさつを おわる'):
     L('観察だけをやめる','Leave observations only','かんさつだけを やめる')}</button>
  </>:<>
   <p>{L('見学とは別の任意の遊びです。2人で各地点を観察します。名前・現在地・セーブは送らず、記録や景品は残りません。',
     'This exercise is optional. Two visitors observe each landmark. Names, current positions, and saves are not sent. No rewards or records are kept.',
     'さんかは じゆう。ふたりが それぞれの ばしょで かんさつするよ。なまえ・いまいる ばしょ・セーブは おくらないよ。ごほうびは ないよ。')}</p>
   {exercise?.type==='coop-status'&&exercise.status==='too-small'&&
    <p role="status">{L('歩いて行ける観察地点が足りません。','This area has too few reachable landmarks.','あるいて いける ばしょが たりないよ。')}</p>}
   <button type="button" onClick={()=>act({type:role==='host'?'coop-start':'coop-join'})}>
    {role==='host'?L('協力観察を始める','Start cooperative observations','きょうりょく かんさつを はじめる'):
     L('協力観察に参加','Join cooperative observations','きょうりょく かんさつに さんか')}</button>
  </>}
 </fieldset>;
}
