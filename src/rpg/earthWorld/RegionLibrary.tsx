import React,{useEffect,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import {listEarthWorlds,readWorldSave,MAX_EARTH_REGIONS,type RpgWorldSave,type EarthRegionSummary} from '../worldSave';
export default function RegionLibrary({languageMode,disabled,onLaunch,onSelect}:{languageMode:LanguageMode;disabled:boolean;onLaunch:(s:RpgWorldSave)=>void;onSelect:(lat:number,lon:number)=>void}){
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const [rows,setRows]=useState<EarthRegionSummary[]>([]),[error,setError]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;listEarthWorlds().then(r=>{if(live)setRows(r)}).catch(()=>{if(live)setError(true)});return()=>{live=false};},[]);
 return <section className="earth-library"><h2>{L('保存した地域','Saved regions','ほぞんしたちいき')} ({rows.length}/{MAX_EARTH_REGIONS})</h2>{error&&<p>{L('地域一覧を読み込めませんでした','Could not load regions','ちいきのいちらんをよみこめませんでした')}</p>}{rows.map(r=><div key={r.slot}><span>{r.lat.toFixed(5)}, {r.lon.toFixed(5)} · {r.edits} {L('変更','edits','へんこう')}</span><button disabled={disabled||busy} onClick={async()=>{setBusy(true);try{const s=await readWorldSave(r.slot);if(!s)throw Error('Missing save');onLaunch(s);}catch{setError(true);}finally{setBusy(false);}}}>{L('再開','Resume','さいかい')}</button><button disabled={disabled||busy} onClick={()=>onSelect(r.lat,r.lon)}>{L('周辺を探索','Explore nearby','まわりをたんさく')}</button></div>)}</section>;
}
