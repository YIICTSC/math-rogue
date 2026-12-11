import {IslandConstructionLesson,constructionLessonReward} from './IslandConstructionLesson';
import {useState} from 'react';
import {getIslandForState,islandFacilityDoor,ISLAND_FACILITY_NAMES,type IslandState} from './engine';
import {CONSTRUCTIBLE_FACILITIES,facilityTier} from './islandFacilityConstructionData';
import {constructionChoice,facilityAchievement,facilityConstructionLock,constructionTutorialStatus,isProtectedLegacyFacility,ownsPlannedFacility,FACILITY_MILESTONES,listConstructionParcels,prepareFacilityConstruction,type ConstructionChoice,type ConstructionCode} from './islandFacilityConstructionActions';
import type {IslandFacilityId} from './islandDistrictLayout';
import './islandDistrictPlanner.css';

type Summary={choice:ConstructionChoice;result:ReturnType<typeof prepareFacilityConstruction>};
export function IslandFacilityConstruction({state,lang,onBuild,onBack}:{state:IslandState;lang:0|1|2;onBuild:(choice:ConstructionChoice)=>ConstructionCode;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const tutorial=constructionTutorialStatus(state);
 const [id,setId]=useState<IslandFacilityId>(()=>tutorial?.status==='accepted'?
  CONSTRUCTIBLE_FACILITIES.find(f=>facilityTier(f)===tutorial.step&&!ownsPlannedFacility(state,f)&&!isProtectedLegacyFacility(state,f))??'facility-park':'facility-park');
 const [draft,setDraft]=useState<Summary>(),[status,setStatus]=useState<ConstructionCode>();
 const [completed,setCompleted]=useState<1|2|3|4>();
 const progress=facilityAchievement(state),world=getIslandForState(state),axis=world.civicCauseway?.at(-1)?.z;
 if(axis===undefined)return null;
 const tier=facilityTier(id),legacyBuilt=isProtectedLegacyFacility(state,id),built=legacyBuilt||ownsPlannedFacility(state,id),lock=facilityConstructionLock(state,id),locked=lock!==null;
 const lots=locked||legacyBuilt?[]:listConstructionParcels(state,id);
 const occupied=(lot:number)=>Object.values(state.facilityConstruction?.lots??{}).includes(lot);
 const label=(n:number)=>L('区画 '+n,'Plot '+n,'くかく '+n);
 const preview=draft?.result;
 const points=preview&&'next'in preview?preview.route:[];
 const x=(v:number)=>v-(world.width-16),z=(v:number)=>v-axis;
 const purpose=built?L('移設先','New site','うつす ばしょ'):L('建設地','Building site','たてる ばしょ');
 const outcome={
  built:L('建設しました。地図で新しい入口を確認できます。','Built. Check the map for the new entrance.','たてたよ。ちずで いりぐちを みてね。'),
  moved:L('施設を移設しました。中の記録はそのままです。','Moved. All records remain.','うつしたよ。なかの きろくは そのままだよ。'),
  existing:L('既設の建物はそのままです。移設は区画案内から行えます。','Existing buildings are kept. Relocate them through the site plan.','いまの たてものは そのまま。うつす ときは くかく あんないへ。'),
  locked:L('島の達成度を上げると解禁されます。','Reach the milestone to unlock it.','しまの めあてを すすむと たてられるよ。'),
  tutorial:L('住人の依頼を引き受けてから建てられます。','Accept the resident’s building request first.','じゅうみんの おねがいを うけてから たてられるよ。'),
  occupied:L('その区画は使用中です。別の区画を選んでください。','That plot is occupied. Choose a different one.','そこは つかっているよ。べつの ばしょを えらぼう。'),
  'would-block':L('通り道を守るため、ここには建てられません。','This placement would block an existing route.','みちを まもるため、ここには たてられないよ。'),
  unavailable:L('工作台から建設計画を開いてください。','Open the planner at the workshop.','こうさくだいから ひらいてね。'),
  stale:L('島の状態が変わりました。島を開き直してください。','The island changed. Reopen it before continuing.','しまが かわったよ。ひらきなおしてね。'),
  'save-failed':L('保存できなかったため、建物は変更していません。','Save failed. The building has not changed.','ほぞん できなかったから、たてものは そのままだよ。'),
 };
 const door=islandFacilityDoor(world,id);
 function choose(lot:number){
  setStatus(undefined);
  const choice=constructionChoice(state,id,lot),result=prepareFacilityConstruction(state,choice);
  setDraft({choice,result});
  if(!('next'in result))setStatus(result.code);
 }
 return <section className="island-district-planner" data-island-construction data-construction-stage={progress.stage}>
  <p className="island-district-tag">{L('東地区・施設計画','EAST DISTRICT · FACILITY PLANS','ひがし ちく・しせつの けいかく')}</p>
  <p>{L('採集した場所、図鑑、寄贈、料理、暮らし相談の記録で施設が解禁されます。建てる場所と時期は自分で決められます。',
   'Gather, discover, donate, cook or complete island goals to unlock facilities. You decide when and where to build.',
   'あつめた ばしょ、ずかん、きぞう、りょうり、くらしそうだんで たてものが ふえるよ。いつ どこに たてるかは じぶんで きめよう。')}</p>
  {(!state.facilityConstruction||state.facilityConstruction.legacy)&&<p data-construction-legacy>{L('今ある建物や道はそのまま。新しく建てる場所だけ選びます。','Keep your buildings and paths. Only choose a site for the new building.','いまの たてものと みちは そのまま。あたらしく たてる ばしょだけ えらべるよ。')}</p>}
  <p data-construction-progress>{L('達成度','Milestone progress','たっせいど')} <strong>{Math.min(progress.score,FACILITY_MILESTONES.at(-1)!)}/{FACILITY_MILESTONES.at(-1)}</strong> · {L('段階','Stage','だんかい')} {progress.stage}/4</p>
  <IslandConstructionLesson state={state} lang={lang} view="planner"/>
  <div className="island-district-body">
   <div className="island-district-visual">
    <svg viewBox="-0.5 -6.5 16 13" role="img" aria-label={L('東地区の施設と候補地','Facilities and candidate plots','ひがしちくの たてものと ばしょ')}>
     <rect x="-.5" y="-6.5" width="16" height="13" fill="#0a3546"/>
     {world.tiles.filter(p=>p.x>=world.width-16&&p.terrain!=='sea'&&p.terrain!=='river').map(p=><rect key={p.x+','+p.z} x={x(p.x)-.48} y={z(p.z)-.48} width=".96" height=".96" fill={p.terrain==='path'?'#cfb87d':'#387364'}/>)}
     {lots.map(p=><g key={p.lot} data-construction-map-lot={p.lot} onClick={()=>{if(!occupied(p.lot))choose(p.lot);}} style={{cursor:occupied(p.lot)?'not-allowed':'pointer',opacity:occupied(p.lot)?.4:1}}><rect x={x(p.x)-.37} y={z(p.z)-.38} width=".74" height="1.78" rx=".12" fill="#10382e" fillOpacity=".38" stroke={p.lot===draft?.choice.lot?'#ffe18c':'#a3d8b4'} strokeWidth=".09" strokeDasharray=".14 .09"/><text x={x(p.x)} y={z(p.z)+.12} textAnchor="middle" fontSize=".45" fill="#fff5c0">{p.lot+1}</text></g>)}
     {points.length>0&&<polyline points={points.map(p=>x(p.x)+','+z(p.z)).join(' ')} fill="none" stroke="#b2ffce" strokeWidth=".13"/>}
     {world.entities.filter(p=>p.kind==='facility').map(p=><g key={p.id}><rect x={x(p.x)-.42} y={z(p.z)-.42} width=".84" height=".84" rx=".12" fill={p.id===id?'#ffe18c':'#476385'} stroke="#e3f5e7" strokeWidth=".075"/><circle cx={x(p.x)} cy={z(p.z)+1} r=".15" fill="#ddf5da"/></g>)}
     {preview&&'next'in preview&&<circle cx={x(preview.door.x)} cy={z(preview.door.z)} r=".25" fill="#ffe18c"/>}
    </svg>
    <div className="island-district-map-caption">{L('■ 建物　● 入口　数字：区画','■ Building  ● Entrance  Numbers: plots','■ たてもの　● いりぐち　すうじ：くかく')}</div>
   </div>
   <div className="island-district-controls">
    <label>{L('計画する施設','Facility','しせつを えらぶ')}<select data-construction-facility value={id} onChange={e=>{setId(e.target.value as IslandFacilityId);setDraft(undefined);setStatus(undefined);}}>
     {CONSTRUCTIBLE_FACILITIES.map(f=><option key={f} value={f}>{ISLAND_FACILITY_NAMES[f][lang]} · {(ownsPlannedFacility(state,f)||isProtectedLegacyFacility(state,f))?L('建設済み','Built','たてた'):facilityConstructionLock(state,f)==='tutorial'?L('住人の依頼','Resident request','じゅうみんの おねがい'):facilityConstructionLock(state,f)==='locked'?L('未解禁','Locked','まだ'):L('建設可能','Ready','たてられる')}</option>)}
    </select></label>
    <p data-construction-state={built?'built':locked?'locked':'ready'}>{built?L('建設済み','Built','たてた'):locked?
     (lock==='tutorial'?outcome.tutorial:L(`達成度 ${FACILITY_MILESTONES[tier]} で依頼が届く`,`Request becomes available at ${FACILITY_MILESTONES[tier]} points`,`たっせいど ${FACILITY_MILESTONES[tier]} で おねがいが くるよ`)):L('建設可能','Ready to build','たてられるよ')}{door&&` · ${door.x+1}, ${door.z+1}`}</p>
    {legacyBuilt&&<p data-construction-protected>{outcome.existing}</p>}
    {!locked&&!legacyBuilt&&<label>{purpose}<select data-construction-plot value={draft?.choice.lot??''} onChange={e=>e.target.value===''?(setDraft(undefined),setStatus(undefined)):choose(Number(e.target.value))}>
     <option value="">{L('地図の区画番号から選ぶ','Choose a numbered plot','ちずの ばんごうから えらぶ')}</option>
     {lots.map(p=><option key={p.lot} value={p.lot} disabled={occupied(p.lot)}>{label(p.lot+1)} · {p.x+1}, {p.z+1}</option>)}
    </select></label>}
   </div>
  </div>
  {draft&&preview&&'next'in preview&&<section className="island-district-confirm" data-construction-preview>
    <p>{ISLAND_FACILITY_NAMES[id][lang]} · {label(draft.choice.lot+1)}<small>{L('入口まで歩ける道を確認済み。','Walkable route to the entrance confirmed.','いりぐちまで あるけるよ。')}</small></p>
    <button className="island-primary" type="button" data-construction-confirm onClick={()=>{const result=onBuild(draft.choice);setStatus(result);if(result==='built'&&tutorial?.status==='accepted'&&tier===tutorial.step)setCompleted(tutorial.step);if(result==='built'||result==='moved')setDraft(undefined);}}>{built?L('ここへ移設する','Move here','ここへ うつす'):L('ここに建てる','Build here','ここに たてる')}</button>
    <button type="button" data-construction-cancel onClick={()=>{setDraft(undefined);setStatus(undefined);}}>{L('やめる','Cancel','やめる')}</button>
  </section>}
  {status&&<p role="status" data-construction-result={status}>{outcome[status]} {status==='built'&&completed&&
   L(`依頼達成！「${constructionLessonReward(completed,lang)}」を解禁しました。`,`Request complete! Unlocked: ${constructionLessonReward(completed,lang)}.`,`おねがい たっせい！「${constructionLessonReward(completed,lang)}」が つかえるよ。`)}</p>}
  <button type="button" data-construction-back onClick={onBack}>{L('工作台へ戻る','Back to workshop','こうさくだいへ もどる')}</button>
 </section>;
}
