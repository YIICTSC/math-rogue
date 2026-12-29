import React,{useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {addressKey,hash,isNight,townAt} from './world';
import type {Adventure} from './state';
import type {Local} from './ui';
import type {townDistricts} from './TownDistrictView';
import {QuarterResidentSvg} from './quarterActors';
import {FieldPad} from './FieldPad';

type Point={x:number;y:number};
const distance=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const base='sprites/frontier-quarter/';
const art=(id:string)=>assetUrl(base+'codex/webp/'+id+'.webp');
const frames={academy:0,grove:1,coast:2,alpine:3,ember:4,sky:5};
const slots=[[0,0],[-4,0],[4,0],[0,-5],[0,5],[-6,-6],[6,-6],[6,6],[-6,6]];
const skin={academy:'#86a974',grove:'#569574',coast:'#79b7aa',alpine:'#b6c5c4',ember:'#bb8361',sky:'#9d9dbf'};

export function CityField({s,t,groups,visit,shop,exit,pos,setPos}:{
 s:Adventure;t:Local;groups:ReturnType<typeof townDistricts>;visit:(id:string)=>void;
 shop:(id:'inn'|'market')=>void;exit:()=>void;pos:Point;setPos:(p:Point)=>void;
}){
 const [face,turn]=useState(1);
 const [overview,zoom]=useState(false);
 const seed=hash(addressKey(s.location)),night=isNight(s.time);
 const biome=townAt(s.location).biome;
 const districts=['square','market','inn','dining','homes',...Array.from({length:4},(_,i)=>'site-'+((seed+i)%4))];
 const sites=slots.map(([x,y],i)=>{
  const id=districts[i],group=groups.find(g=>g.id===id);
  const title=group?t(group.title):id==='market'?t(['交易所','Market','こうえきじょ']):t(['月灯りの宿','Inn','やど']);
  return {x:seed%2?x:-x,y,id,title,group};
 });
 const nearest=sites.slice().sort((a,b)=>distance(a,pos)-distance(b,pos))[0];
 const near=distance(nearest,pos)<=1;
 const river=(x:number,y:number)=>x===(seed%3===0?-2:2)&&y%5!==0&&Math.abs(y)!==6;
 const building=(x:number,y:number)=>sites.find(a=>a.x===x&&a.y===y&&a.id!=='square');
 const next=(d:number)=>({x:pos.x+[0,1,0,-1][d],y:pos.y+[-1,0,1,0][d]});
 function can(d:number){
  const {x,y}=next(d);
  return Math.max(Math.abs(x),Math.abs(y))<=9&&!river(x,y)&&!building(x,y);
 }
 const move=(d:number)=>{turn([3,0,1,2][d]);setPos(next(d))};
 const tiles=[];
 for(let x=-9;x<=9;x++)for(let y=-9;y<=9;y++){
  const u=(x-y)*36,v=(x+y)*18;
  if(!overview&&(Math.abs(u-(pos.x-pos.y)*36)>372||Math.abs(v-(pos.x+pos.y)*18)>300))continue;
  const road=x%6===0||y%5===0||Math.abs(y)===6||Math.abs(x)+Math.abs(y)<3;
  const water=river(x,y);
  const place=sites.find(a=>a.x===x&&a.y===y);
  const player=pos.x===x&&pos.y===y;
  tiles.push({x,y,u,v,road,water,place,player});
 }
 tiles.sort((a,b)=>a.v-b.v);
 const campaign=t(['市街を歩く','Walk the city','まちを あるく']);
 return <div data-city-field="" style={{display:'grid',gap:6,padding:6}}>
  <div className="sa-inline" style={{flexWrap:'wrap'}}>
   <strong>{t(townAt(s.location).name)} · {pos.x}, {pos.y}</strong>
   <button type="button" onClick={()=>zoom(!overview)}>{overview?campaign:t(['全景','Overview','ぜんけい'])}</button>
   <button type="button" onClick={exit}>{t(['広場に戻る','Return to square','ひろばに もどる'])}</button>
  </div>
  <svg viewBox={overview?'-710 -445 1420 820':[(pos.x-pos.y)*36-307,(pos.x+pos.y)*18-210,614,360].join(' ')}
   style={{width:'100%',height:'clamp(165px,47vh,510px)',background:night?'#162639':'#294c50',borderRadius:12}}
   aria-label={campaign} data-city-position={[pos.x,pos.y].join(',')}>
   <g opacity={night?.78:1}>
    {tiles.map(({x,y,u,v,water,road,player})=><g key={x+','+y} transform={'translate('+u+' '+v+')'}>
     <path d="M-36 0L0 -18 36 0 0 18Z" fill={water?'#3684a0':road?'#d4bc90':skin[biome]} stroke={player?'#ffed87':'#172d3533'} strokeWidth={player?4:1}/>
     {!water&&(river(x,y+1)||river(x,y-1))&&<path d="M-33 0L0 -16 33 0 0 16Z M-22 -5L10 11 M-11 -11L22 5" stroke="#80553a" strokeWidth={3} fill="#b78954"/>}
     {water?<path d="M-14 0l9 4 12-6" fill="none" stroke="#afede3"/>:road?<path d="M-18 -9l36 18M-18 9l36-18" stroke="#a28a6944"/>:
      <path d="M-8 4l-4-6m4 6 2-8m-2 8 6-4" stroke="#35573988" strokeWidth={2}/>}
    </g>)}
   </g>
   {tiles.map(({x,y,u,v,place,player,water,road})=>{
    const npc=place?.group?.people.find(p=>p.available);
    const frame=place?.id==='homes'?0:place?.id==='dining'?5:frames[biome];
    return <g key={x+','+y} transform={'translate('+u+' '+v+')'}>
     {place&&<>
      <ellipse rx={38} ry={16} fill="#1b292b55"/>
      {place.id==='inn'?<image x={-65} y={-121} width={130} height={130} href={art('codex/cx-000003')}/>:
       place.id!=='square'&&place.id!=='market'?
       <svg x={-75} y={-128} width={150} height={150} viewBox={[frame%3,Math.floor(frame/3),1,1].join(' ')} overflow="hidden">
        <image width={3} height={3} href={art('towns')}/>
       </svg>:
       <svg x={-55} y={-101} width={110} height={110} viewBox="0 0 1 1" overflow="hidden">
        <image width={2} height={2} href={art('wataame/wt-0000'+(place.id==='market'?10:64))}/>
       </svg>}
      {npc&&<g transform="translate(32 11)"><QuarterResidentSvg role={npc.resident.role} direction={1} carrier={65}/></g>}
     </>}
     {!place&&!road&&!water&&!player&&(x*17+y*23+seed)%7===0&&<svg x={-34} y={-61} width={68} height={68} viewBox="0 0 1 1" overflow="hidden"><image width={2} height={2} href={art('wataame/wt-0000'+(biome==='coast'?65:(x+y)%2?64:66))}/></svg>}
    </g>
   })}
   <ellipse cx={(pos.x-pos.y)*36} cy={(pos.x+pos.y)*18} rx={20} ry={9} fill="#fff1a9" stroke="#29443a" strokeWidth={2}/>
   <svg x={(pos.x-pos.y)*36-44} y={(pos.x+pos.y)*18-78} width={88} height={88} viewBox={[face%2,Math.floor(face/2),1,1].join(' ')} overflow="hidden">
    <image width={2} height={2} href={assetUrl(base+s.character.portrait+'.webp')}/>
   </svg>
   {sites.map(a=><g key={a.id} transform={'translate('+(a.x-a.y)*36+' '+((a.x+a.y)*18-111)+')'}>
    <rect x={-79} y={-18} width={158} height={30} rx={9} fill={near&&a.id===nearest.id?'#785218':'#142f37'} stroke="#ffe6a1"/>
    <text textAnchor="middle" y={4} fontSize={Math.min(17,146/Math.max(1,a.title.replace(/[ -~]/g,"").length+(a.title.match(/[ -~]/g)?.length??0)*.54))} fill="#fff4d8">{a.title}</text>
   </g>)}
  </svg>
  <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
   <FieldPad tag="city-step" t={t} can={can} move={move}/>
   <div style={{flex:'1 1 132px'}} aria-live="polite">
    <strong>{nearest.title}</strong>
    {near?<div className="sa-inline" style={{flexWrap:'wrap'}}>
     {nearest.id==='market'||nearest.id==='inn'?<button type="button" data-city-enter="" className="sa-primary" onClick={()=>shop(nearest.id==='market'?'market':'inn')}>{t(['入る','Enter','はいる'])}</button>:
     nearest.group?.people.length?nearest.group.people.map(p=><button key={p.resident.id} type="button" disabled={!p.available} onClick={()=>visit(p.resident.id)}>{t(p.resident.name)}</button>):<small>{t(['今は誰もいません','Nobody here now','いまは だれも いません'])}</small>}
    </div>:<p>{t(['施設の隣で入店・会話','Stand beside a site to enter or chat','となりで はなす'])}</p>}
   </div>
  </div>
 </div>
}
