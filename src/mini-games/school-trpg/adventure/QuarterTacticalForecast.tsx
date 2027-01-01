import {heightAt} from './battleElevation';
import React from 'react';
import { COMBAT_MOVES, canCombatMove } from './delve';
import { actionPosition, moveRange,targetMoveRange,elevationRangeText, tacticalSight, tacticalStepCost, tacticalLeap, LEAP_FOCUS, tacticalIgnition, IGNITE_FOCUS, tacticalCooling, COOL_FOCUS, tacticalBinding, BIND_FOCUS, tacticalScreen, SCREEN_FOCUS, tacticalBreach, BREACH_FOCUS, borrowedCreature, type SightReason } from './fieldTactics';
import { tacticalCellForecast, tacticalTargetForecast, type FoeForecast } from './combatForecast';
import { glancingSight, terrainAt } from './frontierWorld';
import { TERRAIN } from './frontierContent';
import { project } from './quarter';
import type { QuarterCombatFrame } from './quarterCombat';
import type { Adventure, CombatMove } from './state';
import type { Floor } from './world';
import type { Local } from './ui';

export type TacticalOverlay='none'|'threat'|'inspect'|'leap'|'ignite'|'cool'|'bind'|'screen'|'breach'|CombatMove;
export const sightText:Record<SightReason,[string,string,string]>={
  clear:['射線内','In sight / range','しゃせんない'],
  range:['射程外','Out of range','しゃていがい'],
  straight:['直線でない','Needs a straight line','ちょくせん でない'],
  blocked:['障害物で遮断','Line blocked','しゃせん なし'],
  unavailable:['対象を選択','Select a visible foe','みえる てきを えらぶ'],
};
export const isRangeOverlay=(mode:TacticalOverlay):mode is CombatMove=>!['none','threat','inspect','leap','ignite','cool','bind','screen','breach'].includes(mode);
export function TacticalForecastControl({s,t,mode,choose,moves}:{s:Adventure;t:Local;mode:TacticalOverlay;choose:(m:TacticalOverlay)=>void;moves:CombatMove[]}){
 return <select className="sa-tactical-forecast-select" aria-label={t(['戦術情報','Tactical preview','せんじゅつ じょうほう'])}
   title={t(['範囲や足元の危険を確認','Preview range or terrain','はんいや あしもとを かくにん'])}
   data-tactical-preview-select value={mode} onChange={e=>choose(e.currentTarget.value as TacticalOverlay)}>
  <option value="none">{t(['表示なし','No overlay','ひょうじなし'])}</option>
  <option value="inspect">{t(['足元確認','Inspect steps','あしもと かくにん'])}</option>
  {s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0&&<option value="leap">{t(['跳び越え','Leap','とびこえ'])}</option>}
  {s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0&&<option value="ignite">{t(['油膜に点火','Ignite oil','あぶらに てんか'])}</option>}
  {s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0&&<option value="cool">{t(['消火・冷却','Cool hot tiles','ひを けす'])}</option>}
  {s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0&&<option value="bind">{t(['樹脂で足止め','Binding resin','じゅしで あしどめ'])}</option>}
  {s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0&&<option value="screen">{t(['蒸気の遮蔽','Steam cover','ゆげの かくれみの'])}</option>}
  {s.delve?.encounter?.tactics?.movement!==undefined&&!s.delve.surface&&borrowedCreature(s.delve.encounter)<0&&<option value="breach">{t(['石ほぐし・開削','Stonebinding breach','いしほぐし・かいさく'])}</option>}
  <option value="threat">{t(['敵の射程','Foe reach','てきの しゃてい'])}</option>
  {moves.map(move=><option key={move} value={move}>{t(COMBAT_MOVES[move].name)} · {moveRange(s,move)}</option>)}
 </select>;
}

