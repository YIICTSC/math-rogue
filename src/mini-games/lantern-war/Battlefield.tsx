import {voyageBackground} from './voyage';
import {LanternVacation} from './vacationArt';
import {ENDLESS_OBJECTIVES,interactEndless} from './endless';
import {warEnemy} from './enemyRoster';
import {playLanternBattleCues,playLanternResultCues,stopLanternVoice,beginLanternBattleVoice}from'./voices';
import {selectCombatVoiceCues,selectResultVoiceCues} from './combatVoicePlan';
import TranslatedUiTree from '../../components/TranslatedUiTree';
import {useContext} from 'react';
import {LanternLanguage} from './language';
import React,{useEffect,useMemo,useState,useRef} from 'react';
import {audioService} from '../../services/audioService';
import {eventReaction} from './battleEffects';
import {battleSound} from './battleSounds';
import {assetUrl} from '../../utils/assetPaths';
import {MapArt,BattleArt,cutin,EndlessCutin} from './art';
import {MapScenery,battleBackground} from './MapScenery';
import GroundedArmy from './GroundedArmy';
import {heroById,WEAPONS} from './roster';
import {CHAPTERS,OBJECTIVES,TERRAIN_INFO} from './story';
import {orderMove,restSquad,braveSkill,useItem,living,pathTo,encounterPreview,startEncounter,finishEncounter,encounterRewards} from './engine';
import type {Campaign,Squad} from './types';
export type Update=(f:(s:Campaign)=>unknown)=>void;
export function Battlefield({s,update}:{s:Campaign;update:Update}){
 const b=s.battle!,[selected,setSelected]=useState('ally-0'),[showDanger,setDanger]=useState(false),[cursor,setCursor]=useState({x:1,y:8});
 const q=b.squads.find(q=>q.id===selected),chapter=b.endless?{...CHAPTERS[b.chapter],title:'無窮航路 '+b.endless.depth+' · '+b.endless.title,theme:b.endless.theme,place:b.endless.weather}:CHAPTERS[b.chapter],preview=useMemo(()=>encounterPreview(s),[s]);
 useEffect(()=>{
  const paths=new Set((preview?.events||b.encounter?.events||[]).filter(e=>e.skill).map(e=>cutin(e.actorHero,e.name)).filter((p):p is string=>!!p));
  for(const path of paths){const image=new Image();image.src=assetUrl(path);}
 },[preview,b.encounter?.events]);
 const choose=(x:number,y:number)=>{const ally=b.squads.find(q=>q.team==='ally'&&living(q)&&q.x===x&&q.y===y);if(ally)setSelected(ally.id);else update(s=>orderMove(s,selected,x,y));setCursor({x,y});};
 const danger=new Set(b.squads.filter(q=>q.team==='enemy'&&living(q)).flatMap(q=>b.map.flatMap((row,y)=>row.map((t,x)=>Math.abs(q.x-x)+Math.abs(q.y-y)<=3?x+','+y:'')).filter(Boolean)));
 if(b.endless)for(const o of b.endless.installations.filter(o=>o.hp>0&&o.team==='enemy'&&['cannon','sniper'].includes(o.kind)))for(let y=0;y<10;y++)for(let x=0;x<12;x++)if(Math.abs(x-o.x)+Math.abs(y-o.y)<=(b.endless.weather==='fog'?3:o.kind==='cannon'?5:7))danger.add(x+','+y);
 return <TranslatedUiTree mode={useContext(LanternLanguage)}><div className="lw-war" style={{'--lw-march-duration':.8/(b.marchSpeed||1)+'s'} as React.CSSProperties}>
 <div className="lw-warbar"><div><small>CHAPTER {b.endless?b.endless.depth:String(b.chapter+1).padStart(2,'0')} · {b.endless?({clear:'晴天',rain:'雨',fog:'濃霧',heat:'熱波',storm:'雷雨'})[b.endless.weather]:chapter.place}</small><h2>{chapter.title}</h2><p>{b.endless?ENDLESS_OBJECTIVES[b.endless.objective]:b.sideQuest?'遊撃戦：敵部隊を全滅':OBJECTIVES[chapter.objective]}{!b.endless&&chapter.objective==='defend'?'（'+(60+chapter.turns*6)+'秒）':''}</p></div><div><b>{Math.max(0,Math.ceil(b.limit-b.time))}s</b><span>BRAVE ◆ {b.brave}</span><button className="lw-march-speed" aria-label="進軍速度" disabled={!!b.pending||!!b.encounter} onClick={()=>update(s=>{const b=s.battle!;b.marchSpeed=b.marchSpeed===4?1:b.marchSpeed===2?4:2;})}>⏩ {b.marchSpeed||1}×</button><button className="lw-primary" disabled={!!b.pending} onClick={()=>update(s=>{s.battle!.paused=!s.battle!.paused;})}>{b.paused?'▶ 進軍開始':'Ⅱ 一時停止'}</button></div></div>
 <div className="lw-warbody"><div className="lw-map-wrap"><div className={'lw-battlemap lw-biome-'+chapter.theme} role="group" aria-label="進軍マップ" tabIndex={0} onKeyDown={e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setCursor(p=>({x:Math.max(0,Math.min(11,p.x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0))),y:Math.max(0,Math.min(9,p.y+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)))}));}if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(cursor.x,cursor.y);}}}>
 <MapScenery map={b.map} theme={chapter.theme} chapter={b.chapter} site={b.endless?.site} installations={b.endless?.installations}/>
 {b.map.flatMap((row,y)=>row.map((t,x)=><button key={x+','+y} aria-label={x+','+y+' '+TERRAIN_INFO[t].name} className={'lw-cell lw-terrain-'+(t==='#'?'wall':t==='.'?'plain':t)+(cursor.x===x&&cursor.y===y?' is-cursor':'')+(showDanger&&danger.has(x+','+y)?' is-danger':'')+(q?.path.some(p=>p.x===x&&p.y===y)?' is-path':'')} style={{left:x/12*100+'%',top:y/10*100+'%'}} onClick={()=>choose(x,y)}><span>{t==='g'?'⚑':t==='h'?'♜':t==='t'?'◆':''}</span></button>))}
 {b.endless?.installations.filter(o=>o.hp>0).map(o=><div key={o.id} className={'lw-installation lw-installation-'+o.team} style={{left:o.x/12*100+'%',top:o.y/10*100+'%'}} title={o.kind+' '+o.hp}><span>{({wall:'▥',cannon:'◉',sniper:'⌖',beacon:'⚑',mine:'✹',bridge:'═',relic:'◆',spring:'♧'})[o.kind]}</span>{o.kind==='wall'&&<small>{o.hp}</small>}</div>)}
 {b.squads.filter(living).map(squad=><button key={squad.id} className={'lw-squad '+squad.team+(selected===squad.id?' is-selected':'')+(squad.moving?' is-walking':'')} style={{left:squad.x/12*100+'%',top:squad.y/10*100+'%'}} aria-label={squad.name+' スタミナ'+squad.stamina} onClick={()=>{if(squad.team==='ally')setSelected(squad.id);else if(q)update(s=>orderMove(s,selected,squad.x,squad.y));}}><MapArt id={squad.team==='civil'?'civil':squad.members.find(f=>f.hp>0)?.hero||'aster'} direction={squad.facing} walking={squad.moving}/><i className="lw-hp"><i style={{width:squad.members.reduce((n,f)=>n+f.hp,0)/squad.members.reduce((n,f)=>n+f.maxHp,0)*100+'%'}}/></i><small>{squad.rest>0?'休':squad.wait>0?'待':squad.stamina}</small></button>)}
 </div><div className="lw-maplegend"><span>♜ 本拠・回復</span><span>⚑ 星門</span><span>◆ 物資</span><span>矢印＋決定でも操作</span></div></div>
 <aside className="lw-orders"><h3>{q?.name||'部隊を選択'}</h3>{q&&<><p>スタミナ {q.stamina}/{q.maxStamina}{q.rest>0?' · 休息 '+Math.ceil(q.rest)+'秒':''}{q.wait>0?' · 後退待機 '+Math.ceil(q.wait)+'秒':''}</p><div className="lw-member-mini">{q.members.map(f=><div key={f.uid}><BattleArt id={f.hero}/><span>{f.name}<small>HP {f.hp}/{f.maxHp}</small></span></div>)}</div><div className="lw-actions"><button disabled={!!b.pending||q.rest>0} onClick={()=>update(s=>restSquad(s,selected))}>休息（8秒・無防備）</button><button disabled={!!b.pending||s.supplies<1} onClick={()=>update(s=>useItem(s,selected))}>薬草 ×{s.supplies}</button><button disabled={!!b.pending||b.brave<1} onClick={()=>update(s=>braveSkill(s,selected,'heal'))}>◆1 癒しの旗</button><button disabled={!!b.pending||b.brave<1} onClick={()=>update(s=>braveSkill(s,selected,'rally'))}>◆1 進軍の号令</button></div></>}
 {b.endless&&<details open><summary>戦場設備・攻城指示</summary><p>隣接して設備を操作。城壁は破壊、橋は架設できます。砲台は8秒間隔で射撃。</p>{b.endless.installations.filter(o=>o.hp>0&&q&&Math.abs(q.x-o.x)+Math.abs(q.y-o.y)<=1).map(o=><div key={o.id} className="lw-actions"><button disabled={q?.wait!>0||!!b.pending||!!b.encounter} onClick={()=>update(s=>interactEndless(s,selected,o.id))}>{({wall:'破城',cannon:'砲台を奪取',sniper:'狙撃拠点を奪取',beacon:'灯台を確保',mine:'地雷を解除',bridge:'橋を架ける',relic:'秘宝を回収',spring:'泉で補給'})[o.kind]}{o.kind==='wall'?' · '+o.hp+' HP':''}</button>{o.kind==='wall'&&<button disabled={s.supplies<2||q?.wait!>0} onClick={()=>update(s=>interactEndless(s,selected,o.id,true))}>爆薬 · 薬草2</button>}</div>)}</details>}
 <button aria-pressed={showDanger} onClick={()=>setDanger(!showDanger)}>敵の行動圏 {showDanger?'表示中':'を表示'}</button><p className="lw-tip">部隊→目的地を選択。進軍中も指示変更できます。接敵すると時間が止まります。弓・魔法・杖の別部隊を近くに置くと援護。</p></aside></div>
 <details className="lw-log"><summary>戦況記録 · {b.log[0]}</summary>{b.log.map((t,i)=><p key={i}>{t}</p>)}</details>
 {b.pending&&preview&&<div className="lw-modal"><div className="lw-panel lw-prediction" role="dialog" aria-modal="true" aria-label="戦闘予測"><small>ENCOUNTER · 進軍停止</small><h2>部隊交戦</h2><div className="lw-predict-sides"><div><BattleArt id={b.squads.find(q=>q.id===b.pending![0])!.members.find(f=>f.hp>0)!.hero} facing="right"/><b>味方損害 {preview.allyLoss} HP</b></div><strong>VS</strong><div><BattleArt id={b.squads.find(q=>q.id===b.pending![1])!.members.find(f=>f.hp>0)!.hero} facing="left"/><b>敵損害 {preview.enemyLoss} HP</b></div></div><p>{preview.winner==='ally'?'優勢：味方が押し返す見込み':'劣勢：味方が後退する見込み'} · 援護 {preview.support.length}部隊</p><p>HP残存率で勝敗を判定。APが尽きるか、一方が全滅すると交戦終了。</p><button autoFocus className="lw-primary" onClick={()=>update(startEncounter)}>戦闘開始</button><button onClick={()=>update(s=>{const b=s.battle!,a=b.squads.find(q=>q.id===b.pending![0])!,e=b.squads.find(q=>q.id===b.pending![1])!;a.path=[];a.wait=3;const retreat=pathTo(b,a,{x:1,y:8})[0];if(retreat){a.x=retreat.x;a.y=retreat.y;}b.pending=null;b.paused=true;})}>退避して指示を見直す</button></div></div>}
 {b.encounter&&<CombatStage s={s} update={update}/>}
 </div></TranslatedUiTree>;
}
function CombatStage({s,update}:{s:Campaign;update:Update}){
 const vacation=useContext(LanternVacation);
 const e=s.battle!.encounter!,[speed,setSpeed]=useState(1),[age,setAge]=useState(0),event=e.events[e.index],finished=e.index>=e.events.length;
 const a=s.battle!.squads.find(q=>q.id===e.ally)!,z=s.battle!.squads.find(q=>q.id===e.enemy)!,rewards=encounterRewards(s);
 // The same mounted encounter owns the entire voice lane.
 useEffect(()=>{beginLanternBattleVoice();return stopLanternVoice;},[]);
 useEffect(()=>{
  setAge(0);if(finished||!event)return;
  let active=true,advanced=false,voiceBound:number|undefined;
  const start=performance.now(),timer=setInterval(()=>setAge((performance.now()-start)*speed),50);
  const key=`${s.chapter}:${s.battle!.time}:${e.ally}:${e.enemy}:${e.index}`;
  const cues=selectCombatVoiceCues(event,e.index,a.members);
  const clipList=speed===1?cues:cues.slice(0,1);
  const voiceDone=playLanternBattleCues(clipList,key,()=>active);
  const advanceOnce=()=>{if(!active||advanced)return;advanced=true;if(voiceBound!==undefined)window.clearTimeout(voiceBound);update(next=>{const encounter=next.battle?.encounter;if(encounter&&encounter.index===e.index)encounter.index++;});};
  const advance=window.setTimeout(()=>{
   if(speed!==1||!clipList.length){advanceOnce();return;}
   // Normal speed keeps the real animation minimum and waits for the real
   // voice sequence. A slow/missing asset cannot block game progression.
   const bounded=Math.max(1200,clipList.reduce((sum,c)=>sum+c.duration*1000+5000,0)+2500-1600);
   // Each cold clip can consume a native start timeout before WebAudio
   // fallback, especially in Safari. Keep the per-clip startup allowance;
   // if an asset truly stalls, cancel its playback generation before the
   // next battle event so it cannot suppress or impersonate that actor.
   voiceBound=window.setTimeout(()=>{if(active&&!advanced){
    stopLanternVoice();
    // Resolve the cancelled transport before the next event when possible.
    // A genuine network stall is still bounded and cannot freeze progression.
    let grace:number|undefined;
    const release=new Promise<void>(done=>{grace=window.setTimeout(done,3000);});
    void Promise.race([voiceDone,release]).then(()=>{if(grace!==undefined)window.clearTimeout(grace);advanceOnce();},()=>{if(grace!==undefined)window.clearTimeout(grace);advanceOnce();});
   }},bounded);
   void voiceDone.then(advanceOnce,advanceOnce);
  },1600/speed);
  return()=>{active=false;clearInterval(timer);window.clearTimeout(advance);if(voiceBound!==undefined)window.clearTimeout(voiceBound);};
 },[e.index,speed,finished]);
 const actor=event?.actorHero||a.members[0].hero,target=event?.targetHero||z.members[0].hero;
 const sounded=useRef<number>(-1);
 const soundEvent=useRef(e.index);
 useEffect(()=>{
  if(soundEvent.current!==e.index){soundEvent.current=e.index;return;}
  if(finished||!event||age<650||sounded.current===e.index)return;
  sounded.current=e.index;
  const weapon=[...a.members,...z.members].find(f=>f.uid===event.actor)?.weapon||'sword';
  const cue=battleSound(event,weapon);
  if('attack' in cue)audioService.playAttackEffectSound(cue.attack);else audioService.playStatusEffectSound(cue.status);
 },[age,e.index,finished,event,a,z]);
 useEffect(()=>{
  if(!finished)return;
  const key=`${s.chapter}:${s.battle!.time}:${e.ally}:${e.enemy}:result`;
  const lead=a.members.find(f=>e.final.some(v=>v.uid===f.uid&&v.hp>0))?.hero||a.members[0].hero;
  let active=true;
  // No generic finisher SE or healing line at level-up. Finish the actual
  // victory/defeat voice, then speak each leveled-up hero's independent take.
  void playLanternResultCues(selectResultVoiceCues(lead,e.winner,rewards),key,()=>active);
  return()=>{active=false;stopLanternVoice();};
 },[e.index,finished]);

 const c=cutin(actor,event?.name);
 return <TranslatedUiTree mode={useContext(LanternLanguage)}><div className={"lw-combat"+(finished?" is-finished winner-"+e.winner:"")} role="dialog" aria-modal="true" aria-label="部隊自動戦闘"><div className="lw-combat-bg" style={{backgroundImage:(!s.battle!.endless&&s.battle!.chapter===15?'linear-gradient(#071b4a88,#071b4a88),':'')+'url('+assetUrl(s.battle!.endless?.site?voyageBackground(s.battle!.endless.site):battleBackground(s.battle!.chapter))+')'}}/>
 <header><small>AUTOMATIC BATTLE · AP ◆ / PP ◇</small><div><button onClick={()=>setSpeed(speed===1?3:1)}>{speed}×</button><button disabled={finished} onClick={()=>update(s=>{const e=s.battle?.encounter;if(e)e.index=e.events.length;})}>演出をスキップ</button></div></header>
 <div className="lw-combat-formation"><b>{a.name}</b><strong>{a.members.length} <small>VS</small> {z.members.length}</strong><b>{z.name}</b></div>
 <ArmyStage s={s} age={age}/>
 {!finished&&event&&<>
 {event.skill&&age<600&&<div className="lw-cutin"><div className="lw-cutin-art">{vacation?<BattleArt id={actor} action="ultimate" facing={actor.startsWith('enemy-')?'left':'right'}/>:actor.startsWith('end-')?<EndlessCutin id={actor}/>:c?<img src={assetUrl(c)} alt=""/>:<BattleArt id={actor} action="ultimate"/>}</div><span>◆ {event.name}</span></div>}
 <div className="lw-combat-caption" role="status"><small>{event.passive?'PASSIVE · PP ◇':'ACTIVE · AP ◆'}</small><h2>{event.name}</h2><p>{warEnemy(event.actorHero)?.name||heroById(event.actorHero).name} → {warEnemy(event.targetHero)?.name||heroById(event.targetHero).name}</p><span>{e.index+1} / {e.events.length}</span></div></>}
 {finished&&<div className={"lw-combat-end result-"+e.winner} role="region" aria-label="交戦リザルト"><small>ENGAGEMENT COMPLETE</small><h2>{e.winner==='ally'?'敵部隊を押し返した':'味方部隊が後退'}</h2><p>味方損害 {e.allyLoss} / 敵損害 {e.enemyLoss}</p>{rewards.length>0&&<div className="lw-combat-rewards">{rewards.map(r=><div key={r.hero}><b>{r.name}</b><span>XP +{r.xp}</span><span>Lv.{r.old}{r.next>r.old?' → '+r.next:''}</span>{r.next>r.old&&<><strong>LEVEL UP!</strong><small>HP +{(r.next-r.old)*4} · ATK +{(r.next-r.old)*2} · DEF +{r.next-r.old}</small></>}{r.learned.map(name=><small key={name}>✦ {name}</small>)}</div>)}</div>}<button autoFocus className="lw-primary" onClick={()=>update(finishEncounter)}>戦場へ戻る</button></div>}
 </div></TranslatedUiTree>;
}


