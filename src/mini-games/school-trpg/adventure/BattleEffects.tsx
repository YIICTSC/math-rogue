import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { audioService } from '../../../services/audioService';
import {
  battleCueDelay,
  type BattleArt,
  type BattleCue,
  type BattleEvent,
  type BattlePoint,
} from './battleFeedback';
import type { Adventure, Ally } from './state';
import { art, CompanionPortrait, Portrait, type Local } from './ui';
import { SIDE, cellPoint, floorBounds } from './world';
import { fieldFloor } from './frontierWorld';
import { QuarterCombatHero } from './QuarterBattleGround';
import { FOES } from './content';
import { QuarterCompanion, QuarterCreature } from './quarterActors';
import { quarterHitDelay, quarterMotionPlan, quarterMotionSamples, quarterPopupSlot } from './quarterMotion';

const ATTACK_SOUNDS = {
  slash: 'slash',
  thrust: 'projectile',
  crush: 'impact',
  arrow: 'projectile',
  arcane: 'flash',
  wind: 'wind',
  collision: 'shockwave',
  shock: 'lightning',
  fire: 'fire',
  snare: 'plant',
  riposte: 'finisher',
  command: 'soundwave',
  breach: 'impact',
  secondWind: 'wind',
  frostLattice: 'flash',
  cometfall: 'explosion',
  whirlwind: 'wind',
  shadowStrike: 'slash',
  prismBolt: 'flash',
  faultLine: 'shockwave',
  galePike: 'wind',
  splitArrow: 'projectile',
  stormCircle: 'lightning',
  kilnBurst: 'fire',
  archiveRay: 'laser',
  tideWard: 'wind',
} satisfies Record<
  Exclude<BattleArt, 'guard' | 'heal'>,
  Parameters<typeof audioService.playAttackEffectSound>[0]
>;

const incomingDamage = (event: BattleEvent) => event.to.side !== 'foe' && (event.hp ?? 0) < 0;

type SoundAction =
  | { index:number; delay:number; kind:'status'; sound:'block'|'heal' }
  | { index:number; delay:number; kind:'attack'; sound:Parameters<typeof audioService.playAttackEffectSound>[0] };

// A sweep/AOE can report several hits for one actor/art; play its sound once.
// Separate foes and allies are separate actions even when using the same art.
// Keep the existing incoming impact and status-sound routing.
export function battleSoundPlan(cue:BattleCue):SoundAction[] {
  const chosen=new Set<string>();
  const plan:SoundAction[]=[];
  cue.events.forEach((event,index)=>{
    if(event.outcome==='push'||event.outcome==='move')return;
    const key=event.outcome==='block'||event.art==='guard'?'block':event.art;
    const actor=event.from.side==='party'?'party/'+event.from.id:event.from.side==='foe'?'foe/'+event.from.index:'hero';
    const group=actor+'/'+key;
    if(chosen.has(group))return;
    chosen.add(group);
    const incoming=incomingDamage(event);
    const delay=battleCueDelay(cue,index)+(incoming?110:5);
    if(key==='block'||key==='heal')plan.push({index,delay,kind:'status',sound:key});
    else plan.push({index,delay,kind:'attack',sound:incoming?'impact':ATTACK_SOUNDS[key]});
  });
  return plan;
}

export function useBattleSound(cue: BattleCue | null) {
  // A camera pan or a React render with the same revision is not a new action.
  const revision=cue?.revision;
  useEffect(()=>{
    if(!cue)return;
    const timers=battleSoundPlan(cue).map(({kind,sound,delay})=>window.setTimeout(()=>{
      if(kind==='status')audioService.playStatusEffectSound(sound);
      else audioService.playAttackEffectSound(sound);
    },delay));
    return ()=>timers.forEach(timer=>window.clearTimeout(timer));
  },[revision]);
}

type Point = { x: number; y: number };
const gridAnchor = (cell:number,width=SIDE,height=SIDE):Point=>{const {x,y}=cellPoint(cell);return {x:(x+.5)*100/width,y:(y+.5)*100/height};};
const HERO_ANCHOR = { x: 50, y: 94 };

// Wet Pixels 0.3.0 procedural strips, sampled to eight 128px cels.
// Keep the original landing artwork under the accent, including on load
// failure and when the player disables motion. No new combat or audio events.
export const WET_PIXELS_ART = ['guard', 'heal', 'collision'] as const;
type WetPixelsArt = typeof WET_PIXELS_ART[number];
export const wetPixelsArt = (effect: WetPixelsArt) => art('combat/wet-pixels/' + effect + '-strip');

export function wetPixelsLanding(event: BattleEvent): WetPixelsArt | undefined {
  if (event.outcome === 'miss' || event.outcome === 'move' || event.outcome === 'push') return;
  if (event.outcome === 'block' || event.art === 'guard') return 'guard';
  if (event.art === 'heal' || event.art === 'collision') return event.art;
}