type ForecastProps={s:Adventure;t:Local;floor:Floor;mode:TacticalOverlay;target:number;foes:FoeForecast[];inspected?:number|null;};
export function QuarterTacticalLayer({s,floor,mode,target,frame,cells,foes,inspected,busy}:ForecastProps&{frame:QuarterCombatFrame;cells:readonly number[];busy?:boolean}){
 if(mode==='none'||mode==='breach'||busy)return null;
 const from=actionPosition(s);
 const rangeMode=isRangeOverlay(mode);
 const binding=mode==='bind'&&inspected!=null?tacticalBinding(s,inspected,floor):null;
 const cooling=mode==='cool'&&inspected!=null?tacticalCooling(s,inspected,floor):null;
 const ignition=mode==='ignite'&&inspected!=null?tacticalIgnition(s,inspected,floor):null;
 const status=rangeMode?tacticalTargetForecast(s,floor,mode,target):null;
 const selected=foes.find(f=>f.index===target);
 const visible=cells.filter(cell=>glancingSight(floor,from,cell,6));
 const raised=(cell:number)=>{const p=project(cell);return {...p,y:p.y-heightAt(s.delve?.encounter,cell)*12};};
 const diamond=(cell:number)=>{const {x,y}=raised(cell);return `M${x-44} ${y}L${x} ${y-22}L${x+44} ${y}L${x} ${y+22}z`;};
 return <><svg className="sa-quarter-tactical-layer" viewBox={[frame.left,frame.top,frame.width,frame.height].join(' ')} preserveAspectRatio="none"
   aria-hidden="true" data-preview-overlay={mode}>
  {visible.map(cell=>{
    if(mode==='screen'){
      const plan=tacticalScreen(s,cell,floor),area=inspected===cell;
      if(!plan)return null;
      return <path key={cell} data-screen-preview={cell} data-screen-area={area||undefined} d={diamond(cell)}
        fill="#cbd8df" fillOpacity={area?.34:.15} stroke="#e1f4ff" strokeWidth={area?3:1.5}/>;
    }
    if(mode==='bind'){
      const plan=tacticalBinding(s,cell,floor),area=binding?.tiles.includes(cell);
      if(!plan&&!area)return null;
      return <path key={cell} data-bind-preview={cell} data-bind-area={area||undefined} d={diamond(cell)}
        fill="#c7a96b" fillOpacity={area?.34:.15} stroke="#f3dfa3" strokeWidth={area?3:1.5}/>;
    }
    if(mode==='cool'){
      const plan=tacticalCooling(s,cell,floor),area=cooling?.tiles.includes(cell);
      if(!plan&&!area)return null;
      return <path key={cell} data-cool-preview={cell} data-cool-area={area||undefined} d={diamond(cell)}
        fill="#72deff" fillOpacity={area?.34:.15} stroke="#a4f1ff" strokeWidth={area?3:1.5}/>;
    }
    if(mode==='ignite'){
      const plan=tacticalIgnition(s,cell,floor),area=ignition?.tiles.includes(cell);
      if(!plan&&!area)return null;
      return <path key={cell} data-ignite-preview={cell} data-ignite-area={area||undefined} d={diamond(cell)}
        fill={area?'#ff763d':'#ffd17c'} fillOpacity={area?.34:.15} stroke={ignition?.friendly.includes(cell)?'#ff5151':'#ffc68c'} strokeWidth={area?3:1.5}/>;
    }
    const forecast=tacticalCellForecast(s,floor,cell,foes);
    const leap=mode==='leap'&&!!tacticalLeap(s,cell,floor);
    const range=rangeMode&&cell!==from&&tacticalSight(s,mode,from,cell,floor)==='clear';
    const threat=mode!=='leap'&&!rangeMode&&forecast.threat>0;
    const picked=(mode==='inspect'||mode==='leap')&&inspected===cell;
    const stepRisk=mode!=='leap'&&forecast.step&&!forecast.linked&&(forecast.ground.damage>0||forecast.ground.fatigue);
    if(!range&&!threat&&!stepRisk&&!picked&&!leap)return null;
    const color=picked?'#f8e29b':stepRisk?'#ffac65':threat?'#f47b75':'#78dcc8';
    return <path key={cell} data-preview-cell={cell} data-preview-range={range||undefined} data-preview-leap={leap||undefined}
      data-preview-threat={threat?forecast.threat:undefined} data-preview-step-risk={stepRisk||undefined}
      d={diamond(cell)} fill={color} fillOpacity={picked?.22:threat?.16:.1} stroke={color} strokeOpacity={picked?1:.75}
      strokeWidth={picked?2.8:1.5} strokeDasharray={threat?'5 4':undefined}/>;
  })}
  </svg>
  {rangeMode&&selected&&status&&(()=>{
    const a=raised(from),p=raised(selected.cell);
    const clear=status==='clear';
    return <svg className="sa-quarter-tactical-ray" viewBox={[frame.left,frame.top,frame.width,frame.height].join(' ')} preserveAspectRatio="none" aria-hidden="true" data-preview-ray={status} data-preview-origin={from} data-preview-target={selected.cell}>
      <path d={`M${a.x} ${a.y-12}L${p.x} ${p.y-12}`} stroke={clear?'#9af6d8':'#f9a584'} strokeWidth={3}
        opacity={.82} strokeDasharray={clear?'7 4':'3 6'} fill="none"/>
      <circle cx={p.x} cy={p.y-12} r={8} fill="none" stroke={clear?'#9af6d8':'#f9a584'} strokeWidth={2}/>
    </svg>;
  })()}
 </>;
}

