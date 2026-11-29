import type {RpgWorldSave} from '../worldSave';
import React,{useMemo,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import {createRegion,nearbyChunks,makeTestChunk,ChunkCache,chunkKey,toGeo,setEdit} from './core.mjs';
import {loadRegion,saveRegion} from './storage.mjs';
import './earth.css';
import GeoPreview from './GeoPreview';

export default function EarthWorldMenu({languageMode,onClose,creativeSave,earthSave,earthLoading,onLaunch}:{languageMode:LanguageMode;onClose:()=>void;creativeSave:RpgWorldSave|null;earthSave:RpgWorldSave|null;earthLoading:boolean;onLaunch:(save:RpgWorldSave)=>void}){
 const [geo,setGeo]=useState(false);
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const [lat,setLat]=useState('35.7'),[lon,setLon]=useState('140.3'),[size,setSize]=useState(512);
 const [region,setRegion]=useState(()=>createRegion(35.7,140.3,512));
 const [cursor,setCursor]=useState({x:0,z:0}),[edits,setEdits]=useState(()=>new Map()),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[loaded,setLoaded]=useState(false),[dirty,setDirty]=useState(false);
 const cache=useRef<ChunkCache|null>(null);if(!cache.current)cache.current=new ChunkCache(2*1024*1024);
 const chunks=useMemo(()=>nearbyChunks(region,cursor.x,cursor.z),[region,cursor]);
 for(const c of chunks){const k=chunkKey(region,c.cx,c.cz);if(!cache.current.get(k))cache.current.put(k,makeTestChunk(region,c.cx,c.cz));}
 const point=toGeo(region,cursor.x,cursor.z);
 const changeRegion=async()=>{if(dirty)return;setBusy(true);setMessage('');try{if(!lat.trim()||!lon.trim())throw Error('Missing coordinates');const next=createRegion(Number(lat),Number(lon),size);const s=await loadRegion(next);cache.current?.clear();setRegion(next);setCursor({x:0,z:0});setEdits(s.edits);setLoaded(true);setDirty(false);setMessage(L('地域を読み込みました','Region loaded','ちいきをよみこみました'));}catch{setMessage(L('座標または保存データを確認してください','Check coordinates or saved data','ざひょうやほぞんをかくにんしてください'));}finally{setBusy(false);}};
 const save=async()=>{setBusy(true);try{await saveRegion(region,edits);setDirty(false);setMessage(L('変更を保存しました','Changes saved','へんこうをほぞんしました'));}catch{setMessage(L('保存できませんでした','Could not save','ほぞんできませんでした'));}finally{setBusy(false);}};
 const edit=()=>{if(!loaded||busy)return;try{const m=new Map(edits);setEdit(region,m,cursor.x,0,cursor.z,'brick');setEdits(m);setDirty(true);}catch{setMessage(L('変更数の上限に達しました','Edit limit reached','へんこうすうのじょうげんです'));}};
 if(geo)return <GeoPreview languageMode={languageMode} onClose={()=>setGeo(false)} creativeSave={creativeSave} earthSave={earthSave} earthLoading={earthLoading} onLaunch={onLaunch}/>;
 return <main className="earth-dev"><header><h1>{L('地球ワールド・開発プレビュー','Earth World · development preview','ちきゅうワールド・かいはつプレビュー')}</h1><button disabled={busy||dirty} onClick={onClose}>{L('戻る','Back','もどる')}</button></header>
 {earthSave&&<button disabled={busy||dirty} onClick={()=>onLaunch(earthSave)}>{L('地域ワールドの続き','Continue local Earth World','ちいきワールドのつづき')}</button>}
 <button disabled={busy||dirty} onClick={()=>setGeo(true)}>{L('実地形を読み込む','Load real terrain','ほんもののちけいをよみこむ')}</button>
 <p role="note">{L('これは平坦なテスト地形です。実際の地図・RPG操作・オンラインはまだ接続していません。','Flat test terrain only. Real maps, RPG gameplay and online play are not connected yet.','これはたいらなテストちけいです。ほんもののちずやオンラインはまだつかえません。')}</p>
 <section className="earth-form"><label>{L('緯度','Latitude','いど')}<input type="number" step="any" min="-85" max="85" value={lat} onChange={e=>setLat(e.target.value)}/></label><label>{L('経度','Longitude','けいど')}<input type="number" step="any" min="-180" max="180" value={lon} onChange={e=>setLon(e.target.value)}/></label><label>{L('地域の幅','Region width','ちいきのはば')}<select value={size} onChange={e=>setSize(Number(e.target.value))}>{[256,512,1024].map(n=><option key={n} value={n}>{n} m</option>)}</select></label><button disabled={busy||dirty} onClick={()=>void changeRegion()}>{L('地域を読み込む','Load region','ちいきをよみこむ')}</button></section>
 <div className="earth-map" aria-label={L('チャンク確認','Chunk inspection','チャンクかくにん')}>{Array.from({length:25},(_,i)=>{const cx=Math.floor(cursor.x/16)+i%5-2,cz=Math.floor(cursor.z/16)+Math.floor(i/5)-2;const available=chunks.some(c=>c.cx===cx&&c.cz===cz);return <button key={cx+','+cz} disabled={!available||busy} aria-pressed={i===12} onClick={()=>setCursor({x:cx*16,z:cz*16})}>{cx}, {cz}</button>;})}</div>
 <p>X {cursor.x} · Z {cursor.z} · {point.lat.toFixed(6)}, {point.lon.toFixed(6)}</p>
 <p>{L('読込チャンク','Loaded chunks','よみこみチャンク')}: {chunks.length} · {L('キャッシュ','Cache','キャッシュ')}: {cache.current.bytes} B · {L('変更数','Edits','へんこうすう')}: {edits.size}</p>
 <div className="earth-form"><button disabled={busy||!loaded} onClick={edit}>{L('テストブロックを記録','Record test block','テストブロックをきろく')}</button><button disabled={busy||!loaded||!dirty} onClick={()=>void save()}>{L('保存','Save','ほぞん')}</button><button disabled={busy} onClick={()=>{cache.current?.clear();setCursor(v=>({...v}));setMessage(L('一時キャッシュを再生成しました','Temporary cache regenerated','いちじキャッシュをつくりなおしました'));}}>{L('キャッシュ再生成','Rebuild cache','キャッシュさいせいせい')}</button></div>{dirty&&<p>{L('未保存の変更があります。保存するか、変更を取り消してください。','Unsaved changes. Save or discard before leaving.','まだほぞんしていません。ほぞんするか、とりけしてください。')}</p>}{dirty&&<button disabled={busy} onClick={()=>{setBusy(true);loadRegion(region).then(s=>{setEdits(s.edits);setDirty(false);setMessage(L('変更を取り消しました','Changes discarded','へんこうをとりけしました'));}).catch(()=>setMessage(L('読み込みに失敗しました','Load failed','よみこめませんでした'))).finally(()=>setBusy(false));}}>{L('未保存の変更を取り消す','Discard unsaved changes','ほぞんしていないへんこうをとりけす')}</button>}<p role="status">{message}</p>
 </main>;
}
