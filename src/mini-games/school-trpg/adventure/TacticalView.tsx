import {heightAt,availableFall,FALL_NAMES,type Fall} from './battleElevation';
import {FieldPad} from './FieldPad';
import {FoeIntentLine} from './FoeIntelView';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Anchor, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, LocateFixed, Activity, Sparkles, Swords, ZoomIn, ZoomOut } from 'lucide-react';
import { FOES, INTENTS, creatureArt, type Text } from './content';
import { COMBAT_MOVES, canCombatMove, damageNames, foeIntent, recordFor } from './delve';
import { allyAction, BattleCompanions, BattleEffects } from './BattleEffects';
import { battleCueDelay, type BattleCue, type BattlePoint } from './battleFeedback';
import { loadoutTechniques, techniqueFor } from './battleTechniques';
import { TERRAIN } from './frontierContent';
import {
  actionPosition,
  borrowedCreature,
  canTacticalStep,
  distanceToTarget,
  moveRange,targetMoveRange,elevationRangeText,
  partyAt,
  partyPositions,
  tacticalTarget, tacticalStepCost, TACTICAL_MOVEMENT, tacticalLeap, tacticalIgnition, tacticalCooling, tacticalBinding, tacticalScreen, tacticalBreach,
} from './fieldTactics';
import { glancingSight, terrainAt } from './frontierWorld';
import { maxHp, maxFocus, type Adventure, type CombatMove } from './state';
import { neighbor, cellPoint, townAt, type Floor } from './world';
import { project } from './quarter';
import { combatPointCell, autoCombatPositions, quarterCombatFrame, quarterPercent, type QuarterCombatFrame } from './quarterCombat';
import { surfaceFoeIndices, surfaceGround } from './outdoor';
import { QuarterBattleGround, QuarterCombatHero } from './QuarterBattleGround';
import { actorImpactRise, companionProfile, creatureProfile, QuarterCreature, QuarterCompanion } from './quarterActors';
import { formParty } from './party';
import { art, type Local, type Send } from './ui';
import { tacticalCellForecast, visibleFoeForecast, tacticalTargetForecast } from './combatForecast';
import { QuarterTacticalLayer, TacticalForecastControl, TacticalForecastSummary, sightText, type TacticalOverlay } from './QuarterTacticalForecast';
import { GuardianDangerLayer } from './GuardianTelegraph';
import { guardianSignature } from './guardianSignatures';

type Props = {
  s: Adventure;
  floor: Floor;
  target: number;
  select: (index: number) => void;
  send: Send;
  t: Local;
  modalOpen: boolean;
  busy?: boolean;
  showStats: (id: string) => void;
  cue?: BattleCue | null;
  portraitPadTarget?: HTMLDivElement | null;
};
const ATTACKS: readonly CombatMove[] = ['strike', 'spark', 'guard', 'study'];
const MOVE_LABELS: Partial<Record<CombatMove, Text>> = {
  heavy: ['崩し', 'Break', 'くずし'],
  spark: ['星灯', 'Spell', 'ほしあかり'],
  guard: ['防御', 'Guard', 'ぼうぎょ'],
  study: ['弱点', 'Study', 'じゃくてん'],
  befriend: ['勧誘', 'Recruit', 'かんゆう'],
};

const frameStyle=(frame:QuarterCombatFrame)=>({
  '--board-ratio':frame.width/frame.height,
  aspectRatio:frame.width+'/'+frame.height,
} as React.CSSProperties);
export function quarterCombatStyle(frame:QuarterCombatFrame,cell:number,actor:boolean,elevation=0) {
  const anchor=quarterPercent(frame,cell,-elevation*12);
  const width=actor?88:94;
  const height=actor?98:46;
  return {
    left:anchor.x+'%',
    top:anchor.y+'%',
    width:width*100/frame.width+'%',
    height:height*100/frame.height+'%',
    zIndex:actor?100+Math.floor(project(cell).y):10,
  };
}

function visibleCombatCells(floor:Floor,known:(cell:number)=>boolean) {
  return [...floor.open].filter(known)
    .sort((a,b)=>project(a).y-project(b).y||a-b);
}

function cueCells(cue:BattleCue|null|undefined,hero:number,foes:readonly number[],party:Record<string,number>) {
  return cue?.events.flatMap(e=>[combatPointCell(e.from,hero,foes,party),combatPointCell(e.to,hero,foes,party)])??[];
}