function WetPixelsAccent({effect}: {effect: WetPixelsArt}) {
  const [ready, setReady] = useState(false);
  return <span className="sa-wet-pixels-accent" data-wet-pixels-effect={effect} data-ready={ready} aria-hidden="true">
    <img src={wetPixelsArt(effect)} alt="" draggable={false}
      onLoad={e=>setReady(e.currentTarget.naturalWidth===1024&&e.currentTarget.naturalHeight===128)}
      onError={()=>setReady(false)}/>
  </span>;
}

function Impact({
  event,
  delay,
  from,
  to,
  sprite,
  aspect = 1,
  hitCell,
  quarter=false,
  motion=true,
  popup={x:0,y:0},
}: {
  event: BattleEvent;
  delay: number;
  from: Point;
  to: Point;
  sprite?: React.ReactNode;
  aspect?: number;
  hitCell?:number;
  quarter?:boolean;
  motion?:boolean;
  popup?:Point;
}) {
  const { art: effect, outcome, hp } = event;
  const flies = from.x !== to.x || from.y !== to.y;
  const angle = flies ? (Math.atan2(to.y - from.y, (to.x - from.x)*aspect) * 180) / Math.PI : 0;
  const movement = outcome === 'push' || outcome === 'move';
  const animated = quarter && motion ? wetPixelsLanding(event) : undefined;
  const landDelay = quarter?quarterHitDelay(effect,from,to):flies?110:0;
  const style = {
    '--from-x': from.x + '%',
    '--from-y': from.y + '%',
    '--to-x': to.x + '%',
    '--to-y': to.y + '%',
    '--angle': angle + 'deg',
    '--delay': delay + 'ms',
    '--quarter-land-delay': (delay+landDelay)+'ms',
    '--quarter-popup-x': popup.x+'%',
    '--quarter-popup-y': popup.y+'%',
  } as React.CSSProperties;
  return (
    <div
      className="sa-strike"
      style={style}
      data-battle-art={effect}
      data-quarter-impact={quarter||undefined}
      data-outcome={outcome}
      data-hit-cell={hitCell??event.to.cell}
      data-hit-foe={event.to.side==='foe'?event.to.index:undefined}
      data-actor-foe={event.from.side==='foe'?event.from.index:undefined}
      data-hit-side={event.to.side}
      data-acting-ally={event.from.side === 'party' ? event.from.id : undefined}
      data-hit-ally={event.to.side === 'party' ? event.to.id : undefined}
    >
      {flies && (!quarter||!movement) &&
        (movement ? (
          <span className="sa-strike-travel sa-strike-shoved">{sprite}</span>
        ) : (
          <img className="sa-strike-travel" src={art('combat/' + effect)} alt="" />
        ))}
      {!movement && (
        <div className="sa-strike-landing" data-travel={flies || undefined}>
          {outcome !== 'miss' && (
            <img src={art('combat/' + (outcome === 'block' ? 'guard' : effect))} alt="" />
          )}
          {animated && <WetPixelsAccent effect={animated}/>}
          {hp !== undefined && hp !== 0 && (
            <strong data-heal={hp > 0 || undefined}>{hp > 0 ? '+' + hp : '−' + -hp}</strong>
          )}
          {quarter&&outcome==='miss'&&<span className="sa-quarter-miss" aria-label="miss">×</span>}
        </div>
      )}
    </div>
  );
}

export function allyAction(cue: BattleCue | null | undefined, id: string) {
  const index =
    cue?.events.findIndex(
      (event) => !event.sharedStep && event.from.side === 'party' && event.from.id === id,
    ) ?? -1;
  return index < 0 ? undefined : battleCueDelay(cue, index);
}

