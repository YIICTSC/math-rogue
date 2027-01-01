import {partyTonic,TONIC_GOODS} from './partyTactics';
import {heightAt,FALL_NAMES,BLOCKED_SHOVE_NAMES} from './battleElevation';
import React,{useState,type CSSProperties,type KeyboardEvent} from 'react';
import {Sword,Shield,Sparkles,Search,WandSparkles,Backpack,Users,Footprints,ChevronRight,Crosshair} from 'lucide-react';
import {FOES,type Text} from './content';
import {COMBAT_MOVES,canCombatMove,spellSeal,SEAL_INTENT_NAMES} from './delve';
import {spearDraw,moveRange,targetMoveRange,elevationRangeText,distanceToTarget,heavyShoveForecast} from './fieldTactics';
import {tacticalTargetForecast} from './combatForecast';
import {sightText} from './QuarterTacticalForecast';
import type {Adventure,CombatMove} from './state';
import {cellPoint,type Floor} from './world';
import type {Local,Send} from './ui';

const commands=[
 {id:'strike',icon:Sword,label:['攻撃','Attack','こうげき'],tone:'attack'},
 {id:'spark',icon:Sparkles,label:['星灯','Spell','ほしあかり'],tone:'magic'},
 {id:'techniques',icon:WandSparkles,label:['術技','Skills','わざ'],tone:'magic',hint:['武器の技・戦術補助を選ぶ','Browse weapon techniques and preparations','ぶきの わざ・ほじょを えらぶ']},
 {id:'supplies',icon:Backpack,label:['道具','Items','どうぐ'],tone:'aid',hint:['持ち物と能力で対処する','Open supplies and powers','どうぐと のうりょくを みる']},
 {id:'guard',icon:Shield,label:['防御','Guard','ぼうぎょ'],tone:'guard'},
 {id:'party',icon:Users,label:['仲間','Party','なかま'],tone:'aid',hint:['仲間への指示・身代わり護衛・交渉など','Orders, interpose, formation and encounter options','なかまの しじ・みがわり ごえいを みる']},
 {id:'movement',icon:Footprints,label:['移動','Move','いどう'],tone:'guard',hint:['盤面で移動先や内壁の開削を選ぶ','Pick a step or a wall breach on the board','ばんめんで いどうや かべの かいさくを えらぶ']},
 {id:'study',icon:Search,label:['観察','Study','かんさつ'],tone:'aid'},
] as const;
type RingId=typeof commands[number]['id'];
// Exact annular sector geometry; equal, separated arcs leave the scene visible through the hub.
function sector(index:number,count:number,outer=48,inner=26){
 const mid=index*2*Math.PI/count-Math.PI/2,half=Math.PI/count-.025;
 const point=(radius:number,angle:number)=>[50+radius*Math.cos(angle),50+radius*Math.sin(angle)].map(n=>n.toFixed(3)).join(' ');
 return `M ${point(outer,mid-half)} A ${outer} ${outer} 0 0 1 ${point(outer,mid+half)} L ${point(inner,mid+half)} A ${inner} ${inner} 0 0 0 ${point(inner,mid-half)} Z`;
}
const groups=[{label:['戦闘','Combat','せんとう'] as Text,indices:[0,1,2,4]},{label:['戦術','Tactics','せんじゅつ'] as Text,indices:[3,5,6,7]}] as const;
type Destination='techniques'|'supplies'|'actions'|null;
const isMove=(id:RingId):id is Extract<CombatMove,RingId>=>id==='strike'||id==='spark'||id==='guard'||id==='study';
export const RING_TITLE:Text=['リングコマンド','Command ring','リング コマンド'];

