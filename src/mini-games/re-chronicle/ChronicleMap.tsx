import { useState } from 'react';
import { Flame, Lock, MapPin, X } from 'lucide-react';
import type { LanguageMode } from '../../types';
import { ROOM_IDS, roomBit, routeBit, type ChronicleProgress, type RoomId } from './save';
import { ROOMS, canUsePassage } from './world';

const points: Record<RoomId, readonly [number, number]> = {
  hall: [18,19], court: [82,19], basement: [54,49], cavern: [80,81], tree: [31,81], library: [17,47],
};
const mapLinks = [
  ['hall','court','academy'], ['hall','basement','hatch'], ['court','basement','sluice'],
  ['basement','cavern','drain'], ['cavern','tree','prism'], ['tree','hall','roots'],
  ['tree','library','archive'], ['library','hall','index'],
] as const;
const words = {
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
  unexplored:['発見した通路はここに記録される。','みつけた つうろは ここに きろくされる。','Discovered passages will appear here.'],
} as const;

export default function ChronicleMap({ progress, language, name, onClose }: {
  progress: ChronicleProgress;
  language: LanguageMode;
  name: (id: RoomId) => string;
  onClose: () => void;
}) {
  const [selected,setSelected]=useState(progress.room);
  const t=(key:keyof typeof words)=>words[key][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
  const edges=mapLinks.filter(([, , link])=>(progress.discovered&routeBit(link))!==0);
  const visited=(room:RoomId)=>(progress.visited&roomBit(room))!==0;
  const visible=ROOM_IDS.filter(room=>visited(room)||edges.some(([a,b])=>a===room||b===room));
  const exits=ROOMS[selected].passages.filter(p=>(progress.discovered&routeBit(p.link))!==0);
  return <section className="rc-map" role="dialog" aria-modal="true" aria-label={t('title')} data-gamepad-modal data-gamepad-navigation-root>
    <header><h2>{t('title')}</h2><button onClick={onClose} aria-label={t('close')} data-gamepad-back><X size={17}/></button></header>
    <div className="rc-map-graph">
      {edges.map(([from,to,link])=>{
        const [x,y]=points[from], [tx,ty]=points[to];
        const dx=tx-x, dy=(ty-y)/2;
        const pass=ROOMS[from].passages.find(p=>p.link===link)!;
        const open=canUsePassage(progress,pass);
        return <span key={link} aria-hidden="true" className={open?'rc-map-route':'rc-map-route rc-map-locked'}
          style={{left:`${x}%`,top:`${y}%`,width:`${Math.hypot(dx,dy)}%`,transform:`rotate(${Math.atan2(dy,dx)}rad)`}}/>;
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
      {exits.length===0?<p>{t('unexplored')}</p>:<ul>{exits.map(p=>{
        const open=canUsePassage(progress,p);
        return <li key={p.link}><span>{name(p.to)}</span><span className={open?'':'rc-map-route-note'}>{t(open?'open':p.requires??'open')}</span></li>;
      })}</ul>}
    </div>
  </section>;
}
