import React,{useMemo} from 'react';
import {Flower2,Landmark,Mountain,Route,Sprout,TentTree} from 'lucide-react';
import type {IslandState} from './engine';
import {islandCheckup} from './islandCheckupStats';

export function IslandCheckup({state,lang}:{state:IslandState;lang:0|1|2}) {
  const info=useMemo(()=>islandCheckup(state),[state]);
  const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
  const cards=[
    {id:'park-days',Icon:Flower2,label:L('公園を片付けた日','Park cleanup days','こうえんを かたづけた ひ'),value:info.parkCleanupDays,hint:L('東地区の公園で、気が向いた日に片付けに参加できます。','Help tidy the east district park whenever you like.','ひがしの こうえんで、すきな ひに おかたづけが できるよ。')},
    {id:'paths',Icon:Route,label:L('手づくりの道','Paths you made','つくった みち'),value:info.paths,detail:L(`道の種類：${info.pathStyles}`,`Path styles: ${info.pathStyles}`,`みちの しゅるい：${info.pathStyles}`),hint:L('地図から道づくりを始められます。','Use the map to start making paths.','ちずから みちづくりが できるよ。')},
    {id:'neighbors',Icon:Flower2,label:L('仲よくなった住民','Neighbors you know','なかよくなった じゅうみん'),value:`${info.neighbors} / ${info.neighborTotal}`,hint:L('住民を見かけたら、話しかけてみよう。','Say hello when you see a neighbor.','じゅうみんに あったら はなしかけて みよう。')},
    {id:'museum',Icon:Landmark,label:L('博物館に寄贈した種類','Kinds donated to the museum','はくぶつかんに おくった しゅるい'),value:`${info.donations} / ${info.donationTotal}`,hint:L('見つけた生き物や化石を展示できます。','Show your wildlife finds and fossils at the museum.','いきものや かせきを てんじ できるよ。')},
    {id:'farming',Icon:Sprout,label:L('作物を育てている畑','Garden plots in use','そだてている はたけ'),value:`${info.planted} / ${info.plotTotal}`,hint:L('畑で種をまいて、水をあげよう。','Sow seeds and water them in the garden.','はたけで たねを まいて おみずを あげよう。')},
    ...(info.greenhousePlanted===null?[]:[{id:'greenhouse',Icon:Sprout,label:L('温室で育てている畑','Greenhouse beds in use','おんしつで そだてている はたけ'),
      value:`${info.greenhousePlanted} / ${info.greenhouseTotal}`,hint:L('案内所の温室で育てた作物です。','Crops growing in the guide hall greenhouse.','あんないじょの おんしつで そだてた さくもつだよ。')}]),
    {id:'landscape-works',Icon:Mountain,label:L('島づくりの足あと','Island works','しまづくりの あしあと'),
      value:undefined,
      detail:<dl className="island-checkup-works">
        <dt>{L('自作の橋','Built bridges','つくった はし')}</dt><dd data-island-checkup="bridges">{info.bridges}</dd>
        <dt>{L('池のマス','Pond tiles','いけの マス')}</dt><dd data-island-checkup="ponds">{info.ponds}</dd>
        <dt>{L('水路のマス','Channel tiles','すいろの マス')}</dt><dd data-island-checkup="channelTiles">{info.channelTiles}</dd>
        <dt>{L('石造りの滝','Stone waterfalls','いしの たき')}</dt><dd data-island-checkup="waterfalls">{info.waterfalls}</dd>
        <dt>{L('高台のマス','Highland tiles','たかだいの マス')}</dt><dd data-island-checkup="highlands">{info.highlands}</dd>
        <dt>{L('坂','Ramps','さか')}</dt><dd data-island-checkup="ramps">{info.ramps}</dd>
        <dt>{L('階段','Stairs','かいだん')}</dt><dd data-island-checkup="stairs">{info.stairs}</dd>
      </dl>,
      hint:L('島に最初からある橋や地形は数えていません。','The island’s original bridges and terrain are not counted.','はじめから ある はしや ちけいは かぞえて いないよ。')},
    {id:'landscape',Icon:TentTree,label:L('屋外に置いた設備','Fixtures placed outdoors','そとに おいた どうぐ'),value:info.outdoorFixtures,
      detail:<>{L('屋外の種類','Outdoor types','そとの しゅるい')}：<span data-island-checkup="outdoor-types">{info.outdoorFixtureTypes}</span>
        <br/>{L('部屋に置いた家具','Furniture in your room','へやに おいた かぐ')}：<span data-island-checkup="home">{info.furnishings}</span></>,
      hint:info.outdoorFixtures===0?L('地図の「屋外設備」から、好きな場所を飾ってみよう。','Try decorating a spot using Outdoor fixtures on the map.','ちずの「そとの どうぐ」から、すきな ばしょを かざってみよう。'):undefined},
  ];
  const directions=[
    {id:'connections',isMade:info.landscapeProgress.connections,label:L('行き来しやすい島','Paths between places','いきき しやすい しま'),idea:L('橋や坂、階段で行き先をつなげる。','Connect places with a bridge, ramp or stairway.','はしや さか、かいだんで ばしょを つなごう。')},
    {id:'terrain',isMade:info.landscapeProgress.shapedTerrain,label:L('景色が変わる島','A changing landscape','けしきが かわる しま'),idea:L('池や高台をつくり、景色を変える。','Shape the scenery with a pond or highland.','いけや たかだいで けしきを かえよう。')},
    {id:'space',isMade:info.landscapeProgress.designedSpace,label:L('過ごしたくなる島','Places to spend time','すごしたくなる しま'),idea:L('小道と屋外設備でくつろげる場所を飾る。','Combine a path and outdoor fixture to make a spot of your own.','こみちと そとの どうぐで ばしょを かざろう。')},
  ];
  return <section className="island-checkup" aria-label={L('島の暮らしメモ','Island life snapshot','しまの くらしメモ')}>
    <h3>{L('島の暮らしメモ','Island life snapshot','しまの くらしメモ')}</h3>
    <p>{L('今の島のようすです。点数や順位はありません。好きなことから楽しもう。','A look at your island today. No scores or rankings. Explore at your own pace.','いまの しまの ようすだよ。てんすうや じゅんいは ないよ。すきなことから たのしもう。')}</p>
    <ul>{cards.map(({id,Icon,label,value,detail,hint})=><li key={id}>
      <Icon size={19} aria-hidden="true"/><div><span>{label}</span>{detail&&(id==='landscape-works'?detail:<small>{detail}</small>)}<small>{hint}</small></div>{value!==undefined&&<strong data-island-checkup={id}>{value}</strong>}
    </li>)}</ul>
    <div className="island-checkup-ideas">
      <h4>{L('次の島づくりのヒント','Ideas for your island','つぎの しまづくりの ヒント')}</h4>
      <ul>{directions.map(({id,isMade,label,idea})=><li key={id} data-island-landscape-idea={id} data-has-example={String(isMade)}>
        <div><span>{label}</span><small>{idea}</small></div>
        <small>{isMade?L('作った記録あり','On your island','つくった きろく あり'):L('つくり方の例','An idea to try','つくりかたの れい')}</small>
      </li>)}</ul>
    </div>
  </section>;
}
