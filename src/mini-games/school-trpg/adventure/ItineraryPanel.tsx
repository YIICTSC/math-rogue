import {Compass,Footprints,Flame,ShieldCheck} from 'lucide-react';
import {itineraryGoals,ITINERARY_STEPS} from './dungeonItinerary';
import {WAYMARK_NAMES,WAYMARK_SYMBOLS} from './dungeonWaymark';
import {ENTRY_CELL,FEATURES,cellPoint,type Feature} from './world';
const readings:Record<Feature,string>={pack:'うろつく まもの',cache:'ふるびた たからばこ',runes:'もんしょうの とびら',trap:'ゆかの しかけ',sanctum:'しずかな さいだん',vein:'そざいの さいしゅば',guardian:'つうろの しゅごしゃ',stairs:'ちかへの かいだん'};
import type {Adventure} from './state';
import type {Local,Send} from './ui';

export function DungeonItinerary({s,t,send,goals,route,choose}:{s:Adventure;t:Local;send:Send;goals:ReturnType<typeof itineraryGoals>;route:ReturnType<typeof itineraryGoals>[number];choose:(goal:number)=>void}){
 const title=(q:typeof route)=>q.goal===ENTRY_CELL?t(['入口','Entrance','いりぐち']):q.supply?t(['補給箱','Supply cache','ほきゅうばこ']):q.waymark?WAYMARK_SYMBOLS[q.waymark]+' · '+t(WAYMARK_NAMES[q.waymark]):q.feature?t([FEATURES[q.feature][0],FEATURES[q.feature][1],readings[q.feature]]):'';
 const point=(cell:number)=>{const p=cellPoint(cell);return (p.x+1)+','+(p.y+1)};
 return <section className="sa-find" style={{gridColumn:'1/-1',minWidth:0}} data-dungeon-itinerary>
  <h3><Compass size={17}/> {t(['遠征の行先','Expedition itinerary','えんせいの いきさき'])}</h3>
  <p className="sa-hint">{t(['探索済みの乾いた道をたどる。危険な部屋は手前で停止。戦闘や被害でも止まります。','Follow mapped dry passages. Stop short of dangerous rooms; combat or damage interrupts the walk.','しらべた かわいた みちを たどる。きけんな へやの てまえ、せんとうや けがで とまる。'])}</p>
  <div role="group" aria-label={t(['行先を選ぶ','Select destination','いきさきを えらぶ'])} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,132px),1fr))',gap:6}}>
    {goals.map(q=><button key={q.goal} type="button" data-itinerary-goal={q.goal} data-itinerary-waymark={q.waymark} aria-pressed={route.goal===q.goal} onClick={()=>choose(q.goal)} style={{minWidth:0,whiteSpace:'normal',borderColor:route.goal===q.goal?'#8bf1cf':undefined}}>
      {title(q)} ({point(q.goal)}) · {q.reachable?q.path.length+' '+t(['歩','steps','ほ']):'—'}
    </button>)}
  </div>
  <div data-itinerary-preview={route.goal} style={{display:'grid',gap:6,marginTop:8}}>
    <strong>{title(route)} {route.approach&&t(['の手前',' approach','の てまえ'])}</strong>
    {route.reachable?<><span><Footprints size={15}/> {route.path.length} {t(['歩','steps','ほ'])} · <Flame size={15}/> {s.delve!.light} → {route.light} {t(['灯り（次の区間）','Light (next leg)','あかり（つぎの くかん）'])}</span>
    {route.path.length>0&&<div aria-hidden="true" style={{display:'flex',flexWrap:'wrap',gap:3,fontSize:11}}>{[s.delve!.cell,...route.path.slice(0,ITINERARY_STEPS)].map((cell,i)=><span key={cell} style={{background:i===0?'#315446':'#263744',padding:'2px 5px',borderRadius:4}}>{i?'→ ':''}{point(cell)}</span>)}</div>}
    {route.light===0&&<small style={{color:'#ffd492'}}>{t(['灯り切れの恐れ。魔物の出現に注意。','Lamp may go out. Beware patrols.','あかりが きれるかも。まものに ちゅうい。'])}</small>}
    {route.path.length===0&&<small>{t(['到着しています。','Already here.','とうちゃく しています。'])}</small>}</>:<small>{t(['探索済みの安全な道では到達できません。別の道を探索してください。','No mapped dry route. Explore another passage.','しらべた あんぜんな みちが ない。べつの みちを さがそう。'])}</small>}
    {route.path.length>0&&route.light===0&&<div data-itinerary-light-options style={{display:'grid',gap:6,padding:8,border:'1px solid #6b6950',borderRadius:8}}>
      <strong><ShieldCheck size={16}/> {t(['灯りを守って進む','Keep the lamp alight','あかりを まもって すすむ'])}</strong>
      <small>{t(['暗くなる一歩手前で停止できます。予備の灯油はこの区間に1個まで、必要な時だけ使います。巡回戦・被害による中断は同じです。','Stop before the step that would extinguish the lamp. Use at most one spare oil in this leg, only when needed. Patrols and damage still interrupt travel.','あかりが きれる いっぽ てまえで とまれる。よびの あぶらは このくかんで 1こまで、ひつような ときだけ。まものや けがでも とまる。'])}</small>
      <button type="button" data-itinerary-light="lit" disabled={!route.lit.steps} onClick={()=>send({type:'dungeon-itinerary',goal:route.goal,revision:s.revision,lightPolicy:'lit'})}>{t(['灯油を使わず進む','Walk without oil','あぶらを つかわず すすむ'])} · {route.lit.steps} {t(['歩','steps','ほ'])} · <Flame size={14}/> {route.lit.light}</button>
      <button type="button" data-itinerary-light="oil" disabled={!route.oil.used||!route.oil.steps} onClick={()=>send({type:'dungeon-itinerary',goal:route.goal,revision:s.revision,lightPolicy:'oil'})}>{t(['予備灯油を使って進む','Walk with spare oil','よびの あぶらで すすむ'])} · {route.oil.steps} {t(['歩','steps','ほ'])} · <Flame size={14}/> {route.oil.light} · {t(['灯油','Oil','あぶら'])} −{route.oil.used}/{s.goods.lantern}</button>
    </div>}
    <button type="button" className="sa-primary" data-itinerary-travel disabled={!route.path.length} onClick={()=>send({type:'dungeon-itinerary',goal:route.goal,revision:s.revision})}>{t(route.light===0?['暗くなっても進む','Continue even in darkness','くらく なっても すすむ']:['次の区間を進む','Walk next leg','つぎの くかんを すすむ'])} ({Math.min(ITINERARY_STEPS,route.path.length)})</button>
  </div>
 </section>;
}