export function BattleEffects({
  s,
  cue,
  grid,
  creatures,
  pointAnchor,
  pointCell,
  aspect = 1,
  motion=true,
}: {
  s: Adventure;
  cue: BattleCue;
  grid?: boolean;
  creatures: string[];
  pointAnchor?: (point: BattlePoint) => Point;
  pointCell?: (point:BattlePoint)=>number;
  aspect?: number;
  motion?:boolean;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const [anchors, setAnchors] = useState<Record<string, Point>>({});
  const cueStarted=useRef(performance.now());
  // Read original actor image nodes directly. The registered foot position
  // remains fixed; only the artwork moves, then settles at its real tile.
  useLayoutEffect(()=>{
    const stage=overlay.current?.parentElement;
    if(!stage||!pointAnchor)return;
    const marker=stage.getBoundingClientRect();
    if(!marker.width||!marker.height)return;
    const reduced=!motion||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const position=(p:BattlePoint)=>{const q=pointAnchor(p);return {x:q.x*marker.width/100,y:q.y*marker.height/100};};
    const plan=quarterMotionPlan(cue,position);
    const anims:{animation:Animation;image:HTMLElement}[]=[];
    const elapsed=performance.now()-cueStarted.current;
    for(const unit of stage.querySelectorAll<HTMLElement>('button[data-quarter-actor]')){
      const key=unit.dataset.hero!==undefined?'hero':unit.dataset.battleFoe!==undefined?'foe/'+unit.dataset.battleFoe:'party/'+unit.dataset.tacticalAlly;
      const clips=plan.get(key);
      const image=unit.querySelector<HTMLElement>('.sa-quarter-actor-image,.sa-quarter-hero');
      if(!clips?.length||!image?.animate)continue;
      const down=unit.dataset.down!==undefined||!!unit.querySelector('[data-down]');
      const frames=quarterMotionSamples(clips,cue.duration,down,reduced).map(v=>({
        offset:v.time/cue.duration,transform:'translate('+v.x+'px,'+v.y+'px)',filter:'brightness('+(1+v.flash*(reduced?.12:.52))+')',opacity:v.opacity,
      }));
      const animation=image.animate(frames,{duration:cue.duration,fill:'both'});
      animation.currentTime=Math.min(cue.duration,elapsed);
      image.dataset.quarterAnimated=String(cue.revision);
      anims.push({animation,image});
    }
    return ()=>anims.forEach(({animation,image})=>{animation.cancel();delete image.dataset.quarterAnimated;});
  },[cue,pointAnchor,motion]);

  useLayoutEffect(() => {
    const stage = overlay.current?.parentElement;
    if (!stage || grid) return;
    const measure = () => {
      const area = stage.getBoundingClientRect();
      if (!area.width || !area.height) return;
      const next: Record<string, Point> = {};
      for (const member of stage.querySelectorAll<HTMLElement>(
        '[data-battle-foe], [data-battle-ally]',
      )) {
        const bounds = (
          member.querySelector('.sa-portrait, img') ?? member
        ).getBoundingClientRect();
        const id = member.dataset.battleFoe ?? member.dataset.battleAlly;
        if (id === undefined) continue;
        next[id] = {
          x: ((bounds.left - area.left + bounds.width / 2) / area.width) * 100,
          y: ((bounds.top - area.top + bounds.height / 2) / area.height) * 100,
        };
      }
      setAnchors(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [grid, creatures]);
  const anchor = (point: BattlePoint): Point => {
    if (pointAnchor) return pointAnchor(point);
    if (grid && point.cell !== undefined) {const bounds=s.delve?floorBounds(fieldFloor(s)):undefined;return gridAnchor(point.cell,bounds?.width,bounds?.height);}
    if (point.side === 'foe') return anchors[point.index] ?? { x: 50, y: 48 };
    if (point.side === 'party') return anchors[point.id] ?? { x: 33, y: 93 };
    return HERO_ANCHOR;
  };
  return (
    <div className="sa-battle-effects" aria-hidden="true" ref={overlay}>
      {cue.events.map((event, index) => {
        const user = event.from;
        const sprite =
          event.outcome === 'move' || event.outcome === 'push' ? (
            user.side === 'foe' ? (
              pointAnchor&&s.delve?.encounter?.enemies[user.index] ? <QuarterCreature template={FOES[s.delve.encounter.enemies[user.index].template]}/> : <img src={creatures[user.index]} alt="" />
            ) : user.side === 'party' ? (
              pointAnchor ? <QuarterCompanion s={s} id={user.id}/> : <CompanionPortrait s={s} id={user.id} />
            ) : (
              pointAnchor ? <QuarterCombatHero portrait={s.character.portrait} direction={s.delve?.direction??1}/> : <Portrait id={s.character.portrait} />
            )
          ) : undefined;
        return (
          <Impact
            key={index}
            event={event}
            delay={battleCueDelay(cue, index)}
            from={anchor(user)}
            to={anchor(event.to)}
            sprite={sprite}
            aspect={aspect}
            hitCell={pointCell?.(event.to)}
            quarter={!!pointAnchor}
            motion={motion}
            popup={pointAnchor?quarterPopupSlot(cue,index):undefined}
          />
        );
      })}
    </div>
  );
}

export function BattleCompanions({
  s,
  t,
  cue,
  showStats,
  allies,
}: {
  s: Adventure;
  t: Local;
  cue?: BattleCue | null;
  showStats: (id: string) => void;
  allies: Ally[];
}) {
  if (!allies.length) return null;
  return (
    <div
      className="sa-battle-allies"
      role="group"
      aria-label={t(['戦闘中の仲間', 'Companions in battle', 'せんとうちゅうの なかま'])}
    >
      {allies.map((ally) => {
        const name = t(s.friends[ally.id].resident.name);
        const delay = allyAction(cue, ally.id);
        return (
          <button
            key={ally.id}
            type="button"
            data-battle-ally={ally.id}
            data-down={ally.hp <= 0 || undefined}
            data-acting={delay !== undefined ? cue?.revision : undefined}
            style={{ '--ally-delay': (delay ?? 0) + 'ms' } as React.CSSProperties}
            aria-label={name + ' · HP ' + ally.hp + '/' + ally.max}
            title={name}
            onClick={() => showStats(ally.id)}
          >
            <CompanionPortrait s={s} id={ally.id} />
            <progress max={ally.max} value={ally.hp} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
