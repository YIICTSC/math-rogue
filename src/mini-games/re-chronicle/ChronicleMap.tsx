import {ECHO_TRAIL_GATE_WORDS} from './echoTrail';
import { FieldResearchDesk } from './FieldResearchDesk';
import {DESTINATION_GATE_LABELS} from './finalDistrictRegistry';
import {SPINE_GATE_LABELS} from './backstageSpineRegistry';
import { StampedCharts } from './ChronicleWaystation';
import {STARWIND_GATE_LABELS} from './starwindLighthouseRooms';
import { useState } from 'react';
import { X } from 'lucide-react';
import ChronicleAtlas from './ChronicleAtlas';
import { TIDE_ANNEX_GATE_LABEL } from './tideAnnexRooms';
import ChamberSection from './ChamberSection';
import type { LanguageMode } from '../../types';
import { ALL_ROOM_IDS, type ChronicleProgress, type RoomId, type RouteId } from './save';
import { ROOMS, canUsePassage } from './world';
import { traceDiscoveredRoute } from './mapRoute';
import './mapRoute.css';
type NoteCopy={ja:string;en:string;kana:string};
export type MapFieldNote={id:string;room:RoomId;title:NoteCopy;text:NoteCopy;hint:NoteCopy;unlocked:boolean};

const mapLinks = new Map<RouteId, readonly [RoomId, RoomId]>();
for (const from of ALL_ROOM_IDS) {
  for (const { to, link } of ROOMS[from].passages) {
    if (!mapLinks.has(link)) mapLinks.set(link, [from, to]);
  }
}
const words = {
  ...ECHO_TRAIL_GATE_WORDS,...STARWIND_GATE_LABELS,...SPINE_GATE_LABELS,...DESTINATION_GATE_LABELS,
  sapwheelLatch:['灌水輪で開く','みずの わで ひらく','Opens at the irrigation wheel'],
  seedReturn:['風種小屋から開く','かぜたねの こやから ひらく','Opens from the seed loft'],
  tideAnnexLoop:TIDE_ANNEX_GATE_LABEL,
  belfryMemory:['鐘楼の旋律で開く','しょうろうの せんりつで ひらく','Opens with the belfry melody'],
  resonanceReturn:['展望台から開く','てんぼうだいから ひらく','Opens from the lookout'],
  fog:['未踏の部屋','みとうの へや','Unexplored room'],
  daybreak:['朝のチャイムで開く','あさの チャイムで ひらく','Opens after the Morning Chime'],
  guide:['道案内','みちあんない','Route guide'],
  pick:['行きたい部屋を選ぶと、見つけた通路から道を探せます。','いきたい へやを えらぶと、みつけた みちから さがせるよ。','Choose a room to find a route using discovered doors.'],
  blocked:['見つけた通路には、いま通れる道順がありません。','みつけた みちには、いま とおれる みちじゅんが ありません。','No open route through the doors you have discovered.'],
  next:['最初の出口','さいしょの でぐち','First exit'],
  left:['左の区画','ひだりがわ','Left side'],
  middle:['中央の区画','まんなか','Middle'],
  right:['右の区画','みぎがわ','Right side'],
  notes:['探索手帳','たんさく てちょう','Field notes'],
  title:['探索地図','たんさく ちず','Exploration Map'],
  here:['現在地','いま いる ばしょ','Current location'],
  unknown:['未踏','みとう','Unvisited'],
  rest:['灯火あり','ともしび あり','Checkpoint lantern'],
  close:['閉じる','とじる','Close'],
  open:['通行可','とおれる','Open'],
  leap:['残響跳躍が必要','くうちゅうで もういちど とぶ ちからが ひつよう','Requires Echo Leap'],
  sluice:['地下の星灯籠が必要','ちかの ほしとうろうが ひつよう','Requires the star lanterns'],
  prism:['晶殻の番人が守っている','しょうかくの ばんにんが まもっている','Guarded by the Prism Warden'],
  roots:['大樹の記憶が必要','たいじゅの きおくが ひつよう','Requires the tree’s memory'],
  archive:['大樹の記憶で開く','たいじゅの きおくで ひらく','Opens with the tree’s memory'],
  index:['図書迷宮の索引が必要','としょ めいきゅうの さくいんが ひつよう','Requires the library index'],
  lantern:['からくり街灯が守っている','からくり がいとうが まもっている','Guarded by the Clockwork Lantern'],
  phase:['透過ダッシュが必要','とうか ダッシュが ひつよう','Requires Phase Dash'],
  tide:['潮息が必要','しおいきが ひつよう','Requires Tide Breath'],
  bell:['潮鐘の守護者が守っている','しおがねの しゅごしゃが まもっている','Guarded by the Tidal Bell Warden'],
  canal:['冷却弁を開くと通れる','れいきゃくべんを ひらくと とおれる','Open the canal valve'],
  kiln:['工房の噴気が止まると通れる','こうぼうの ふんきが とまると とおれる','Cool the kiln vents'],
  warden:['熔輪の守護者が守っている','ようりんの しゅごしゃが まもっている','Guarded by the Furnace Warden'],
  boots:['氷紋の靴が必要','ひょうもんの くつが ひつよう','Requires Froststep Boots'],
  chart:['星図で開く','せいずで ひらく','Opens with the Star Chart'],
  lens:['天秤の観測機が守っている','てんびんの かんそくきが まもっている','Guarded by the Balance Automaton'],
  boundaryMark:['境界の道標で開く','きょうかいの みちしるべで ひらく','Opens with the Boundary Waymark'],
  gateWarden:['双天の門番が守っている','そうてんの もんばんが まもっている','Guarded by the Twin-Sky Warden'],
  endEcho:['残響の頁が必要','ざんきょうの ページが ひつよう','Requires the Echo Page'],
  classroomMemory:['教室の日誌で開く','きょうしつの にっしで ひらく','Opens with the classroom notebook'],
  schoolReturn:['学園への近道','がくえんへの ちかみち','School shortcut'],
  castleReturn:['時計塔への近道','とけいとうへの ちかみち','Clocktower shortcut'],
  lensReturn:['観測機の近道','かんそくきの ちかみち','Automaton shortcut'],
  starlight:['星明かりの近道','ほしあかりの ちかみち','Starlight shortcut'],
  eastGate:['東の門','ひがしの もん','East gate'],
  bypass:['冷却路','れいきゃくろ','Coolant passage'],
  unexplored:['発見した通路はここに記録される。','みつけた つうろは ここに きろくされる。','Discovered passages will appear here.'],
} as const;

