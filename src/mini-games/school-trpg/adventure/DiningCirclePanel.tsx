import React,{useState} from 'react';
import ScreenDialog from './ScreenDialog';
import {diningCircleView} from './diningCircle';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
export function DiningCirclePanel({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const v=diningCircleView(s),[picked,select]=useState<string[]>([]),[topic,choose]=useState(''),[open,show]=useState(false);
 const available=v.patrons.filter(p=>p.ready),eligible=picked.filter(id=>available.some(p=>p.resident.id===id));
 const selected=available.filter(p=>eligible.includes(p.resident.id)),topics=[...new Map(selected.map(p=>[p.topic[1],p.topic])).values()];
 const chosen=topics.find(p=>p[1]===topic)??topics[0];
 if(!v.open)return null;
 const title=t(['昼の趣味交流会','Lunchtime hobby circle','ひるの しゅみ こうりゅうかい']) as string;
 return <><button type="button" data-circle-open="" onClick={()=>{select([]);choose('');show(true)}}>{title}</button>{open&&<ScreenDialog title={title} t={t} close={()=>show(false)}><section data-dining-circle="" className="sa-memory" style={{display:'grid',gap:5}}>
  <small>{t(['弁当1個を分け、来客2人と趣味の話をします。選んだ話題の好きな人は親しさ＋2、もう1人は＋1。本日の会話枠を使用。','Share one hot meal with two diners and discuss a hobby. Those interested in the chosen topic gain +2 trust; others gain +1. Uses the daily chat slots.','おべんとう 1こを わけ、2にんと しゅみの はなし。すきな はなしは したしさ＋2、もう 1にんは＋1。きょうの はなしずみになるよ。'])}</small>
  <small>{t(['弁当','Hot meals','おべんとう'])} {s.goods.ration}/1 · {t(['交流会の記録','Past gatherings','こうりゅうの きろく'])} {v.record?.count??0}</small>
  <div className="sa-inline" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:4}}>
   {v.patrons.map(p=><button type="button" key={p.resident.id} data-circle-person={p.resident.id} aria-pressed={eligible.includes(p.resident.id)} disabled={!p.ready||!eligible.includes(p.resident.id)&&eligible.length>=2} onClick={()=>{select(eligible.includes(p.resident.id)?eligible.filter(id=>id!==p.resident.id):[...eligible,p.resident.id]);choose('')}} style={{whiteSpace:'normal',overflowWrap:'anywhere'}}>{t(p.resident.name)} · {t(p.topic)} · {p.trust}/8</button>)}
  </div>
  {topics.length>0&&<label className="sa-field">{t(['話題を選ぶ','Choose a topic','はなしを えらぶ'])}<select data-circle-topic="" value={chosen?.[1]??''} onChange={e=>choose(e.target.value)}>{topics.map(p=><option key={p[1]} value={p[1]}>{t(p)}</option>)}</select></label>}
  <button type="button" data-circle-share="" className="sa-primary" style={{position:'sticky',bottom:0,zIndex:2,minHeight:34}} disabled={!v.allowed||eligible.length!==2||!chosen} onClick={()=>{if(eligible.length===2&&chosen)send({type:'dining-circle',members:[eligible[0],eligible[1]],topic:chosen[1],revision:s.revision})}}>{t(['弁当を分けて話す','Share the meal and chat','おべんとうを わけて はなす'])} · 1h</button>
 </section></ScreenDialog>}</>;
}
