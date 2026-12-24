import {recommendFormation,type FormationPlan} from './formationAdvice';
import {PERSONAL_TECHNIQUES,SHARED_TECHNIQUES,skillLevel,tacticCapacity,defaultHeroTactics,tacticPreset} from './techniques';
import {Tutorial,type GuideTopic}from'./Tutorial';
import ExpeditionMap from './ExpeditionMap';
import TranslatedUiTree from '../../components/TranslatedUiTree';
import {useContext} from 'react';
import {LanternLanguage} from './language';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {beginLanternBattleVoice,playLanternBattleCues,stopLanternVoice} from './voices';
import {lanternWarGrowthVoice,type LanternPlaybackClip} from './enemyGrowthVoices';
import {assetUrl} from '../../utils/assetPaths';
import {HEROES,heroById,pairKey,WEAPONS} from './roster';
import {CHAPTERS,OBJECTIVES,SUPPORTS,supportKey} from './story';
import {assign,capacity,level,train,forge,beginChapter} from './engine';
import {RULE_LABELS,CONDITION_LABELS,TARGET_LABELS} from './combat';
import {BattleArt,MapArt,Portrait} from './art';
import type {Campaign,Tactic} from './types';
import type {Update} from './Battlefield';
export const FieldMap=ExpeditionMap;
export function Camp({s,update}:{s:Campaign;update:Update}){
 const [plan,setPlan]=useState<FormationPlan>('balanced');
 const [tab,setTab]=useState('formation'),[selected,setSelected]=useState(s.hero as string),[squad,setSquad]=useState(0),[filter,setFilter]=useState('すべて'),[message,setMessage]=useState('');
 const panel=useRef<HTMLElement>(null);
 const training=useRef({levels:new Map<string,number>(s.recruited.map(id=>[id,level(s,id)])),pending:[] as {key:string;clip:LanternPlaybackClip}[],generation:0,active:false,running:false});
 useEffect(()=>{
  const state=training.current;state.active=true;state.generation++;beginLanternBattleVoice();
  const cancel=()=>{state.pending=[];state.generation++;state.running=false;stopLanternVoice();};
  const hidden=()=>{if(document.hidden)cancel();};
  window.addEventListener('learning-rogue:sports-voice-muted',cancel);window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',hidden);
  return()=>{state.active=false;cancel();window.removeEventListener('learning-rogue:sports-voice-muted',cancel);window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',hidden);};
 },[]);
 useEffect(()=>{
  const state=training.current,previous=state.levels;
  state.levels=new Map<string,number>(s.recruited.map(id=>[id,level(s,id)]));
  // Loading/initial recruitment is not a level-up. Actual training XP may
  // cross several levels in one render; queue each earned level exactly once.
  for(const [id,next]of state.levels){const before=previous.get(id);if(before===undefined||!state.active)continue;
   for(let lv=before+1;lv<=next;lv++){const clip=lanternWarGrowthVoice(id);if(clip)state.pending.push({key:'camp:'+id+':'+lv,clip});}
  }
  if(state.running||!state.pending.length)return;state.running=true;const generation=state.generation;
  void(async()=>{
   try{
    while(state.active&&state.generation===generation&&state.pending.length){
     const next=state.pending.shift()!;
     await playLanternBattleCues([next.clip],next.key,()=>state.active&&state.generation===generation);
    }
   }finally{if(state.generation===generation)state.running=false;}
  })();
 },[s.xp,s.recruited]);

 const selectCampTab=(next:string)=>{
  if(tab==='forge'&&next!=='forge'){
   const state=training.current;
   if(state.running||state.pending.length){state.pending=[];state.generation++;state.running=false;stopLanternVoice();}
  }
  setTab(next);
 };
 useLayoutEffect(()=>{if(panel.current)panel.current.scrollTop=0;},[tab]);
 const origins=['すべて','継界の王国','高校編','マジック編','ダンジョンズ2','星潮の航路'];
 const filtered=s.recruited.filter(id=>filter==='すべて'||heroById(id).origin===filter);
 const changeFilter=(next:string)=>{
   setFilter(next);
   const matches=s.recruited.filter(id=>next==='すべて'||heroById(id).origin===next);
   if(matches.length&&!matches.includes(selected))setSelected(matches[0]);
 };
 const h=heroById(selected),lv=level(s,selected),rules=s.tactics[selected]||defaultHeroTactics(selected,lv);
 const editRule=(index:number,key:keyof Tactic,value:string)=>update(s=>{s.tactics[selected]=(s.tactics[selected]||defaultHeroTactics(selected,lv)).map((r,i)=>i===index?{...r,[key]:value}:r);});
 return <TranslatedUiTree mode={useContext(LanternLanguage)}><div className="lw-camp"><div className="lw-camp-banner"><small>BETWEEN THE BATTLES</small><h2>帰る灯のキャンプ</h2><p>武器を置いた後に、聞ける声がある。</p><div className="lw-camp-banner-actions"><Tutorial key={tab} topic={tab as GuideTopic}/><button onClick={()=>update(s=>{s.phase='field';})}>世界地図へ戻る</button></div></div>
 <nav className="lw-tabs" aria-label="キャンプのメニュー">{[['formation','部隊編成'],['tactics','作戦設定'],['bonds','支援会話'],['forge','育成・鍛冶'],['journal','旅の記録']].map(([id,name])=><button key={id} aria-pressed={tab===id} onClick={()=>selectCampTab(id)}>{name}</button>)}</nav>
 <div className="lw-camp-body"><aside className="lw-roster">
 <label>出身世界<select value={filter} onChange={e=>changeFilter(e.target.value)}>{origins.map(v=><option key={v}>{v}</option>)}</select></label>
 <label className="lw-compact-roster">仲間<select value={filtered.includes(selected)?selected:''} onChange={e=>setSelected(e.target.value)} disabled={!filtered.length}>
 {!filtered.length&&<option value="">—</option>}{filtered.map(id=><option key={id} value={id}>{heroById(id).name} · Lv.{level(s,id)}</option>)}</select></label>
 <div className="lw-roster-cards">{filtered.map(id=><button key={id} aria-pressed={id===selected} className="lw-roster-card" onClick={()=>setSelected(id)}><MapArt id={id}/><span>{heroById(id).name}<small>Lv.{level(s,id)} · {WEAPONS[heroById(id).weapon]}</small></span></button>)}</div></aside>
 <main ref={panel} className="lw-camp-main" data-camp-tab={tab} tabIndex={0}>
 {tab==='formation'&&<><div className="lw-camp-intro"><h3>前衛と後衛を組み、部隊の相性を作る</h3><p>仲間を選んで配置先を押してください。各部隊は最大{capacity(s)}人。前衛は近接攻撃を引き受け、弓と魔法は後衛も狙えます。既に配置した仲間を選ぶと移動・入れ替えになります。</p></div><div className="lw-formation-work"><div className="lw-formation-controls"><div className="lw-squad-tabs">{s.formations.map((f,i)=><button key={i} aria-pressed={squad===i} onClick={()=>setSquad(i)}>第{i+1}部隊 {f.slots.filter(Boolean).length}/{capacity(s)}</button>)}</div><div className="lw-formation-advice"><label>おすすめ方針<select value={plan} onChange={e=>setPlan(e.target.value as FormationPlan)}><option value="balanced">攻守のバランス</option><option value="assault">攻撃・速さを重視</option><option value="sustain">回復・耐久を重視</option></select></label><button className="lw-primary" onClick={()=>{update(s=>recommendFormation(s,squad,plan));setMessage('この部隊と待機中の仲間から、前後衛と絆を考慮して編成しました。');}}>この部隊をおすすめ編成に</button><small>他の部隊の編成は維持されます。</small></div></div><div className="lw-formation" aria-label="前衛後衛の配置">{s.formations[squad].slots.map((id,i)=><button key={i} onClick={()=>{update(s=>assign(s,selected,squad,i));setMessage('配置を確認してください。部隊の定員は'+capacity(s)+'人です。');}}><small>{i<3?'FRONT · 前衛':'BACK · 後衛'}</small>{id?<><BattleArt id={id}/><b>{heroById(id).name}</b></>:<span>＋ 配置</span>}</button>)}</div></div><p role="status">{message}</p></>}
 {tab==='tactics'&&<><div className="lw-camp-intro"><h3>{h.name}の作戦</h3><p>上から条件を判定し、最初に使える技を発動。1回の交戦でAP2・PP2を持ち、育成でAPが増えます。固有技はLv.3・6・12で習得。作戦枠は3レベルごとに増え、最大8枠。強化・弱体は交戦終了で解除されます。</p></div><div className="lw-tactics-reference"><h4>キャラクター固有技</h4><section className="lw-technique-grid">{[{name:h.skill,level:1,cost:2,description:'最初から使える固有必殺。'},...(PERSONAL_TECHNIQUES[selected]||[])].map(t=><details key={t.name} className={lv<t.level?'is-locked':''}><summary><b>{t.name}</b><small>Lv.{t.level} · {t.cost}AP · {lv>=t.level?'習得済み':'未習得'}</small></summary><p>{t.description}</p></details>)}</section><h4>共通技</h4><section className="lw-technique-grid">{Object.values(SHARED_TECHNIQUES).map(t=>t&&<details key={t.id} className={lv<t.level?'is-locked':''}><summary><b>{t.name}</b><small>Lv.{t.level} · {t.cost}AP · {lv>=t.level?'習得済み':'未習得'}</small></summary><p>{t.description}</p></details>)}</section></div><div className="lw-tactics-editor"><div className="lw-tactic-presets">{[['balanced','基本作戦'],['attack','攻勢作戦'],['support','支援作戦'],['control','妨害作戦'],['finish','追撃作戦']].map(([id,label])=><button key={id} onClick={()=>update(s=>{s.tactics[selected]=tacticPreset(h,lv,id);})}>{label}</button>)}</div><p>作戦枠 {rules.length} / {tacticCapacity(lv)}</p><div className="lw-rules">{rules.map((r,i)=><div key={i}><b>{i+1}</b><label>技<select value={r.skill} onChange={e=>editRule(i,'skill',e.target.value)}>{[...Object.entries(RULE_LABELS).map(([id,name])=>({id,name,level:skillLevel(selected,id as Tactic['skill'])})),...(PERSONAL_TECHNIQUES[selected]||[])].map(t=><option key={t.id} value={t.id} disabled={lv<t.level}>{t.name} · Lv.{t.level}</option>)}</select></label><label>条件<select value={r.condition} onChange={e=>editRule(i,'condition',e.target.value)}>{Object.entries(CONDITION_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>対象<select value={r.target} onChange={e=>editRule(i,'target',e.target.value)}>{Object.entries(TARGET_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{i>0&&<button onClick={()=>update(s=>{const rs=[...(s.tactics[selected]||defaultHeroTactics(selected,lv))];[rs[i-1],rs[i]]=[rs[i],rs[i-1]];s.tactics[selected]=rs;})}>↑</button>}<button aria-label="この作戦を削除" disabled={rules.length<=1} onClick={()=>update(s=>{s.tactics[selected]=rules.filter((_,n)=>n!==i);})}>×</button>{i<rules.length-1&&<button aria-label="作戦を下へ" onClick={()=>update(s=>{const rs=[...rules];[rs[i],rs[i+1]]=[rs[i+1],rs[i]];s.tactics[selected]=rs;})}>↓</button>}</div>)}</div><button disabled={rules.length>=tacticCapacity(lv)} onClick={()=>update(s=>{s.tactics[selected]=[...rules.map(r=>({...r})),{skill:'strike',condition:'always',target:'front'}];})}>作戦を追加</button><button onClick={()=>update(s=>{s.tactics[selected]=defaultHeroTactics(selected,lv).map(r=>({...r}));})}>作戦をおまかせに戻す</button><p>反応技：槍は後衛を庇う、剣・斧は反撃、杖はHP半分以下の仲間へ応急手当。PPを1使います。氷の魔法は行動中断、炎は継続ダメージを与えます。</p></div></>}
 {tab==='bonds'&&<><h3>焚き火の支援会話</h3><p>同じ部隊で交戦すると絆が育ちます。会話は3段階。絆が深い仲間同士は攻撃を補い合います。</p><div className="lw-support-list">{SUPPORTS.map((support,index)=>{if(!s.recruited.includes(support.a)||!s.recruited.includes(support.b))return null;const bond=s.bonds[pairKey(support.a,support.b)]||0,rank=[0,1,2].find(r=>!s.supports.includes(supportKey(index,r)));return <div key={index}><b>{support.title}</b><span>{heroById(support.a).name} × {heroById(support.b).name}</span><small>絆 {bond} · {rank===undefined?'全話読了':'支援 '+['C','B','A'][rank]+'（必要な絆 '+rank*3+'）'}</small><button disabled={rank===undefined||bond<rank*3} onClick={()=>update(s=>{s.storyKind='support';s.supportId=index+':'+rank;s.storyIndex=0;s.phase='story';})}>会話を読む</button></div>;})}</div><h3>{h.name}の焚き火の言葉</h3><blockquote>{h.motto}</blockquote></>}
 {tab==='forge'&&<><div className="lw-hero-dossier"><BattleArt id={selected}/><div><small>{h.origin} · {h.role}</small><h3>{h.name}</h3><p>Lv.{lv} · XP {(s.xp[selected]||0)%100}/100</p><p>{WEAPONS[h.weapon]} · 固有必殺「{h.skill}」</p><p>HP {h.hp+(lv-1)*4} / 攻撃 {h.atk+(lv-1)*2+(s.forge[selected]||0)*2} / 防御 {h.def+Math.floor(lv*.8)}</p><blockquote>{h.motto}</blockquote><button disabled={s.gold<100||lv>=20} onClick={()=>update(s=>train(s,selected))}>合同訓練 100G（経験値+50）</button><button disabled={(s.forge[selected]||0)>=4||s.gold<150+(s.forge[selected]||0)*150} onClick={()=>update(s=>forge(s,selected))}>武器強化 +{s.forge[selected]||0} / 4 · {150+(s.forge[selected]||0)*150}G</button></div></div><p>Lv.9で交戦時AP+1。仲間の戦闘不能は次の出撃で回復します。</p></>}
 {tab==='journal'&&<><h3>継界戦記・旅の記録</h3><p>仲間 {s.recruited.length} / {HEROES.length-1}人 · 本編 {s.cleared.length} / 18章 · 遊撃戦 {s.sideCleared.length} / 6</p><details open><summary>部隊指揮の手引き</summary><p>①前衛に守り手、後衛に射手や術師を配置。②作戦を上から設定。③戦場で一時停止し目的地を指定。④接敵時の予測を確認。⑤交戦後はスタミナを管理し、本拠点を守りながら勝利条件へ。</p><p>休息中はAP・PPが0になり無防備。敵の近くでは危険です。森・丘は進軍に時間がかかり、深水と城壁は通れません。回復拠点の駐留ではスタミナを温存できます。遠隔部隊を3マス以内に置くと援護します。</p></details>{s.cleared.map(i=><details key={i}><summary>第{i+1}章 {CHAPTERS[i].title} {'✦'.repeat(s.medals[i]||1)}</summary><p>{CHAPTERS[i].outro.at(-1)!.text}</p><button onClick={()=>update(s=>beginChapter(s,i))}>再戦する</button></details>)}{!s.cleared.length&&<p>最初の戦いを終えると、ここに旅の記録が残ります。</p>}</>}
 </main></div></div></TranslatedUiTree>;
}
