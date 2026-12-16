import React,{type ReactNode} from 'react';
import {Bell, Clock3, Compass, Crosshair, Flag, Map, Radio, ScanEye, Settings2, ShieldCheck, Wrench, Zap} from 'lucide-react';
import type {LanguageMode} from '../../types';
import type {Copy} from './Settings';
import {ROLES,type View} from './rules';
import {timeText} from './Meeting';
import './fieldHud.css';

export const hudCopy=(t:Copy,language:LanguageMode,ja:string,en:string,hi:string)=>language==='HIRAGANA'?hi:t(ja,en);
interface Props {
  view:View;
  t:Copy;
  language:LanguageMode;
  location:string;
  near:string;
  primaryText:string;
  warning:string;
  active:boolean;
  blocked:boolean;
  hasPower:boolean;
  hasPrimary:boolean;
  sabotageReady:boolean;
  keyLabels:Record<'use'|'report'|'action'|'map',string>;
  onMap:()=>void;
  onRole:()=>void;
  onSettings:()=>void;
  onSabotage:()=>void;
  onManage:()=>void;
  onPrimary:()=>void;
  onReport:()=>void;
  onPower:()=>void;
}
type ButtonStyle='primary'|'report'|'power';
function Utility({icon,children,label,onClick,disabled}:{
  icon:ReactNode;children?:ReactNode;label:string;onClick:()=>void;disabled:boolean;
}) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
    className="sm-hud-utility">{icon}{children&&<span>{children}</span>}</button>;
}
function Action({icon,label,shortcut,style,disabled,onClick}:{
  icon:ReactNode;label:string;shortcut:string;style:ButtonStyle;disabled?:boolean;onClick:()=>void;
}) {
  return <button type="button" className="sm-hud-action" data-action={style} aria-label={label} onClick={onClick} disabled={disabled}>
    {icon}<span>{label}</span><kbd aria-hidden="true">{shortcut.replace(/^Key|^Digit/,'')}</kbd>
  </button>;
}

export default function MissionHud({view,t,language,location,near,primaryText,warning,active,blocked,hasPower,hasPrimary,
  sabotageReady,keyLabels,onMap,onRole,onSettings,onSabotage,onManage,onPrimary,onReport,onPower}:Props) {
  const L=(ja:string,en:string,hi:string)=>hudCopy(t,language,ja,en,hi);
  const self=view.self, alive=self?.presence==='active';
  const role=view.role?ROLES[view.role]:undefined, side=role?.[2]??'crew', shade=side==='shade', tag=view.settings.mode==='tag';
  if(view.phase!=='field')return null;
  const roleLabel=view.observer?L('観戦','Moderator','かんせん'):self?.presence==='ghost'?L('ゴースト','Ghost','ゴースト'):
    tag?(shade?L('追うチーム','Chaser','おう チーム'):L('逃げるチーム','Runner','にげる チーム')):
    role?t(role[0],role[1]):L('任務担当','Investigator','にんむ たんとう');
  const taskProgress=view.total>0?view.done+'/'+view.total:'—';
  const report=Boolean(alive&&view.hint.body);
  const toolMap=L('地図','Map','ちず'), roleTitle=L('役職と任務','Role and tasks','やくしょくと にんむ');
  const context=near||(!alive&&!view.observer?L('学習は続けられます','You can still study','がくしゅうを つづけられるよ'):
    L('地図で次の端末を確認','Check the map for terminals','ちずで つぎの たんまつを かくにん'));

  return <>
    <header className="sm-hud sm-field-hud" data-side={side}>
      <div className="sm-hud-intel">
        <button type="button" className="sm-hud-role" aria-label={role?roleTitle:undefined} title={roleLabel}
          data-ghost={self?.presence==='ghost'} disabled={!role||blocked} onClick={onRole}>
          <ShieldCheck size={17} aria-hidden="true"/><span>{roleLabel}</span>
        </button>
        <div className="sm-hud-progress">
          <div><span>{L('共同任務','Shared tasks','きょうどう にんむ')}</span><b>{taskProgress}</b></div>
          <progress aria-label={L('共同任務の進捗','Shared task progress','きょうどう にんむの すすみぐあい')}
            max={Math.max(1,view.total)} value={Math.max(0,Math.min(view.done,view.total))}/>
        </div>
      </div>
      <div className="sm-hud-location"><Compass size={14} aria-hidden="true"/><span>{location}</span></div>
      <div className="sm-hud-tools">
        <span className="sm-hud-clock" aria-label={L('残り時間','Time remaining','のこり じかん')}>
          <Clock3 size={14} aria-hidden="true"/>{timeText(view.clock)}</span>
        <div className="sm-hud-utilities">
          <Utility icon={<Map size={18} aria-hidden="true"/>} label={L('地図を開く','Open map','ちずを ひらく')}
            onClick={onMap} disabled={blocked}>{toolMap}</Utility>
          <Utility icon={<Settings2 size={18} aria-hidden="true"/>} label={L('操作と設定','Controls and settings','そうさと せってい')}
            disabled={blocked} onClick={onSettings}/>
          {view.host&&<Utility icon={<Radio size={17} aria-hidden="true"/>} label={L('進行','Manage','しんこう')}
            disabled={blocked} onClick={onManage}>{L('進行','Manage','しんこう')}</Utility>}
          {shade&&!tag&&alive&&<Utility icon={<Zap size={17} aria-hidden="true"/>} label={L('妨害マップ','Sabotage map','ぼうがい マップ')}
            disabled={blocked} onClick={onSabotage}>{sabotageReady?L('妨害','Sabotage','ぼうがい'):timeText((view.sabotageReady??view.now)-view.now)}</Utility>}
        </div>
      </div>
      {warning&&<div className="sm-hud-alert" role="status">
        <Zap size={17} aria-hidden="true"/><span>{warning}</span>
        <b>{timeText((view.alarm?.ends??0)-view.now)}</b>
        {!!view.alarm?.stations.length&&<span>{view.alarm.repaired.length}/{view.alarm.stations.length}</span>}
      </div>}
      {(active||view.camera!==undefined)&&<div className="sm-hud-context" title={context}>
        {view.camera!==undefined?<ScanEye size={14} aria-hidden="true"/>:<Flag size={14} aria-hidden="true"/>}
        <span>{view.camera!==undefined?L('監視カメラ','Security camera','かんし カメラ')+' '+(view.camera+1):context}</span>
      </div>}
    </header>
    {active&&<div className="sm-actions sm-context-actions" aria-label={L('近くで使える行動','Nearby actions','ちかくで つかえる こうどう')}>
      {report&&<Action icon={<Bell size={21} aria-hidden="true"/>} label={L('通報','Report','つうほう')}
        shortcut={keyLabels.report} style="report" onClick={onReport}/>}
      {hasPower&&<Action icon={<Crosshair size={20} aria-hidden="true"/>} label={view.hint.stun?L('シャボン','Bubble','シャボン'):
        L('役職アクション','Role action','やくしょく アクション')} shortcut={keyLabels.action} style="power" onClick={onPower}/>}
      {(hasPrimary||!report&&!hasPower)&&<Action icon={<Wrench size={19} aria-hidden="true"/>} label={hasPrimary?primaryText:L('使う','Use','つかう')}
        shortcut={keyLabels.use} style="primary" disabled={!hasPrimary} onClick={onPrimary}/>}
    </div>}
  </>;
}
