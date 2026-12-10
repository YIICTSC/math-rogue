import {IslandFieldReadingsWaveEight,type FieldWorksControls} from './IslandFieldReadingsWaveEight';
import {IslandFieldReadingsWaveSeven} from './IslandFieldReadingsWaveSeven';
import {IslandFieldReadingsWaveSix} from './IslandFieldReadingsWaveSix';
import {useState} from 'react';
import {getConditions,islandHomeEntrance,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {FIELD_TOOLS,FIELD_TOOL_IDS,FIELD_TOOL_WAVE_TWO,FIELD_TOOL_WAVE_THREE,FIELD_TOOL_WAVE_FOUR,FIELD_TOOL_WAVE_FIVE,FIELD_TOOL_WAVE_SIX,FIELD_TOOL_WAVE_SEVEN,FIELD_TOOL_WAVE_EIGHT,type FieldToolId} from './islandFieldToolCatalog';
import {IslandFieldReadingsWaveThree} from './IslandFieldReadingsWaveThree';
import {IslandFieldReadingsWaveFive} from './IslandFieldReadingsWaveFive';
import {IslandFieldReadingsWaveFour} from './IslandFieldReadingsWaveFour';
import {IslandFieldReadingsWaveTwo} from './IslandFieldReadingsWaveTwo';
import {compassLeg,minutesToMidnight,nextWeatherReading,probeShore,probeSoil,surveyBetween} from './islandFieldTools';

type Props={state:IslandState;world:IslandWorld;lang:0|1|2;marker:IslandPoint|null;setMarker:(p:IslandPoint|null)=>void;itemName:(id:string)=>string;fieldWorks?:FieldWorksControls};
export function IslandFieldToolPanel({state,world,lang,marker,setMarker,itemName,fieldWorks}:Props){
 const [selected,setSelected]=useState<FieldToolId|null>(null);
 const [destination,setDestination]=useState<'home'|'hall'|'shop'>('home');
 const tools=FIELD_TOOL_IDS.filter(id=>state.inventory[id]>0);
 if(!tools.length)return null;
 const id=selected&&tools.includes(selected)?selected:null;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const home=L('わが家','Home','わがや'),hall=L('案内所','Guide hall','あんないじょ'),shop=L('商店','Shop','しょうてん');
 const destinationLabel={home,hall,shop};
 const target=destination==='home'?islandHomeEntrance(world):world.entities.find(e=>e.id===destination);
 const conditions=getConditions(state);
 const {position}=state;
 const coord=({x,z}:IslandPoint)=>`(${x}, ${z})`;
 const dirs=(dx:number,dz:number)=>[
  dz?`${dz>0?L('南','S','みなみ'):L('北','N','きた')} ${Math.abs(dz)}`:'',
  dx?`${dx>0?L('東','E','ひがし'):L('西','W','にし')} ${Math.abs(dx)}`:'',
 ].filter(Boolean).join(' / ')||L('到着','Here','とうちゃく');
 const span=marker?surveyBetween(marker,position):null;
 const shore=id==='fieldSounder'?probeShore(world,position,state.customPonds):null;
 const beds=id==='fieldSoilMeter'?probeSoil(state):[];
 const forecast=id==='fieldBarometer'?nextWeatherReading(state):null;
 const weather={clear:L('晴れ','Clear','はれ'),cloudy:L('くもり','Cloudy','くもり'),rain:L('雨','Rain','あめ'),snow:L('雪','Snow','ゆき')};
 const season={spring:L('春','Spring','はる'),summer:L('夏','Summer','なつ'),autumn:L('秋','Autumn','あき'),winter:L('冬','Winter','ふゆ')};
 const water={pond:L('池','Pond','いけ'),sea:L('海','Sea','うみ'),river:L('川','River','かわ')};
 return <section className="island-home-upgrade" aria-label={L('島の調査道具','Island field tools','しまの ちょうさ どうぐ')} data-island-field-tools>
  <strong>{L('島の調査道具','Island field tools','しまの ちょうさ どうぐ')}</strong>
  <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>{tools.map(tool=><button type="button" key={tool} data-field-tool={tool} style={{minHeight:44}} aria-expanded={id===tool} onClick={()=>setSelected(id===tool?null:tool)}>{FIELD_TOOLS[tool].names[lang]}</button>)}</div>
  {id&&<div data-field-reading={id} aria-live="polite">
   {Object.hasOwn(FIELD_TOOL_WAVE_EIGHT,id)&&<IslandFieldReadingsWaveEight key={id} id={id as keyof typeof FIELD_TOOL_WAVE_EIGHT} state={state} world={world} lang={lang} itemName={itemName} controls={fieldWorks}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_SEVEN,id)&&<IslandFieldReadingsWaveSeven key={id} id={id as keyof typeof FIELD_TOOL_WAVE_SEVEN} state={state} world={world} lang={lang} itemName={itemName}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_SIX,id)&&<IslandFieldReadingsWaveSix key={id} id={id as keyof typeof FIELD_TOOL_WAVE_SIX} state={state} world={world} lang={lang} itemName={itemName}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_FIVE,id)&&<IslandFieldReadingsWaveFive key={id} id={id as keyof typeof FIELD_TOOL_WAVE_FIVE} state={state} lang={lang} itemName={itemName}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_FOUR,id)&&<IslandFieldReadingsWaveFour key={id} id={id as keyof typeof FIELD_TOOL_WAVE_FOUR} state={state} lang={lang} itemName={itemName}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_THREE,id)&&<IslandFieldReadingsWaveThree key={id} id={id as keyof typeof FIELD_TOOL_WAVE_THREE} state={state} lang={lang} directions={dirs} itemName={itemName}/>}
   {Object.hasOwn(FIELD_TOOL_WAVE_TWO,id)&&<IslandFieldReadingsWaveTwo key={id} id={id as keyof typeof FIELD_TOOL_WAVE_TWO} state={state} world={world} lang={lang} directions={dirs} itemName={itemName}/>}
   {id==='fieldCompass'&&<>
    <label>{L('行き先','Destination','いきさき')} <select value={destination} onChange={e=>setDestination(e.target.value as typeof destination)}>
     <option value="home">{home}</option><option value="hall">{hall}</option><option value="shop">{shop}</option>
    </select></label>
    {target&&<p>{destinationLabel[destination]}: {dirs(compassLeg(position,target).dx,compassLeg(position,target).dz)}</p>}
    <small>{L('地図上の方角です。道順ではありません。','Map bearing, not a walking route.','ちずの ほうがくだよ。あるく みちでは ないよ。')}</small>
   </>}
   {id==='fieldTape'&&<>
    <p>{marker?L('始点','Start','はじめ')+' '+coord(marker)+' → ':''}{L('現在地','Here','いま')+' '+coord(position)}</p>
    {span&&<p>{L('区画','Footprint','ひろさ')} {span.width} × {span.depth} = {span.area} {L('マス','tiles','マス')} · {L('直線距離','Straight-line distance','まっすぐの きょり')} {span.span.toFixed(1)}</p>}
    <button type="button" data-field-mark onClick={()=>setMarker({...position})}>{L('ここを始点にする','Mark this tile','ここから はかる')}</button>
    {marker&&<button type="button" onClick={()=>setMarker(null)}>{L('始点を消す','Clear mark','しるしを けす')}</button>}
    <p><small>{L('始点を付けたら移動して、もう一度メジャーを開きます。','Mark a tile, walk elsewhere, then open the tape again.','しるしを つけて あるき、もういちど メジャーを ひらこう。')}</small></p>
   </>}
   {forecast&&<p>{season[conditions.season]} · {weather[conditions.weather]} · {String(conditions.hour).padStart(2,'0')}:{String(conditions.minute).padStart(2,'0')}<br/>{L('日付が変わるまで（島の分）','Island minutes until midnight','つぎの ひまで（しまの ふん）')}: {minutesToMidnight(conditions)}<br/>{L('次の予報','Next forecast','つぎの よほう')}: {String(forecast.next.hour).padStart(2,'0')}:{String(forecast.next.minute).padStart(2,'0')} · {weather[forecast.next.weather]}</p>}
   {id==='fieldSounder'&&shore&&<>
    {shore.bridge&&<p>{L('現在地は橋です。','You are on a bridge.','ここは はしだよ。')}</p>}
    {shore.targets.length?<ul>{shore.targets.slice(0,4).map(({position:p,water:w})=><li key={coord(p)}>{water[w]} · {dirs(p.x-position.x,p.z-position.z)}</li>)}</ul>:<p>{L('3マス以内に水辺がありません。','No water within three tiles.','3マス いないに みずべは ないよ。')}</p>}
   </>}
   {id==='fieldSoilMeter'&&(beds.length?<ul>{beds.map(plot=><li key={plot.id}>{coord(plot)} {plot.crop?itemName(plot.crop):L('空き区画','Empty bed','あいている はたけ')}{plot.crop?' · '+(plot.stage==='ripe'?L('収穫できます','Ready to harvest','しゅうかく できるよ'):plot.wet?L('今日は水やり済み','Watered today','きょうは みずやり ずみ'):L('今日は水やり前','Not watered today','きょうは みずやり まえ')):''}</li>)}</ul>:<p>{L('畑のすぐそばで使います。','Move beside a garden bed to test it.','はたけの すぐ そばで つかうよ。')}</p>)}
  </div>}
 </section>;
}
