import {useState} from 'react';
import {VISIT_BUILD_BLUEPRINTS,VISIT_BUILD_MATERIALS,islandVisitBuildBlueprint,
 type IslandVisitBuildBlueprint,type IslandVisitBuildMaterial} from './islandVisitBuildCatalog';
import type {IslandVisitBuildAction,IslandVisitBuildView} from './islandVisitWire';

const blueprintNames={
 footbridge:['小さな橋','Footbridge','ちいさな はし'],
 lookout:['見晴らし台','Lookout','みはらしだい'],
 pavilion:['休憩所','Pavilion','きゅうけいじょ'],
} as const;
const materials={wood:['木','Wood','き'],stone:['石','Stone','いし'],glass:['ガラス','Glass','ガラス']} as const;
type Lang=0|1|2;
export function IslandVisitBuildExercise({lang,role,game,act}:{
 lang:Lang;role:'host'|'guest';game?:IslandVisitBuildView;act:(action:IslandVisitBuildAction)=>void;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [plan,setPlan]=useState<IslandVisitBuildBlueprint>('footbridge');
 const [chosen,setChosen]=useState<IslandVisitBuildMaterial>('wood');
 const [wrong,setWrong]=useState('');
 const board=game?.type==='build-board'?game:null,offer=game?.type==='build-offer'?game:null;
 if(role==='guest'&&!board&&!offer)return null;
 const key=board?board.round+':'+board.attempt:'';
 const target=islandVisitBuildBlueprint(board?.blueprint??plan);
 const canPlace=!!board&&role==='guest'&&board.phase==='building'&&board.builders>=2&&board.remaining>0;
 const done=board?.board.filter(Boolean).length??0,needed=target.filter(Boolean).length;
 return <fieldset className="island-visit-building" data-island-visit-building={board?.phase??(offer?'offered':'inactive')}>
  <legend>{L('設計図の協力工作（開発試験）','Build a blueprint together (development trial)','ふたりで せっけいずの こうさく（おためし）')}</legend>
  {!board?<><p>{L('2人以上で設計図と同じ素材を置く遊びです。島や持ち物は変わらず、記録・報酬は残りません。',
   'Match the blueprint with two or more visitors. The island and inventory stay unchanged, with no saved records or rewards.',
   'ふたりいじょうで、せっけいずと おなじ ざいりょうを おこう。しまや もちものは かわらないよ。ごほうびは ないよ。')}</p>
   {role==='host'?<>
    <label>{L('設計図','Blueprint','せっけいず')} <select value={plan}
     onChange={e=>setPlan(e.currentTarget.value as IslandVisitBuildBlueprint)}>
     {VISIT_BUILD_BLUEPRINTS.map(id=><option key={id} value={id}>{blueprintNames[id][lang]}</option>)}
    </select></label>
    <button type="button" onClick={()=>act({type:'build-start',blueprint:plan})}>{L('協力工作を始める','Start building together','きょうりょく こうさくを はじめる')}</button>
   </>:offer&&<button type="button" onClick={()=>act({type:'build-join',round:offer.round,attempt:offer.attempt})}>
    {L('協力工作に参加','Join the building activity','きょうりょく こうさくに さんか')}</button>}
  </>:<>
   <h4>{blueprintNames[board.blueprint][lang]}</h4>
   {board.attempt>1&&board.phase!=='complete'&&<p data-build-updated="">{L('作業台が更新されました。今の配置を確認してください。',
    'The workbench was updated. Check the current pieces.','さぎょうだいが かわったよ。いまの ざいりょうを みてね。')}</p>}
   <p role="status" aria-live="polite" aria-atomic="true">{board.phase==='complete'
    ?L('みんなで設計図を完成させました！','You completed the blueprint together!','みんなで せっけいずを かんせい させたよ！')
    :board.builders<2?L('2人以上の参加を待っています。','Waiting for at least two builders.','ふたりいじょうの さんかを まっているよ。')
    :role==='guest'&&board.remaining===0?L('置ける素材の数に達しました。仲間の作業をお待ちください。',
     'You placed your share. Your teammates can finish the rest.','きみの ぶんは おいたよ。なかまの こうさくを まってね。')
    :L(`配置済み：${done} / ${needed}`,`Pieces placed: ${done} / ${needed}`,`おいた ざいりょう：${done} / ${needed}`)}</p>
   {canPlace&&<div className="island-visit-building-palette" role="group" aria-label={L('置く素材','Building material','おく ざいりょう')}>
    {VISIT_BUILD_MATERIALS.map(m=><button type="button" key={m} aria-pressed={chosen===m} data-build-material={m}
     onClick={()=>{setChosen(m);setWrong('');}}>{materials[m][lang]}</button>)}
   </div>}
   {canPlace&&wrong===key&&<p role="alert">{L('このマスには表示された素材を置いてください。','Choose the material shown in this square.','この マスに かいてある ざいりょうを おいてね。')}</p>}
   <div className="island-visit-building-grid" role="group" aria-label={L('設計図と現在の配置','Blueprint and placed pieces','せっけいずと いまの ざいりょう')}>
    {target.map((m,cell)=>{
     if(m===null)return <span key={cell} className="island-visit-building-gap" aria-hidden="true">・</span>;
     const filled=!!board.board[cell];
     return <button type="button" key={cell} data-build-cell={cell} data-build-target={m} data-build-placed={filled||undefined} disabled={!canPlace||filled}
      aria-label={L(`マス ${cell+1}、${materials[m][lang]}、${filled?'配置済み':'未配置'}`,
       `Square ${cell+1}, ${materials[m][lang]}, ${filled?'placed':'empty'}`,
       `マス ${cell+1}、${materials[m][lang]}、${filled?'おいた':'まだ'}`)}
      onClick={()=>{if(m!==chosen){setWrong(key);return;}setWrong('');
       act({type:'build-place',round:board.round,attempt:board.attempt,cell,material:chosen});}}>
      {materials[m][lang]}{filled?' ✓':''}
     </button>;
    })}
   </div>
   <button type="button" onClick={()=>{setWrong('');role==='host'?act({type:'build-stop'}):
    act({type:'build-leave',round:board.round,attempt:board.attempt});}}>
    {role==='host'?L('協力工作を終了','End building activity','きょうりょく こうさくを おわる'):
     L('協力工作だけをやめる','Leave building activity only','きょうりょく こうさくだけを やめる')}
   </button>
  </>}
 </fieldset>;
}