export default function ChronicleMap({ progress, language, name, onClose, notes=[] }: {
  progress: ChronicleProgress;
  language: LanguageMode;
  name: (id: RoomId) => string;
  onClose: () => void;
  notes?:readonly MapFieldNote[];
}) {
  const [selected,setSelected]=useState(progress.room);
  const t=(key:keyof typeof words)=>words[key][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
  const edges=[...mapLinks].filter(([link])=>progress.discovered.includes(link));
  const visited=(room:RoomId)=>progress.visited.includes(room);
  const visible=ALL_ROOM_IDS.filter(room=>visited(room)||edges.some(([, [a,b]])=>a===room||b===room));
  const safeName=(id:RoomId)=>visited(id)?name(id):t('fog')+' '+(visible.indexOf(id)+1);
  const route=traceDiscoveredRoute(progress,selected);
  const first=route?.[0];
  const routeLinks=new Set(route?.map(s=>s.link));
  const noteCopy=(v:NoteCopy)=>language==='ENGLISH'?v.en:language==='HIRAGANA'?v.kana:v.ja;
  const roomNotes=notes.filter(n=>n.room===selected);
  const exits=ROOMS[selected].passages.filter(p=>progress.discovered.includes(p.link));
  return <section className="rc-map rc-map-atlas" role="dialog" aria-modal="true" aria-label={t('title')} data-gamepad-modal data-gamepad-navigation-root>
    <header><h2>{t('title')}</h2><button onClick={onClose} aria-label={t('close')} data-gamepad-back><X size={17}/></button></header>
    <div className="rc-map-route-guide" role="status" aria-live="polite" aria-atomic="true">
      <span className="rc-map-guide-kicker">{t('guide')}</span>
      {!first?<p>{t(selected===progress.room?'pick':'blocked')}</p>:<>
        <p><strong>{t('next')} · {t(first.door)}</strong> → {safeName(first.to)}</p>
        <p className="rc-map-itinerary">{[name(progress.room),...(route??[]).map(step=>safeName(step.to))].join(' › ')}</p>
      </>}
    </div>
    <ChronicleAtlas progress={progress} selected={selected} visible={visible} edges={edges} route={routeLinks} name={name} language={language} choose={setSelected}/>
    <div className="rc-map-detail">
      <h3>{safeName(selected)}</h3>
      <FieldResearchDesk progress={progress} language={language}/>
      <StampedCharts progress={progress} language={language} name={name} choose={setSelected}/>
      <p>{selected===progress.room&&<span>{t('here')} · </span>}{visited(selected)?t('rest'):t('unknown')}</p>
      {visited(selected)&&<ChamberSection id={selected} language={language} discovered={progress.discovered}/>}
      {roomNotes.length>0&&<details className="rc-map-field-notes" key={selected}><summary>{t('notes')} · {roomNotes.filter(n=>n.unlocked).length}/{roomNotes.length}</summary>
        {roomNotes.map(n=><article key={n.id}>{n.unlocked?<><strong>{noteCopy(n.title)}</strong><p>{noteCopy(n.text)}</p></>:<p>{noteCopy(n.hint)}</p>}</article>)}
      </details>}
      {exits.length===0?<p>{t('unexplored')}</p>:<ul>{exits.map(p=>{
        const open=canUsePassage(progress,p);
        const routeName=p.link==='schoolReturn'?'schoolReturn':p.link==='kilnBypass'?'bypass':p.link==='starReturn'?'starlight':p.link==='gravityReturn'?'lensReturn':p.link==='boundaryReturn'?'castleReturn':
          p.link==='elcionReturn'||p.link==='clockReturn'||p.link==='tideReturn'||p.link==='vaultShortcut'?'eastGate':null;
        return <li key={p.link}><span>{safeName(p.to)}{routeName&&` · ${t(routeName)}`}</span><span className={open?'':'rc-map-route-note'}>{t(open?'open':p.requires??'open')}</span></li>;
      })}</ul>}
    </div>
  </section>;
}

