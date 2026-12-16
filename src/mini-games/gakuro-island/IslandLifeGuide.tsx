import {useMemo,useState} from 'react';
import {BookOpen,Building2,Compass} from 'lucide-react';
import {CARE_AREAS,type CareArea} from './islandCareData';
import {islandLifeGuide} from './islandLifeGuideStats';
import type {IslandState} from './engine';

const measure={
 nature:['採集場所と生き物の種類','Gathering spots and wildlife kinds','あつめた ばしょと いきものの しゅるい'],
 neighbor:['話して仲よくなった住民','Neighbors you have befriended','なかよくなった じゅうみん'],
 services:['東地区に建っている施設','Buildings in the east district','ひがしに ある たてもの'],
 routes:['自分で作った橋と坂','Bridges and ramps you built','つくった はしと さか'],
 landscape:['池・水路・高台のマスと、歩ける道沿いの設備','Pond, channel and highland tiles, plus fixtures beside walkable paths','いけ・すいろ・たかだいの マスと、あるける みちぞいの どうぐ'],
 cleanup:['公園の片付けを終えた日','Days you finished a park cleanup','こうえんを かたづけた ひ'],
 museum:['寄贈・展示の記録にある種類','Kinds in donation and display records','きぞうして てんじした しゅるい'],
 garden:['畑・温室の作物と果樹の区画','Planted plots, greenhouse beds and orchard trees','はたけ・おんしつと くだものの き'],
 travel:['宿泊・キャンプ・リゾートの記録','Lodge, campsite and resort records','やど・キャンプ・リゾートの きろく'],
 learning:['学校カードと月・宇宙の観察記録','School and astronomy discovery records','がっこうカードと つき・うちゅうの きろく'],
 style:['家の家具と島の屋外設備','Home furnishings and outdoor fixtures','いえの かぐと そとの どうぐ'],
} as const;
export function IslandLifeGuide({state,lang}:{state:IslandState;lang:0|1|2}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const info=useMemo(()=>islandLifeGuide(state),[state]);
 const [selected,setSelected]=useState<CareArea>('landscape');
 return <section className="island-life-guide" aria-label={L('島のくらしガイド','Island life guide','しまの くらしガイド')} data-island-life-guide>
  <header><Compass size={21} aria-hidden="true"/><h3>{L('島のくらしガイド','Island life guide','しまの くらしガイド')}</h3></header>
  <p>{L('いまの島を11の視点で見てみよう。順位も、全部そろえる必要もありません。','See your island from 11 angles. There is no ranking or need to fill them all.','いまの しまを 11の みかたで みよう。じゅんいも、ぜんぶ そろえる ひつようも ないよ。')}</p>
  <div className="island-life-grid" role="group" aria-label={L('島の11の視点','11 island activities','しまの 11の みかた')}>
   {info.areas.map(id=><button type="button" key={id} data-life-area={id} aria-pressed={selected===id} onClick={()=>setSelected(id)}>
    <span>{CARE_AREAS[id].title[lang]}</span><b>{info.counts[id]}</b>
   </button>)}
  </div>
  <div className="island-life-detail" aria-live="polite" data-life-detail={selected}>
   <strong>{measure[selected][lang]}</strong>
   {selected==='services'||selected==='routes'?<p data-life-entrances>{L(`出発地点から歩いて行ける施設の入口：${info.entrances} / ${info.entries}`,`Facility entrances walkable from the island start: ${info.entrances} / ${info.entries}`,`スタートから あるける たてものの いりぐち：${info.entrances} / ${info.entries}`)}</p>:null}
   {selected==='landscape'?<p data-life-decorated>{L(`歩ける道沿いの設備：${info.decoratedPaths}`,`Fixtures beside walkable paths: ${info.decoratedPaths}`,`あるける みちぞいの どうぐ：${info.decoratedPaths}`)}</p>:null}
   <p><BookOpen size={14} aria-hidden="true"/> {CARE_AREAS[selected].idea[lang]}</p>
  </div>
  <aside className="island-life-milestone" data-life-stage={info.progress.stage} data-life-ready={info.ready}>
   <strong><Building2 size={17} aria-hidden="true"/>{L('施設の解禁','Facility unlocks','たてものの かいきん')}</strong>
   <p>{L(`建設地を選べる施設：${info.ready}件`,`Facilities ready for a building site: ${info.ready}`,`たてる ばしょを えらべる たてもの：${info.ready}けん`)}
    {' · '}{info.next===null?L('全段階を解禁済み','All stages unlocked','ぜんぶ たてられるよ'):
    L(`次の段階まであと${info.next-info.progress.score}`,`${info.next-info.progress.score} points until the next stage`,`つぎまで あと ${info.next-info.progress.score}`)}</p>
   <small>{L('建物は自動で増えません。建てたいときに工作台で場所を選べます。景色のメモは解禁に影響しません。','Nothing is built automatically. Pick a site from the workshop when you are ready. Snapshot counts do not change unlocks.','たてものは かってに ふえないよ。こうさくだいで ばしょを えらぼう。けしきの メモで かいきんは かわらないよ。')}</small>
  </aside>
 </section>;
}
