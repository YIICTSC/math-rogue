import type React from 'react';
import {Signpost} from 'lucide-react';
import {WAYMARK_COLORS,WAYMARK_KINDS,WAYMARK_NAMES,WAYMARK_SYMBOLS,waymarkStatus} from './dungeonWaymark';
import {cellPoint} from './world';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

export function DungeonWaymarkPanel({s,t,send,goMap}:{s:Adventure;t:Local;send:Send;goMap:(cell:number)=>void}){
 const status=waymarkStatus(s),d=s.delve;
 if(!status||!d)return null;
 const {marked,here,site,available}=status;
 return <section className="sa-find sa-dungeon-waymark" data-dungeon-waymark={marked.length}>
  <h3><Signpost size={17}/> {t(['探索者の道標','Explorer waymarks','たんさくしゃの みちしるべ'])} <small>{marked.length}/{WAYMARK_KINDS.length}</small></h3>
  <p className="sa-hint">{t(['足元の乾いた普通の通路に印を付け、見取り図から実際に歩いて戻れます。現地で付け替え・撤去できます。','Mark the dry passage beneath you, then walk back using the itinerary. Change or remove marks at their location.','あしもとの かわいた みちに しるしを つける。みとりずから あるいて もどり、げんちで かえたり けしたり できる。'])}</p>
  <div className="sa-waymark-list">{WAYMARK_KINDS.map(kind=>{
   const mark=marked.find(m=>m.kind===kind),point=mark&&cellPoint(mark.cell);
   return <div className="sa-waymark-row" key={kind} style={{'--waymark-color':WAYMARK_COLORS[kind]} as React.CSSProperties}>
    <span className="sa-waymark-chip" aria-hidden="true">{WAYMARK_SYMBOLS[kind]}</span>
    <div><b>{t(WAYMARK_NAMES[kind])}</b><small>{point?'('+(point.x+1)+','+(point.y+1)+') · '+t(mark.cell===d.cell?['現在地','Here','げんざいち']:['記録済み','Marked','きろくずみ']):t(['未記録','Unused','みきろく'])}</small></div>
    {mark?<button type="button" data-waymark-open={kind} aria-label={t(WAYMARK_NAMES[kind])+": "+t(['見取り図へ','Automap','みとりずへ'])} onClick={()=>goMap(mark.cell)}>{t(['見取り図へ','Automap','みとりずへ'])}</button>:
      <button type="button" data-waymark-place={kind} aria-label={t(WAYMARK_NAMES[kind])+": "+t(here?['付け替える','Change here','つけかえる']:['ここに付ける','Mark here','ここに つける'])} disabled={!site||!available.includes(kind)} onClick={()=>send({type:'dungeon-waymark',operation:'set',cell:d.cell,depth:d.floor,kind,revision:s.revision})}>{t(here?['付け替える','Change here','つけかえる']:['ここに付ける','Mark here','ここに つける'])}</button>}
   </div>;
  })}</div>
  {here&&<button type="button" data-waymark-remove onClick={()=>send({type:'dungeon-waymark',operation:'remove',cell:d.cell,depth:d.floor,revision:s.revision})}>{t(['足元の印を消す','Remove mark here','あしもとの しるしを けす'])}</button>}
  {!site&&!here&&<small>{t(['入口・施設・危険床以外の、探索済みの通路へ移動してください。','Walk to a mapped dry passage away from entrances, landmarks and hazards.','いりぐち・しせつ・きけんな ゆかを さけ、しらべた みちへ いこう。'])}</small>}
  <small>{t(['印を付けても灯りや体力は回復しません。移動時の時間・危険は従来通りです。','Marks do not restore light or health. Normal travel time and hazards still apply.','しるしで あかりや たいりょくは もどらない。いどうの じかんと きけんは そのまま。'])}</small>
 </section>;
}
