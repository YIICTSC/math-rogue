import {deriveAuthoredGoalRaceTemplate} from './createMode2/authoredRace';
import {createModeTemplate,type CreateModeTemplateV1} from './createMode2/templateCatalog';
import {createLocalProjectTrial,type ProjectTrial} from './createMode2/projectTrial';
import ProjectFoundationPanel from './createMode2/ProjectFoundationPanel';
import {importLegacyCreativeProject,type CreateProjectDefinition} from './createMode2/projectDefinition';
import {listCreateProjects,saveCreateProject} from './createMode2/projectStorage';
import {prepareOnlineBuildLaunch,type CreativeLaunchInput,type OnlineBuildLaunch} from './createMode2/onlineBuildLaunch';
import {deleteCreativeScenarioProject,duplicateCreativeScenarioProject,listCreativeScenarioProjects,saveCreativeScenarioProject,type CreativeScenarioProject} from './creativeScenarioStorage';
import {readCreativeScenarioSource} from './creativeScenarioSource';
import CreativeScenarioSetup from './CreativeScenarioSetup';
import type {LocalEarthDraft} from './earthWorld/localWorld';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import GameTitleScreen from '../mini-games/shared/GameTitleScreen';
import type { LanguageMode } from '../types';
import { assetUrl } from '../utils/assetPaths';
import { trans } from '../utils/textUtils';
import MenuSelection from './MenuSelection';
import MiniGameLab from './MiniGameLab';
import LocalWorldDeleteDialog from './LocalWorldDeleteDialog';
import RpgSettings from './RpgSettings';
import type { RpgStartIntent } from './creative';
import { useRpgMusic } from './music';
import { copy } from './town/catalog';
import { readWorldSave, type RpgWorldSave } from './worldSave';
import {pendingEarthTravel} from './earthWorld/regionTravel';
import type {EarthDraft} from './earthWorld/atlas';

const RaceTrialScreen=lazy(()=>import('./createMode2/RaceTrialScreen'));
const ProjectTrialPanel=lazy(()=>import('./createMode2/ProjectTrialPanel'));
const EarthWorldMenu=lazy(()=>import('./earthWorld/EarthWorldMenu'));
const HostProjectConfirmation=lazy(()=>import('./createMode2/HostProjectConfirmation'));

type Props = {
  languageMode: LanguageMode;
  onNew: (mode: RpgStartIntent, earth?: EarthDraft, scenario?:CreativeLaunchInput) => void;
  onContinue: (save: RpgWorldSave) => void;
  onNewLocal?: (draft: LocalEarthDraft) => void;
  onClose: () => void;
  debugEnabled?: boolean;
};

