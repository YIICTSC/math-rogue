import React,{useEffect,useRef,useState} from 'react';
import {createIslandVisitPreview,type IslandVisitPreview} from './islandVisitPreview';
import {readIslandVisitWire,visitRecord,VISIT_CODE,VISIT_SESSION} from './islandVisitWire';
import type {IslandWorld,Terrain} from './engine';
import {GARDEN_PROOF,nextGardenAction,readGardenView,type GardenView} from './islandSharedGarden';
import './islandVisitPanel.css';

const endpoint=import.meta.env.DEV&&import.meta.env.VITE_ISLAND_VISIT_DEV==='1'?String(import.meta.env.VITE_ISLAND_VISIT_DEV_ENDPOINT??''):'';
export const islandVisitDevAvailable=/^ws:\/\/127\.0\.0\.1:\d{1,5}\/island-visit-dev$/.test(endpoint);
type Status='idle'|'connecting'|'host'|'waiting'|'view'|'paused'|'offline'|'closed'|'denied';
type Session={role:'host'|'guest';code:string;token:string;expiresAt:number};
type Seat={id:number;approved:boolean;connected:boolean};
const recoveryKey='island-visit-dev:shared-garden';
function readRecovery(){try{const v=sessionStorage.getItem(recoveryKey);return v&&GARDEN_PROOF.test(v)?v:null;}catch{return null;}}
const colors:Record<Terrain,string>={grass:'#7eb263',sand:'#e6cc86',sea:'#478ea7',river:'#64bbd6',bridge:'#ab754b',plaza:'#c5ab84',path:'#d7b282'};

