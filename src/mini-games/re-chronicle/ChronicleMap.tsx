import { useState } from 'react';
import { Flame, Lock, MapPin, X } from 'lucide-react';
import type { LanguageMode } from '../../types';
import { ROOM_IDS, type ChronicleProgress, type RoomId, type RouteId } from './save';
import { ROOMS, canUsePassage } from './world';
import { traceDiscoveredRoute } from './mapRoute';
import './mapRoute.css';
type NoteCopy={ja:string;en:string;kana:string};
export type MapFieldNote={id:string;room:RoomId;title:NoteCopy;text:NoteCopy;hint:NoteCopy;unlocked:boolean};

const points: Record<RoomId | 'echoBelfry', readonly [number, number]> = {
  hall:[17,7],court:[83,7],library:[17,19],basement:[53,19],elcion:[17,31],temple:[51,31],
  cavern:[84,31],clocktower:[17,43],tree:[51,43],tidalVault:[84,43],furnace:[17,55],kiln:[51,55],
  furnaceWarden:[84,55],permafrost:[84,68],frostSpire:[51,72],observatory:[17,68],
  gravityGallery:[17,82],boundaryCastle:[51,83],twinGate:[84,82],memoryEnd:[84,95],rememberedClassroom:[50,95],echoBelfry:[17,95],
};
const mapAspect=1.04;
const mapLinks = new Map<RouteId, readonly [RoomId, RoomId]>();
for (const from of ROOM_IDS) {
  for (const { to, link } of ROOMS[from].passages) {
    if (!mapLinks.has(link)) mapLinks.set(link, [from, to]);
  }
}
const words = {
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
  const visible=ROOM_IDS.filter(room=>visited(room)||edges.some(([, [a,b]])=>a===room||b===room));
  const route=traceDiscoveredRoute(progress,selected);
  const first=route?.[0];
  const routeLinks=new Set(route?.map(s=>s.link));
  const noteCopy=(v:NoteCopy)=>language==='ENGLISH'?v.en:language==='HIRAGANA'?v.kana:v.ja;
  const roomNotes=notes.filter(n=>n.room===selected);
  const exits=ROOMS[selected].passages.filter(p=>progress.discovered.includes(p.link));
  return <section className="rc-map" role="dialog" aria-modal="true" aria-label={t('title')} data-gamepad-modal data-gamepad-navigation-root>
    <header><h2>{t('title')}</h2><button onClick={onClose} aria-label={t('close')} data-gamepad-back><X size={17}/></button></header>
    <div className="rc-map-route-guide" role="status" aria-live="polite" aria-atomic="true">
      <span className="rc-map-guide-kicker">{t('guide')}</span>
      {!first?<p>{t(selected===progress.room?'pick':'blocked')}</p>:<>
        <p><strong>{t('next')} · {t(first.door)}</strong> → {name(first.to)}</p>
        <p className="rc-map-itinerary">{[name(progress.room),...(route??[]).map(step=>name(step.to))].join(' › ')}</p>
      </>}
    </div>
    <div className="rc-map-graph" style={{aspectRatio:mapAspect}}>
      {edges.map(([link,[from,to]])=>{
        const [x,y]=points[from], [tx,ty]=points[to];
        const dx=tx-x, dy=(ty-y)/mapAspect;
        const length=Math.hypot(dx,dy);
        const parallel=edges.filter(([, [a,b]])=>(a===from&&b===to)||(a===to&&b===from));
        const offset=(parallel.findIndex(([id])=>id===link)-(parallel.length-1)/2)*2;
        const pass=ROOMS[from].passages.find(p=>p.link===link)!;
        const open=canUsePassage(progress,pass);
        const routeClass=link==='schoolReturn'?'rc-map-route rc-map-school-shortcut':open?'rc-map-route':'rc-map-route rc-map-locked';
        return <span key={link} aria-hidden="true" className={routeClass+(routeLinks.has(link)?' rc-map-guided':'')}
          style={{left:`${x-dy/length*offset}%`,top:`${y+dx/length*offset*mapAspect}%`,width:`${length}%`,transform:`rotate(${Math.atan2(dy,dx)}rad)`}}/>;
      })}
      {visible.map(room=>{
        const [x,y]=points[room];
        return <button key={room} style={{left:`${x}%`,top:`${y}%`}} onClick={()=>setSelected(room)}
          className="rc-map-node" aria-pressed={selected===room} data-gamepad-autofocus={room===progress.room||undefined}
          autoFocus={room===progress.room} aria-current={room===progress.room?'location':undefined}>
          {room===progress.room?<MapPin size={14}/>:visited(room)?<Flame size={13}/>:<Lock size={12}/>}
          <span>{name(room)}</span>
        </button>;
      })}
    </div>
    <div className="rc-map-detail">
      <h3>{name(selected)}</h3>
      <p>{selected===progress.room&&<span>{t('here')} · </span>}{visited(selected)?t('rest'):t('unknown')}</p>
      {roomNotes.length>0&&<details className="rc-map-field-notes" key={selected}><summary>{t('notes')} · {roomNotes.filter(n=>n.unlocked).length}/{roomNotes.length}</summary>
        {roomNotes.map(n=><article key={n.id}>{n.unlocked?<><strong>{noteCopy(n.title)}</strong><p>{noteCopy(n.text)}</p></>:<p>{noteCopy(n.hint)}</p>}</article>)}
      </details>}
      {exits.length===0?<p>{t('unexplored')}</p>:<ul>{exits.map(p=>{
        const open=canUsePassage(progress,p);
        const routeName=p.link==='schoolReturn'?'schoolReturn':p.link==='kilnBypass'?'bypass':p.link==='starReturn'?'starlight':p.link==='gravityReturn'?'lensReturn':p.link==='boundaryReturn'?'castleReturn':
          p.link==='elcionReturn'||p.link==='clockReturn'||p.link==='tideReturn'||p.link==='vaultShortcut'?'eastGate':null;
        return <li key={p.link}><span>{name(p.to)}{routeName&&` · ${t(routeName)}`}</span><span className={open?'':'rc-map-route-note'}>{t(open?'open':p.requires??'open')}</span></li>;
      })}</ul>}
    </div>
  </section>;
}
