import {useRef,useState} from 'react';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitPreview} from './islandVisitPreview';
import {createIslandVisitSnapshotLink} from './islandVisitSnapshot';
import './islandVisitSnapshot.css';

type Lang=0|1|2;
type Scope='near'|'around';
const palette={grass:'#7eb774',sand:'#f2d596',sea:'#4a93c1',river:'#78bbd9',bridge:'#be8b58',plaza:'#d7c7a9',path:'#ce9b67'};

export default function IslandVisitSnapshotHost({lang,project}:{lang:Lang;project:()=>IslandVisitHostGeometry|null}){
 const t=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [draft,setDraft]=useState<{scope:Scope;map:IslandVisitPreview|null}|null>(null);
 const [agree,setAgree]=useState(false),[link,setLink]=useState(''),[copied,setCopied]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 function choose(scope:Scope|''){
  if(!scope){setDraft(null);}else{
   const geometry=project();setDraft({scope,map:geometry?createIslandVisitHostPreview(geometry,scope):null});
  }
  setAgree(false);setLink('');setCopied(false);
 }
 function make(){
  if(!agree||!draft?.map)return;
  const url=createIslandVisitSnapshotLink(draft.map,window.location.href);
  if(url){setCopied(false);setLink(url);}
 }
 async function copy(){
  if(!link)return;
  try{await navigator.clipboard.writeText(link);setCopied(true);}
  catch{input.current?.focus();input.current?.select();}
 }
 return <details className="island-visit-snapshot-host" onToggle={event=>{
  if(!event.currentTarget.open){setDraft(null);setAgree(false);setLink('');setCopied(false);}
 }}>
  <summary>{t('見学リンクをつくる','Make a visit link','けんがくリンクを つくる')}</summary>
  <p>{t('選んだ範囲の地形だけを、その時点の記録として見せられます。同時プレイではなく、建物・持ち物・名前は共有されません。','Share only a copy of the terrain in the area you select. This is not live multiplayer. Buildings, belongings and names are not shared.','えらんだ ちけいだけを みせられるよ。いっしょに あそぶ きのうでは ないよ。なまえや もちものは みえないよ。')}</p>
  <label>{t('見せる範囲','Terrain to share','みせる はんい')}
   <select value={draft?.scope??''} onChange={event=>{const v=event.currentTarget.value;choose(v==='near'||v==='around'?v:'');}}>
    <option value="">{t('範囲を選ぶ','Choose an area','はんいを えらぶ')}</option>
    <option value="near">{t('近く（最大7×7）','Nearby (up to 7×7)','ちかく（7×7まで）')}</option>
    <option value="around">{t('周辺（最大13×13）','Surrounding (up to 13×13)','まわり（13×13まで）')}</option>
   </select>
  </label>
  {draft?.map?<figure className="island-visit-snapshot-preview">
   <svg viewBox={`0 0 ${draft.map.width} ${draft.map.height}`} aria-label={t('共有する地形のプレビュー','Preview of the terrain to share','みせる ちけいの みほん')} role="img">
    {draft.map.terrain.map((tag,i)=><rect key={i} x={i%draft.map!.width} y={Math.floor(i/draft.map!.width)} width="1" height="1" fill={palette[tag]}/>)}
   </svg>
   <figcaption>{draft.map.width} × {draft.map.height}</figcaption>
  </figure>:draft&&<p role="status">{t('この範囲の地形を用意できません。','This terrain area is unavailable.','ちけいを じゅんび できないよ。')}</p>}
  <label className="island-visit-snapshot-consent">
   <input type="checkbox" disabled={!draft?.map} checked={agree} onChange={event=>{setAgree(event.currentTarget.checked);setLink('');setCopied(false);}}/>
   {t('リンクを知る人は誰でも見られます。転送されたり、あとから取り消せなかったりすることを理解しました。','Anyone with the link can open or forward it. I understand I cannot revoke it later.','リンクを しっている ひとは だれでも みられるよ。ほかの ひとに わたすことが できて、あとで とりけせないよ。')}
  </label>
  <button type="button" onClick={make} disabled={!agree||!draft?.map}>{t('この地形でリンクを作成','Make this terrain link','この ちけいで リンクを つくる')}</button>
  {link&&<div className="island-visit-snapshot-link">
   <label>{t('共有用リンク','Shareable link','わたす リンク')}<input readOnly ref={input} value={link} onFocus={event=>event.currentTarget.select()}/></label>
   <button type="button" onClick={()=>{void copy();}}>{t('リンクをコピー','Copy link','リンクを コピー')}</button>
   <a href={link} target="_blank" rel="noreferrer">{t('見学画面を確認','Preview the visit page','けんがくを みる')}</a>
   {copied&&<span role="status">{t('リンクをコピーしました。','Link copied.','リンクを コピーしたよ。')}</span>}
  </div>}
 </details>;
}
