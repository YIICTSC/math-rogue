import {heightAt} from './battleElevation';
import {useEffect,useState} from 'react';
import React from 'react';
import { Shield, Sparkles } from 'lucide-react';
import { INTENTS, type Text } from './content';
import { guardianPattern, guardianProfile, guardianSignature } from './guardianSignatures';
import { guardianTrophyRegion } from './guardianTrophies';
import { actionPosition, enemyCanHit } from './fieldTactics';
import { visibleFoeForecast } from './combatForecast';
import { glancingSight } from './frontierWorld';
import { project } from './quarter';
import type { QuarterCombatFrame } from './quarterCombat';
import type { Adventure } from './state';
import type { Local } from './ui';
import type { Floor } from './world';

export function GuardianTell({s,t,target=0}:{s:Adventure;t:Local;target?:number}){
 const compact=()=>typeof window!=='undefined'&&window.matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
 const [expanded,setExpanded]=useState(()=>!compact());
 useEffect(()=>{
  const media=window.matchMedia('(orientation: landscape) and (max-height: 450px)');
  const change=()=>setExpanded(!media.matches);
  media.addEventListener('change',change);return()=>media.removeEventListener('change',change);
 },[]);
 const d=s.delve,b=d?.encounter,e=b?.enemies[target];
 if(!b?.guardian||!e||e.hp<=0)return null;
 const profile=guardianProfile(e.template);
 if(!profile)return null;
 const {current,next,upcoming}=guardianPattern(b,e);
 const active=!!guardianSignature(b,e,current)&&!e.stagger;
 const immediate=profile.intent===current;
 const advice:Text=profile.waitOutside?['防御・ひるみ・射程外','Guard, stagger or leave range','ぼうぎょ・ひるみ・しゃていがい']:profile.weaknessBreak?(profile.guard?['弱点・防御・観察','Weakness, guard or study','じゃくてん・ぼうぎょ・かんさつ']:['弱点・ひるみ','Weakness or stagger','じゃくてん・ひるみ']):profile.guard?['防御・観察','Guard or study','ぼうぎょ・かんさつ']:['崩しを命中','Land a heavy attack','くずしを あてる'];
 const seen=s.journey.bestiary[e.template]?.signatureSeen??0,counters=s.journey.bestiary[e.template]?.signatureCounters??0;
 const until=upcoming.indexOf(profile.intent);
 const region=guardianTrophyRegion(e.template),earned=!!(region&&s.journey.guardianTrophies?.[region]);
 return <div className="sa-guardian-tell" role="status" data-guardian-tell={e.template} data-guardian-active={active}
   data-guardian-interrupted={immediate&&e.stagger} data-guardian-current={current} data-guardian-next={next} data-guardian-seen={seen} data-guardian-counters={counters}>
  <span className="sa-guardian-tell-title"><Shield size={14}/><strong>{t(profile.name)}</strong><b>{immediate&&e.stagger?t(['ひるみで中断','Interrupted by stagger','ひるみで ちゅうだん']):active?t(['発動の構え','Signature ready','はつどうの かまえ']):t(['あと','In','あと'])+' '+until+' '+t(['手番','turns','てばん'])}</b></span>
  <span>{t(['今','Now','いま'])}: {t(e.stagger?['ひるみ','Staggered','ひるみ']:INTENTS[current])} · {t(['次','Next','つぎ'])}: {t(INTENTS[next])}{active&&<strong className="sa-guardian-urgent-advice" data-guardian-urgent>{t(advice)}</strong>}</span>
  <button type="button" className="sa-guardian-details-toggle" aria-expanded={expanded}
  aria-label={expanded?t(['攻略の詳細を閉じる','Hide counter details','こうりゃくの くわしさを とじる']):t(['攻略の詳細を見る','Show counter details','こうりゃくの くわしさを みる'])}
  onClick={()=>setExpanded(value=>!value)}>{t(['対策','Counter','たいさく'])} {expanded?'▴':'▾'}</button>
  <span className="sa-guardian-counter-hint" hidden={!expanded}>{t(profile.hint)}<small data-guardian-mastery={counters>0}>{counters>0?<>{' · '}{t(['攻略記録','Counters','こうりゃく'])} {counters}</>:<> · <Sparkles size={11}/>{t(['初攻略でひらめき+1','First counter: +1 Inspiration','はつこうりゃくで ひらめき+1'])}</>}</small> <small data-guardian-proof={earned?'earned':b.guardianCountered?'ready':'pending'}>{earned?t(['印獲得済','Seal earned','いん かくとくずみ']):b.guardianCountered?t(['印：勝利・和解で獲得','Seal: win or parley now','いん：かち・わかいで かくとく']):t(['印：攻略して勝利・和解','Seal: counter + resolve','いん：こうりゃく＋かち・わかい'])}</small></span>
 </div>;
}

export function GuardianDangerLayer({s,floor,cells,frame,busy}:{s:Adventure;floor:Floor;cells:readonly number[];frame:QuarterCombatFrame;busy?:boolean}){
 const b=s.delve?.encounter;
 if(!b?.guardian||!b.tactics||busy)return null;
 const from=actionPosition(s);
 const threats=visibleFoeForecast(s,floor).flatMap(v=>!v.idle&&guardianSignature(b,b.enemies[v.index],v.intent)?[{i:v.index,intent:v.intent}]:[]);
 if(!threats.length)return null;
 const visible=cells.filter(cell=>glancingSight(floor,from,cell,6));
 return <svg className="sa-guardian-ground-warning" viewBox={[frame.left,frame.top,frame.width,frame.height].join(' ')}
  preserveAspectRatio="none" aria-hidden="true" data-guardian-warning>
  {visible.filter(cell=>threats.some(v=>enemyCanHit(b,v.i,v.intent,cell,floor))).map(cell=>{
    const p=project(cell),x=p.x,y=p.y-heightAt(b,cell)*12;
    return <path key={cell} data-guardian-danger-cell={cell} d={`M${x-42} ${y}L${x} ${y-21}L${x+42} ${y}L${x} ${y+21}z`}
      stroke="#ffbb7e" strokeWidth={2.5} strokeDasharray="6 3" fill="#d77946" fillOpacity={.15}/>;
  })}
 </svg>;
}
