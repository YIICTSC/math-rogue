import React from 'react';
import {fieldPoint,grid} from './landscape';
import type {Local} from './ui';

export type TrailDestination={cell:number;name:string};
type Props={destinations:TrailDestination[];cell:number;selected:number|null;preview:number[];route:number[];t:Local;select:(cell:number|null)=>void;walk:(cell:number)=>void;stop:()=>void};
export function TrailNavigator({destinations,cell,selected,preview,route,t,select,walk,stop}:Props){
 const target=route.at(-1)??selected;
 const name=destinations.find(d=>d.cell===target)?.name??(target===null?'':t(['指定地点','Marked tile','しるしの ばしょ'])+' '+(grid(target).x-2)+','+(grid(target).y-2));
 return <div data-trail-navigator="" style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:6,padding:'5px 8px',background:'#1d3536',border:'1px solid #64877d',borderRadius:6}}>
 <strong style={{fontSize:12,color:'#c9e7d4'}}>{t(['道案内','Route guide','みちあんない'])}</strong>
 <label style={{display:'flex',alignItems:'center',gap:4,minWidth:0,flex:'1 1 180px'}}>
 <select data-trail-destination="" aria-label={t(['行き先','Destination','いきさき'])} value={selected??''} style={{width:'100%',minWidth:0,maxWidth:300}} onChange={e=>{const guide=e.currentTarget.closest('[data-trail-navigator]');select(e.currentTarget.value===''?null:Number(e.currentTarget.value));if(e.currentTarget.value)requestAnimationFrame(()=>guide?.scrollIntoView({block:'start',behavior:'instant'}));}}>
  <option value="">{t(['行き先を選ぶ','Choose a destination','いきさきを えらぶ'])}</option>
  {destinations.map(d=><option key={d.cell} value={d.cell}>{d.name}</option>)}
 </select></label>
 <button data-trail-follow="" type="button" disabled={selected===null||selected===cell||!preview.length||!!route.length} onClick={()=>selected!==null&&walk(selected)}>{t(['この道を歩く','Follow route','この みちを あるく'])}</button>
 {route.length>0&&<button type="button" data-trail-guide-stop="" onClick={stop}>{t(['停止','Stop','とまる'])}</button>}
 {target!==null&&<div aria-live="polite" data-trail-guide-status={route.length?'walking':target===cell?'arrived':preview.length?'preview':'blocked'} style={{fontSize:12,color:'#f1d7a2',flex:'1 0 100%'}}>
 {name} · {route.length?t(['移動中・残り','Walking · remaining','いどうちゅう・のこり'])+' '+route.length+t(['歩',' steps','ほ']):target===cell?t(['到着','Arrived','とうちゃく']):preview.length?preview.length+t(['歩・予定経路',' steps · planned route','ほ・よていの みち']):t(['通れる道がありません','No traversable route','とおれる みちが ない'])}
 </div>}
 </div>
}
export const TrailRouteLine=React.memo(function TrailRouteLine({cell,steps,destination,walking,overview}:{cell:number;steps:number[];destination:number|null;walking:boolean;overview:boolean}){
 if(!steps.length||destination===null)return null;
 const points=[cell,...steps].map(i=>{const {x,y}=fieldPoint(i);return x+','+y}).join(' ');
 const p=fieldPoint(destination);
 return <g pointerEvents="none" aria-hidden="true" data-trail-route-line={walking?'walking':'preview'}>
 <polyline points={points} fill="none" stroke="#10252a" strokeWidth={overview?24:10} strokeLinejoin="round" strokeLinecap="round" opacity={.9}/>
 <polyline points={points} fill="none" stroke={walking?'#ffe6a2':'#80e8e3'} strokeWidth={overview?13:5} strokeDasharray={walking?undefined:overview?'28 14':'10 9'} strokeLinejoin="round" strokeLinecap="round"/>
 <g transform={'translate('+p.x+' '+p.y+') scale('+(overview?2.5:1)+')'}><ellipse rx={26} ry={12} fill="#203337" stroke="#ffe6a2" strokeWidth={3}/>
 <path d="M0 0V-44L24 -34L0 -25" stroke="#152e34" fill="#ffe6a2" strokeWidth={4} strokeLinejoin="round"/></g>
 </g>;
});
