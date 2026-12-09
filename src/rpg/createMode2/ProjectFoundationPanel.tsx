import {useState,type FormEvent} from 'react';
import {CREATE_ACTION_IDS,createActionPolicy,type CreateActionId,type CreateActionPolicyV1} from './actionPolicy';
import {CREATE_PROJECT_GENRES} from './projectMetadata';
import {parseCreateProjectDefinition,type CreateProjectDefinition} from './projectDefinition';
import {RaceCourseEditor} from './RaceCourseEditor';
import {parseRaceCourseDefinition,type RaceCourseDefinition} from './raceCourseDefinition';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import './projectFoundationPanel.css';

const names:Record<CreateActionId,[string,string,string]>={
  flight:['飛行','Flight','ひこう'],dash:['ダッシュ','Dash','ダッシュ'],jump:['ジャンプ','Jump','ジャンプ'],
  doubleJump:['二段ジャンプ','Double jump','にだんジャンプ'],blockPlace:['ブロック設置','Place blocks','ブロックを おく'],
  blockBreak:['ブロック破壊','Break blocks','ブロックを こわす'],itemGather:['アイテム採取','Gather items','ものを あつめる'],
  itemCraft:['アイテム作成','Craft items','ものを つくる'],itemUse:['アイテム使用','Use items','ものを つかう'],
  itemTransfer:['アイテムの受け渡し','Transfer items','ものを わたす'],vehicleUse:['乗り物の使用','Use vehicles','のりものに のる'],
  enemyCombat:['敵との戦闘','Fight enemies','てきと たたかう'],playerCombat:['プレイヤー同士の戦闘','Player combat','なかまと たたかう'],
  friendlyFire:['味方へのダメージ','Friendly fire','みかたに ダメージ'],fallDamage:['落下ダメージ','Fall damage','おちると ダメージ'],
  waterDamage:['水中ダメージ','Water damage','みずで ダメージ'],environmentDamage:['環境ダメージ','Environmental damage','ちけいで ダメージ'],
  naturalRecovery:['自然回復','Natural healing','しぜんかいふく'],respawn:['リスポーン','Respawn','ふっかつ'],
  learning:['学習問題の利用','Learning questions','もんだいを とく'],
};
const betaActions=new Set<CreateActionId>(['blockPlace','blockBreak','itemGather']);
const genres:Record<typeof CREATE_PROJECT_GENRES[number],[string,string,string]>={
  build:['建築','Building','けんちく'],race:['競争','Race','きょうそう'],survival:['サバイバル','Survival','サバイバル'],
  arena:['対戦','Arena','たいせん'],team:['チーム戦','Team play','チームせん'],cooperative:['協力','Co-op','きょうりょく'],
  custom:['カスタム','Custom','カスタム'],
};
type Props={initial:CreateProjectDefinition;languageMode:LanguageMode;onSave:(next:CreateProjectDefinition)=>boolean;onBack:()=>void};

