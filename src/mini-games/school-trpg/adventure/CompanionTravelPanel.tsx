import {useState} from 'react';
import {LANDMARKS} from './landmarks';
import {companionDestinations,companionStartReady,companionTravelAction,companionTravelAtSite,companionTravelGoal,companionTravelStage,companionTarget,TRAVEL_MEMORY_HP,TRAVEL_TALK} from './companionTravel';
import {QuarterResidentSvg} from './quarterActors';
import {useResidentConversation} from './ResidentConversation';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
import {sameAddress,townAt,DIRECTIONS,addressKey,type Address} from './world';

export function CompanionTravelPanel({s,t,send,showMap}:{s:Adventure;t:Local;send:Send;showMap?:(a:Address)=>void}){
 const [chosen,setChosen]=useState<string>(''),[dir,setDir]=useState<number>(-1),r=s.companionTrip,stage=companionTravelStage(s);
 const candidates=s.followers.filter(id=>s.friends[id]?.creature===undefined&&!s.friends[id]?.travelMemory);
 const picked=candidates.includes(chosen)?chosen:candidates[0],friend=picked?s.friends[picked]:undefined;
 const ways=companionDestinations(s.location),way=ways.find(w=>w.direction===dir)??ways[0];
 const memories=Object.values(s.friends).filter(f=>!!f.travelMemory);
 const goal=companionTravelGoal(s),local=r&&s.friends[r.id],target=r&&companionTarget(r);
 const npcConversation=useResidentConversation(addressKey(s.location),t);
 const begin=()=>{const a=companionTravelAction(s,'begin',picked,way?.direction);if(a)send(a);};
 const doAction=(kind:'finish'|'cancel')=>{const a=companionTravelAction(s,kind);if(a){if(kind==='finish'&&local)npcConversation.start(s,local.resident,'travel',()=>send(a));else send(a);}};
 return <section className="sa-memory" data-companion-trip={stage??'new'} style={{padding:8,display:'grid',gap:6}}>
  <h3 style={{margin:0}}>{t(['仲間との旅の記念','Shared travel memory','なかまとの たびの きねん'])} · {memories.length}</h3>
  <p style={{margin:0}}>{t(['親しさ4以上、思い出1以上の人間の仲間と一緒に隣町の名所へ。実際に街道を歩き、故郷へ戻ると仲間の最大HPが2増えます。','Invite a human companion with Trust 4+ and one existing memory to a nearby landmark. Travel the roads and return home to increase their max HP by 2.','したしさ4いじょう、おもいで1いじょうの ひとの なかまと となりまちへ。みちを あるき、ふるさとへ かえると なかまの さいだいHPが2ふえるよ。'])}</p>
  {r&&local&&target&&goal?<div style={{display:'grid',gap:5}}>
   <div className="sa-npc-head" style={{gap:8}}><svg viewBox="-34 -65 68 75" width={58} height={65}><QuarterResidentSvg role={local.resident.role} residentId={r.id} direction={0} carrier={65}/></svg><div style={{minWidth:0}}><strong>{t(local.resident.name)}</strong><p style={{margin:'4px 0'}}>{t(TRAVEL_TALK[local.resident.role].wish)}</p></div></div>
   <div style={{display:'grid',gap:4}}><small data-companion-trip-destination>{t(townAt(r.origin).name)} → {t(townAt(target).name)} · {t(LANDMARKS[townAt(target).biome].name)}</small>
   <strong className="sa-gold">{stage==='outbound'?t(['1/4 街道で隣町へ','1/4 Travel by road','1/4 みちを あるいて となりまちへ']):stage==='landmark'?t(['2/4 周辺探索の名所で会話','2/4 Meet at the field landmark','2/4 まわりの めいしょで はなす']):stage==='return'?t(['3/4 街道で故郷へ','3/4 Travel home by road','3/4 みちを あるいて ふるさとへ']):t(['4/4 故郷で思い出を記録','4/4 Record the memory at home','4/4 ふるさとで おもいでを きろく'])}</strong></div>
   {showMap&&<button type="button" data-companion-trip-map onClick={()=>showMap(goal)}>{t(['地図で行き先を見る','View destination','ちずで いきさきを みる'])} · {t(townAt(goal).name)}</button>}
   {stage==='report'&&<button type="button" data-companion-trip-finish disabled={!sameAddress(s.location,r.origin)} onClick={()=>doAction('finish')}>{t(['旅の思い出を残す','Record shared travel memory','たびの おもいでを のこす'])} · +{TRAVEL_MEMORY_HP} HP</button>}
   <button type="button" data-companion-trip-cancel onClick={()=>doAction('cancel')}>{t(['約束を取り消す（弁当は返らない）','Cancel promise (no meal refund)','やくそくを とりけす（べんとうは もどらない）'])}</button>
  </div>:friend?<div style={{display:'grid',gap:5}}>
   <label style={{display:'grid',gap:4}}>{t(['一緒に旅する仲間','Travel companion','いっしょに たびをする なかま'])}<select data-companion-trip-person value={picked} onChange={e=>setChosen(e.target.value)}>{candidates.map(id=><option key={id} value={id}>{t(s.friends[id].resident.name)}</option>)}</select></label>
   <p style={{margin:0}}>{t(TRAVEL_TALK[friend.resident.role].wish)}</p>
   <small>{t(['親しさ','Trust','したしさ'])} {friend.trust}/8 · {t(['思い出','Memories','おもいで'])} {friend.memories??0}/2</small>
   <label style={{display:'grid',gap:4}}>{t(['隣町の行き先','Neighboring destination','となりまちの いきさき'])}<select data-companion-trip-direction value={way?.direction??''} onChange={e=>setDir(Number(e.target.value))}>{ways.map(w=><option key={w.direction} value={w.direction}>{t(DIRECTIONS[w.direction])} · {t(townAt(w.address).name)}</option>)}</select></label>
   {way&&<small>{t(LANDMARKS[townAt(way.address).biome].name)}</small>}
   <button type="button" data-companion-trip-begin disabled={!picked||!way||!companionStartReady(s,picked)} onClick={begin}>{t(['旅の約束をする','Make a travel promise','たびの やくそくを する'])} · {t(['弁当','Packed meal','べんとう'])} ×1 · 1h</button>
   {!companionStartReady(s,picked)&&<small>{t(['仲間の故郷で思い出・親しさ・弁当を揃えて始めよう。','Meet the requirements in the companion’s hometown, including a packed meal.','なかまの ふるさとで おもいで・したしさ・べんとうを そろえよう。'])}</small>}
  </div>:<small>{t(['思い出を育てた人間の仲間を誘ってみよう。','Recruit a human companion and share a bond story.','ひとの なかまを さそって、おもいでを そだてよう。'])}</small>}
  {npcConversation.panel}
  {!!memories.length&&<details data-companion-memories><summary>{t(['二人旅の記録','Travel journal','ふたりの たびの きろく'])} · {memories.length}</summary>
   {memories.map(f=>{const m=f.travelMemory!;return <div key={m.id} data-companion-memory={m.id} style={{borderBottom:'1px solid #47615a',padding:'6px 0'}}><strong>{t(f.resident.name)} · +{TRAVEL_MEMORY_HP} HP</strong><small style={{display:'block'}}>{t(townAt(m.origin).name)} → {t(townAt(companionTarget(m)).name)}</small><p style={{margin:0}}>{t(TRAVEL_TALK[f.resident.role].ending)}</p></div>})}
  </details>}
 </section>;
}
export function CompanionTravelScene({s,t,send,cell,event}:{s:Adventure;t:Local;send:Send;cell:number;event:boolean}){
 const r=s.companionTrip;
 if(!r||!companionTravelAtSite(s))return null;
 const person=s.friends[r.id].resident;
 return <section className="sa-memory" data-companion-travel-scene={r.id} style={{padding:8,margin:'8px 0'}}>
  <div className="sa-npc-head" style={{gap:8}}><svg viewBox="-34 -65 68 75" width={60} height={66} aria-hidden="true"><QuarterResidentSvg role={person.role} residentId={person.id} direction={0} carrier={65}/></svg><div><strong>{t(person.name)}</strong><p style={{margin:'5px 0'}}>{t(TRAVEL_TALK[person.role].scene)}</p></div></div>
  <button type="button" data-companion-trip-visit onClick={()=>{const a=companionTravelAction(s,'visit',undefined,undefined,cell,event);if(a)send(a)}}>{t(['この景色を一緒に覚えておく','Remember this view together','この けしきを いっしょに おぼえておく'])} · 1h</button>
 </section>;
}
