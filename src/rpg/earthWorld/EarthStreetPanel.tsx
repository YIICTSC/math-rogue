import {useEffect,useRef,useState} from 'react';
import {earthGeo,type EarthProject,type EarthPoint} from './atlas';
import {loadStreetCatalog,STREET_PATH,streetDistance,type StreetCatalog,type StreetPhoto} from './streetDetails';
import {nearbyPhotos,requestStreetPhotos} from './streetPhoto';
type Labels=(ja:string,en:string,hi:string)=>string;
export function EarthStreetPanel({project,position,L,blocked,offline}:{project:EarthProject;position:EarthPoint;L:Labels;blocked?:boolean;offline?:boolean}){
 const [open,show]=useState(false),[pack,setPack]=useState<StreetCatalog>({details:[],photos:[]}),[online,setOnline]=useState<StreetPhoto[]>([]),[status,setStatus]=useState(''),[selected,setSelected]=useState(0),[broken,setBroken]=useState(false);
 const query=useRef<AbortController|null>(null),point=earthGeo(project,position)??project;
 const [origin,setOrigin]=useState(point),trigger=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null);
 useEffect(()=>()=>{query.current?.abort();},[]);
 useEffect(()=>{if(!open)return;let live=true;void loadStreetCatalog().then(p=>{if(live)setPack(p);});close.current?.focus();return()=>{live=false;};},[open]);
 function stop(){query.current?.abort();show(false);trigger.current?.focus();}
 const local=nearbyPhotos(pack.photos,origin),pictures=nearbyPhotos([...local,...online.filter(p=>!local.some(q=>q.source===p.source))],origin),image=pictures[Math.min(selected,Math.max(0,pictures.length-1))];
 const mapped=pack.details.filter(p=>streetDistance(p,origin)<240).sort((a,b)=>streetDistance(a,origin)-streetDistance(b,origin)).slice(0,12);
 const kind=(t:string)=>t==='signal'?L('信号機','Traffic signal','しんごうき'):t==='bus'?L('バス停','Bus stop','バスてい'):t==='lamp'?L('街灯','Street lamp','がいとう'):t==='bench'?L('ベンチ','Bench','ベンチ'):t==='sign'?L('道路標識','Road sign','どうろひょうしき'):t==='guide'?L('案内標識','Guidepost','あんないひょうしき'):L('施設','Place','しせつ');
 async function lookup(){
  if(query.current||offline)return;
  const ctl=new AbortController();query.current=ctl;setStatus('loading');setSelected(0);setBroken(false);
  try{const rows=await requestStreetPhotos(origin,ctl.signal);if(!ctl.signal.aborted){setOnline(rows);setStatus(rows.length?'ready':'none');}}
  catch(e){if(!ctl.signal.aborted)setStatus(e instanceof Error&&e.message==='cooldown'?'cooldown':'error');}
  finally{if(query.current===ctl)query.current=null;}
 }
 return <>
 <button ref={trigger} type="button" className="earth-street-button" disabled={blocked} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setOrigin(point);setSelected(0);setBroken(false);setOnline([]);setStatus('');show(true);}}>{L('📷 周辺の実写・地物','📷 Real sights','📷 まちの しゃしん')}</button>
 {open&&<section className="earth-street-overlay" role="dialog" aria-modal="true" aria-label={L('実際の風景と地物','Documentary streetscape','ほんとうの ふうけい')} onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')stop();}}>
  <header><h2>{L('実際の風景と地物','Real-world sights','ほんとうの ふうけい')}</h2><button type="button" ref={close} onClick={stop} aria-label={L('閉じる','Close','とじる')}>×</button></header>
  <div className="earth-street-body">
   <small>{origin.lat.toFixed(5)}, {origin.lon.toFixed(5)} · {L('ゲーム内の位置','Position in game','ゲームの ばしょ')}</small>
   <p>{L('実在する施設・標識の位置を地図から表示。看板・信号機の形と向きはモデルで、現地そのものではありません。','Mapped places and street furniture are real locations. In-game sign shapes and directions are modeled, not exact replicas or live conditions.','ちずに ある ばしょを ひょうじ。ゲームの かたちや むきは モデルです。')}</p>
   <h3>{L('周辺の実写写真','Nearby actual photographs','ちかくの しゃしん')} ({pictures.length})</h3>
   {image? <figure data-earth-street-photo={image.id}>
    {!broken?<img src={image.file?import.meta.env.BASE_URL+STREET_PATH+image.file:image.image} referrerPolicy="no-referrer" alt={image.name} onError={()=>setBroken(true)}/>:<p>{L('写真を読み込めませんでした。出典で確認できます。','Image unavailable. See source.','しゃしんを よめませんでした。')}</p>}
    <figcaption><strong>{image.name}</strong> · {Math.round(streetDistance(origin,image))}m
    <small>{image.provider==='kartaview'?L('道路からの実写','Street-level photograph','どうろの しゃしん'):L('位置情報付き実写・視点は現在地と異なります','Geotagged photo; viewpoint differs','ばしょの しゃしん・むきは ことなります')}{image.heading!==undefined?' · '+Math.round(image.heading)+'°':''}</small>
    <small>{image.title} — {image.artist} · <a href={image.licenseUrl} target="_blank" rel="noreferrer">{image.license}</a> · <a href={image.source} target="_blank" rel="noreferrer">{L('出典・原本','Original/source','しゅってん')}</a> {image.captured??''}</small></figcaption>
    <nav><button type="button" disabled={selected===0} onClick={()=>{setSelected(s=>Math.max(0,s-1));setBroken(false);}}>←</button><span>{selected+1}/{pictures.length}</span><button type="button" disabled={selected>=pictures.length-1} onClick={()=>{setSelected(s=>s+1);setBroken(false);}}>→</button></nav>
   </figure>:<p>{L('この付近の同梱写真はありません。対応する実写を検索できます。','No bundled photo nearby. Search available imagery.','ちかくの しゃしんは ありません。さがせます。')}</p>}
   <button type="button" className="earth-street-lookup" disabled={offline||status==='loading'} onClick={lookup}>{status==='loading'?L('検索中…','Searching…','さがしています…'):L('現地写真を追加検索','Search for more real photos','しゃしんを さがす')}</button>
   <small>{L('検索時のみゲームの座標をKartaView・Wikimediaに送信します。端末の現在地は取得しません。','Only a manual search sends game coordinates to KartaView / Wikimedia. No device GPS.','さがす ときだけ ゲームの ばしょを おくります。GPSは つかいません。')}</small>
   {status==='none'&&<p>{L('追加の実写は見つかりませんでした。','No additional verified imagery found.','ほかの しゃしんは ありません。')}</p>}
   {status==='error'&&<p>{L('外部の写真サイトに接続できませんでした。地図と同梱写真は引き続き利用できます。','External photo sources unavailable. Map and bundled images still work.','しゃしんの サイトに つながりませんでした。')}</p>}
   {status==='cooldown'&&<p>{L('検索の間隔を1分以上空けてください。','Allow one minute between searches.','1ぷん まってください。')}</p>}
   <h3>{L('地図に登録されている周辺の地物','Nearby mapped features','ちずに ある もの')}</h3>
   {mapped.length?<ul>{mapped.map(p=><li key={p.id}><a href={'https://www.openstreetmap.org/'+p.id} target="_blank" rel="noreferrer">{p.name||kind(p.kind)}</a><span>{kind(p.kind)}{p.placement==='guide-estimate'?' · '+L('地図上の代表位置','Guide point','めやす'):''} · {Math.round(streetDistance(origin,p))}m</span></li>)}</ul>:<p>{L('この付近には同梱地物点がありません。地図の地名案内は通常の地図データに基づきます。','No bundled feature points here. Location guides use ordinary map data.','ちかくの ちずの ものは ありません。')}</p>}
   <footer>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> (ODbL) · <a href="https://kartaview.org/terms" target="_blank" rel="noreferrer">KartaView</a> · <a href="https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia" target="_blank" rel="noreferrer">Wikimedia Commons</a></footer>
  </div>
 </section>}
 </>;
}