export default function ProjectFoundationPanel({initial,languageMode,onSave,onBack}:Props){
  const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
  const [course,setCourse]=useState<RaceCourseDefinition>(initial.raceCourse??{start:null,checkpoints:[],goal:null});
  const [courseError,setCourseError]=useState(false);
  const [metadata,setMetadata]=useState(initial.metadata);
  const [policy,setPolicy]=useState<CreateActionPolicyV1>(initial.actionPolicy);
  const [combat,setCombat]=useState(initial.scenario.rules.combat==='last-standing'?'last-standing':'pvp');
  const [message,setMessage]=useState<'idle'|'saved'|'invalid'|'write'>('idle');
  const a=policy.actions;
  const toggle=(id:CreateActionId,enabled:boolean)=>{
    setMessage('idle');
    setPolicy(prev=>createActionPolicy({...prev.actions,[id]:enabled,
      ...(id==='playerCombat'&&!enabled?{friendlyFire:false}:{}),...(id==='jump'&&!enabled?{doubleJump:false}:{})}));
  };
  const save=(e:FormEvent)=>{
    e.preventDefault();
    const hasCourse=metadata.genre==='race'||initial.raceCourse!==undefined;
    const parsedCourse=hasCourse?parseRaceCourseDefinition(course):undefined;
    setCourseError(parsedCourse===null);
    if(parsedCourse===null){setMessage('idle');return;}
    const next=parseCreateProjectDefinition({...initial,...(parsedCourse?{raceCourse:parsedCourse}:{}),metadata,actionPolicy:policy,scenario:{
      ...initial.scenario,rules:{...initial.scenario.rules,allowFlight:a.flight,allowBuild:a.blockPlace,
        allowBreak:a.blockBreak,combat:a.playerCombat?combat:'off'},
    }});
    if(!next){setMessage('invalid');return;}
    setMessage(onSave(next)?'saved':'write');
  };
  return <section className="create-foundation" aria-label={L('ゲーム設定（β）','Game settings (beta)','ゲームせってい（ベータ）')}>
    <header><button type="button" onClick={onBack}>{L('戻る','Back','もどる')}</button><h1>{L('ゲーム設定','Game settings','ゲームせってい')}</h1>
    <p>{L('β版で試せる行動は、建築・破壊・採取です。試運転は保存してから開けます。','This beta allows building, breaking and gathering. Save to unlock local test play.','ベータばんでは、つくる・こわす・あつめる が ためせます。ほぞんしてから あそべます。')}</p></header>
    <form onSubmit={save}>
      <fieldset><legend>{L('基本情報','Basics','きほん')}</legend>
        <label>{L('ゲーム名','Game title','ゲームの なまえ')}<input value={metadata.title} maxLength={48} required onChange={e=>{setMessage('idle');setMetadata({...metadata,title:e.currentTarget.value});}}/></label>
        <label>{L('説明','Description','せつめい')}<input value={metadata.description} maxLength={160} onChange={e=>{setMessage('idle');setMetadata({...metadata,description:e.currentTarget.value});}}/></label>
        <label>{L('ジャンル','Genre','ジャンル')}<select value={metadata.genre} onChange={e=>{setMessage('idle');setMetadata({...metadata,genre:e.currentTarget.value as typeof metadata.genre});}}>
          {CREATE_PROJECT_GENRES.map(key=><option key={key} value={key}>{L(...genres[key])}</option>)}</select></label>
        <label>{L('最少開始人数','Minimum to start','はじめる さいしょうにんずう')}<input type="number" value={metadata.minPlayers||''} min={1} max={metadata.maxPlayers||40} required onChange={e=>{setMessage('idle');setMetadata({...metadata,minPlayers:+e.currentTarget.value});}}/></label>
        <label>{L('最大参加人数','Capacity','さんか さいだいにんずう')}<input type="number" value={metadata.maxPlayers||''} min={metadata.minPlayers||1} max={40} required onChange={e=>{setMessage('idle');setMetadata({...metadata,maxPlayers:+e.currentTarget.value});}}/></label>
      </fieldset>
      <fieldset className="create-foundation-actions"><legend>{L('許可する行動・効果','Actions and effects','できる こうどう')}</legend>
        {CREATE_ACTION_IDS.map(id=><label key={id}><input type="checkbox" checked={a[id]} disabled={!betaActions.has(id)&&!a[id]} onChange={e=>toggle(id,e.currentTarget.checked)}/>{L(...names[id])}</label>)}
        {a.playerCombat&&<label>{L('対戦方式','Combat mode','たいせんの ルール')}<select value={combat} onChange={e=>setCombat(e.currentTarget.value as typeof combat)}><option value="pvp">{L('対戦','Player combat','たいせん')}</option><option value="last-standing">{L('最後の1人まで','Last player standing','さいごの ひとりまで')}</option></select></label>}
      </fieldset>
      {metadata.genre==='race'&&<RaceCourseEditor value={course} languageMode={languageMode}
        onChange={next=>{setCourse(next);setCourseError(false);setMessage('idle');}}
        errors={courseError?[L('島の範囲外の地点があります。座標を確認してください。','A marker is outside the world. Check its coordinates.','ワールドの そとに めじるしが あるよ。ばしょを たしかめてね。')]:[]}/>}
      <div className="create-foundation-footer"><button type="submit">{L('変更を保存','Save settings','へんこうを ほぞん')}</button>
        {message==='saved'&&<p role="status">{L('設定を保存しました。','Settings saved.','ほぞん しました。')}</p>}
        {message==='invalid'&&<p role="alert">{L('ゲーム名と人数、ルールの設定を確認してください。','Check the title, player counts, and rules.','なまえ、にんずう、ルールを たしかめてね。')}</p>}
        {message==='write'&&<p role="alert">{L('保存できませんでした。元のワールドは変更していません。','Save failed. The original world was not changed.','ほぞん できませんでした。もとの ワールドは かわりません。')}</p>}
      </div>
    </form>
  </section>;
}
