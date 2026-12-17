import {useEffect, useRef} from 'react';
import {canFieldAction, type FieldAction, type FieldCombat} from './fantasiaFieldCombat';
import './fantasiaFieldHud.css';
import type {CompanionCombat} from './fantasiaCompanion';
import {FIELD_ENCOUNTERS} from './fantasiaFieldEncounters';

type Props = {
  state: FieldCombat;
  onAction: (action: FieldAction) => void;
  locale?: string;
  paused?: boolean;
  onPause?: () => void;
};

const actions: readonly FieldAction[] = ['strike','guard','spell','heal','sneak','flee','ward'];
const icons: Record<FieldAction,string> = {
  strike: 'M8 14 18 3l3-1-1 4-10 10M5 12l7 7M3 21l5-5M2 19l3 3',
  guard: 'M12 2 3 5v7q1 7 9 10 8-3 9-10V5ZM12 6v12',
  spell: 'M15 3l1.8 5 4.7 2-4.7 1.8L15 17l-2-5-5-2 5-2ZM3 15l3-3M4 20l6-6M10 21l2-3',
  heal: 'M9 3h6M10 4v5C2 12 4 21 9 21h6c5 0 7-9-1-12V4M6 14h12',
  sneak: 'M2 12q10-13 20 0-10 13-20 0ZM5 21 19 3',
  flee: 'M21 12H3l7-7M3 12l7 7M21 5v3M21 16v3',
  ward: 'M12 2Q5 11 5 15a7 7 0 0 0 14 0q0-4-7-13ZM12 11v7M8.5 14.5h7',
};

function Gauge({name,value,max}:{name:string;value:number;max:number}) {
  return <div className="gfh-meter" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <b>{name}</b><i><span style={{width:Math.max(0,Math.min(100,100*value/Math.max(1,max)))+'%'}}/></i>
    <span>{value}/{max}</span>
  </div>;
}

export function FantasiaFieldHud({state:s,onAction,locale,paused,onPause}:Props) {
  const root=useRef<HTMLDivElement>(null);
  const en=locale==='ENGLISH', hiragana=locale==='HIRAGANA';
  const L=(ja:string,english:string,kana:string)=>en?english:hiragana?kana:ja;
  const active=!paused && s.status==='active';
  useEffect(()=>{
    if(!active)return;
    const key=(event:KeyboardEvent)=>{
      if(event.isComposing||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||
         root.current?.closest('[inert]')||document.hidden||
         (event.target instanceof HTMLElement && (event.target.isContentEditable||event.target.matches('textarea,input,select'))))return;
      const action=actions[Number(event.key)-1];
      if(!action && !(event.code==='KeyP' && onPause))return;
      event.preventDefault();
      event.stopPropagation();
      if(event.repeat)return;
      if(!action)onPause?.();
      else if(canFieldAction(s,action))onAction(action);
    };
    window.addEventListener('keydown',key,true);
    return ()=>window.removeEventListener('keydown',key,true);
  },[active,s,onAction,onPause]);
  if(!active)return null;
  const labels:Record<FieldAction,string>={
    strike:L('攻撃','Strike','こうげき'),guard:L('防御','Guard','まもる'),
    spell:L('流星弾','Meteor','りゅうせい'),heal:L('回復薬','Remedy','くすり'),
    sneak:L('奇襲','Ambush','きしゅう'),flee:L('逃げる','Flee','にげる'),
    ward:L('朝露','Dew','あさつゆ'),
  };
  const intent=s.intent==='heavy'?L('大技がくる','Heavy blow','おおわざが くる'):
    s.intent==='rest'?L('攻め時','Opening','チャンス'):L('攻撃がくる','Incoming hit','こうげきが くる');
  const burns=s.enemyId==='ember'&&s.intent==='heavy';
  const enemy=FIELD_ENCOUNTERS.find(foe=>foe.id===s.enemyId);
  const enemyName=enemy?L(enemy.name,enemy.en,enemy.kana):s.enemyName;
  const log=en||hiragana ? (s.turn===0?L('','Choose an action','こうどうを えらぼう'):
    L('',`Dealt ${s.dealt} · Taken ${s.taken}`,`あたえた ${s.dealt} ・ うけた ${s.taken}`)):s.log;
  return <div ref={root} className="gfh" data-field-combat="" data-turn={s.turn} data-intent={s.intent}
      data-hp={s.hp} data-burn-turns={s.burnTurns} data-enemy-hp={s.enemyHp} data-mp={s.mp} role="group" aria-label={L('野外戦闘','Field combat','やがいせんとう')}>
    <div className="gfh-foe">
      <div className="gfh-name"><strong>{enemyName}</strong><span>{burns?L('火炎の大技・防御で回避','Flame breath · guard','ほのおが くる・まもろう'):intent}</span></div>
      {s.enemyId==='ember'&&<small>{L('流星弾に耐性あり','Resists Meteor','りゅうせいが ききにくい')}</small>}
      <Gauge name="HP" value={s.enemyHp} max={s.enemyMaxHp}/>
      <div role="status" aria-atomic="true" className="gfh-log"><span key={s.turn}>{(s as CompanionCombat).aidNote??log}</span></div>
    </div>
    {onPause && <button type="button" className="gfh-pause" data-field-action="pause" onClick={onPause}
      aria-label={L('一時停止','Pause','いちじていし')} aria-keyshortcuts="P">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path stroke="currentColor" strokeWidth="4" d="M5 2v14M13 2v14"/></svg>
    </button>}
    <div className="gfh-footer">
      <div className="gfh-vitals" role="group" aria-label={L('自分の状態','Your vitals','じぶんの じょうたい')}>
        <Gauge name="HP" value={s.hp} max={s.maxHp}/>
        <Gauge name="MP" value={s.mp} max={s.maxMp}/>
        <Gauge name="ST" value={s.stamina} max={s.maxStamina}/>
        {s.burnTurns>0&&<small className="gfh-burn" role="status">{L(`やけど：残り${s.burnTurns}ターン（回復薬・朝露で治療）`,`Burn: ${s.burnTurns} turns · Remedy or Dew cures it`,`やけど：あと${s.burnTurns}ターン（くすりか あさつゆで なおる）`)}</small>}
      </div>
      <div className="gfh-actions">
        {actions.map((action,index)=><button type="button" key={action} data-field-action={action} aria-label={labels[action]}
          aria-keyshortcuts={String(index+1)} title={action==='sneak'&&!s.sneakReady&&s.turn===0?L('道を外れ、ダッシュせずに近づくと奇襲できます。','Approach off the road without sprinting to ambush.','みちを それて、ダッシュせずに ちかづこう。'):undefined} disabled={!canFieldAction(s,action)} onClick={()=>onAction(action)}>
          <kbd aria-hidden="true">{index+1}</kbd>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={icons[action]}/>
          </svg>
          <span>{labels[action]}</span>
        </button>)}
      </div>
    </div>
  </div>;
}

