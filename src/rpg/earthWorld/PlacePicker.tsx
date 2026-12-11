import React,{useEffect,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import {mapLinkCoordinates,searchPlaces} from './providers/places.mjs';
export default function PlacePicker({languageMode,offline,disabled,onSelect,worldwide=false,query,onQueryChange}:{languageMode:LanguageMode;offline:boolean;disabled:boolean;onSelect:(lat:number,lon:number,name?:string)=>void;worldwide?:boolean;query?:string;onQueryChange?:(query:string)=>void}){
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const [localQuery,setLocalQuery]=useState(''),[results,setResults]=useState<{name:string;lat:number;lon:number}[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const q=query??localQuery;
 const [world,setWorld]=useState(false);
 const controller=useRef<AbortController|null>(null);useEffect(()=>()=>controller.current?.abort(),[]);
 const search=async()=>{
   if(busy||disabled||offline)return;
   setBusy(true);setResults([]);setMessage('');
   const c=new AbortController();controller.current=c;
   const timer=setTimeout(()=>c.abort(),10000);
   try {
     const rows=await searchPlaces(q,c.signal,world);
     setResults(rows);
     if(!rows.length)setMessage(L('候補がありません','No results','こうほがありません'));
   } catch {
     setMessage(L('検索できません。地理院地図のURLまたは座標を入力してください。','Search unavailable. Use a GSI Maps URL or coordinates.','けんさくできません。ちずのURLかざひょうをいれてください。'));
   } finally {clearTimeout(timer);setBusy(false);}
 };
 return <section>
   <form className="earth-form" onSubmit={event=>{event.preventDefault();if(q.trim().length>=2&&q.trim().length<=80)void search();}}>
     {worldwide&&<label>{L('検索範囲','Search area','けんさくするはんい')}
       <select value={world?'world':'japan'} disabled={disabled||busy} onChange={e=>{setWorld(e.target.value==='world');setResults([]);setMessage('');}}>
         <option value="japan">{L('日本','Japan','にほん')}</option><option value="world">{L('世界','World','せかい')}</option>
       </select>
     </label>}
     <label>{L('地名・施設名','Place or landmark','ちめい・しせつめい')}<input value={q} maxLength={400} onChange={e=>(onQueryChange??setLocalQuery)(e.target.value)} /></label>
     <button disabled={disabled||busy||offline||q.trim().length<2||q.trim().length>80}>{L('地名検索','Search places','ちめいけんさく')}</button>
     <button type="button" disabled={disabled||busy||!q} onClick={()=>{
       try{const p=mapLinkCoordinates(q);onSelect(p.lat,p.lon);setMessage('');}
       catch{setMessage(L('地理院地図のURLを確認してください','Check the GSI Maps URL','ちりいんちずのURLをかくにんしてください'));}
     }}>{L('地図URLから座標取得','Use map URL','ちずURLからざひょう')}</button>
   </form>
   <small>{world?L('検索時に入力した地名をVersaTilesへ送信します。個人の住所は入力しないでください。','Search sends the entered place to VersaTiles. Do not enter personal addresses.','けんさくしたちめいはVersaTilesへおくります。じぶんのじゅうしょはいれないでね。'):
     L('検索時に入力した地名を国土地理院へ送信します。個人の住所は入力しないでください。','Search sends the entered place to GSI. Do not enter personal addresses.','けんさくしたちめいはこくどちりいんへおくります。じぶんのじゅうしょはいれないでね。')} <a href={world?'https://geocode.versatiles.org/':'https://maps.gsi.go.jp/'} target="_blank" rel="noreferrer">{world?'VersaTiles':'GSI Maps'}</a></small>
   <div className="earth-form">{results.map((r,i)=><button key={i} disabled={disabled||busy} onClick={()=>{onSelect(r.lat,r.lon,r.name);setResults([]);}}>{r.name}</button>)}</div>
   {message&&<p role="status">{message}</p>}
 </section>;
}
