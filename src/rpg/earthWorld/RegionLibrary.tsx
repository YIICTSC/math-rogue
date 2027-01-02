import React,{useEffect,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import LocalWorldDeleteDialog from '../LocalWorldDeleteDialog';
import {listEarthWorlds,readWorldSave,MAX_EARTH_REGIONS,type RpgWorldSave,type EarthRegionSummary} from '../worldSave';
export default function RegionLibrary({languageMode,disabled,onLaunch,onSelect,onRestart}:{languageMode:LanguageMode;disabled:boolean;onLaunch:(s:RpgWorldSave)=>void;onSelect:(lat:number,lon:number)=>void;onRestart:(lat:number,lon:number)=>void}){
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const [share,setShare]=useState<string|null>(null);
 const [remove,setRemove]=useState<EarthRegionSummary>();
 const [restart,setRestart]=useState<EarthRegionSummary>();
 const [notice,setNotice]=useState('');
 const regionName=(r:EarthRegionSummary)=>r.lat.toFixed(5)+', '+r.lon.toFixed(5);
 const [rows,setRows]=useState<EarthRegionSummary[]>([]),[error,setError]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;listEarthWorlds().then(r=>{if(live)setRows(r)}).catch(()=>{if(live)setError(true)});return()=>{live=false};},[]);
 return <section className="earth-library"><h2>{L('保存した地域','Saved regions','ほぞんしたちいき')} ({rows.length}/{MAX_EARTH_REGIONS})</h2>{error&&<p>{L('地域一覧を読み込めませんでした','Could not load regions','ちいきのいちらんをよみこめませんでした')}</p>}{notice&&<p role="status">{notice}</p>}{rows.map(r=><div key={r.slot}><span>{regionName(r)} · {r.edits} {L('変更','edits','へんこう')}</span><div className="rpg-local-save-primary-actions"><button disabled={disabled||busy} onClick={async()=>{setBusy(true);try{const s=await readWorldSave(r.slot);if(!s)throw Error('Missing save');onLaunch(s);}catch{setError(true);}finally{setBusy(false);}}}>{L('再開','Resume','さいかい')}</button><button disabled={disabled||busy} onClick={()=>setRestart(r)}>{L('はじめから','Start over','はじめから')}</button><button disabled={disabled||busy} onClick={()=>onSelect(r.lat,r.lon)}>{L('周辺を探索','Explore nearby','まわりをたんさく')}</button><button disabled={disabled||busy} onClick={()=>setShare(r.slot)}>{L('共同建築（試験版）','Co-build (experimental)','いっしょにけんちく（しけんばん）')}</button></div>
 <button className="rpg-local-save-danger" disabled={disabled||busy} onClick={()=>setRemove(r)}>{L('エリアを削除','Delete area','エリアをけす')}</button>
 {share===r.slot&&<section><p>{L('選択した地域の座標と地形を参加者に共有します。自分の建築・持ち物は送信しません。ホストが保存した共同建築・設備・共有収納を復元します。復元した設備の所有者はホストになります。個人の持ち物・参加者データ・プログラムは保存しません。','Participants receive the selected region coordinates and terrain. Local builds and belongings are not shared. Restores shared construction, devices and shared containers. Restored devices belong to the host. Personal inventories, participant data and programs are not saved.','えらんだちいきのざひょうとちけいをみんなにおくります。じぶんのけんちくやもちものはおくりません。ホストがほぞんしたけんちく、そうち、きょうゆうのしゅうのうをよみこみます。そうちはホストのものになります。')}</p><button disabled={disabled||busy} onClick={async()=>{setBusy(true);try{const s=await readWorldSave(r.slot);if(!s?.world.earthTerrain)throw Error('Missing terrain');onLaunch({...s,earthOnline:true});}catch{setError(true);}finally{setBusy(false);}}}>{L('共同建築の部屋を開く','Open co-build room','いっしょにけんちくするへやをひらく')}</button><button onClick={()=>setShare(null)}>{L('キャンセル','Cancel','キャンセル')}</button></section>}</div>)}
 {remove&&<LocalWorldDeleteDialog languageMode={languageMode} name={regionName(remove)} slot={remove.slot} savedAt={remove.savedAt}
   onClose={()=>setRemove(undefined)} onDeleted={()=>{
    setRows(items=>items.filter(item=>item.slot!==remove.slot));
    if(share===remove.slot)setShare(null);
    setRemove(undefined);
    setNotice(L('保存したエリアを削除しました。','Saved area deleted.','ほぞんした エリアを けしました。'));
   }}/>}
 {restart&&<LocalWorldDeleteDialog languageMode={languageMode} intent="restart" name={regionName(restart)} slot={restart.slot} savedAt={restart.savedAt}
    onClose={()=>setRestart(undefined)} onDeleted={()=>{setRows(items=>items.filter(item=>item.slot!==restart.slot));if(share===restart.slot)setShare(null);setRestart(undefined);setNotice(L('標高を取得して、新しい地域ワールドを作れます。','Load elevation to create a new world in this region.','ひょうこうをとって、あたらしいちいきワールドをつくれます。'));onRestart(restart.lat,restart.lon);}}/>}</section>;
}
