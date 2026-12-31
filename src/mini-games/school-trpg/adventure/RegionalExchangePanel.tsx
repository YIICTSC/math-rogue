import {useEffect,useRef,useState} from 'react';
import {BookOpen} from 'lucide-react';
import {EXCHANGE_AGENDAS,EXCHANGE_COPY,exchangeTargets,exchangeOrigins,localExchanges,exchangeStage,exchangeReady,exchangeCaption,type RegionalExchange,type RegionalExchangeAction} from './regionalExchange';
import {regionalStoryDeskAvailable,REGIONAL_STORIES,storyReader} from './regionalStories';
import {addressKey,dayAt,townAt,type Address} from './world';
import type {Adventure} from './state';
import type {CityVenue} from './cityVenueModel';
import type {Local,Send} from './ui';
import type {Text} from './content';

const title:Text=['地域の共同展示','Joint regional exhibition','ちいきの きょうどうてんじ'];
const labels:Record<'review'|'publish'|'visit',Text>={review:['展示案を相談する','Discuss the proposal','てんじあんを そうだん'],publish:['共同展示を公開する','Open both exhibitions','きょうどうてんじを こうかい'],visit:['学び手の感想を聞く','Hear the reader’s response','まなびての はなしを きく']};
const day=(n:number,t:Local)=>t(['第'+dayAt(n)+'日','Day '+dayAt(n),dayAt(n)+'にちめ']);
const shortTown=(p:Address,t:Local)=>t(townAt(p).name);
function PairCard({s,r,t,guideMap}:{s:Adventure;r:RegionalExchange;t:Local;guideMap?:(p:Address)=>void}){
 const done=r.publishedAt!==undefined,reviewed=r.reviewedAt!==undefined;
 const next=done?undefined:reviewed?r.source:r.destination;
 const nextDay=reviewed?r.reviewedAt!:r.proposedAt;
 return <article className="sa-memory" data-exchange-stage={done?'published':reviewed?'reviewed':'proposed'} style={{display:'grid',gap:6,overflowWrap:'anywhere'}}>
  <strong>{shortTown(r.source,t)} ↔ {shortTown(r.destination,t)}</strong>
  <small>{t(EXCHANGE_COPY[r.agenda].title)} · {done?t(['公開済み','Published','こうかいずみ']):reviewed?t(['相談済み','Agreed','そうだんずみ']):t(['提案済み','Proposed','ていあんずみ'])}</small>
  <div style={{display:'grid',gap:4}}>
   <span>{t(REGIONAL_STORIES[townAt(r.source).biome].title)} → {t(REGIONAL_STORIES[townAt(r.destination).biome].title)}</span>
   <small>{t(EXCHANGE_COPY[r.agenda].description)}</small>
  </div>
  {!done&&next&&<><p>{t(['次の訪問：','Next visit:','つぎに いく：'])} {shortTown(next,t)} · {t(storyReader(next).site)} · {t(['翌日以降','On or after','つぎの ひから'])} {day(nextDay+24,t)}</p>
   {guideMap&&<button type="button" data-exchange-guide={addressKey(next)} onClick={()=>guideMap(next)}>{t(['町への道順を確認','View route to the town','まちへの みちを みる'])}</button>}</>}
  {done&&([['source',r.source,r.sourceSeenAt],['destination',r.destination,r.destinationSeenAt]] as const).map(([side,p,seen])=><section key={side} data-exchange-reaction={side} style={{border:'1px solid #65856b',borderRadius:6,padding:6}}>
   <b>{shortTown(p,t)} · {t(storyReader(p).name)}</b>
   {seen!==undefined?<><small> · {day(seen,t)}</small><p>{t(exchangeCaption(s,r,p))}</p></>:
    <><p>{t(['公開翌日以降に現地で感想を聞けます。','Visit this reader from the day after publication.','こうかいの つぎの ひから まなびてに あおう。'])} {day(r.publishedAt!+24,t)}</p>
    {guideMap&&<button type="button" data-exchange-guide={addressKey(p)} onClick={()=>guideMap(p)}>{t(['町への道順を確認','View route to the town','まちへの みちを みる'])}</button>}</>}
  </section>)}
 </article>;
}
export function RegionalExchangeDesk({s,t,send,venue,cell,resident}:{s:Adventure;t:Local;send:Send;venue:CityVenue;cell:number;resident:string}){
 const targets=exchangeTargets(s),records=localExchanges(s),[chosen,setChosen]=useState(''),[open,setOpen]=useState(false),dialog=useRef<HTMLDialogElement>(null);
 const selection=targets.find(p=>addressKey(p)===chosen)??targets[0];
 useEffect(()=>{const d=dialog.current;if(open&&d&&!d.open)d.showModal();return ()=>{if(d?.open)d.close()}},[open]);
 if(!targets.length&&!records.length)return null;
 const proposal=(agenda:(typeof EXCHANGE_AGENDAS)[number]):RegionalExchangeAction|undefined=>selection?{type:'regional-exchange',operation:'propose',revision:s.revision,resident,venue,cell,target:selection,agenda}:undefined;
 return <>
  <button type="button" data-exchange-open onClick={()=>setOpen(true)} style={{gridColumn:'1/-1'}}>{t(title)}</button>
  {open&&<dialog ref={dialog} className="sa-panel" aria-label={t(title)} data-exchange-dialog onCancel={e=>{e.preventDefault();setOpen(false)}} style={{position:'fixed',inset:0,margin:'auto',width:'min(92vw,540px)',maxHeight:'min(82dvh,620px)',overflowY:'auto',overscrollBehavior:'contain',color:'#e9f3e1',background:'#203a36',border:'1px solid #d8bf75',borderRadius:9,padding:12,boxSizing:'border-box'}}>
   <header style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,background:'#203a36',zIndex:1}}>
    <strong><BookOpen size={16}/> {t(title)}</strong><button type="button" data-exchange-close style={{minHeight:36}} onClick={()=>setOpen(false)}>{t(['閉じる','Close','とじる'])}</button>
   </header>
   <section style={{display:'grid',gap:8,overflowWrap:'anywhere'}}>
    <p>{t(['後日談まで聞いた二つの地域から、相手の学び手と新しい共同展示を作ろう。金品の報酬はありません。','Connect two completed local stories in a new exhibition with both readers. No monetary or item reward.','あとの はなしまで きいた ふたつの ちいきで、きょうどうてんじを つくろう。おかねや ものの ごほうびは ないよ。'])}</p>
    {!regionalStoryDeskAvailable(s,resident,venue,cell)&&<p>{t(['営業時間内に学び手の隣へ移動してください。','Stand next to the reader during their working hours.','しごとじかんに まなびての となりへ いこう。'])}</p>}
    {selection&&<div style={{display:'grid',gap:5}}>
     <label>{t(['相手の町','Partner town','あいての まち'])}<select aria-label={t(['相手の町','Partner town','あいての まち'])} data-exchange-target value={addressKey(selection)} onChange={e=>setChosen(e.target.value)} style={{width:'100%'}}>{targets.map(p=><option value={addressKey(p)} key={addressKey(p)}>{shortTown(p,t)}</option>)}</select></label>
     {EXCHANGE_AGENDAS.map(a=>{const v=proposal(a);return <button key={a} type="button" data-exchange-propose={a} disabled={!v||!exchangeReady(s,v)} onClick={()=>v&&send(v)} style={{display:'grid',textAlign:'left',whiteSpace:'normal',gap:3,minHeight:44}}><b>{t(EXCHANGE_COPY[a].title)}</b><small>{t(EXCHANGE_COPY[a].description)} · 1h</small></button>})}
    </div>}
    {records.map(([key,r])=>{const op=exchangeStage(s,r);const a:RegionalExchangeAction|undefined=op?{type:'regional-exchange',operation:op,pair:key,revision:s.revision,resident,venue,cell}:undefined;
      return <section key={key} data-exchange-pair={key}><PairCard s={s} r={r} t={t}/>{a&&op&&<button type="button" data-exchange-action={op} disabled={!exchangeReady(s,a)} onClick={()=>send(a)} style={{minHeight:44,width:'100%'}}>{t(labels[op])} · 1h</button>}</section>})}
   </section>
  </dialog>}
 </>;
}
export function RegionalExchangeJournal({s,t,guideMap}:{s:Adventure;t:Local;guideMap?:(p:Address)=>void}){
 const records=Object.entries(s.fieldwork.regionalExchanges??{}),origins=exchangeOrigins(s);
 if(!records.length&&!origins.length)return null;
 return <details className="sa-panel" data-exchange-journal><summary><BookOpen size={16}/> {t(title)} · {records.length}</summary>
  {origins.length>0&&<div data-exchange-available style={{display:'grid',gap:6}}><p>{t(['二つの地域の後日談を記録したら、学び手の施設から共同展示を始められます。','With two regional afterwords recorded, start a joint exhibition at a reader’s workplace.','ふたつの あとの はなしを きろくしたら、まなびての ばしょで てんじを はじめよう。'])}</p>
   {guideMap&&origins.map(p=><button type="button" key={addressKey(p)} data-exchange-origin={addressKey(p)} onClick={()=>guideMap(p)}>{shortTown(p,t)} · {t(storyReader(p).site)} · {t(['道順を確認','View route','みちを みる'])}</button>)}</div>}
  <div style={{display:'grid',gap:8}}>{records.map(([key,r])=><section data-exchange-journal-pair={key} key={key}><PairCard s={s} r={r} t={t} guideMap={guideMap}/></section>)}</div>
 </details>;
}
