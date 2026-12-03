import React,{useMemo} from 'react';
import {Flower2,Landmark,Route,Sprout,TentTree} from 'lucide-react';
import type {IslandState} from './engine';
import {islandCheckup} from './islandCheckupStats';

export function IslandCheckup({state,lang}:{state:IslandState;lang:0|1|2}) {
  const info=useMemo(()=>islandCheckup(state),[state]);
  const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
  const cards=[
    {id:'paths',Icon:Route,label:L('手づくりの道','Paths you made','つくった みち'),value:info.paths,detail:L(`道の種類：${info.pathStyles}`,`Path styles: ${info.pathStyles}`,`みちの しゅるい：${info.pathStyles}`),hint:L('地図から道づくりを始められます。','Use the map to start making paths.','ちずから みちづくりが できるよ。')},
    {id:'neighbors',Icon:Flower2,label:L('仲よくなった住民','Neighbors you know','なかよくなった じゅうみん'),value:`${info.neighbors} / ${info.neighborTotal}`,hint:L('住民を見かけたら、話しかけてみよう。','Say hello when you see a neighbor.','じゅうみんに あったら はなしかけて みよう。')},
    {id:'museum',Icon:Landmark,label:L('博物館に寄贈した種類','Kinds donated to the museum','はくぶつかんに おくった しゅるい'),value:`${info.donations} / ${info.donationTotal}`,hint:L('見つけた生き物や化石を展示できます。','Show your wildlife finds and fossils at the museum.','いきものや かせきを てんじ できるよ。')},
    {id:'farming',Icon:Sprout,label:L('作物を育てている畑','Garden plots in use','そだてている はたけ'),value:`${info.planted} / ${info.plotTotal}`,hint:L('畑で種をまいて、水をあげよう。','Sow seeds and water them in the garden.','はたけで たねを まいて おみずを あげよう。')},
    {id:'landscape',Icon:TentTree,label:L('屋外に置いた設備','Fixtures placed outdoors','そとに おいた どうぐ'),value:info.outdoorFixtures,
      detail:<>{L('屋外の種類','Outdoor types','そとの しゅるい')}：<span data-island-checkup="outdoor-types">{info.outdoorFixtureTypes}</span>
        <br/>{L('部屋に置いた家具','Furniture in your room','へやに おいた かぐ')}：<span data-island-checkup="home">{info.furnishings}</span></>,
      hint:info.outdoorFixtures===0?L('地図の「屋外設備」から、好きな場所を飾ってみよう。','Try decorating a spot using Outdoor fixtures on the map.','ちずの「そとの どうぐ」から、すきな ばしょを かざってみよう。'):undefined},
  ];
  return <section className="island-checkup" aria-label={L('島の暮らしメモ','Island life snapshot','しまの くらしメモ')}>
    <h3>{L('島の暮らしメモ','Island life snapshot','しまの くらしメモ')}</h3>
    <p>{L('今の島のようすです。点数や順位はありません。好きなことから楽しもう。','A look at your island today. No scores or rankings. Explore at your own pace.','いまの しまの ようすだよ。てんすうや じゅんいは ないよ。すきなことから たのしもう。')}</p>
    <ul>{cards.map(({id,Icon,label,value,detail,hint})=><li key={id}>
      <Icon size={19} aria-hidden="true"/><div><span>{label}</span>{detail&&<small>{detail}</small>}<small>{hint}</small></div><strong data-island-checkup={id}>{value}</strong>
    </li>)}</ul>
  </section>;
}
