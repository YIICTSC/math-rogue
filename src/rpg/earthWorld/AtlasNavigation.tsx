import React, {useEffect,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import type {World,Adventurer} from '../engine';
import {copy} from '../town/catalog';
import {earthColumn,activeEarthChunks,eachEarthCell} from './atlasRuntime';
import {earthGeo,earthXY,inEarthWorld,type GeoPoint} from './atlas';
import AtlasMap from './AtlasMap';
import PlacePicker from './PlacePicker';
import {earthColumnColor} from './atlasChunk';
import {earthConnectedRoads} from './roadConnectivity';
import {playerHeight} from '../voxel';
import './atlas.css';

type LocalLayer = Parameters<typeof earthColumnColor>[2] | 'connected-road';

export default function AtlasNavigation({world,player,languageMode,onClose,onWarp,onRetry}:{
  world:World; player:Adventurer; languageMode:LanguageMode; onClose:()=>void;
  onWarp:(x:number,z:number)=>Promise<boolean>; onRetry:()=>void;
}) {
  const L = (ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
  const project=world.earthProject!;
  const x=Math.floor(player.position3D?.x??player.x),z=Math.floor(player.position3D?.z??player.y);
  const geo=earthGeo(project,{x,z})??project;
  const [selected,setSelected]=useState<GeoPoint>(geo);
  const [focus,setFocus]=useState<GeoPoint>(geo);
  const [lat,setLat]=useState(geo.lat.toFixed(7)),[lon,setLon]=useState(geo.lon.toFixed(7));
  const markKey='rpg-earth-places:'+project.id;
  const [marks,setMarks]=useState<GeoPoint[]>(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(markKey)??'[]');
      return Array.isArray(data)?data.filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<85&&Math.abs(p.lon)<=180).slice(0,16):[];
    }catch{return [];}
  });
  const [layer,setLayer]=useState<'map'|'photo'|'relief'>('map');
  const [local,setLocal]=useState<LocalLayer>('terrain');
  const [radius,setRadius]=useState(96);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const target=earthXY(project,selected);
  const canvas=useRef<HTMLCanvasElement>(null);
  const close=useRef<HTMLButtonElement>(null);
  const chunks=activeEarthChunks(world);
  const column=earthColumn(world,x,z);
  const floor=column?.chunk.heights[column.index];
  const currentY=playerHeight(world,player);
  const connected=React.useMemo(()=>local==='connected-road'&&chunks?earthConnectedRoads(x,currentY,z,radius,(wx,wz)=>chunks.column(wx,wz)):undefined,[local,chunks,chunks?.revision,x,z,currentY,radius]);
  const localLayers = [
    ['terrain',L('ボクセル','Voxels','ブロックのちず')],
    ['elevation',L('標高','Elevation','ひょうこう')],
    ['transport',L('道路・鉄道','Roads and rail','どうろとてつどう')],
    ['connected-road',L('接続道路','Connected roads','つながるどうろ')],
    ['land',L('土地利用','Land use','とちのつかいかた')],
    ['relief',L('地形陰影','Shaded relief','ちけいのかげ')],
  ] as const;
  useEffect(()=>{close.current?.focus();},[]);
  useEffect(()=>{
    const control=canvas.current?.getContext('2d');
    if(!control||!chunks)return;
    const size=radius*2;
    control.clearRect(0,0,size,size);
    for(const chunk of chunks.values()){
      eachEarthCell(chunk,(wx,wz,index)=>{
        const px=wx-x+radius,pz=wz-z+radius;
        if(px<0||pz<0||px>=size||pz>=size)return;
        const color=local==='connected-road'?(connected?.cells.has(wx+','+wz)?'#50e7b0':earthColumnColor(chunk,index,'transport')):earthColumnColor(chunk,index,local,chunks.project);
        if(color){control.fillStyle=color;control.fillRect(px,pz,1,1);}
      });
    }
    control.fillStyle='#effff8';control.fillRect(radius-2,radius-2,5,5);
    control.fillStyle='#42a581';control.fillRect(radius-1,radius-1,3,3);
  },[chunks,chunks?.revision,radius,local,x,z,connected]);
  function select(point:GeoPoint,center=false){
    setSelected(point);setLat(point.lat.toFixed(7));setLon(point.lon.toFixed(7));
    if(center)setFocus({...point});
  }
  function remember(){
    if(marks.some(p=>Math.hypot(p.lat-selected.lat,p.lon-selected.lon)<.000001))return;
    storeMarks([selected,...marks].slice(0,16));
  }
  function storeMarks(next:GeoPoint[]){
    setMarks(next);
    try{localStorage.setItem(markKey,JSON.stringify(next));}
    catch{setStatus(L('行き先の変更は今回のみ有効です。','Destination changes only apply to this session.','いきさきのへんこうは こんかいだけです。'));}
  }
  async function warp(x:number,z:number) {
    if(busy)return;
    setBusy(true);setStatus(L('行き先を読み込み中','Loading destination','いきさきをよみこみちゅう'));
    try{if(await onWarp(x,z)){onClose();return;}}
    catch{/* Show the same recovery steps when network access fails. */}
    finally{setBusy(false);}
    setStatus(L('安全に移動できる地点を選んで、もう一度試してください。','Choose a safe destination and try again.','あんぜんにいけるばしょをえらんで、もういちどためしてね。'));
  }
  return <section className="earth-atlas-dialog" role="dialog" aria-modal="true"
    aria-label={L('地球ワールド地図','Earth World map','ちきゅうワールドのちず')}
    onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose();}}}>
    <header><h2>{project.name}</h2><button ref={close} onClick={onClose}>{L('探索に戻る','Return to exploration','たんさくにもどる')}</button></header>
    <div className="earth-atlas-data" role="status">
      <span>N ↑ · {geo.lat.toFixed(6)}, {geo.lon.toFixed(6)}</span><span>X {x} · Z {z} · Y {player.position3D?.y.toFixed(1)??'—'}</span>
      <span>{L('地表の標高','Surface elevation','ちひょうのひょうこう')} {floor===undefined?'—':`${floor+project.datum} m`}</span>
      <span>{L('読み込み済み','Loaded','よみこみずみ')} {chunks?.size??0} · {L('待ち','Pending','まち')} {chunks?.pending??0}</span>
      <span>{column?.chunk.status==='ready' ? L('OpenStreetMapの地物あり','OpenStreetMap features available','OpenStreetMapのちぶつあり')
        : column?.chunk.status==='imported' ? L('読み込んだ地物あり','Imported features available','よみこんだちぶつあり')
        : column?.chunk.status==='unmapped' ? L('現在地の地物データなし','No map features here','いまのばしょのちぶつデータがありません')
        : column?.chunk.status==='failed' ? L('地物の取得が未完了','Feature download incomplete','ちぶつのよみこみがまだです')
        : L('現在地の地形を読み込み中','Loading local terrain','いまのばしょをよみこみちゅう')}</span>
      {project.appearance==='photoreal'&&<a href="https://maps.gsi.go.jp/development/ichiran.html#seamlessphoto" target="_blank" rel="noreferrer">{L('国土地理院・全国最新写真（加工）','GSI Japan · aerial imagery (adapted)','こくどちりいん・こうくうしゃしん（かこう）')}</a>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    </div>
    {world.creative&&<details>
      <summary>{L('地名で行き先を探す','Find a destination by name','ちめいでいきさきをさがす')}</summary>
      <PlacePicker worldwide languageMode={languageMode} offline={!navigator.onLine} disabled={busy} onSelect={(lat,lon)=>{
        const point={lat,lon},at=earthXY(project,point);
        if (inEarthWorld(project,at.x,at.z)) {select(point,true);setStatus('');}
        else setStatus(L('ワールドの範囲内の行き先を選んでください。','Choose a destination within the world.','ワールドのはんいのなかからえらんでね。'));
      }}/>
    </details>}
    <div className="earth-atlas-compare">
      <div className="earth-atlas-map-panel">
        <div className="earth-atlas-chips">
          <button aria-pressed={layer==='map'} onClick={()=>setLayer('map')}>{L('一般地図','Map','ちず')}</button>
          <button aria-pressed={layer==='photo'} onClick={()=>setLayer('photo')}>{L('航空写真','Aerial imagery','こうくうしゃしん')}</button>
          <button aria-pressed={layer==='relief'} onClick={()=>setLayer('relief')}>{L('傾斜','Slope','さかのかたむき')}</button>
        </div>
        <AtlasMap focus={focus} point={selected} player={geo} project={project} layer={layer} offline={!navigator.onLine} onSelect={point=>select(point)}
          labels={{map:L('現実の地図','Real-world map','ほんとうのちず'),zoomIn:L('拡大','Zoom in','おおきくする'),zoomOut:L('縮小','Zoom out','ちいさくする'),recenter:L('現在地へ','Center on player','いまのばしょへ')}}/>
      </div>
      <div className="earth-atlas-map-panel">
        <div className="earth-atlas-chips">{localLayers.map(([key,label])=><button key={key} aria-pressed={local===key} onClick={()=>setLocal(key)}>{label}</button>)}</div>
        {local==='connected-road'&&<p role="status">{connected?.cells.size?L('緑：現在地と接続する読み込み済み道路（推定）','Green: loaded roads connected to your position (inferred)','みどり：いまいるばしょとつながるどうろ（すいてい）'):L('道路上に移動すると接続範囲を表示します。','Stand on a mapped road to see its connections.','どうろにいどうすると、つながるはんいがみられます。')} {connected?.limited&&L('表示上限に到達','Display limit reached','ひょうじのじょうげんです')} {L('通行規制や車両衝突は未判定。','Traffic restrictions and collisions are not checked.','つうこうきせい・しょうとつはみはんてい。')}</p>}
        <div className="earth-atlas-overview"><canvas ref={canvas} width={radius*2} height={radius*2} aria-label={L('ゲーム内の周辺地図、上が北','Local game map, north at top','ゲームのちず、うえがきた')}/><span className="earth-atlas-scale">{radius*2} m</span></div>
        <div className="earth-atlas-chips">
          <button disabled={radius===32} onClick={()=>setRadius(value=>Math.max(32,value-32))}>{L('拡大','Zoom in','おおきくする')}</button>
          <button disabled={radius===128} onClick={()=>setRadius(value=>Math.min(128,value+32))}>{L('縮小','Zoom out','ちいさくする')}</button>
        </div>
      </div>
    </div>
    <form className="earth-atlas-coordinates" onSubmit={event=>{
      event.preventDefault();
      if(!lat.trim()||!lon.trim())return;
      const point={lat:Number(lat),lon:Number(lon)},xy=earthXY(project,point);
      if(Math.abs(point.lat)<85&&Math.abs(point.lon)<=180&&inEarthWorld(project,xy.x,xy.z)){select(point,true);setStatus('');}
      else setStatus(L('ワールドの範囲内の座標を入力してください。','Enter coordinates inside the world.','ワールドのはんいにあるざひょうをいれてね。'));
    }}>
      <label>{L('行き先の緯度','Destination latitude','いきさきのいど')}<input inputMode="decimal" value={lat} onChange={e=>setLat(e.target.value)}/></label>
      <label>{L('行き先の経度','Destination longitude','いきさきのけいど')}<input inputMode="decimal" value={lon} onChange={e=>setLon(e.target.value)}/></label>
      <button>{L('入力した座標を地図に表示','Show entered coordinates','いれたざひょうをちずにだす')}</button>
      <button type="button" onClick={remember}>{L('行き先を記録','Bookmark destination','いきさきをおぼえる')}</button>
    </form>
    {!!marks.length&&<div className="earth-atlas-chips" aria-label={L('記録した行き先','Saved destinations','おぼえたいきさき')}>{marks.map(p=><span className="earth-bookmark" key={p.lat+','+p.lon}>
      <button onClick={()=>select(p,true)}>{p.lat.toFixed(5)}, {p.lon.toFixed(5)}</button>
      <button className="earth-area-delete" aria-label={L('行き先を削除','Remove destination','いきさきをけす')+' '+p.lat.toFixed(5)+', '+p.lon.toFixed(5)}
        onClick={()=>storeMarks(marks.filter(mark=>mark!==p))}>×</button></span>)}</div>}
    <div className="earth-atlas-chips">
      <span>{L('行き先','Destination','いきさき')} {selected.lat.toFixed(6)}, {selected.lon.toFixed(6)} · X {Math.floor(target.x)}, Z {Math.floor(target.z)}</span>
      {world.creative&&<button disabled={busy} onClick={()=>void warp(Math.floor(target.x),Math.floor(target.z))}>{L('行き先へ移動','Travel to destination','いきさきへいく')}</button>}
      {world.creative&&<button disabled={busy} onClick={()=>void warp(0,0)}>{L('開始地点へ戻る','Return to start','はじめのばしょにもどる')}</button>}
      <button disabled={busy} onClick={onRetry}>{L('地形・地物の取得を再試行','Retry terrain and features','ちけいとちぶつをもういちどよみこむ')}</button>
    </div>
    {status&&<p role="status">{status}</p>}
  </section>;
}