export function StepForecastText({s,floor,cell,foes,t}:{s:Adventure;floor:Floor;cell:number;foes:FoeForecast[];t:Local}){
 const f=tacticalCellForecast(s,floor,cell,foes);
 const ground=f.linked?t(['主人公は移動しない','Hero stays in place','しゅじんこうは うごかない']):t(f.ground.effect);
 const cost=tacticalStepCost(s,cell);
 return <>{cost!==null&&<>{t(cost===2?['慎重な離脱','Careful withdrawal','しんちょうに はなれる']:['移動力','Move cost','いどうりょく'])} {cost} · </>}{t(TERRAIN[f.terrain].name)} · {ground}{!f.linked&&f.ground.damage>0?' HP −'+f.ground.damage:''}
   {!f.linked&&f.ground.fatigue?' · '+t(['疲労 +1','Fatigue +1','ひろう +1']):''}
   {' · '+t(['回避補正','Cover','かいひ'])+' +'+f.heroCover}
   {' · '+t(['見えている敵の射程','Visible foe reach','みえる てき'])+' '+f.threat}</>;
}
export function TacticalForecastSummary({s,floor,mode,target,foes,t,inspected,onStep,onLeap,onIgnite,onCool,onBind,onScreen,onBreach,busy}:ForecastProps&{onStep:(cell:number)=>void;onLeap:(cell:number)=>void;onIgnite:(cell:number)=>void;onCool:(cell:number)=>void;onBind:(cell:number)=>void;onScreen:(cell:number)=>void;onBreach:(cell:number)=>void;busy?:boolean}){
 const d=s.delve!;
 const here=tacticalCellForecast(s,floor,d.cell,foes);
 const range=isRangeOverlay(mode);
 const status=range?tacticalTargetForecast(s,floor,mode,target):null;
 const foe=foes.find(f=>f.index===target);
 const delta=range&&foe?targetMoveRange(s,mode,target,floor)-moveRange(s,mode):0;
 const moveReady=range&&status==='clear'&&canCombatMove(s,mode,target,floor);
 const candidate=inspected!==undefined&&inspected!==null?tacticalCellForecast(s,floor,inspected,foes):null;
 return <div className="sa-tactical-forecast-summary" data-combat-forecast data-cover={here.heroCover} data-threat={here.threat} role="status">
  {mode==='breach'?(()=>{
    const plan=inspected!=null?tacticalBreach(s,inspected,floor):null;
    return plan?<><span data-breach-summary>{t(['恒久通路（敵も通行）','Permanent passage (foes too)','ずっと のこる つうろ（てきも とおれる）'])} · {t(['短縮','Shortcut','ちかみち'])} {plan.saved} · {t(['集中','Focus','しゅうちゅう'])} {BREACH_FOCUS} · {!plan.learned?t(['石ほぐし未習得','Learn Stonebinding first','いしほぐし みしゅうとく']):!plan.cooled?t(['再使用待ち','Recover Stonebinding','さいしよう まち']):!plan.ready?t(['集中不足','Not enough focus','しゅうちゅう ぶそく']):t(['主行動を消費','Ends turn','てばん おわり'])}</span><button type="button" disabled={busy||!plan.ready} data-confirm-tactical-breach={plan.cell} onClick={()=>onBreach(plan.cell)}>{t(['内壁を開削して手番終了','Breach & end turn','かべを ひらいて てばん おわり'])}</button></>:<span>{t(['隣接した開削可能な内壁を選択（石ほぐし・集中4）','Choose an adjacent breachable wall (Stonebinding, 4 focus)','となりの かべを えらぶ（いしほぐし・しゅうちゅう4）'])}</span>;
  })():mode==='screen'?(()=>{
    const plan=inspected!=null?tacticalScreen(s,inspected,floor):null;
    return plan?<><span data-screen-summary>{t(['回避補正','Cover','かいひ'])} +{plan.cover} (+2) · {t(['集中','Focus','しゅうちゅう'])} {SCREEN_FOCUS} · {t(['4時間','4h','4じかん'])} · {!plan.ready?t(['集中不足','Not enough focus','しゅうちゅう ぶそく']):plan.hero?t(['今すぐ有効','Protects now','いま まもる']):t(['移動後に有効','Cover after moving','いどうして まもる'])}</span><button type="button" disabled={busy||!plan.ready} data-confirm-tactical-screen={plan.cell} onClick={()=>onScreen(plan.cell)}>{t(['遮蔽を作り手番終了','Deploy & end turn','ゆげを だして てばん おわり'])}</button></>:<span>{t(['乾いた床を選択（集中2）','Choose dry ground (2 focus)','かわいた ゆか（しゅうちゅう2）'])}</span>;
  })():mode==='bind'?(()=>{
    const plan=inspected!=null?tacticalBinding(s,inspected,floor):null;
    return plan?<><span data-bind-summary>{t(['範囲','Area','はんい'])} {plan.tiles.length} · {t(['敵','Foes','てき'])} {plan.foes.length} · {t(['集中','Focus','しゅうちゅう'])} {BIND_FOCUS} · {!plan.ready?t(['集中不足','Not enough focus','しゅうちゅう ぶそく']):t(['4h・奇数の接近×','4h · odd approach ×','4h・きすうの せっきん×'])}{plan.blocksApproach&&plan.ready?' · '+t(['次:阻止','Next blocked','つぎ×']):''}</span><button type="button" disabled={busy||!plan.ready} data-confirm-tactical-bind={plan.cell} onClick={()=>onBind(plan.cell)}>{t(['樹脂を放ち手番終了','Bind & end turn','じゅしを まいて てばん おわり'])}</button></>:<span>{t(['乾いた床を選択（集中3）','Select dry ground (3 focus)','かわいた ゆかを えらぶ（しゅうちゅう3）'])}</span>;
  })():mode==='cool'?(()=>{
    const plan=inspected!=null?tacticalCooling(s,inspected,floor):null;
    return plan?<><span data-cool-summary>{t(['冷却範囲','Cooling area','ひを けす はんい'])} {plan.tiles.length} · {t(['味方','Allies','なかま'])} {plan.friendly.length} · {t(['集中','Focus','しゅうちゅう'])} {COOL_FOCUS}{!plan.ready?' · '+t(['集中不足','Not enough focus','しゅうちゅう ぶそく']):' · '+t(['蒸気4時間・足元ダメージなし','Safe steam for 4 hours','4じかん あんぜん'])}</span><button type="button" disabled={busy||!plan.ready} data-confirm-tactical-cool={plan.cell} onClick={()=>onCool(plan.cell)}>{t(['冷却して手番終了','Cool & end turn','ひを けして てばん おわり'])}</button></>:<span>{t(['炎・熱い床を選択（集中2）','Select fire or heat (2 focus)','ほのお・あつい ゆか（しゅうちゅう2）'])}</span>;
  })():mode==='ignite'?(()=>{
    const plan=inspected!=null?tacticalIgnition(s,inspected,floor):null;
    return plan?<><span data-ignite-summary>{t(['炎の範囲','Fire area','ほのおの はんい'])} {plan.tiles.length} · {t(['敵','Foes','てき'])} {plan.foes.length} · {t(['集中','Focus','しゅうちゅう'])} {IGNITE_FOCUS}{plan.friendly.length?' · '+t(['味方がいるため不可','Friendly tile: blocked','なかまが いる']):s.focus<IGNITE_FOCUS?' · '+t(['集中不足','Not enough focus','しゅうちゅう ぶそく']):' · '+t(['敵の手番に炎5','Fire 5 on foe turn','てきの てばんに ほのお5'])}</span><button type="button" disabled={busy||!plan.ready} data-confirm-tactical-ignite={plan.cell} onClick={()=>onIgnite(plan.cell)}>{t(['点火して手番終了','Ignite & end turn','てんかして てばん おわり'])}</button></>:<span>{t(['油膜のマスを選択（集中3）','Select an oil tile (3 focus)','あぶらの マスを えらぶ（しゅうちゅう3）'])}</span>;
  })():mode==='leap'?(()=>{
    const landing=candidate&&tacticalLeap(s,candidate.cell,floor);
    return landing?<><span>{t(['跳び越える地形','Cross over','とびこえる ちけい'])} {t(TERRAIN[terrainAt(s,landing.middle,d.floor,floor)].name)} → {t(['着地','Land','ちゃくち'])} · {t(['移動','Move','いどう'])} {landing.cost} · {t(['集中','Focus','しゅうちゅう'])} {LEAP_FOCUS} · {t(candidate.ground.effect)}{candidate.ground.damage?' HP −'+candidate.ground.damage:''}</span><button type="button" disabled={busy} data-confirm-tactical-leap={landing.cell} onClick={()=>onLeap(landing.cell)}><strong>{t(['跳ぶ','Leap here','とぶ'])}</strong><small>{t(['移動','Move','いどう'])} {landing.cost} · {t(['集中','Focus','しゅうちゅう'])} {LEAP_FOCUS}</small></button></>:<span>{t(['着地マスを選択（移動力2〜3・集中2）','Choose a landing tile (2–3 move, 2 focus)','ちゃくちマスを えらぶ（いどう2〜3・しゅうちゅう2）'])}</span>;
  })():mode==='inspect'&&candidate&&candidate.step?<><span><StepForecastText s={s} floor={floor} cell={candidate.cell} foes={foes} t={t}/></span>
   <button type="button" disabled={busy} data-confirm-tactical-step={candidate.cell} onClick={()=>onStep(candidate.cell)}>{t(['このマスへ','Move here','ここへ いどう'])}</button></>:<>
    <span>{t(['回避補正','Cover','かいひ'])} +{here.heroCover} · {t(['見える敵の射程','Visible foe reach','みえる てき'])} {here.threat}</span>
    {mode==='inspect'&&<span>{t(['移動マスを選んで確認','Tap a step to inspect','いどうマスを えらぶ'])}</span>}
    {delta!==0&&<span data-range-elevation={delta}>{t(elevationRangeText(delta))} · {t(['射程','Range','しゃてい'])} {targetMoveRange(s,mode as CombatMove,target,floor)}</span>}
    {range&&status&&<span data-sight-result={status} data-ready={moveReady}>{t(sightText[status])}{status==='clear'&&!moveReady?' · '+t(['技の条件未達','Move unavailable','わざの じょうけん みたず']):''}</span>}
    {foe&&foe.hazard>0&&<span>{t(['敵の足元ダメージ','Foe terrain damage','てきの あしもと'])} −{foe.hazard}</span>}
   </>}
 </div>;
}