export default function RpgTitle({languageMode,onNew,onContinue,onNewLocal,onClose,debugEnabled=false}:Props) {
  const t=(s:string)=>trans(s,languageMode);
  const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
  const [settings,setSettings]=useState(false);
  const [lab,setLab]=useState(false);
  const [earth,setEarth]=useState(()=>!!pendingEarthTravel());
  const [workshop,setWorkshop]=useState(false);
  const creativeStartRequest=useRef(0);
  useEffect(()=>()=>{creativeStartRequest.current++;},[]);
  const [scenarioEditor,setScenarioEditor]=useState<Extract<ReturnType<typeof readCreativeScenarioSource>,{code:'ready'}>|null>(null);
  const [myGames,setMyGames]=useState(false);
  const [foundationLibrary,setFoundationLibrary]=useState(false);
  const [publishedBuild,setPublishedBuild]=useState<OnlineBuildLaunch>();
  const [foundationRace,setFoundationRace]=useState<true|CreateModeTemplateV1>();
  const [foundationTrial,setFoundationTrial]=useState<{title:string;trial:ProjectTrial}>();
  const [foundationEditor,setFoundationEditor]=useState<{definition:CreateProjectDefinition;id?:string;revision?:number}>();

  const [projectToDelete,setProjectToDelete]=useState<string>();
  const [projectToEdit,setProjectToEdit]=useState<CreativeScenarioProject>();
  const [projectsRevision,setProjectsRevision]=useState(0);
  const [workshopDelete,setWorkshopDelete]=useState(false);
  const [workshopStatus,setWorkshopStatus]=useState('');
  const [save,setSave]=useState<RpgWorldSave|null>(null);
  const [creative,setCreative]=useState<RpgWorldSave|null>(null);
  const [loading,setLoading]=useState(true);
  const [creativeLoading,setCreativeLoading]=useState(true);
  const [error,setError]=useState(false);
  const [creativeError,setCreativeError]=useState(false);

  useEffect(()=>{
    let live=true;
    readWorldSave().then(value=>{if(live)setSave(value);})
      .catch(()=>{if(live)setError(true);}).finally(()=>{if(live)setLoading(false);});
    readWorldSave('creative').then(value=>{if(live)setCreative(value);})
      .catch(()=>{if(live)setCreativeError(true);}).finally(()=>{if(live)setCreativeLoading(false);});
    return()=>{live=false;};
  },[]);

  const foundationProjects=foundationLibrary?listCreateProjects():null;
  const projectList=React.useMemo(()=>myGames?listCreativeScenarioProjects():null,[myGames,projectsRevision]);
  useRpgMusic(earth||lab&&debugEnabled?null:'title',10,'title');
  if(earth)return <Suspense fallback={<button onClick={()=>setEarth(false)}>{L('戻る','Back','もどる')}</button>}><EarthWorldMenu languageMode={languageMode} onClose={()=>setEarth(false)} onLaunch={onContinue} onNewLocal={onNewLocal} onJoin={()=>onNew('join')} onStart={(draft,online)=>onNew(online||draft.server?'online':'creative',draft)}/></Suspense>;
  if(lab&&debugEnabled)return <MiniGameLab languageMode={languageMode} onClose={()=>setLab(false)}/>;

  const finished=save?.world.ended&&save.world.endReason!=='clear';
  const title=t('異世界転生したら学力で無双した件');
  const subtitle=t('学習ローグRPG');
  const workshopTitle=L('クリエイトモード','Create Mode','クリエイトモード');
  const startCreativeOver=async()=>{
    const request=++creativeStartRequest.current;
    setCreativeLoading(true);setWorkshopStatus('');
    try{
      const latest=await readWorldSave('creative');
      if(request!==creativeStartRequest.current)return;
      setCreative(latest);
      if(latest)setWorkshopDelete(true);
      else onNew('creative');
    }catch{
      if(request===creativeStartRequest.current)setWorkshopStatus(L('保存を確認できなかったため、開始していません。','Could not check the save. A new world was not started.','ほぞんを たしかめられなかったので、はじめませんでした。'));
    }finally{if(request===creativeStartRequest.current)setCreativeLoading(false);}
  };
  const changeProject=(result:{ok:boolean})=>{
    if(result.ok){setProjectsRevision(rev=>rev+1);setWorkshopStatus('');}
    else setWorkshopStatus(L('保存データを更新できませんでした。','Could not update the saved games.','ほぞんデータを かえられませんでした。'));
    return result.ok;
  };
  const startFoundationTrial=(definition:CreateProjectDefinition)=>{
    if(definition.metadata.genre==='race'&&definition.raceCourse){
      const race=deriveAuthoredGoalRaceTemplate(definition);
      if(race.ok===true){setWorkshopStatus('');setFoundationRace(race.template);return;}
      setWorkshopStatus(race.reason==='unsupported'
        ?L('レースの試運転は1人用です。対戦や制限時間を使わない設定にしてください。','Solo race trials require one player and no combat or time limit.','ひとり・たいせんなし・じかんせいげんなし に してね。')
        :L('スタート・1個以上のチェックポイント・ゴールを離れた場所に配置して保存してください。','Save a start, at least one checkpoint, and a finish with space between them.','スタート・1こいじょうの ポイント・ゴールを はなして おいて ほぞんしてね。'));
      return;
    }
    const result=createLocalProjectTrial(definition);
    if(result.ok===true){setWorkshopStatus('');setFoundationTrial({title:definition.metadata.title,trial:result.value});}
    else setWorkshopStatus(result.reason==='unsupported'
      ?L('この設定は試運転βに未対応です。1人で開始できる建築の設定にしてください。','This trial beta supports only single-player building rules.','この ルールは まだ ためせません。ひとりで はじめる けんちくに してね。')
      :L('開始できませんでした。元ワールドは変更していません。','Could not start. The original world is unchanged.','はじめられませんでした。もとの ワールドは かわりません。'));
  };
  const startFoundationSample=()=>{
    const definition=importLegacyCreativeProject({
      version:1,world:{seed:523,start:{x:15.5,y:2,z:12.5},edits:[{x:16,y:2,z:12,block:'stone'}]},
      rules:{materials:'starter',startingItems:[{item:'plank',quantity:8}],allowFlight:false,allowBuild:true,allowBreak:true,goal:null,combat:'off'},
    },L('はじめての建築','First build','はじめての けんちく'));
    if(!definition)return;
    setWorkshopStatus('');
    setFoundationEditor({definition:{...definition,actionPolicy:{...definition.actionPolicy,actions:{...definition.actionPolicy.actions,itemGather:true}}}});
  };
  const startFoundationRaceSample=()=>{
    const sample=createModeTemplate('sky-athletics');
    if(!sample)return;
    const definition=importLegacyCreativeProject(sample.scenario,L('自分の天空アスレチック','My Sky Athletics','じぶんの てんくう アスレチック'));
    if(!definition)return;
    const start=sample.objects.find(object=>object.kind==='spawn')?.at??null;
    const goal=sample.objects.find(object=>object.kind==='goal')?.at??null;
    const checkpoints=sample.objects.filter(object=>object.kind==='checkpoint').map(object=>object.at);
    setWorkshopStatus('');
    setFoundationEditor({definition:{...definition,raceCourse:{start,goal,checkpoints}}});
  };
  const startFoundationImport=async()=>{
    try{
      const source=readCreativeScenarioSource(await readWorldSave('creative'));
      const definition=source.code==='ready'?importLegacyCreativeProject({
        version:1,world:source.world,rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'},
      },source.name):null;
      if(definition){setFoundationEditor({definition:{...definition,actionPolicy:{...definition.actionPolicy,actions:{...definition.actionPolicy.actions,itemGather:true}}}});setWorkshopStatus('');return;}
    }catch{/* do not modify the source on read error */}
    setWorkshopStatus(L('自由クリエイトの保存を取り込めませんでした。','The Free Create save could not be imported.','じゆうクリエイトの ほぞんを うつせませんでした。'));
  };
  if(workshop&&foundationRace)return <Suspense fallback={<p role="status">{L('コースを準備中…','Preparing course…','コースを じゅんびちゅう…')}</p>}>
    <RaceTrialScreen languageMode={languageMode} course={foundationRace===true?undefined:foundationRace}
      titleOverride={foundationRace===true?undefined:L(foundationRace.title.ja,foundationRace.title.en,foundationRace.title.hi)}
      onBack={()=>{setFoundationRace(undefined);setFoundationLibrary(true);}}/>
  </Suspense>;
  if(workshop&&foundationTrial)return <Suspense fallback={<p role="status">{L('試運転を準備中…','Preparing trial…','じゅんびちゅう…')}</p>}>
     <ProjectTrialPanel title={foundationTrial.title} trial={foundationTrial.trial} languageMode={languageMode}
       onBack={()=>{setFoundationTrial(undefined);setFoundationLibrary(true);}}/>
  </Suspense>;
  if(workshop&&foundationEditor)return <ProjectFoundationPanel languageMode={languageMode} initial={foundationEditor.definition}
      onBack={()=>{setFoundationEditor(undefined);setFoundationLibrary(true);}}
      onSave={definition=>{
        const saved=saveCreateProject({id:foundationEditor.id,definition,expectedRevision:foundationEditor.revision});
        if(saved.ok)setFoundationEditor({id:saved.value.id,definition:saved.value.definition,revision:saved.value.revision});
        return saved.ok;
      }}/>;
  if(workshop&&foundationLibrary)return <section className="creative-scenario-setup" aria-label={L('制作プロジェクト','Author projects','せいさく プロジェクト')}>
    <div className="creative-scenario-header">
      <button onClick={()=>{setFoundationLibrary(false);setWorkshopStatus('');}}>{L('クリエイトモードへ','Back to Create Mode','クリエイトモードへ')}</button>
      <h1>{L('ゲームをつくる（β）','Create a game (beta)','ゲームを つくる（ベータ）')}</h1>
      <p>{L('このβ版は、1人で建築・採取と天空アスレチックを試せます。オンライン開催は準備中です。','Try building, gathering and Sky Athletics on your own. Online hosting is not yet available here.','ひとりで けんちく・さいしゅと てんくう アスレチックを ためせます。みんなで あそぶ へやは じゅんびちゅうです。')}</p>
      <button onClick={startFoundationSample}>{L('建築サンプルから作る','Use the building sample','けんちくの みほんから つくる')}</button>
      <button onClick={()=>setFoundationRace(true)}>{L('天空アスレチックを試す','Try Sky Athletics','てんくう アスレチックを ためす')}</button>
      <button onClick={startFoundationRaceSample}>{L('天空サンプルを編集する','Edit the Sky Athletics sample','てんくうの みほんを へんしゅう')}</button>
      <button disabled={!creative||creativeLoading} onClick={()=>void startFoundationImport()}>{L('保存済みワールドをコピー','Copy a saved world','ほぞんした ワールドを うつす')}</button>
      {!foundationProjects?.ok?<p role="alert">{L('プロジェクトを読み込めませんでした。','Could not load projects.','プロジェクトを よみこめませんでした。')}</p>:
        <ul className="creative-projects">{foundationProjects.value.map(project=><li className="creative-scenario-source" key={project.id}><strong>{project.definition.metadata.title}</strong>
          <button onClick={()=>{setWorkshopStatus('');setFoundationEditor(project);}}>{L('設定を開く','Open settings','せっていを ひらく')}</button><button onClick={()=>startFoundationTrial(project.definition)}>{L('試運転','Test play','ためして あそぶ')}</button>
          {debugEnabled&&<button onClick={()=>{
            const draft=prepareOnlineBuildLaunch(project.definition);
            if(draft){setWorkshopStatus('');setPublishedBuild(draft);}
            else setWorkshopStatus(L('オンライン開催は、建築・採取だけの作品が対象です。','Hosting currently supports building and gathering projects only.','みんなで あそべるのは、けんちく・さいしゅ の さくひんです。'));
          }}>{L('作品をオンラインで開催','Host this project online','さくひんで へやを つくる')}</button>}
        </li>)}</ul>}
      {workshopStatus&&<p role="status">{workshopStatus}</p>}
      {publishedBuild&&<Suspense fallback={<button type="button" onClick={()=>setPublishedBuild(undefined)}>{L('キャンセル','Cancel','キャンセル')}</button>}>
        <HostProjectConfirmation open publication={publishedBuild.publication} languageMode={languageMode} pending={false}
          onCancel={()=>setPublishedBuild(undefined)} onConfirm={()=>{const draft=publishedBuild;setPublishedBuild(undefined);onNew('creative-custom',undefined,draft);}}/>
      </Suspense>}
    </div>
  </section>;
  if(workshop&&scenarioEditor)return <CreativeScenarioSetup languageMode={languageMode} world={scenarioEditor.world} name={scenarioEditor.name}
    initialRules={projectToEdit?.scenario.rules}
    supported={{goal:false,pvp:false}} onBack={()=>{setScenarioEditor(null);setProjectToEdit(undefined);}}
    onSave={(scenario,name)=>{const result=saveCreativeScenarioProject({id:projectToEdit?.id,name,scenario});if(result.ok)setProjectToEdit(result.value);return changeProject(result);}}
    onLaunch={scenario=>onNew('creative-custom',undefined,scenario)}/>;
  if(workshop&&myGames)return <section className="creative-scenario-setup" aria-label={L('マイゲーム','My Games','マイゲーム')}>
    <div className="creative-scenario-header">
      <button onClick={()=>{setMyGames(false);setProjectToDelete(undefined);}}>{L('クリエイトモードへ','Back to Create Mode','クリエイトモードへ')}</button>
      <h1>{L('マイゲーム','My Games','マイゲーム')}</h1>
      {!projectList?.ok?<p role="alert">{L('マイゲームを読み込めませんでした。','Could not read saved games.','マイゲームを よみこめませんでした。')}</p>
      :projectList.value.length===0?<p>{L('保存したゲームはまだありません。','No saved games yet.','ほぞんした ゲームは まだ ありません。')}</p>
      :<ul className="creative-projects">{projectList.value.map(project=><li key={project.id} className="creative-scenario-source">
        <strong>{project.name}</strong>
        <button onClick={()=>onNew('creative-custom',undefined,project.scenario)}>{L('部屋を作る','Host game','へやを つくる')}</button>
        <button onClick={()=>{setProjectToEdit(project);setScenarioEditor({code:'ready',name:project.name,world:project.scenario.world});}}>{L('ルールを編集','Edit rules','ルールを かえる')}</button>
        <button onClick={()=>changeProject(duplicateCreativeScenarioProject(project.id))}>{L('複製','Duplicate','コピー')}</button>
        {projectToDelete===project.id?<><button onClick={()=>{if(changeProject(deleteCreativeScenarioProject(project.id)))setProjectToDelete(undefined);}}>{L('このゲームを削除','Delete this game','この ゲームを けす')}</button><button onClick={()=>setProjectToDelete(undefined)}>{L('やめる','Cancel','やめる')}</button></>:<button onClick={()=>setProjectToDelete(project.id)}>{L('削除…','Delete…','けす…')}</button>}
      </li>)}</ul>}
      {workshopStatus&&<p role="status">{workshopStatus}</p>}
    </div>
  </section>;
  if(workshop)return <>
    <MenuSelection/>
    <GameTitleScreen kind="rpg" title={workshopTitle} subtitle={subtitle} uniformActions
      languageMode={languageMode} backLabel={L('RPGタイトルへ','RPG title','RPGタイトルへ')} onClose={()=>{creativeStartRequest.current++;setCreativeLoading(false);setWorkshop(false);setWorkshopStatus('');}}
      backdrop={<img src={assetUrl('sprites/rpg/title/frontier.webp')} alt=""/>}
      actions={[...(creative?[
        {label:L('再開','Resume','さいかい'),disabled:creativeLoading,onClick:()=>{
          setCreativeLoading(true);
          void readWorldSave('creative').then(value=>{
            setCreative(value);
            if(value)onContinue(value);
            else setWorkshopStatus(L('保存データがありません。','No saved world found.','ほぞんデータがありません。'));
          }).catch(()=>setWorkshopStatus(L('保存データを開けませんでした。','Could not open the saved world.','ほぞんデータをひらけませんでした。')))
          .finally(()=>setCreativeLoading(false));
        }},
      ]:[]),
        {label:L('はじめから','Start new','はじめから'),disabled:creativeLoading,onClick:()=>void startCreativeOver()},
        ...(debugEnabled?[{label:L('ルール付きワールドを作る','Make a game from a saved world','ルールつきワールドをつくる'),disabled:creativeLoading||!creative,onClick:()=>{
          void readWorldSave('creative').then(saved=>{
            const result=readCreativeScenarioSource(saved);
            if(result.code==='ready'){setProjectToEdit(undefined);setScenarioEditor(result);}
            else if(result.code==='unsafe-start')setWorkshopStatus(L('開始地点にできる足場で保存し直してください。','Save again standing on a solid, dry surface.','スタートに できる あしばで ほぞんしてください。'));
            else if(result.code==='invalid-edits')setWorkshopStatus(L('建築データの形式や量が、今の開発版の取り込み範囲外です。元の保存は変わりません。','This development build cannot import these edits. The original save was not changed.','この ワールドの たてものは まだ うつせません。もとの ほぞんは かわりません。'));
            else setWorkshopStatus(L('このワールドは取り込めません。自由クリエイトの保存データを選んでください。','Choose a supported Free Create save.','じゆうクリエイトの ほぞんデータを えらんでください。'));
          }).catch(()=>setWorkshopStatus(L('保存データを開けませんでした。','Could not open the saved world.','ほぞんデータを ひらけませんでした。')));
        }},{label:L('マイゲーム','My Games','マイゲーム'),onClick:()=>{setWorkshopStatus('');setMyGames(true);}}]:[]),
        {label:L('オンラインの部屋を作る','Create an online room','オンラインのへやをつくる'),onClick:()=>onNew('creative-online')},
        {label:L('招待に参加する','Join with an invite','しょうたいにさんかする'),onClick:()=>onNew('join')},
        {label:L('ゲームをつくる（β）','Create a game (beta)','ゲームを つくる（ベータ）'),fullWidth:true,onClick:()=>{setWorkshopStatus('');setFoundationLibrary(true);}},
      ]}>
      {creative&&<><strong>{creative.world.players[creative.selfId].name}</strong>
        <span>{new Date(creative.savedAt).toLocaleString(languageMode==='ENGLISH'?'en-US':'ja-JP')}</span></>}
      {creativeError&&<p role="status">{L('クリエイトモードの保存データを読み込めませんでした。','The Create Mode save could not be loaded.','クリエイトモードの ほぞんデータを よみこめませんでした。')}</p>}
      {workshopStatus&&<p role="status">{workshopStatus}</p>}
    </GameTitleScreen>
    {workshopDelete&&creative&&<LocalWorldDeleteDialog languageMode={languageMode} slot="creative" savedAt={creative.savedAt} intent="restart"
      name={workshopTitle+' · '+creative.world.players[creative.selfId].name}
      onClose={()=>setWorkshopDelete(false)} onDeleted={()=>{setWorkshopDelete(false);setCreative(null);setWorkshopStatus('');onNew('creative');}}/>}
  </>;

  return <>
    <MenuSelection/>
    {settings&&<RpgSettings languageMode={languageMode} onClose={()=>setSettings(false)}/>}
    <GameTitleScreen kind="rpg" title={title} subtitle={subtitle}
      logo={<img src={assetUrl('sprites/rpg/title/logo.webp')} alt={title+' · '+subtitle}/>}
      languageMode={languageMode} onClose={onClose}
      backdrop={<img src={assetUrl('sprites/rpg/title/frontier.webp')} alt=""/>}
      actions={[
        {label:'ひとりで遊ぶ',onClick:()=>onNew('solo')},
        {label:'続きから',disabled:loading||!save||finished,onClick:()=>save&&onContinue(save)},
        {label:'オンラインで遊ぶ',onClick:()=>onNew('online')},
        {label:'招待に参加する',onClick:()=>onNew('join')},
        {label:'RPG設定',onClick:()=>setSettings(true)},
        {id:'rpg-worlds',illustrated:[
          {id:'create',label:workshopTitle,image:assetUrl('sprites/rpg/title/create-mode-entry.webp'),onClick:()=>setWorkshop(true)},
          {id:'earth',label:L('地球ワールド 2.0 β','Earth World 2.0 Beta','ちきゅうワールド 2.0 ベータ'),image:assetUrl('sprites/rpg/title/earth-world-entry.webp'),onClick:()=>setEarth(true)},
        ]},
        ...(debugEnabled?[{label:'ゲーム家具の練習室',onClick:()=>setLab(true)}]:[]),
      ]}>
      {error?t('保存データを読み込めませんでした。'):loading?t('保存データを確認中…'):save?<>
        <strong>{save.world.players[save.selfId].name}</strong>
        <span>{new Date(save.savedAt).toLocaleString(languageMode==='ENGLISH'?'en-US':'ja-JP')}</span>
        <span>{t('戦闘勝利')} {save.world.players[save.selfId].completedBattles} · {t('家')} {save.world.life.houses.length}</span>
      </>:t('この端末に保存した冒険はまだありません。')}
      {finished&&<p>{t('この冒険は終了しました。新しい冒険を始めましょう。')}</p>}
      {creativeError&&<p>{L('クリエイトモードの保存データを読み込めませんでした。','The Create Mode save could not be loaded.','クリエイトモードのほぞんデータをよみこめませんでした。')}</p>}
      <p>{t('ひとり用ワールドは自動保存。制限時間なしで遊べます。')}</p>
    </GameTitleScreen>
  </>;
}
