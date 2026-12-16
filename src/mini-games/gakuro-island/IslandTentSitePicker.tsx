import React from 'react';
import {TentTree} from 'lucide-react';
import type {IslandPoint,IslandWorld} from './engine';
import './islandTentSite.css';

const terrainColor:Record<string,string>={
 grass:'#81bc80',sand:'#ecd499',sea:'#78b9bb',river:'#639fb9',bridge:'#865f42',plaza:'#e6b47c',path:'#d7b383',
};
const labels=[
 ['開始地点を選ぶ','地図か番号で場所を選ぼう。マイテントが立ち、その前から始まります。','場所','おすすめ','案内所','商店','開始地点の一覧','選択中'],
 ['Choose a starting spot','Pick a spot on the map or by number. Your tent goes there, and you start outside it.','Spot','Recommended','Guide hall','Market','Starting spot list','Selected'],
 ['はじめる ばしょを えらぶ','ちずか ばんごうで えらぼう。マイテントが たって、その まえから はじまるよ。','ばしょ','おすすめ','あんないじょ','おみせ','はじめる ばしょの いちらん','えらんだ ばしょ'],
] as const;
export default function IslandTentSitePicker({world,sites,value,lang,onChange}:{
 world:IslandWorld; sites:readonly IslandPoint[]; value:IslandPoint|undefined; lang:0|1|2; onChange:(site:IslandPoint)=>void;
}){
 const copy=labels[lang],hall=world.entities.find(e=>e.id==='hall'),shop=world.entities.find(e=>e.id==='shop');
 const width=Math.min(33,world.width),height=world.height;
 const isSelected=(p:IslandPoint)=>p.x===value?.x&&p.z===value?.z;
 return <fieldset className="island-tent-site" data-island-tent-site data-island-tent-choice={value&&value.x+','+value.z}>
   <legend><TentTree size={18} aria-hidden="true"/>{copy[0]}</legend>
   <p>{copy[1]}</p>
   <div className="island-start-picker-layout">
   <div className="island-tent-map" style={{aspectRatio:width+'/'+height}}>
    <svg viewBox={'0 0 '+width+' '+height} aria-hidden="true">
     {world.tiles.filter(tile=>tile.x<width).map(tile=><rect key={tile.x+','+tile.z} x={tile.x} y={tile.z} width="1" height="1" fill={terrainColor[tile.terrain]}/>)}
     {world.entities.filter(e=>e.x<width).map(e=><circle key={e.id} cx={e.x+.5} cy={e.z+.5} r={(e.kind==='hall'||e.kind==='shop') ? .44 : e.item ? .15 : .3} fill={e.kind==='hall'?'#5e4383':e.kind==='shop'?'#265e53':e.item?'#55775f':'#83593e'}/>)}
    </svg>
    {sites.map((p,i)=><button type="button" key={p.x+','+p.z} aria-pressed={isSelected(p)} aria-label={copy[2]+' '+(i+1)+(i===0?' ('+copy[3]+')':'')}
      title={copy[2]+' '+(i+1)} style={{left:100*(p.x+.5)/width+'%',top:100*(p.z+.5)/height+'%'}}
      data-island-tent-pin={p.x+','+p.z} onClick={()=>onChange(p)}>{i+1}</button>)}
   </div>
   <div className="island-tent-options" role="group" aria-label={copy[6]}>
    {sites.map((p,i)=><button type="button" key={p.x+','+p.z} aria-pressed={isSelected(p)}
      aria-label={copy[2]+' '+(i+1)+(i===0?' · '+copy[3]:'')}
      data-island-tent-option={p.x+','+p.z} onClick={()=>onChange(p)}>{i+1}</button>)}
   </div>
   </div>
   <div className="island-tent-legend">
    {hall&&<span className="island-tent-hall">{copy[4]}</span>}
    {shop&&<span className="island-tent-market">{copy[5]}</span>}
    {value&&<output aria-live="polite">{copy[7]}：{copy[2]} {sites.findIndex(isSelected)+1}{sites[0]&&isSelected(sites[0])?' · '+copy[3]:''}</output>}
   </div>
 </fieldset>;
}