export function IslandVisitPanel({world,lang}:{world:Pick<IslandWorld,'width'|'height'|'tiles'>;lang:0|1|2}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [state,setState]=useState<Status>('idle'),[code,setCode]=useState(''),[approved,setApproved]=useState(false);
 const [session,setSession]=useState<Session|null>(null),[roster,setRoster]=useState<Seat[]>([]),[map,setMap]=useState<IslandVisitPreview|null>(null);
 const [cooperative,setCooperative]=useState(false),[recovery,setRecovery]=useState(readRecovery);
 const [garden,setGarden]=useState<GardenView|null>(null),[pending,setPending]=useState(false),[gardenResult,setGardenResult]=useState('');
 const clearGarden=()=>{setGarden(null);setPending(false);setGardenResult('');};
 const sock=useRef<WebSocket|null>(null),key=useRef<Session|null>(null);
 const close=()=>{const s=sock.current;sock.current=null;s?.close();};
 useEffect(()=>()=>{const s=sock.current;sock.current=null;key.current=null;s?.close();},[]);
 function reset(status:Status){setState(status);setMap(null);setRoster([]);setSession(null);key.current=null;setApproved(false);clearGarden();}
 function connect(request:object){
  if(!islandVisitDevAvailable)return;
  close();setMap(null);setRoster([]);clearGarden();setState('connecting');
  const s=new WebSocket(endpoint);sock.current=s;
  s.onopen=()=>{if(sock.current===s)s.send(JSON.stringify(request));};
  s.onmessage=e=>{
   if(sock.current!==s||typeof e.data!=='string')return;
   let d:Record<string,unknown>|null=null;try{d=visitRecord(JSON.parse(e.data));}catch{}
   if(!d)return;
   if(d.type==='session'&&(d.role==='host'||d.role==='guest')&&typeof d.code==='string'&&VISIT_CODE.test(d.code)&&typeof d.token==='string'&&VISIT_SESSION.test(d.token)&&typeof d.expiresAt==='number'){
    const next={role:d.role,code:d.code,token:d.token,expiresAt:d.expiresAt} as const;
    key.current=next;setSession(next);setState(d.role==='host'?'host':'waiting');
    if(d.role==='host'&&typeof d.recovery==='string'&&GARDEN_PROOF.test(d.recovery)){
     setRecovery(d.recovery);try{sessionStorage.setItem(recoveryKey,d.recovery);}catch{}
    }
   }
   if(d.type==='roster'&&key.current?.role==='host'&&Array.isArray(d.guests))setRoster(d.guests.filter((x):x is Seat=>!!x&&Number.isSafeInteger(x.id)&&typeof x.approved==='boolean'&&typeof x.connected==='boolean').slice(0,3));
   if(d.type==='view'&&key.current?.role==='guest'){
    const next=readIslandVisitWire(d.map);setMap(next);setState(next?'view':'denied');
   }
   if((d.type==='waiting'||d.type==='paused')&&key.current?.role==='guest'){setMap(null);clearGarden();setState(d.type);}
   if(d.type==='garden'&&key.current){const next=readGardenView(d.board);if(next)setGarden(current=>!current||next.rev>=current.rev?next:current);}
   if(d.type==='garden-result'&&typeof d.result==='string'){setPending(false);setGardenResult(d.result);}
   if(d.type==='closed'){reset('closed');close();}
   if(d.type==='denied'){reset('denied');close();}
  };
  s.onclose=()=>{if(sock.current===s){sock.current=null;setMap(null);setRoster([]);clearGarden();setState('offline');}};
 }
 const send=(data:object)=>{const s=sock.current;if(s?.readyState===WebSocket.OPEN)s.send(JSON.stringify(data));};
 const begin=()=>{
  if(!approved)return;const create=createIslandVisitPreview(world);
  if(create)connect({type:'open',confirmed:true,map:create,sharedGarden:cooperative});else reset('denied');
 };
 function actGarden(i:number){
  if(!garden||pending||!globalThis.crypto?.randomUUID)return;
  setPending(true);setGardenResult('');send({type:'garden-act',command:{id:crypto.randomUUID(),rev:garden.rev,plot:i,action:nextGardenAction(garden.plots[i])}});
 }
 const busy=Boolean(session)||state==='connecting';
 const normalized=code.trim().toUpperCase();
 return <details className="island-visit-dev" data-island-visit-dev>
  <summary>{L('島への招待（開発版）','Island visits (development)','しまへ しょうたい（かいはつばん）')}</summary>
  <p>{L('許可した人だけが地形を見られます。名前、持ち物、学びの記録は共有しません。','Only approved guests can see the terrain. Names, items and learning records are not shared.','きょかした ひとだけが ちけいを みられます。なまえ、もちもの、まなびの きろくは わたしません。')}</p>
  {!busy&&<><label className="island-visit-consent"><input data-visit-consent type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{L('地形だけの見学を許可する','Allow a terrain-only visit','ちけいだけの けんがくを ゆるす')}</label>
   <button type="button" data-visit-open disabled={!approved} onClick={begin}>{L('招待コードを作る','Create invite code','しょうたいコードを つくる')}</button>
   <label className="island-visit-consent"><input data-visit-garden-opt type="checkbox" disabled={!approved} checked={cooperative} onChange={e=>setCooperative(e.target.checked)}/>{L('共同の練習畑も開く','Add a shared practice garden','いっしょに つかう れんしゅうばたけも ひらく')}</label>
   {recovery&&<button type="button" data-visit-garden-restore disabled={!approved} onClick={()=>connect({type:'restore-garden',confirmed:true,proof:recovery})}>{L('前の練習畑を再開','Reopen the previous garden','まえの れんしゅうばたけを つづける')}</button>}
   <form onSubmit={e=>{e.preventDefault();if(VISIT_CODE.test(normalized))connect({type:'request',code:normalized});}}>
    <label>{L('招待コード','Invite code','しょうたいコード')}<input data-visit-code-input value={code} maxLength={16} onChange={e=>setCode(e.target.value)} autoComplete="off" spellCheck={false}/></label>
    <button type="submit" data-visit-request disabled={!VISIT_CODE.test(normalized)}>{L('見学を申し込む','Request a visit','けんがくを もうしこむ')}</button>
   </form></>}
  {state==='host'&&session&&<>
   <p><strong>{L('招待コード','Invite code','しょうたいコード')}: <output data-visit-code>{session.code}</output></strong></p>
   <ul>{roster.map(p=><li key={p.id} data-visit-seat={p.id}>
    {L('訪問者','Guest','ほうもんしゃ')} {p.id} · {p.connected?(p.approved?L('見学中','Visiting','けんがくちゅう'):L('承認待ち','Awaiting approval','きょかまち')):L('再接続待ち','Waiting for reconnection','つなぎなおしを まっています')}
    <span>{!p.approved&&p.connected&&<button type="button" data-visit-approve onClick={()=>send({type:'approve',id:p.id})}>{L('承認','Approve','きょかする')}</button>}
    <button type="button" data-visit-remove onClick={()=>send({type:'remove',id:p.id})}>{L('取り消す','Revoke','とりけす')}</button></span>
   </li>)}</ul>
   <button type="button" data-visit-close onClick={()=>send({type:'close'})}>{L('招待を終了','Close invitation','しょうたいを おわる')}</button>
  </>}
  {map&&state==='view'&&<svg data-visit-map aria-label={L('訪問先の地形','Visited island terrain','ほうもんさきの ちけい')} role="img" viewBox={`0 0 ${map.width} ${map.height}`} shapeRendering="crispEdges">
   {map.terrain.map((t,i)=><rect key={i} x={i%map.width} y={Math.floor(i/map.width)} width="1" height="1" fill={colors[t]}/>)}
  </svg>}
  {garden&&(state==='host'||state==='view')&&<section className="island-visit-garden" data-visit-garden={garden.rev} aria-label={L('共同の練習畑','Shared practice garden','いっしょに つかう れんしゅうばたけ')}>
   <h3>{L('共同の練習畑','Shared practice garden','いっしょに つかう れんしゅうばたけ')}</h3>
   <p>{L('種まき、水やり、収穫を分担できます。自分の島の畑や持ち物は変わりません。','Take turns planting, watering and harvesting. Your own island and items stay unchanged.','たねまき、みずやり、しゅうかくを いっしょに。じぶんの しまや もちものは かわりません。')}</p>
   <p aria-live="polite" data-visit-garden-harvest={garden.harvest}>{L('みんなで収穫','Harvested together','みんなで しゅうかく')} <strong>{garden.harvest}</strong></p>
   <div className="island-visit-garden-grid">{garden.plots.map((plot,i)=><div key={i} data-visit-plot={i} data-plot-state={plot}>
    <span aria-hidden="true">{plot==='empty'?'🟫':plot==='planted'?'🌱':'🥕'} </span>
    <span>{L('区画','Plot','くかく')} {i+1}</span>
    <button type="button" data-visit-garden-act disabled={pending} onClick={()=>actGarden(i)}>{
     plot==='empty'?L('種をまく','Plant','たねを まく'):
     plot==='planted'?L('水をやる','Water','みずを やる'):L('収穫する','Harvest','しゅうかくする')}</button>
   </div>)}</div>
   {gardenResult==='storage'&&<p role="status">{L('保存できなかったので、畑は変えていません。','Could not save. The garden did not change.','ほぞんできなかったので、はたけは かわっていません。')}</p>}
   {gardenResult==='stale'&&<p role="status">{L('先に誰かが作業しました。新しい状態から続けてください。','Someone worked first. Continue from the latest garden.','さきに だれかが さぎょうしました。あたらしい はたけで つづけてね。')}</p>}
   {gardenResult==='limit'&&<p role="status">{L('この試遊の作業上限に達しました。','This trial reached its action limit.','この おためしで できる さぎょうの かずに たっしました。')}</p>}
  </section>}
  {session?.role==='guest'&&state!=='offline'&&<button type="button" data-visit-leave onClick={()=>send({type:'leave'})}>{L('見学をやめる','Leave visit','けんがくを やめる')}</button>}
  {state==='offline'&&session&&<><button type="button" data-visit-resume onClick={()=>connect({type:'resume',code:session.code,token:session.token})}>{L('つなぎ直す','Reconnect','つなぎなおす')}</button>
   <button type="button" onClick={()=>reset('idle')}>{L('戻る','Back','もどる')}</button></>}
  <p role="status" data-visit-state={state}>{
   state==='waiting'?L('ホストの承認を待っています。','Waiting for the host to approve.','ホストの きょかを まっています。'):
   state==='view'?(garden?L('島の地形は見るだけ。共同の練習畑でいっしょに作業できます。','The island terrain is read-only. You can work together in the practice garden.','しまの ちけいは みるだけ。れんしゅうばたけで いっしょに さぎょうできます。'):L('地形の見学中です。編集はできません。','Viewing terrain only. Editing is unavailable.','ちけいを みています。へんしゅうは できません。')):
   state==='paused'?L('ホストがつなぎ直すまで地形を非表示にします。','Terrain is hidden while the host reconnects.','ホストが つなぎなおすまで、ちけいを かくします。'):
   state==='host'?L('コードを友だちに伝え、申し込みが届いたら承認してください。','Share the code with a friend and approve their request when it arrives.','コードを ともだちに つたえ、もうしこみが きたら きょかしてね。'):
   state==='connecting'?L('接続中…','Connecting…','せつぞくちゅう…'):
   state==='offline'?L('接続が切れました。','Disconnected.','せつぞくが きれました。'):
   state==='closed'?L('招待または見学が終了しました。','The invitation or visit has ended.','しょうたい・けんがくが おわりました。'):
   state==='denied'?L('この招待では見学できません。コードとホストの状況を確認してください。','This visit is unavailable. Check the code and the host’s status.','この しょうたいでは けんがく できません。'):''
  }</p>
 </details>;
}