function ArmyStage({s,age}:{s:Campaign;age:number}){
 const e=s.battle!.encounter!,event=e.events[e.index],events=e.events.slice(0,e.index+(age>=650?1:0));
 const squads=[s.battle!.squads.find(q=>q.id===e.ally)!,s.battle!.squads.find(q=>q.id===e.enemy)!];
 return <TranslatedUiTree mode={useContext(LanternLanguage)}><>
 <GroundedArmy s={s} age={age}/>
 <div className="lw-parameter-decks">{squads.map((squad,side)=><section key={squad.id} className={'lw-parameter-deck '+(side?'enemy':'ally')} aria-label={squad.name}>
 <div className="lw-parameter-grid">{squad.members.map(f=>{
 const last=[...events].reverse().find(v=>v.target===f.uid),hp=last?.hp??f.hp,used=events.filter(v=>v.actor===f.uid),maxAP=side===0&&(s.xp[f.hero]||0)>=800?3:2;
 const ap=Math.max(0,maxAP-used.filter(v=>!v.passive).reduce((n,v)=>n+(v.skill||v.name==='横列掃討'?2:1),0)),pp=Math.max(0,2-used.filter(v=>v.passive).length);
 return <div key={f.uid} style={{gridColumn:side?3-f.slot%3:f.slot%3+1,gridRow:Math.floor(f.slot/3)+1,'--lw-slot-order':f.slot%3} as React.CSSProperties} className={'lw-parameter-card '+(event?.actor===f.uid?'is-active':'')+(event?.target===f.uid?(eventReaction(event)==='hurt'?'is-target':'is-supported'):'')+(hp<=0?'is-fallen':'')}><b>{f.slot+1}</b><div><strong>{f.name}</strong><i className="lw-unit-hp"><i style={{width:hp/f.maxHp*100+'%'}}/></i><span>{hp}/{f.maxHp} <em><i className="lw-point-label">AP</i>◆{ap}</em> <em><i className="lw-point-label">PP</i>◇{pp}</em></span></div></div>;
 })}</div></section>)}</div>
 </></TranslatedUiTree>;
}