function useCombatCamera(base:QuarterCombatFrame,focus:number,targetCell?:number) {
  const [zoom,setZoom]=useState(0);
  const [pan,setPan]=useState({x:0,y:0});
  const [anchor,setAnchor]=useState(false);
  const [motion,setMotion]=useState(()=>{try{return localStorage.getItem('learning_rogue_frontier_battle_motion')!=='off';}catch{return true;}});
  const toggleMotion=()=>setMotion(v=>{try{localStorage.setItem('learning_rogue_frontier_battle_motion',v?'off':'on');}catch{}return !v;});
  const scale=[1,1.4,1.85][zoom];
  const width=base.width/scale,height=base.height/scale;
  const p=project(anchor?(targetCell??focus):focus);
  const clamp=(n:number,low:number,high:number)=>Math.min(high,Math.max(low,n));
  const frame=zoom?{width,height,
    left:clamp(p.x+pan.x-width/2,base.left,base.left+base.width-width),
    top:clamp(p.y-32+pan.y-height/2,base.top,base.top+base.height-height),
  }:base;
  const reset=()=>{setZoom(0);setAnchor(false);setPan({x:0,y:0});};
  const lookAt=()=>{setAnchor(true);setPan({x:0,y:0});};
  return {frame,zoom,reset,lookAt,motion,toggleMotion,
    zoomBy:(n:number)=>{setZoom(v=>Math.max(0,Math.min(2,v+n)));if(zoom+n<=0){setPan({x:0,y:0});setAnchor(false);}},
    panBy:(x:number,y:number)=>setPan(v=>({x:clamp(v.x+x,-base.width,base.width),y:clamp(v.y+y,-base.height,base.height)})),
  };
}
function CombatCameraControls({camera,t}:{camera:ReturnType<typeof useCombatCamera>;t:Local}) {
  const {zoom,reset,zoomBy,panBy}=camera;
  const pans:readonly [typeof ArrowLeft,number,number,Text][]=[
    [ArrowLeft,-96,0,['左へ','Pan left','ひだり']],
    [ArrowUp,0,-64,['上へ','Pan up','うえ']],
    [ArrowDown,0,64,['下へ','Pan down','した']],
    [ArrowRight,96,0,['右へ','Pan right','みぎ']],
  ];
  return <div className="sa-quarter-camera" role="group" aria-label={t(['戦闘カメラ','Combat camera','せんとう カメラ'])}>
    <button type="button" aria-label={t(['全景','Fit all combatants','ぜんけい'])} title={t(['全景','Fit all combatants','ぜんけい'])} onClick={reset}><LocateFixed size={16}/></button>
    <button type="button" aria-label={t(['拡大','Zoom battle in','かくだい'])} disabled={zoom===2} onClick={()=>zoomBy(1)}><ZoomIn size={16}/></button>
    <button type="button" aria-label={t(['縮小','Zoom battle out','しゅくしょう'])} disabled={!zoom} onClick={()=>zoomBy(-1)}><ZoomOut size={16}/></button>
    <button type="button" aria-pressed={camera.motion} aria-label={t(['戦闘の動き','Combat motion','せんとうの うごき'])} title={t(['戦闘の動きを切り替える','Toggle combat motion','うごき きりかえ'])} onClick={camera.toggleMotion}><Activity size={16}/></button>
    {zoom>0&&<>{pans.map(([Icon,x,y,label],i)=><button key={i} type="button" aria-label={t(label)} onClick={()=>panBy(x,y)}><Icon size={16}/></button>)}</>}
  </div>;
}
function CombatTargetStrip({s,t,target,select,canTarget}:{s:Adventure;t:Local;target:number;select:(i:number)=>void;canTarget:(i:number)=>boolean}){
 const battle=s.delve!.encounter!;
 if(battle.enemies.length<2)return null;
 return <div className="sa-quarter-target-strip" role="group" aria-label={t(['戦闘相手を選ぶ','Select battle target','せんとう あいてを えらぶ'])}>
  {battle.enemies.map((enemy,i)=>enemy.hp>0&&canTarget(i)?<button key={i} type="button" data-quarter-target={i}
   data-foe-template={enemy.template} aria-pressed={target===i}
   aria-label={t(enemy.epithets??FOES[enemy.template].name)+' '+(i+1)+' · HP '+enemy.hp+'/'+enemy.max}
   title={t(enemy.epithets??FOES[enemy.template].name)} onClick={()=>select(i)}>
    <img src={art(creatureArt(FOES[enemy.template]))} alt="" draggable={false}/>
    <span>{i+1}<progress value={enemy.hp} max={enemy.max}/></span>
   </button>:null)}
 </div>;
}
function QuarterCombatControls({camera,s,t,target,select,canTarget,extra}:{camera:ReturnType<typeof useCombatCamera>;s:Adventure;t:Local;target:number;select:(i:number)=>void;canTarget:(i:number)=>boolean;extra?:React.ReactNode}){
 return <div className="sa-quarter-control-strip">
  <CombatCameraControls camera={camera} t={t}/>
  <CombatTargetStrip s={s} t={t} target={target} select={select} canTarget={canTarget}/>
  {extra}
 </div>;
}
function pointRise(s:Adventure,point:BattlePoint){
 if(point.side==='party')return actorImpactRise(companionProfile(s,point.id));
 if(point.side==='foe'){
   const enemy=s.delve?.encounter?.enemies[point.index];
   if(enemy)return actorImpactRise(creatureProfile(creatureArt(FOES[enemy.template])));
 }
 return -34;
}
/** Show the actual redirected hit, not merely a selected escort role. */
const escortNames=(s:Adventure,t:Local,cue?:BattleCue|null)=>(cue?.events??[]).flatMap(event=>event.escort&&event.to.side==='party'&&s.friends[event.to.id]?[t(s.friends[event.to.id].resident.name)]:[]);
const escortCopy=(t:Local,names:string[])=>t(['護衛：','Escort: ','ごえい：'])+names.join('・');
function EscortCue({s,t,cue,fallback}:{s:Adventure;t:Local;cue?:BattleCue|null;fallback:string}){
  const names=escortNames(s,t,cue);
  return names.length?<small data-escort-caption>{escortCopy(t,names)}{t(['が攻撃を引き受けた。',' intercepted the attack.','が こうげきを うけた。'])}</small>:<small>{fallback}</small>;
}
export function CombatPartyStatus({s,t,cue}:{s:Adventure;t:Local;cue?:BattleCue|null}) {
  const battle=s.delve!.encounter!;
  const allies=battle.allies??formParty(s);
  const escorts=escortNames(s,t,cue);
  return <div className="sa-quarter-vitals" aria-label={t(['戦闘状況','Battle status','せんとう じょうきょう'])}>
    <span><b>{s.character.name} · HP {s.hp}/{maxHp(s)}</b><progress value={s.hp} max={maxHp(s)}/></span>
    <span><b>{t(['集中','Focus','しゅうちゅう'])} {s.focus}/{maxFocus(s)}</b><progress value={s.focus} max={maxFocus(s)}/></span>
    <span><b>{t(['仲間','Party','なかま'])} {allies.filter(a=>a.hp>0).length+1}/{allies.length+1}</b>{escorts.length?
      <small data-escort-feedback title={escortCopy(t,escorts)+t(['が攻撃を引き受けた。',' intercepted the attack.','が こうげきを うけた。'])}>{escortCopy(t,escorts)}</small>:
      <small>{t(['敵','Foes','てき'])} {battle.enemies.filter(e=>e.hp>0).length}/{battle.enemies.length}</small>}</span>
  </div>;
}
const isInCamera=(frame:QuarterCombatFrame,cell:number)=>{
  const {x,y}=project(cell);
  return x>=frame.left+10&&x<=frame.left+frame.width-10&&y>=frame.top+24&&y<=frame.top+frame.height-10;
};
const isSurface=(d:Adventure['delve'])=>Boolean(d&&'surface' in d&&d.surface===true);