export function CombatRing({s,t,floor,target,send,busy,open}:{s:Adventure;t:Local;floor:Floor;target:number;send:Send;busy:boolean;open:(destination:Destination)=>void}){
 const [selected,setSelected]=useState<number>(0);
 const command=commands[selected],battle=s.delve!.encounter!,grid=battle.tactics!;
 const foe=battle.enemies[target],move=isMove(command.id)?command.id:null;
 const technique=move?COMBAT_MOVES[move]:null;
 const shove=grid.elevation&&foe?.hp>0?heavyShoveForecast(s,battle,target,floor):null;
 const fall=shove?.fall;
 const draw=command.id==='techniques'?spearDraw(s,target,floor):null;
 const seal=command.id==='techniques'?spellSeal(s,target,floor):null;
 const ready=!busy&&(!move||canCombatMove(s,move,target,floor));
 const range=move==='strike'||move==='spark'?targetMoveRange(s,move,target,floor):0;
 const delta=move&&range?range-moveRange(s,move):0;
 const reason=move&&range&&!ready?tacticalTargetForecast(s,floor,move,target):null;
 const choose=(e:KeyboardEvent<HTMLButtonElement>,index:number)=>{
  const step=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;
  if(!step&&e.key!=='Home'&&e.key!=='End')return;
  e.preventDefault();e.stopPropagation();
  const next=e.key==='Home'?0:e.key==='End'?commands.length-1:(index+step+commands.length)%commands.length;
  setSelected(next);(e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[data-ring-choice]')[next])?.focus();
 };
 const confirm=()=>{
  if(!ready)return;
  if(move){if(send({type:'combat',move,target}))open(null);return;}
  open(command.id==='party'?'actions':command.id==='movement'?null:command.id as Destination);
 };
 return <div className="sa-combat-ring" data-ring-selection={command.id}>
  <div className="sa-ring-arrangement">
    {groups.map((group,g)=><div key={g} className="sa-ring-satellite" data-ring-satellite={g} role="group" aria-label={t(group.label)}>
      <svg className="sa-ring-segments" viewBox="0 0 100 100" aria-hidden="true">
        {group.indices.map((index,i)=><path key={index} d={sector(i,4)} data-ring-tone={commands[index].tone} data-ring-active={selected===index}/>)}
        <circle cx="50" cy="50" r="49" className="sa-ring-rim"/><circle cx="50" cy="50" r="25" className="sa-ring-rim"/>
      </svg>
      {group.indices.map((index,i)=>{
        const item=commands[index],angle=i*Math.PI/2-Math.PI/2;
        return <button key={item.id} type="button" data-ring-shortcut={item.id} data-ring-tone={item.tone}
          aria-label={t(item.label)} aria-pressed={selected===index} tabIndex={-1}
          style={{'--ring-x':50+37*Math.cos(angle)+'%','--ring-y':50+37*Math.sin(angle)+'%'} as CSSProperties}
          onClick={()=>setSelected(index)}><item.icon size={19} aria-hidden="true"/></button>;
      })}
      <div className="sa-ring-satellite-label">{t(group.label)}</div>
    </div>)}
    <div className="sa-ring-wheel" role="group" aria-label={t(RING_TITLE)}>
      <svg className="sa-ring-segments" viewBox="0 0 100 100" aria-hidden="true">
        {commands.map((item,i)=><path key={item.id} d={sector(i,8)} data-ring-tone={item.tone} data-ring-active={i===selected} data-ring-ready={!busy&&(!isMove(item.id)||canCombatMove(s,item.id,target,floor))}/>)}
        <circle cx="50" cy="50" r="49" className="sa-ring-rim"/><circle cx="50" cy="50" r="25" className="sa-ring-rim"/>
        <circle cx="50" cy="50" r="23.8" className="sa-ring-inner-rim"/>
      </svg>
      {commands.map((item,i)=>{
        const angle=i*Math.PI/4-Math.PI/2;
        const available=!busy&&(!isMove(item.id)||canCombatMove(s,item.id,target,floor));
        return <button key={item.id} type="button" data-ring-choice={item.id} data-ring-ready={available}
          data-ring-tone={item.tone} aria-pressed={i===selected} aria-label={t(item.label)}
          style={{'--ring-x':50+37*Math.cos(angle)+'%','--ring-y':50+37*Math.sin(angle)+'%'} as CSSProperties}
          onClick={()=>setSelected(i)} onKeyDown={e=>choose(e,i)}><item.icon size={23} aria-hidden="true"/><span>{t(item.label)}</span></button>;
      })}
    </div>
  </div>
  <section className="sa-ring-details">
    <div className="sa-ring-kicker">{t(['戦術選択','TACTICAL ORDER','せんじゅつ'])} · {t(['手番','Turn','てばん'])} {battle.turn}</div>
    <h3 aria-live="polite"><command.icon size={19} aria-hidden="true"/>{t(technique?.name??command.label)}</h3>
    <div className="sa-ring-meters">
      <span><Sparkles size={15}/>{t(['集中','Focus','しゅうちゅう'])} <b>{s.focus}{technique?.cost?' − '+technique.cost:''}</b></span>
      {grid.movement!==undefined&&<span><Footprints size={15}/>{t(['移動力','Move','いどうりょく'])} <b>{grid.movement}</b></span>}
      {range>0&&<span><Crosshair size={15}/>{t(['射程','Range','しゃてい'])} <b>{range}</b>{delta!==0&&<small data-range-elevation={delta}>{t(elevationRangeText(delta))}</small>}</span>}
    </div>
    {foe?.hp>0&&[ 'strike','spark','study'].includes(command.id)&&<div className="sa-ring-target"><Crosshair size={16}/><span>{t(foe.epithets??FOES[foe.template].name)}{range>0?' · '+distanceToTarget(s,target):''}</span><b>HP {foe.hp}/{foe.max}</b><span className="sa-ring-hp" aria-hidden="true"><i style={{width:Math.max(0,Math.min(100,100*foe.hp/foe.max))+'%'}}/></span></div>}
    {grid.elevation&&(command.id==='movement'||command.id==='techniques')&&<p data-ring-elevation-preview>{t(['高さ','Elevation','たかさ'])} {heightAt(battle,s.delve!.cell)}{command.id==='techniques'&&fall?' · '+t(['押し出し先','Push destination','おしだしさき'])+'：'+t(FALL_NAMES[fall.kind])+' '+(fall.fatal?'KO':'−'+fall.damage):command.id==='techniques'&&shove?.blocked?' · '+t(BLOCKED_SHOVE_NAMES[shove.blocked]):''}</p>}
    {draw?.ready&&draw.cell!==undefined&&<p data-ring-draw-preview>{t(['槍の引き寄せ','Spear draw','やりの ひきよせ'])} → {cellPoint(draw.cell).x+1},{cellPoint(draw.cell).y+1} · {t(['集中','Focus','しゅうちゅう'])} {draw.cost}</p>}
    {command.id==='party'&&battle.allies?.some(a=>TONIC_GOODS.some(g=>partyTonic(s,a.id,g,floor)?.ready))&&<p data-ring-tonic-preview>{t(['回復薬を渡せる仲間がいる・主行動','An ally can receive tonic · Main action','かいふくやくを わたせる なかまが いる・しゅこうどう'])}</p>}
    {seal?.ready&&seal.intent&&<p data-ring-spell-preview>{t(['術式封じ','Spell seal','じゅつしきふうじ'])} · {t(SEAL_INTENT_NAMES[seal.intent])} · {t(['集中','Focus','しゅうちゅう'])} {seal.cost}</p>}
    <p>{t(technique?.hint??('hint' in command?command.hint:command.label))}</p>
    {!ready&&<p className="sa-ring-warning" role="status">{t(reason&&reason!=='clear'?sightText[reason]:['今は使えません。集中・射程・手番を確認。','Unavailable. Check focus, reach and turn.','いまは つかえません。しゅうちゅうや きょりを かくにん。'])}</p>}
    <button type="button" className="sa-primary sa-ring-confirm" data-ring-confirm={command.id} disabled={!ready} onClick={confirm}>
      {t(move?['実行する','Execute','じっこう']:command.id==='movement'?['盤面へ','To board','ばんめんへ']:['開く','Open','ひらく'])}<ChevronRight size={18}/></button>
  </section>
 </div>;
}