export function TacticalView({
  s,
  floor,
  target,
  select,
  send,
  t,
  modalOpen,
  busy,
  cue,
  showStats,
  portraitPadTarget,
}: Props) {
  const d = s.delve!;
  const battle = d.encounter!;
  const grid = battle.tactics!;
  const [portrait,setPortrait]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(orientation: portrait)').matches);
  useEffect(()=>{
    const mq=window.matchMedia('(orientation: portrait)');
    const update=()=>setPortrait(mq.matches);
    update();mq.addEventListener('change',update);
    return()=>mq.removeEventListener('change',update);
  },[]);
  const dockPad=portrait&&!!portraitPadTarget;
  const [overlay,setOverlay]=useState<TacticalOverlay>('strike');
  const [inspected,setInspected]=useState<number|null>(null);
  const forecastFoes=visibleFoeForecast(s,floor);
  const forecastMoves=[...new Set<CombatMove>(['strike','spark','study',...loadoutTechniques(s,true)])].filter(m=>moveRange(s,m)>0);
  const mode=(overlay==='leap'||overlay==='ignite'||overlay==='cool'||overlay==='bind'||overlay==='screen'||overlay==='breach')?(grid.movement!==undefined&&borrowedCreature(battle)<0?overlay:'strike'):overlay==='none'||overlay==='inspect'||overlay==='threat'||forecastMoves.includes(overlay)?overlay:'strike';
  const seen = new Set(recordFor(s, d.floor).seen);
  const hero = d.cell;
  const from = actionPosition(s);
  const linked = borrowedCreature(battle);
  const allies = battle.allies ?? formParty(s);
  const positions = partyPositions(s, battle, floor);
  const reserve = allies.filter((member) => positions[member.id] === undefined || member.hp <= 0);
  const creatures = battle.enemies.map((enemy) => art(creatureArt(FOES[enemy.template])));
  const casualties = new Set(
    cue?.events.flatMap((event) =>
      event.hp && event.hp < 0 && event.to.side === 'foe' ? [event.to.index] : [],
    ),
  );
  const canSee = (cell: number) => glancingSight(floor, from, cell, 6);
  const actors=new Set([hero,from,...Object.values(positions),...grid.cells.filter(canSee)]);
  for(const cell of cueCells(cue,hero,grid.cells,positions)) if(canSee(cell)||seen.has(cell)) actors.add(cell);
  const groundAim=mode==='ignite'||mode==='cool'||mode==='bind'||mode==='screen'||mode==='breach';
  const separateGround=mode==='bind'||mode==='screen';
  const groundPlan=mode==='breach'?tacticalBreach:mode==='screen'?tacticalScreen:mode==='bind'?tacticalBinding:mode==='cool'?tacticalCooling:tacticalIgnition;
  const surface=isSurface(d);
  const friendly=[hero,...Object.values(positions)];
  const visibleCells=visibleCombatCells(floor,cell=>surface||seen.has(cell)||canSee(cell)||actors.has(cell)||friendly.some(a=>glancingSight(floor,a,cell,2)));
  const breaches=mode==='breach'?[0,1,2,3].map(dir=>neighbor(hero,dir)).filter(c=>tacticalBreach(s,c,floor)):[];
  const base=quarterCombatFrame([...actors,...breaches,...(groundAim?visibleCells.filter(i=>groundPlan(s,i,floor)):[]),...[0,1,2,3].map(dir=>neighbor(from,dir)).filter(i=>floor.open.has(i)),...(mode==='leap'?[0,1,2,3].map(dir=>neighbor(neighbor(from,dir),dir)).filter(i=>tacticalLeap(s,i,floor)):[])]);
  const camera=useCombatCamera(base,from,grid.cells[target]);
  const frame=camera.frame;
  const blocked=surface&&s.surfaceTrip?surfaceGround(s.surfaceTrip).blocked:undefined;
  const pointCell=(point:BattlePoint)=>combatPointCell(point,hero,grid.cells,positions);
  const height=(cell:number)=>heightAt(battle,cell);
  const falls=new Map<number,Fall>();
  for(const i of visibleCells)for(const f of availableFall(s,battle,floor,i))if(!f.land)falls.set(f.destination,f);
  const pointAnchor=(point:BattlePoint)=>quarterPercent(frame,pointCell(point),pointRise(s,point)-height(pointCell(point))*12);

  useEffect(()=>setInspected(null),[battle.turn]);
  const canStep=(dir:number)=>!groundAim&&!busy&&!modalOpen&&(mode==='leap'?!!tacticalLeap(s,neighbor(neighbor(from,dir),dir),floor):canTacticalStep(s,neighbor(from,dir),floor));
  const moveStep=(dir:number)=>{
    if(!canStep(dir))return;
    const cell=mode==='leap'?neighbor(neighbor(from,dir),dir):neighbor(from,dir);
    if(mode==='inspect'||mode==='leap')setInspected(cell);else send({type:'tactical-step',cell});
  };

  const costText=(cell:number)=>{
    const leap=mode==='leap'?tacticalLeap(s,cell,floor):null;
    if(leap)return t(['跳び越え：移動力','Leap: move points','とびこえ：いどう'])+' '+leap.cost+' · '+t(['集中2','Focus 2','しゅうちゅう2']);
    const cost=tacticalStepCost(s,cell);
    const climb=height(cell)>height(hero);
    if(cost!==null&&climb)return t(['登り：移動力','Climb: move points','のぼり：いどう'])+' '+cost;
    return cost===null?'':cost===3?t(['登り・離脱：移動力3','Climb or disengage: 3 move points','のぼる・はなれる：いどう3']):t(cost===2?['慎重な離脱：移動力2','Careful withdrawal: 2 move points','しんちょうに はなれる：いどう 2']:['移動力1','1 move point','いどう 1']);
  };
  const pad=<FieldPad t={t} tag="tactical-move" move={moveStep} can={canStep} enabled={!modalOpen&&!busy} repeat={false} tip={grid.movement!==undefined?dir=>costText(mode==='leap'?neighbor(neighbor(from,dir),dir):neighbor(from,dir)):undefined}/>;
  return (
    <section
      className="sa-panel sa-tactical"
      data-pad-docked={dockPad&&!groundAim||undefined}
      data-ground-aim={groundAim||undefined}
      aria-label={t(['戦術マップ', 'Tactical map', 'せんじゅつ マップ'])}
    >
      <div className="sa-section-row">
        <h2>
          <Swords size={18} />
          {t(['戦術戦闘', 'Tactical combat', 'せんじゅつせんとう'])}
        </h2>

        {reserve.length > 0 && (
          <BattleCompanions s={s} t={t} cue={cue} showStats={showStats} allies={reserve} />
        )}
        <b className="sa-gold">
          {t(['手番', 'Turn', 'てばん'])} {battle.turn}
        </b>
      </div>
      <QuarterCombatControls camera={camera} s={s} t={t} target={target}
        select={i=>{select(i);camera.lookAt();}} canTarget={i=>i!==linked&&canSee(grid.cells[i])}
        extra={<><TacticalForecastControl s={s} t={t} moves={forecastMoves} mode={mode} choose={m=>{setOverlay(m);setInspected(null);}}/>{grid.movement!==undefined&&linked<0&&<b className="sa-move-budget" data-move-budget={grid.movement} title={t(['主行動までに移動できる。敵の間合いを離れたり、上り坂では追加消費。攻撃・防御などで手番終了。','Move before your main action. Leaving enemy reach or climbing costs extra. Attack or guard to end your turn.','こうどうの まえに いどう。てきから はなれる、たかい ばしょへ のぼると さらに つかう。こうげき・ぼうぎょで てばん おわり。'])}> {t(['移動','Move','いどう'])} {grid.movement}/{TACTICAL_MOVEMENT}</b>}</>}/>

      {linked >= 0 && (
        <p className="sa-gold">
          {t(['影渡しで操作中', 'Steering via Shadow Steering', 'かげわたしで そうさちゅう'])} ·{' '}
          {t(battle.enemies[linked].epithets ?? FOES[battle.enemies[linked].template].name)}
        </p>
      )}
      <div className="sa-quarter-board-slot">
      <div
        className="sa-tactical-grid sa-quarter-combat"
        style={frameStyle(frame)}
        data-quarter-combat="tactical" data-surface={surface||undefined} data-zoom={camera.zoom} data-motion-enabled={camera.motion}
        role="group"
        aria-label={t(['戦闘中の位置', 'Combat positions', 'せんとうの いち'])}
      >
        {grid.elevation&&<span className="sa-elevation-legend" data-battle-elevation-legend aria-label={t(['高低差と落下危険','Elevation and fall risks','たかさと らっか'])+' · '+[...falls].map(([cell,f])=>{const q=cellPoint(cell);return (q.x+1)+','+(q.y+1)+' '+t(FALL_NAMES[f.kind])+' '+(f.fatal?'KO':'HP −'+f.damage)}).join(' / ')} title={t(['橙の縁は落下危険。KOは戦闘不能。','Orange edges mark fall danger; KO means knockout.','オレンジの ふちは らっか。KOは せんとうふのう。'])+(battle.enemies[target]?.hp>0?' · '+availableFall(s,battle,floor,grid.cells[target]).map(f=>t(FALL_NAMES[f.kind])).join(' / '):'')} style={{position:'absolute',top:2,left:4,zIndex:1200,pointerEvents:'none',fontSize:'.64rem',padding:'2px 4px',background:'#152525d9',borderRadius:4,color:'#fff3d0',whiteSpace:'nowrap'}}>{t(['▲ 高さ0–2　橙＝落下　KO','▲ Height 0–2 · fall · KO','▲ たかさ0–2　らっか・KO'])}</span>}
        <QuarterBattleGround frame={frame} cells={visibleCells} floor={floor} biome={townAt(s.location).biome}
          terrain={cell=>terrainAt(s,cell,d.floor,floor)} actors={actors} surface={surface} blocked={blocked} height={height} fall={cell=>falls.get(cell)??null}/>
        <GuardianDangerLayer s={s} floor={floor} cells={visibleCells} frame={frame} busy={busy}/>
        <QuarterTacticalLayer s={s} t={t} floor={floor} mode={mode} target={target} frame={frame} cells={visibleCells} foes={forecastFoes} inspected={inspected} busy={busy}/>
        {!busy&&breaches.map(cell=>{const p=cellPoint(cell);return <button key={cell} type="button" data-breach-target={cell} aria-label={t(['開削対象','Breachable wall','ひらける かべ'])+' '+(p.x+1)+','+(p.y+1)} aria-pressed={inspected===cell} style={{...quarterCombatStyle(frame,cell,false,height(cell)),zIndex:1250,background:inspected===cell?'#efd485aa':'#886e42bb',border:'2px dashed #ffe9af',color:'#fff7d1'}} onClick={()=>setInspected(cell)}>◆</button>})}
        {visibleCells.filter(cell=>isInCamera(frame,cell)).map(cell => {
          const open = floor.open.has(cell);
          const visible = canSee(cell);
          const unit = visible
            ? grid.cells.findIndex((value, index) => value === cell && battle.enemies[index].hp > 0)
            : -1;
          const allyId = partyAt(battle, positions, cell);
          const ally =
            allies.find((member) => member.id === allyId) ??
            (unit < 0 && cell !== hero
              ? allies.find(
                  (member) =>
                    member.hp <= 0 &&
                    positions[member.id] === cell &&
                    cue?.events.some(
                      (event) =>
                        event.to.side === 'party' &&
                        event.to.id === member.id &&
                        (event.hp ?? 0) < 0,
                    ),
                )
              : undefined);
          const down =
            visible && cell !== hero && unit < 0 && !ally
              ? grid.cells.findIndex((value, index) => value === cell && casualties.has(index))
              : -1;
          const shown = unit >= 0 ? unit : down;
          const borrowed = unit >= 0 && unit === linked;
          const leap = mode==='leap'&&!busy?tacticalLeap(s,cell,floor):null;
          const ignition=groundAim&&!busy?groundPlan(s,cell,floor):null;
          const step = !groundAim&&!busy && (mode==='leap'?!!leap:canTacticalStep(s, cell, floor));
          const terrain =
            open && (visible || seen.has(cell)) ? terrainAt(s, cell, d.floor, floor) : null;
          const forecast=step?tacticalCellForecast(s,floor,cell,forecastFoes):null;
          const danger=forecast&&!forecast.linked&&(forecast.ground.damage>0||forecast.ground.fatigue);
          const name =
            unit >= 0
              ? t(battle.enemies[unit].epithets ?? FOES[battle.enemies[unit].template].name)
              : '';
          const pinned = unit >= 0 && (battle.enemies[unit].pinnedUntil ?? 0) >= battle.turn;
          const marked = unit >= 0 && (battle.enemies[unit].markedUntil ?? 0) >= battle.turn;
          const motion =
            cue?.events.findIndex(
              ({ outcome, to }) =>
                (outcome === 'push' || outcome === 'move') &&
                to.cell === cell &&
                ((to.side === 'foe' && to.index === shown) ||
                  (to.side === 'party' && to.id === ally?.id) ||
                  (to.side === 'hero' && cell === hero)),
            ) ?? -1;
          const active = ally ? allyAction(cue, ally.id) : undefined;
          const hurt =
            cue?.events.findIndex(
              (event) =>
                event.to.cell === cell && (event.outcome === 'hit' || event.outcome === 'block'),
            ) ?? -1;
          const mark =
            cell === hero ? (
              <QuarterCombatHero portrait={s.character.portrait} direction={d.direction} cue={cue} point={p=>project(pointCell(p))} hp={s.hp} motion={camera.motion} />
            ) : ally ? (
              <span
                className="sa-tactical-unit sa-tactical-ally"
                data-down={ally.hp <= 0 || undefined}
              >
                <QuarterCompanion s={s} id={ally.id} />
                <progress max={ally.max} value={ally.hp} aria-hidden="true" />
              </span>
            ) : shown >= 0 ? (
              <span className="sa-tactical-unit" data-down={down >= 0 || undefined}>
                <QuarterCreature template={FOES[battle.enemies[shown].template]}/>
                {unit >= 0 && (
                  <progress
                    max={battle.enemies[unit].max}
                    value={battle.enemies[unit].hp}
                    aria-hidden="true"
                  />
                )}
                {(pinned || marked) && (
                  <span className="sa-unit-status" aria-hidden="true">
                    {pinned && <Anchor size={11} />}
                    {marked && <Crosshair size={11} />}
                  </span>
                )}
              </span>
            ) : terrain ? (
              step ? <span className="sa-quarter-step-mark" aria-hidden="true">{danger?(forecast!.ground.damage>0?'−'+forecast!.ground.damage:'!')+((tacticalStepCost(s,cell)??1)>1?' · '+tacticalStepCost(s,cell):''):(leap?'↗ '+leap.cost:tacticalStepCost(s,cell)??'◆')}{mode==='threat'&&forecast?.threat?' · '+forecast.threat: ''}</span> : null
            ) : (
              ' '
            );
          const point=cellPoint(cell),coords=(point.x+1)+','+(point.y+1);
          const label =
            cell === hero
              ? t(['主人公', 'Hero', 'しゅじんこう'])
              : ally
                ? t(s.friends[ally.id].resident.name) + ' · HP ' + ally.hp + '/' + ally.max
                : unit >= 0
                  ? name
                  : step
                    ? t(['移動先', 'Step to', 'いどうさき'])
                    : terrain
                      ? t(['通路', 'Passage', 'つうろ'])
                      : t(['未確認', 'Unseen', 'みかくにん']);
          // A newly defeated actor can still animate even though its floor is
          // already walkable. Keep the visual and the diamond hit target separate.
          const corpseStep=step&&down>=0;
          const selectStep=()=>{if(mode==='inspect'||mode==='leap')setInspected(cell);else send({ type: 'tactical-step', cell });};
          return (
            <React.Fragment key={cell}>
            <button
              type="button"
              tabIndex={!separateGround&&!corpseStep&&(ignition||step || ally || (unit >= 0 && !borrowed)) ? 0 : -1}
              disabled={separateGround||corpseStep||(groundAim?!ignition:(!step && !ally && (unit < 0 || borrowed)))}
              data-ignite-target={ignition&&mode==='ignite'?cell:undefined}
              data-cool-target={ignition&&mode==='cool'?cell:undefined}
              aria-hidden={corpseStep||undefined}
              data-tile={corpseStep?undefined:cell}
              data-quarter-actor={cell===hero||shown>=0||!!ally||undefined}
              data-hero={cell === hero || undefined}
              data-foe={unit >= 0 || undefined}
              data-battle-foe={shown>=0?shown:undefined}
              data-foe-template={shown>=0?battle.enemies[shown].template:undefined}
              data-guardian-signature={unit>=0&&!battle.enemies[unit].stagger&&!!guardianSignature(battle,battle.enemies[unit],foeIntent(battle,battle.enemies[unit]))||undefined}
              data-tactical-ally={ally?.id}
              data-acting={active !== undefined ? cue?.revision : undefined}
              data-motion={motion >= 0 ? cue?.revision : undefined}
              data-borrowed={borrowed || undefined}
              data-fog={!terrain || undefined}
              data-step={step&&!corpseStep || undefined}
              data-tactical-leap={leap?.cell}
              data-step-cost={step&&!corpseStep?(leap?.cost??tacticalStepCost(s,cell)??undefined):undefined}
              title={step&&!corpseStep?costText(cell)||undefined:undefined}
              data-step-risk={!corpseStep&&danger||undefined}
              data-step-preview={!corpseStep&&inspected===cell||undefined}
              data-hurt={
                hurt >= 0 && (cell === hero || shown >= 0 || ally) ? cue?.revision : undefined
              }
              aria-pressed={unit >= 0 ? unit === target : undefined}
              data-battle-height={grid.elevation?height(cell):undefined}
              aria-label={label + ' ' + coords+(grid.elevation?' · '+t(['高さ','Elevation','たかさ'])+' '+height(cell):'') + (terrain ? ' · ' + t(TERRAIN[terrain].name) : '')+(forecast&&!forecast.linked?' · '+t(forecast.ground.effect)+(forecast.ground.damage?' HP −'+forecast.ground.damage:''):'')+(step&&costText(cell)?' · '+costText(cell):'')}
              style={
                {
                  ...quarterCombatStyle(frame,cell,cell===hero||shown>=0||!!ally,height(cell)),
                  // The reduced-height diamond hit region reserves each reachable tile center
                  // without overlapping the center of an adjacent actor portrait.
                  ...((step&&!corpseStep||ignition&&!separateGround)?{zIndex:1100}:{}),
                  '--terrain': terrain ? TERRAIN[terrain].color : undefined,
                  '--hit-delay': battleCueDelay(cue, hurt) + 110 + 'ms',
                  '--movement-delay': battleCueDelay(cue, motion) + 'ms',
                  '--ally-delay': (active ?? 0) + 'ms',
                } as React.CSSProperties
              }
              onClick={() => {
                if(groundAim){if(ignition)setInspected(cell);return;}
                if (unit >= 0) {select(unit);camera.lookAt();}
                else if (step) selectStep();
                else if (ally) showStats(ally.id);
              }}
            >
              {mark}
              {ignition&&!separateGround&&<span className="sa-quarter-step-mark" aria-hidden="true">{mode==='cool'?'💧':'🔥'}</span>}
              {unit>=0&&battle.enemies.length>1&&<span className="sa-quarter-foe-badge" aria-hidden="true">{unit+1}</span>}
            </button>
            {separateGround&&ignition&&<button type="button" data-bind-target={mode==='bind'?cell:undefined} data-screen-target={mode==='screen'?cell:undefined} tabIndex={0}
              aria-label={t(mode==='screen'?['蒸気の対象','Steam target','ゆげの たいしょう']:['樹脂の対象','Binding target','じゅしの たいしょう'])+' '+coords}
              style={{...quarterCombatStyle(frame,cell,false,height(cell)),zIndex:1200}}
              onClick={()=>setInspected(cell)}><span className="sa-quarter-step-mark" aria-hidden="true">◆</span></button>}
            {corpseStep&&<button type="button" tabIndex={0} data-tile={cell} data-step data-corpse-step data-step-cost={leap?.cost??tacticalStepCost(s,cell)??undefined} data-tactical-leap={leap?.cell} title={costText(cell)||undefined}
              data-step-risk={danger||undefined} data-step-preview={inspected===cell||undefined}
              aria-label={label+' '+coords+(terrain?' · '+t(TERRAIN[terrain].name):'')+(forecast&&!forecast.linked?' · '+t(forecast.ground.effect)+(forecast.ground.damage?' HP −'+forecast.ground.damage:''):'')+(step&&costText(cell)?' · '+costText(cell):'')}
              style={{...quarterCombatStyle(frame,cell,false,height(cell)),zIndex:1100}}
              onClick={selectStep}>
              <span className="sa-quarter-step-mark" aria-hidden="true">{danger?(forecast!.ground.damage>0?'−'+forecast!.ground.damage:'!')+((tacticalStepCost(s,cell)??1)>1?' · '+tacticalStepCost(s,cell):''):(leap?'↗ '+leap.cost:tacticalStepCost(s,cell)??'◆')}{mode==='threat'&&forecast?.threat?' · '+forecast.threat:''}</span>
            </button>}
            </React.Fragment>
          );
        })}
        {cue && <BattleEffects key={cue.revision} s={s} cue={cue} creatures={creatures} grid pointAnchor={pointAnchor} pointCell={pointCell} aspect={frame.width/frame.height} motion={camera.motion} />}
      </div>
      </div>
      <div className="sa-quarter-combat-caption">{!groundAim&&(dockPad?createPortal(pad,portraitPadTarget!):pad)}<div className="sa-quarter-tactical-info"><TacticalForecastSummary s={s} t={t} floor={floor} mode={mode} target={target} foes={forecastFoes} inspected={inspected} onStep={cell=>send({type:'tactical-step',cell})} onLeap={cell=>{if(send({type:'tactical-leap',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} onIgnite={cell=>{if(send({type:'tactical-ignite',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} onBreach={cell=>{if(send({type:'tactical-breach',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} onScreen={cell=>{if(send({type:'tactical-screen',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} onBind={cell=>{if(send({type:'tactical-bind',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} onCool={cell=>{if(send({type:'tactical-cool',cell,revision:s.revision})){setInspected(null);setOverlay('strike');}}} busy={busy}/><CombatPartyStatus s={s} t={t} cue={cue}/><EscortCue s={s} t={t} cue={cue} fallback={t(s.journal[0]?.text??['敵と向き合った。','Face the foe.','てきと むきあった。'])}/></div></div>
    </section>
  );
}

// Auto-mode combats still use their original turn/HP/range rules; visual
// positions are a projection-only presentation of the encounter.
export function AutomaticQuarterBattle({s,floor,target,select,t,cue,showStats}:Pick<Props,'s'|'floor'|'target'|'select'|'t'|'cue'|'showStats'>){
  const d=s.delve!,battle=d.encounter!;
  const allies=battle.allies??formParty(s);
  const surface=isSurface(d);
  const fixed=surface&&s.surfaceTrip?surfaceFoeIndices(s.surfaceTrip):[];
  const {foe,party}=autoCombatPositions(floor,d.cell,battle.enemies.length,allies.map(a=>a.id),fixed);
  const actors=new Set([d.cell,...foe,...Object.values(party)]);
  const cells=visibleCombatCells(floor,cell=>surface||actors.has(cell)||glancingSight(floor,d.cell,cell,6));
  const camera=useCombatCamera(quarterCombatFrame([...actors]),d.cell,foe[target]);
  const frame=camera.frame;
  const blocked=surface&&s.surfaceTrip?surfaceGround(s.surfaceTrip).blocked:undefined;
  const creatures=battle.enemies.map(enemy=>art(creatureArt(FOES[enemy.template])));
  const pointCell=(point:BattlePoint)=>combatPointCell(point,d.cell,foe,party);
  const anchor=(point:BattlePoint)=>quarterPercent(frame,pointCell(point),pointRise(s,point));
  const reserve=allies.filter(a=>party[a.id]===undefined);
  return <section className="sa-dungeon-scene sa-auto-quarter" data-combat="true" data-dark={d.light<=0||undefined}>
    <div className="sa-scene-line">
      <span><Swords size={16}/>{t(['ターン','Turn','ターン'])} {battle.turn} · {t(['連携','Combo','れんけい'])} {battle.combo}</span>
      {reserve.length>0&&<BattleCompanions s={s} cue={cue} t={t} showStats={showStats} allies={reserve}/>}
    </div>
    <QuarterCombatControls camera={camera} s={s} t={t} target={target}
      select={i=>{select(i);camera.lookAt();}} canTarget={()=>true}/>
    <div className="sa-quarter-board-slot">
    <div className="sa-quarter-combat sa-auto-combat-grid" role="group" aria-label={t(['攻撃対象','Combat targets','こうげき たいしょう'])} style={frameStyle(frame)} data-quarter-combat="automatic" data-preview-overlay="automatic" data-surface={surface||undefined} data-zoom={camera.zoom} data-motion-enabled={camera.motion}>
      <QuarterBattleGround frame={frame} cells={cells} floor={floor} biome={townAt(s.location).biome}
        terrain={cell=>terrainAt(s,cell,d.floor,floor)} actors={actors} surface={surface} blocked={blocked}/>
      {isInCamera(frame,d.cell)&&<button className="sa-quarter-auto-unit" type="button" disabled data-hero data-quarter-actor data-tile={d.cell}
        aria-label={t(['主人公','Hero','しゅじんこう'])} style={quarterCombatStyle(frame,d.cell,true)}>
        <QuarterCombatHero portrait={s.character.portrait} direction={d.direction} cue={cue} point={p=>project(pointCell(p))} hp={s.hp} motion={camera.motion}/>
      </button>}
      {allies.filter(a=>party[a.id]!==undefined&&isInCamera(frame,party[a.id])).map(ally=><button key={ally.id} type="button"
        className="sa-quarter-auto-unit" data-quarter-actor data-tactical-ally={ally.id}
        aria-label={t(s.friends[ally.id].resident.name)+' · HP '+ally.hp+'/'+ally.max}
        onClick={()=>showStats(ally.id)} data-down={ally.hp<=0||undefined}
        data-acting={allyAction(cue,ally.id)!==undefined?cue?.revision:undefined}
        style={{...quarterCombatStyle(frame,party[ally.id],true),'--ally-delay':(allyAction(cue,ally.id)??0)+'ms'} as React.CSSProperties}>
        <span className="sa-tactical-unit sa-tactical-ally" data-down={ally.hp<=0||undefined}><QuarterCompanion s={s} id={ally.id}/><progress max={ally.max} value={ally.hp}/></span>
      </button>)}
      {battle.enemies.map((enemy,index)=>{
        const down=enemy.hp<=0;
        if(!isInCamera(frame,foe[index]))return null;
        if(down&&!cue?.events.some(e=>e.to.side==='foe'&&e.to.index===index&&(e.hp??0)<0))return null;
        const template=FOES[enemy.template],name=t(enemy.epithets??template.name);
        const hurt=cue?.events.findIndex(e=>e.to.side==='foe'&&e.to.index===index&&e.outcome==='hit')??-1;
        return <button className="sa-foe sa-quarter-auto-unit" key={index} type="button" disabled={down}
          data-quarter-actor data-foe data-battle-foe={index} data-foe-template={enemy.template} data-guardian-signature={!enemy.stagger&&!!guardianSignature(battle,enemy,foeIntent(battle,enemy))||undefined} data-tile={foe[index]} data-down={down||undefined} data-hurt={hurt>=0?cue?.revision:undefined}
          aria-label={name+' · HP '+enemy.hp+'/'+enemy.max} title={name+' · '+t(enemy.stagger?['ひるみ','Staggered','ひるみ']:INTENTS[foeIntent(battle,enemy)])}
          aria-pressed={index===target} onClick={()=>{select(index);camera.lookAt();}}
          style={{...quarterCombatStyle(frame,foe[index],true),'--hit-delay':battleCueDelay(cue,hurt)+110+'ms'} as React.CSSProperties}>
          <QuarterCreature template={template}/>
          {battle.enemies.length>1&&<span className="sa-quarter-foe-badge" aria-hidden="true">{index+1}</span>}
          <span className="sa-foe-name"><strong>{name}</strong><span>{enemy.hp}/{enemy.max}</span></span>
          <progress max={enemy.max} value={enemy.hp} aria-hidden="true"/>
        </button>;
      })}
      {cue&&<BattleEffects key={cue.revision} s={s} cue={cue} creatures={creatures} grid pointAnchor={anchor} pointCell={pointCell} aspect={frame.width/frame.height} motion={camera.motion}/>}
    </div>
    </div>
    <div className="sa-quarter-combat-caption"><CombatPartyStatus s={s} t={t} cue={cue}/><EscortCue s={s} t={t} cue={cue} fallback={t(['自動戦闘：位置・射程・地形の判定なし','Auto combat: positions, range and terrain are visual only','じどうせんとう：いち・しゃてい・ちけいは えんしゅつ'])}/></div>
  </section>;
}

type ActionProps = Omit<Props, 'select' | 'modalOpen' | 'cue' | 'showStats'>;

export function TacticalTarget({ s, send, t, target, floor, busy }: ActionProps) {
  const battle = s.delve!.encounter!;
  const grid = battle.tactics;
  const enemy = battle.enemies[target];
  const targetCell = grid?.cells[target];
  const template = enemy && enemy.hp > 0 && FOES[enemy.template];
  return template && enemy && (!grid || (targetCell!==undefined && glancingSight(floor, actionPosition(s), targetCell, 6))) ? (
    <div className="sa-tactical-target" data-command-target={target} data-auto-target={!grid||undefined}>
      <img src={art(creatureArt(template))} alt="" />
      <span>
        <span className="sa-tactical-vitals">
          <strong title={t(enemy.epithets ?? template.name)}>
            {t(enemy.epithets ?? template.name)}
          </strong>
          <b aria-label={'HP ' + enemy.hp + '/' + enemy.max}>
            {enemy.hp}/{enemy.max}
          </b>
        </span>
        <FoeIntentLine s={s} index={target} t={t} floor={grid?floor:undefined} distance={grid?distanceToTarget(s,target):undefined}/>
        {enemy.known && (
          <small>
            {t(['弱点', 'Weakness'])} · {t(damageNames[template.weak])} · {t(['耐性','Resist','たいせい'])} {t(damageNames[template.resist])}
          </small>
        )}
      </span>
      {grid&&<button
        type="button"
        aria-label={t(['狙いを定める', 'Aim', 'ねらいを さだめる'])}
        title={t(['狙いを定める', 'Aim', 'ねらいを さだめる'])}
        disabled={busy || grid.aim === target || !tacticalTarget(s, 'spark', target, floor)}
        onClick={() => send({ type: 'tactical-aim', target })}
      >
        <Crosshair size={16} />
        <span>{t(['狙いを定める', 'Aim', 'ねらいを さだめる'])}</span>
      </button>}
    </div>
  ) : (
    <p className="sa-hint">
      {t(!grid?['攻撃対象がいません。','No target remains.','こうげき たいしょうが いません。']:[
        '射線に入ると相手を選べます。',
        'Move into sight to select a foe.',
        'みえる ばしょに いどうしよう。',
      ])}
    </p>
  );
}

export function TacticalMoves({ s, send, t, target, floor, busy }: ActionProps) {
  const invite=!s.delve?.encounter?.guardian && (s.frontier.skills.diplomacy || s.delve?.encounter?.enemies.some(foe=>foe.hp>0&&foe.epithets));
  const moves: CombatMove[] = [...ATTACKS, ...(invite?['befriend' as const]:[]), ...loadoutTechniques(s, true)];
  const manual=!!s.delve?.encounter?.tactics;
  return (
    <div className="sa-tactical-moves">
      {moves.map((move) => {
        const technique = COMBAT_MOVES[move];
        const special = techniqueFor(move);
        const range = manual&&(special || move === 'strike' || move === 'spark') ? targetMoveRange(s, move,target,floor) : 0;
        const delta=range?range-moveRange(s,move):0;
        const availability=!busy&&canCombatMove(s,move,target,floor);
        const reason=range>0&&!availability?tacticalTargetForecast(s,floor,move,target):null;
        const rangeLabel = t(['射程', 'Range', 'しゃてい']);
        const focusLabel = t(['集中', 'Focus', 'しゅうちゅう']);
        return (
          <button
            key={move}
            type="button"
            aria-label={t(technique.name)}
            title={t(technique.hint)+(reason&&reason!=='clear'?' · '+t(sightText[reason]):'')}
            data-unavailable-reason={reason??undefined}
            data-technique={special ? move : undefined}
            disabled={!availability}
            onClick={() => send({ type: 'combat', move, target })}
          >
            <span>
              {t(special?.short ?? MOVE_LABELS[move] ?? technique.name)}
              {move==='befriend'&&<small>{t(['水','Water','みず'])} ×2</small>}
              {(range > 0 || technique.cost > 0) && (
                <small
                  className="sa-tactical-range"
                  aria-label={rangeLabel + ' ' + range + ' · ' + focusLabel + ' ' + technique.cost}
                >
                  {range > 0 && (
                    <span title={rangeLabel+(delta?' · '+t(elevationRangeText(delta)):'')} data-range-elevation={delta||undefined}>
                      <Crosshair size={11} aria-hidden="true" />
                      {range}{delta>0?'↑':delta<0?'↓':''}
                    </span>
                  )}
                  {technique.cost > 0 && (
                    <span title={focusLabel}>
                      <Sparkles size={11} aria-hidden="true" />
                      {technique.cost}
                    </span>
                  )}
                </small>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
