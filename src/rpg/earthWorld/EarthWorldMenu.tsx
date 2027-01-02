import type {LocalEarthDraft} from './localWorld';
import React, {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {ArrowLeft, Download, Globe2, MapPin, Camera, Boxes, Trash2} from 'lucide-react';
import type {LanguageMode} from '../../types';
import {assetUrl} from '../../utils/assetPaths';
import {copy} from '../town/catalog';
import {listEarthAtlasProjects, readWorldSave, type EarthAtlasSummary, type RpgWorldSave} from '../worldSave';
import AtlasMap from './AtlasMap';
import LocalWorldDeleteDialog from '../LocalWorldDeleteDialog';
import {EARTH_QUALITIES, EARTH_SIZES, earthGeo, makeEarthProject, type EarthDraft, type EarthQuality, type EarthScale, type EarthSize, type GeoPoint} from './atlas';
import {atlasRasterStats, clearAtlasCache, EARTH_CACHE_PRESETS, earthCacheBudget, setEarthCacheBudget} from './atlasCache';
import {closestVectorRegion, EARTH_DEMOS, EARTH_VECTOR_LIMIT, EARTH_VECTOR_PATH, readVectorManifest, type VectorManifest} from './vectorAtlas';
import {pendingEarthTravel} from './regionTravel';
import type {ImportBuild} from './LargeBuildPicker';
import {EARTH_ELEVATION_SOURCES, MISSING_HEIGHT} from './rasterAtlas';
import './earth.css';
import './atlas.css';

const LargeBuildPicker=lazy(()=>import('./LargeBuildPicker'));
const GeoPreview = lazy(() => import('./GeoPreview'));
const m = 1024 ** 2;
const defaultPoint = EARTH_DEMOS[0];
const number = (n: number, places = 0) => n.toLocaleString(undefined, {maximumFractionDigits:places});
const storageText = (bytes:number) => bytes >= 1024*m ? `${number(bytes/(1024*m),1)} GiB` : `${number(bytes/m,1)} MiB`;

type MenuProps = {
  languageMode: LanguageMode;
  onClose: () => void;
  onStart: (draft: EarthDraft, online?:boolean) => void;
  onJoin: () => void;
  onLaunch: (save: RpgWorldSave) => void;
  onNewLocal?: (draft: LocalEarthDraft) => void;
};

export default function EarthWorldMenu({languageMode, onClose, onStart, onLaunch, onNewLocal, onJoin}: MenuProps) {
  const L = (ja:string,en:string,hi:string) => copy({ja,en,hi},languageMode);
  const [legacy,setLegacy] = useState(() => !!pendingEarthTravel());
  const [point,setPoint] = useState<GeoPoint>(defaultPoint);
  const [focus,setFocus] = useState<GeoPoint>(defaultPoint);
  const [focusRevision,setFocusRevision] = useState(0);
  const [lat,setLat] = useState(String(defaultPoint.lat));
  const [lon,setLon] = useState(String(defaultPoint.lon));
  const [name,setName] = useState(() => L(defaultPoint.ja,defaultPoint.en,defaultPoint.hi));
  const [pinName,setPinName] = useState(name);
  const [pinLookup,setPinLookup] = useState(false);
  const nameRequest=useRef<AbortController|undefined>(undefined);
  const manualNameRevision=useRef(0);
  const [placeQuery,setPlaceQuery]=useState('');
  const manualQueryRevision=useRef(0);
  const [size,setSize] = useState<EarthSize>(4000);
  const [style,setStyle]=useState<'creative'|'adventure'>('creative');
  const [scale,setScale]=useState<EarthScale>('standard');
  const [quality,setQuality] = useState<EarthQuality>('standard');
  const [layer,setLayer] = useState<'map'|'photo'|'relief'>('map');
  const [offline,setOffline] = useState(!navigator.onLine);
  const [saved,setSaved] = useState<EarthAtlasSummary[]>();
  const [photo,setPhoto]=useState(false);
  const previousView=useRef({style,scale,layer});
  const [savedPhoto,setSavedPhoto]=useState<Record<string,boolean>>({});
  const [deleteTarget,setDeleteTarget]=useState<EarthAtlasSummary>();
  const photoLabel=L('フォトリアル','Photoreal','フォトリアル');
  const [restartTarget,setRestartTarget]=useState<EarthAtlasSummary>();
  const [saveNotice,setSaveNotice]=useState('');
  const [manifest,setManifest] = useState<VectorManifest>();
  const [pending,setPending] = useState<{draft:EarthDraft;nearby?:string}>();
  const [busy,setBusy] = useState(false);
  const [preparingOnline,setPreparingOnline] = useState(false);
  const [pinPreparing,setPinPreparing] = useState(false);
  const [pinError,setPinError] = useState('');
  const [message,setMessage] = useState('');
  const [summary,setSummary] = useState<{ground:number; total:number; min:number; max:number; features:string; sources:string; bytes:number; buildings:number; transport:number}>();
  const [budget,setBudget] = useState(earthCacheBudget);
  const [storage,setStorage] = useState<{bytes:number; free?:number}>();
  const [source,setSource] = useState<string>();
  const [build,setBuild] = useState<ImportBuild|null>(null);
  const [download,setDownload]=useState<{done:number;total:number}>();
  const downloadController=useRef<AbortController|undefined>(undefined);
  const preparing = useRef(false);
  const preview = useRef<Awaited<ReturnType<typeof import('./atlasBrowser')['openBrowserEarth']>>|undefined>(undefined);
  const [lastProgress,setLastProgress] = useState({done:0,total:9});
  const alive = useRef(true);
  const startPanel=useRef<HTMLElement>(null);
  const [draftEpoch,setDraftEpoch]=useState(0);
  const importEpoch=useRef(0),restartEpoch=useRef(0);

  const loadStorage = async () => {
    const local = await atlasRasterStats();
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    if(alive.current) setStorage({bytes:local.bytes,free:estimate?.quota===undefined?undefined:Math.max(0,estimate.quota-(estimate.usage??0))});
  };
  const loadSaves = () => listEarthAtlasProjects().then(rows=>{if(alive.current)setSaved(rows);});
  useEffect(() => {
    alive.current=true;
    const controller=new AbortController();
    void loadSaves().catch(()=>{if(alive.current)setSaveNotice(L('保存したワールドの一覧を読み込めませんでした。','Could not list saved worlds.','ほぞんしたワールドの いちらんを よみこめませんでした。'));});
    void loadStorage().catch(()=>{});
    fetch(assetUrl(`${EARTH_VECTOR_PATH}/manifest.json`),{signal:controller.signal})
      .then(response=>{if(!response.ok)throw new Error('Missing manifest');return response.json();})
      .then(data=>{if(alive.current)setManifest(readVectorManifest(data));}).catch(()=>{});
    return ()=>{alive.current=false;controller.abort();nameRequest.current?.abort();preview.current?.close();downloadController.current?.abort();};
  },[]);
  const select = (p:GeoPoint, label?:string, pan = true) => {
    setPoint(p);
    if(pan){setFocus(p);setFocusRevision(n=>n+1);}
    setLat(p.lat.toFixed(7));setLon(p.lon.toFixed(7));
    nameRequest.current?.abort();
    setPinLookup(false);
    if(label){setPinName(label);setName(label);}
    else if(!pan){
      const fallback=L('地球ワールド','Earth World','ちきゅうワールド')+` (${p.lat.toFixed(5)}, ${p.lon.toFixed(5)})`;
      setPinName('');setName(fallback);setPlaceQuery('');
      const controller=new AbortController();nameRequest.current=controller;
      const revision=manualNameRevision.current;
      const queryRevision=manualQueryRevision.current;
      setPinLookup(true);
      void import('./atlasBrowser').then(module=>module.lookupEarthPinName(p,languageMode,offline,controller.signal))
        .then(found=>{
          if(controller.signal.aborted||!alive.current)return;
          if(found){
            setPinName(found);
            if(revision===manualNameRevision.current)setName(found);
            if(queryRevision===manualQueryRevision.current)setPlaceQuery(found);
          }
        }).catch(()=>{}).finally(()=>{
          if(!controller.signal.aborted&&alive.current)setPinLookup(false);
        });
    }else setPinName('');
    setSummary(undefined);setPending(undefined);setMessage('');setPinError('');
  };
  const coordinates = () => lat.trim()&&lon.trim()?{lat:Number(lat),lon:Number(lon)}:undefined;
  const region = manifest && closestVectorRegion(manifest,point);
  const qualityNames = [
    L('軽量','Light','けいりょう'),
    L('標準','Standard','ひょうじゅん'),
    L('高精細','High detail','こうせいさい'),
    L('都市モデル優先','Prefer city models','としモデルをゆうせん'),
  ];
  const prepare = async (startFromPin=false, online=false) => {
    if(online&&(offline||!navigator.onLine))return;
    const position=startFromPin?point:coordinates();
    if(!position||preparing.current||busy||pinLookup)return;
    preparing.current=true;setPreparingOnline(online);setPinPreparing(startFromPin);setPinError('');
    setBusy(true);setMessage('');setSummary(undefined);setPending(undefined);setLastProgress({done:0,total:9});
    try {
      const project=makeEarthProject(name,position,size,quality,style,scale);
      if(photo)project.appearance='photoreal';
      if(!startFromPin&&(point.lat.toFixed(7)!==position.lat.toFixed(7)||point.lon.toFixed(7)!==position.lon.toFixed(7)))select(position);
      const {openBrowserEarth}=await import('./atlasBrowser');
      const atlas=await openBrowserEarth(project,()=>{if(alive.current)setLastProgress({done:atlas.stream.chunks.size,total:(atlas.stream.startRadius*2+1)**2});},{offline,features:source?JSON.parse(source):undefined});
      if(!alive.current){atlas.close();return;}
      preview.current=atlas;
      const spawn=await atlas.stream.prepareStart();
      if(!alive.current)return;
      const chunks=[...atlas.stream.chunks.values()];
      const known=chunks.flatMap(c=>Array.from(c.heights).filter(h=>h!==MISSING_HEIGHT));
      const sources=[...new Set(chunks.flatMap(chunk=>Array.from(chunk.sources).map(source=>EARTH_ELEVATION_SOURCES[source-1]).filter(Boolean)))];
      const featureStates = new Set(chunks.map(chunk=>chunk.status));
      const features = featureStates.has('failed') ? L('取得失敗・再試行できます','Download failed · retry available','よみこめませんでした・やりなおせます')
        : featureStates.size===1&&featureStates.has('unmapped') ? L('開始地点の地物データなし','No map features at the start','はじめのばしょのちぶつデータがありません')
        : L('開始地点の地物を生成','Start area features ready','はじめのばしょのちぶつができました');
      const buildings=chunks.reduce((n,chunk)=>n+chunk.building.filter(Boolean).length,0);
      const transport=chunks.reduce((n,chunk)=>n+chunk.deck.filter(height=>height!==MISSING_HEIGHT).length,0);
      setSummary({ground:known.length,total:chunks.length*256,min:Math.min(...known),max:Math.max(...known),sources:sources.join(' / '),features,bytes:atlas.dataset.bytes,buildings,transport});
      if(!spawn)throw new Error('No walkable ground');
      const draft={project,offline,source,build:style==='creative'?build?.blueprint.cells:undefined};
      const moved=Math.floor(spawn.x)!==0||Math.floor(spawn.z)!==0;
      const geo=moved?earthGeo(project,spawn):undefined;
      const offset=Math.max(1,Math.round(Math.hypot(spawn.x,spawn.z)));
      const nearby=moved?L(`ピンの位置に立てないため、約 ${offset} m 離れた安全な地点から開始できます。`,
        `The pin is not walkable. You can start on safe ground about ${offset} m away.`,
        `ピンのばしょに たてないので、やく ${offset} m はなれた あんぜんな ばしょから はじめられます。`)+
        (geo?` (${geo.lat.toFixed(6)}, ${geo.lon.toFixed(6)})`:''):undefined;
      setPending({draft,nearby});void loadStorage().catch(()=>{});
      if((startFromPin||online)&&!moved)onStart(draft,online);
    } catch {
      if(alive.current)(startFromPin?setPinError:setMessage)(L('開始地点を生成できませんでした。座標、通信、標高の提供範囲を確認してください。','Could not prepare the start. Check coordinates, connectivity and elevation coverage.','はじめのばしょをつくれませんでした。ざひょう、つうしん、ひょうこうがあるはんいをたしかめてね。'));
    } finally {
      preview.current?.close();preview.current=undefined;preparing.current=false;
      if(alive.current){setBusy(false);setPinPreparing(false);}
    }
  };
  const openSaved = async (row:EarthAtlasSummary, online=false) => {
    setPreparingOnline(false);setMessage('');setBusy(true);
    try {
      const save=await readWorldSave(row.slot);
      if(!save?.world.earthProject)throw new Error('Missing save');
      if(savedPhoto[row.slot]===true)save.world.earthProject.appearance='photoreal';
      if(savedPhoto[row.slot]===false)delete save.world.earthProject.appearance;
      if(alive.current)onLaunch(online?{...save,earthOnline:true}:{...save,earthOffline:offline});
    } catch {if(alive.current)setMessage(L('保存データを開けませんでした。','Could not load the saved world.','ほぞんデータをひらけませんでした。'));}
    finally {if(alive.current)setBusy(false);}
  };

  const downloadTerrain=async()=>{
    const where=coordinates();
    if(!where||downloadController.current)return;
    const controller=new AbortController();
    downloadController.current=controller;
    const metres=size===1000?1000:4000;
    setDownload({done:0,total:1});setMessage('');
    try{
      const project=makeEarthProject(name,where,size,quality);
      const {preloadBrowserEarth}=await import('./atlasBrowser');
      const result=await preloadBrowserEarth(project,metres,controller.signal,(done,total)=>{if(alive.current)setDownload({done,total});});
      if(!alive.current)return;
      const features=result.vectors.pack?L('地域パックを保存','Regional pack cached','ちいきパックをほぞんしました'):
        `${L('保存した地物タイル','Cached vector tiles','ほぞんしたちぶつタイル')} ${result.vectors.tiles}`;
      setMessage(`${L('保存した標高サンプル','Cached elevation samples','ほぞんしたひょうこうのサンプル')} ${result.known}/${result.total} · ${features} · ${storageText(result.bytes)}`);
      void loadStorage().catch(()=>{});
    }catch{if(alive.current)setMessage(controller.signal.aborted?L('取得を停止しました','Download stopped','とりこみをとめました'):L('地域データの取得に失敗しました','Could not download area data','ちいきのデータをよめませんでした'));}
    finally{downloadController.current=undefined;if(alive.current)setDownload(undefined);}
  };
  const openServerWorld=async(draft:EarthDraft)=>{
    const base=import.meta.env.VITE_ONLINE_SERVER_URL;
    if(!base)return;
    setPreparingOnline(false);setBusy(true);setMessage('');
    try{
      const health=new URL('/health',base);
      health.protocol=health.protocol==='ws:'?'http:':health.protocol==='wss:'?'https:':health.protocol;
      const response=await fetch(health,{signal:AbortSignal.timeout(15000),cache:'no-store'});
      const features=response.ok&&(await response.json()).features;
      if(features?.earthAtlas!==2||draft.project.vectorVersion!==features.earthVectorVersion||draft.project.designVersion&&features.earthDesignVersion!==draft.project.designVersion)throw new Error('Earth server unavailable');
      if(alive.current)onStart({...draft,server:true});
    }catch{if(alive.current)setMessage(L('専用サーバーの対応版が必要です。端末に保存したワールドから共同建築を開始できます。','This requires an updated dedicated server. You can host a shared world from your local saves.','あたらしいサーバーがひつようです。ほぞんしたワールドでいっしょにつくれます。'));}
    finally{if(alive.current)setBusy(false);}
  };
  const exportProject=async(row:EarthAtlasSummary)=>{
    try {
      const {exportAtlas}=await import('./atlasTransfer');
      const file=URL.createObjectURL(await exportAtlas(row.slot));
      const link=document.createElement('a');link.href=file;link.download=`earth-${row.project.id}.json`;link.click();
      setTimeout(()=>URL.revokeObjectURL(file),30000);
    }catch{setMessage(L('バックアップを書き出せませんでした','Could not export the backup','バックアップをつくれませんでした'));}
  };

  if(legacy)return <Suspense fallback={null}><GeoPreview languageMode={languageMode} onClose={()=>setLegacy(false)} onLaunch={onLaunch} onNewLocal={onNewLocal}/></Suspense>;
  return <main className="earth-atlas">
    <header className="earth-atlas-heading">
      <button onClick={onClose}><ArrowLeft size={18}/>{L('RPGタイトルへ','RPG title','RPGタイトルへ')}</button>
      <h1><Globe2 size={27}/>{L('地球ワールド 2.0 β','Earth World 2.0 Beta','ちきゅうワールド 2.0 ベータ')}</h1>
    </header>
    <section className="earth-atlas-controls earth-appearance">
      <div className="earth-atlas-chips">
        <h2>{L('新しいエリアの表示','New area style','あたらしいエリアのみため')}</h2>
        <button aria-pressed={!photo} disabled={busy} onClick={()=>{if(photo){
          setPhoto(false);setLayer(previousView.current.layer);setScale(previousView.current.scale);
          setStyle(previousView.current.style);setPending(undefined);setSummary(undefined);
        }}}><Boxes size={18}/>{L('通常','Normal','ふつう')}</button>
        <button aria-pressed={photo} disabled={busy} onClick={()=>{
          if(photo)return;
          previousView.current={style,scale,layer};
          setPhoto(true);setLayer('photo');setScale('real');setStyle('adventure');
          setPending(undefined);setSummary(undefined);
        }}><Camera size={18}/>{photoLabel}</button>
      </div>
      <p>{photo?L('実寸・探索モードがおすすめです。下の設定で飛行できる創造モードにも変更できます。','Try life size with exploration mode. Choose Creative below for flight.','じっすんで たんさく。したで そらをとべる そうぞうモードにも かえられます。'):
        L('フォトリアルを選ぶと、実際の地形と街並みを3Dで冒険できます。','Choose Photoreal to explore real terrain and streets in 3D.','フォトリアルで ほんものの まちを 3Dで ぼうけんできます。')}</p>
      <small>{L('航空写真は国内の対応地域で通信時に表示します。写真がない場所では地図から描画し、建物の外観は推定します。','Aerial imagery loads online in covered areas of Japan. Elsewhere the surface uses map data. Facades are estimated.','にほんの しゃしんがある ばしょでは つうしんして ひょうじします。ほかは ちずから つくります。たてものの みためは よそうです。')}</small>
    </section>
    <section className="earth-atlas-controls" aria-labelledby="earth-online-rooms">
      <h2 id="earth-online-rooms">{L('オンラインで遊ぶ','Play online','オンラインであそぶ')}</h2>
      <div className="earth-atlas-chips">
        <button disabled={busy||offline||!name.trim()} onClick={()=>pending?onStart(pending.draft,true):void prepare(false,true)}>{pending?.nearby?L('近くの安全な地点でオンラインの部屋を作る','Create an online room on nearby safe ground','ちかくの あんぜんな ばしょで オンラインのへやをつくる'):L('オンラインの部屋を作る','Create an online room','オンラインのへやをつくる')}</button>
        <button disabled={busy} onClick={onJoin}>{L('招待に参加する','Join with an invite','しょうたいにさんかする')}</button>
      </div>
      <p>{L('地図で開始地点を決めてから部屋を作れます。招待から入るとホストと同じワールドで遊べます。','Pick a starting point on the map before creating a room. Joining an invite opens the host’s world.','ちずで はじめるばしょを えらんでから へやをつくれます。しょうたいから ホストと おなじワールドに はいれます。')}</p>
      {preparingOnline&&busy&&<p role="status">{lastProgress.done} / {lastProgress.total} · {L('開始地点を読み込み中','Preparing the starting area','はじめるばしょをよみこみちゅう')}</p>}
      {preparingOnline&&message&&<p role="alert">{message}</p>}
      {preparingOnline&&pending?.nearby&&<p role="status">{pending.nearby}</p>}
    </section>
    <section className="earth-atlas-controls" aria-labelledby="earth-saved-worlds">
      <h2 id="earth-saved-worlds">{L('保存したワールド','Saved worlds','ほぞんしたワールド')}</h2>
      {saved&&saved.length===0&&<p>{L('この端末に保存したワールドはまだありません。','No worlds are saved on this device yet.','このたんまつには まだ ほぞんしたワールドがありません。')}</p>}
      {saveNotice&&<p role="status">{saveNotice}</p>}
      <ul className="earth-atlas-saves">{saved?.map(row=><li key={row.slot}><div><strong>{row.project.name}</strong><span>{row.project.size?`${row.project.size/1000} km × ${row.project.size/1000} km`:'∞'} · {row.project.scale==='real'?L('実寸','Life-size','じっすん'):L('通常','Normal','ふつう')} · {new Date(row.savedAt).toLocaleDateString()}</span>
        <label className="earth-atlas-check"><input type="checkbox" disabled={busy} checked={savedPhoto[row.slot]??(row.project.appearance==='photoreal')}
          onChange={e=>setSavedPhoto({...savedPhoto,[row.slot]:e.target.checked})}/>{photoLabel}</label></div>
        <div className="rpg-local-save-primary-actions">
          <button disabled={busy} onClick={()=>void openSaved(row)}>{L('再開','Resume','さいかい')}</button>
          <button disabled={busy} onClick={()=>setRestartTarget(row)}>{L('はじめから','Start over','はじめから')}</button>
          <button disabled={busy||offline} onClick={()=>void openSaved(row,true)}>{L('共同建築','Build online','いっしょにつくる')}</button>
          <button disabled={busy} onClick={()=>void exportProject(row)}>{L('バックアップ','Back up','バックアップ')}</button>
        </div>
        <button className="earth-area-delete" disabled={busy} onClick={()=>setDeleteTarget(row)}><Trash2 size={16}/>{L('エリアを削除','Delete area','エリアをけす')}</button>
      </li>)}</ul>
      <button disabled={busy} onClick={()=>setLegacy(true)}>{L('旧地域ワールドを開く','Open legacy regions','まえのちいきをひらく')}</button>
    </section>
    {deleteTarget&&<LocalWorldDeleteDialog languageMode={languageMode} name={deleteTarget.project.name} slot={deleteTarget.slot} savedAt={deleteTarget.savedAt}
      onClose={()=>setDeleteTarget(undefined)} onDeleted={()=>{
        setSaved(rows=>rows?.filter(row=>row.slot!==deleteTarget.slot));
        setSaveNotice(L('保存したエリアを削除しました。','Saved area deleted.','ほぞんした エリアを けしました。'));
        setDeleteTarget(undefined);
      }}/>}
    {restartTarget&&<LocalWorldDeleteDialog intent="restart" languageMode={languageMode} name={restartTarget.project.name} slot={restartTarget.slot} savedAt={restartTarget.savedAt}
      onClose={()=>setRestartTarget(undefined)} onDeleted={()=>{
        const {project,slot}=restartTarget;
        setSaved(rows=>rows?.filter(row=>row.slot!==slot));
        setRestartTarget(undefined);
        preview.current?.close();preview.current=undefined;
        importEpoch.current++;setDraftEpoch(++restartEpoch.current);setSource(undefined);setBuild(null);
        select(project,project.name);
        setPhoto(project.appearance==='photoreal');
        setLayer(project.appearance==='photoreal'?'photo':'map');
        setSize(project.size);setQuality(project.quality);setScale(project.scale??'standard');setStyle(project.mode==='adventure'?'adventure':'creative');
        setSaveNotice(L('開始地点を選んで、新しいワールドを作れます。','Choose a starting point for your new world.','はじめるばしょをえらんで、あたらしいワールドをつくれます。'));
        requestAnimationFrame(()=>startPanel.current?.focus());
      }}/>}
    <div className="earth-atlas-layout">
      <section ref={startPanel} tabIndex={-1} className="earth-atlas-map-panel" aria-label={L('開始地点と範囲','Starting point and area','はじめるばしょとはんい')}>
        <div className="earth-atlas-chips">{EARTH_DEMOS.map(demo=><button key={demo.id} disabled={busy} aria-pressed={Math.abs(demo.lat-point.lat)<.000001&&Math.abs(demo.lon-point.lon)<.000001} onClick={()=>select(demo,L(demo.ja,demo.en,demo.hi))}>{L(demo.ja,demo.en,demo.hi)}</button>)}</div>
        <p className="earth-atlas-map-hint">{L('地名を検索し、地図をクリックして開始地点を決めます。ドラッグで地図を移動できます。','Search for a place, then click the map to set your spawn. Drag to pan.','ちめいをけんさくして、ちずをおして はじめるばしょをえらびます。ドラッグすると ちずがうごきます。')}</p>
        <AtlasMap focus={focus} focusRevision={focusRevision} point={point} area={size} layer={layer} offline={offline} onSelect={p=>{if(!busy)select(p,undefined,false);}}
          labels={{map:L('開始地点を選ぶ地図','Select a start on the map','はじめるばしょをえらぶちず'),zoomIn:L('拡大','Zoom in','おおきくする'),zoomOut:L('縮小','Zoom out','ちいさくする'),recenter:L('開始地点へ','Center on start','はじめのばしょへ')}}/>
        <div className="earth-atlas-chips">
          <button aria-pressed={layer==='map'} onClick={()=>setLayer('map')}>{L('一般地図','Map','ちず')}</button>
          <button aria-pressed={layer==='photo'} onClick={()=>setLayer('photo')}>{L('航空写真','Aerial imagery','こうくうしゃしん')}</button>
          <button aria-pressed={layer==='relief'} onClick={()=>setLayer('relief')}>{L('傾斜','Slope','さかのかたむき')}</button>
        </div>
        <div className="earth-atlas-chips earth-atlas-pin-action">
          <output aria-live="polite">{L('選択中の開始地点','Selected start','えらんだ はじめるばしょ')} · {point.lat.toFixed(6)}, {point.lon.toFixed(6)}<br/>{pinLookup?L('地名を確認中…','Looking up the place…','ちめいを しらべています…'):pinName||L('地名・施設名を確認できません','No verified place or landmark name','ちめい・しせつめいが わかりません')}</output>
          <button className="earth-atlas-primary" disabled={busy||pinLookup||!name.trim()}
            onClick={()=>{if(pending)onStart(pending.draft);else void prepare(true);}}>
            {pending?.nearby
              ? L('近くの安全な地点から始める','Start on nearby safe ground','ちかくの あんぜんな ばしょから はじめる')
              : L('ピンの地点から始める','Start at the pin','ピンのばしょから はじめる')}
          </button>
        </div>
        {pinPreparing&&<p role="status">{lastProgress.done} / {lastProgress.total} · {L('開始地点を読み込み中','Preparing the starting area','はじめるばしょをよみこみちゅう')}</p>}
        {(pending?.nearby||pinError)&&<p role="alert">{pending?.nearby||pinError}</p>}
      </section>
      <section className="earth-atlas-controls">
        <h2><MapPin size={19}/>{L('開始地点を選ぶ','Choose a starting point','はじめるばしょをえらぶ')}</h2>
        <Suspense fallback={null}><SearchPlaces worldwide languageMode={languageMode} offline={offline} disabled={busy} query={placeQuery} onQueryChange={value=>{manualQueryRevision.current++;setPlaceQuery(value);}} onSelect={(a,b,label)=>select({lat:a,lon:b},label)}/></Suspense>
        <div className="earth-atlas-coordinates">
          <label>{L('緯度','Latitude','いど')}<input type="number" step="any" min="-85" max="85" value={lat} disabled={busy} onChange={e=>{setLat(e.target.value);setPending(undefined);setSummary(undefined);}}/></label>
          <label>{L('経度','Longitude','けいど')}<input type="number" step="any" min="-180" max="180" value={lon} disabled={busy} onChange={e=>{setLon(e.target.value);setPending(undefined);setSummary(undefined);}}/></label>
          <button disabled={busy} onClick={()=>{const p=coordinates();if(p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<85&&Math.abs(p.lon)<=180)select(p);}}>{L('地図に表示','Show on map','ちずにだす')}</button>
        </div>
        <label>{L('ワールド名','World name','ワールドのなまえ')}<input value={name} maxLength={80} disabled={busy} onChange={e=>{manualNameRevision.current++;setName(e.target.value);setPending(undefined);}}/></label>
        <div className="earth-atlas-coordinates">
          <label>{L('ワールドの広さ','World size','ワールドのひろさ')}<select value={size} disabled={busy} onChange={e=>{setSize(Number(e.target.value) as EarthSize);setPending(undefined);}}>
            {EARTH_SIZES.map(n=><option value={n} key={n}>{n?`${n/1000} km × ${n/1000} km`:L('無限探索','Seamless exploration','むげんたんさく')}</option>)}</select></label>
          <label>{L('再現精度','Reconstruction quality','さいげんのこまかさ')}<select value={quality} disabled={busy} onChange={e=>{setQuality(e.target.value as EarthQuality);setPending(undefined);}}>
            {EARTH_QUALITIES.map((k,i)=><option value={k} key={k}>{qualityNames[i]}</option>)}</select></label>
        </div>
        <label>{L('再現の縮尺','World scale','さいげんの しゅくしゃく')}<select aria-label={L('再現の縮尺','World scale','さいげんの しゅくしゃく')} value={scale} disabled={busy} onChange={e=>{setScale(e.target.value==='real'?'real':'standard');setPending(undefined);setSummary(undefined);}}>
          <option value="standard">{L('通常（今までどおり）','Normal (as before)','ふつう（いままで どおり）')}</option>
          <option value="real">{L('実寸（主人公 約1.78 m）','Life-size (player ≈ 1.78 m)','じっすん（しゅじんこう やく1.78 m）')}</option>
        </select></label>
        {scale==='real'&&<p className="earth-atlas-map-hint">{L('地図の距離・標高と、分かる建物の高さを実寸で再現します。高さの情報がない建物は、階数や用途から推定します。',
          'Use mapped distances, elevations, and known building heights. Estimate missing heights from storeys or use.',
          'ちずの きょり・たかさと、わかる たてものの たかさを じっすんで つくります。わからない たかさは、かいすうや つかいかたから きめます。')}</p>}
        <label>{L('遊び方','Play style','あそびかた')}<select value={style} disabled={busy} onChange={e=>{setStyle(e.target.value==='adventure'?'adventure':'creative');setPending(undefined);}}>
          <option value="creative">{L('創造モード · 素材無制限・飛行','Creative · unlimited materials and flight','そうぞう · そざいむげん・ひこう')}</option>
          <option value="adventure">{L('探索モード · 採掘・資材消費','Exploration · gather and spend materials','たんさく · そざいをあつめてつかう')}</option>
        </select></label>
        <div className="earth-atlas-data">
          <span>{size?`${(size/1000)**2} km²`:L('移動に合わせて生成','Generates as you travel','すすみながらつくります')} · {L('1ブロック ≈ 1 m','1 block ≈ 1 m','1ブロック ≈ 1 m')}</span>
          <span>{L('標高','Elevation','ひょうこう')} · {summary?.sources||'GSI DEM / Mapzen Terrain'}</span>
          <span>{L('道路・建物','Roads and buildings','どうろ・たてもの')} · {region?`${storageText(region.bytes)} (OSM)`:L('周辺の地物を取得','Loads nearby map features','まわりのちぶつをよみこみます')}</span>
          <span>{L('ストレージ','Storage','ストレージ')} · {storage?storageText(storage.bytes):'—'}{storage?.free!==undefined?` · ${L('空き','Free','あき')} ${storageText(storage.free)}`:''}</span>
        </div>
        {busy&&!pinPreparing&&!preparingOnline&&<p role="status">{lastProgress.done} / {lastProgress.total} · {L('開始地点を読み込み中','Preparing the starting area','はじめるばしょをよみこみちゅう')}</p>}
        {summary&&<div className="earth-atlas-data" role="status">
          <strong>{summary.features}</strong>
          <span>{L('標高取得','Elevation coverage','ひょうこうがとれたかず')} {number(summary.ground)} / {number(summary.total)}{summary.ground>0?` · ${summary.min}–${summary.max} m`:''}</span>
          <span>{L('建物のマス','Building cells','たてもののマス')} {number(summary.buildings)} · {L('道路・鉄道のマス','Road and rail cells','どうろとてつどうのマス')} {number(summary.transport)}</span>
          <span>{L('今回の取得量','Downloaded in this session','こんかいよみこんだりょう')} {storageText(summary.bytes)}</span>
        </div>}
        {!preparingOnline&&message&&<p role="alert">{message}</p>}
        <div className="earth-atlas-chips"><button className={!pending?'earth-atlas-primary':''} disabled={busy||pinLookup||!name.trim()} onClick={()=>void prepare()}>{L('開始地点を生成','Prepare starting area','はじめのばしょをつくる')}</button>
          {pending&&<button className="earth-atlas-primary" onClick={()=>onStart(pending.draft)}>{pending.nearby?L('近くの安全な地点でゲームを始める','Start the world on nearby safe ground','ちかくの あんぜんな ばしょで ゲームをはじめる'):L('ゲームを始める','Start world','ゲームをはじめる')}</button>}
          {pending&&import.meta.env.VITE_ONLINE_SERVER_URL&&!offline&&!source&&!build&&<button disabled={busy} onClick={()=>void openServerWorld(pending.draft)}>{L('サーバーで新規共同部屋','New shared world on server','サーバーにあたらしいへやをつくる')}</button>}</div>
      </section>
    </div>
    <details className="earth-atlas-controls"><summary>{L('データ・インポート・旧ワールド','Data, importing and legacy worlds','データ・よみこみ・まえのワールド')}</summary>
      <label className="earth-atlas-check"><input type="checkbox" checked={offline} disabled={busy} onChange={e=>{setOffline(e.target.checked);setPending(undefined);}}/>{L('保存済みの地形をオフラインで利用','Use cached terrain offline','ほぞんしたちけいをオフラインでつかう')}</label>
      <div className="earth-atlas-chips">
        <label>{L('地形キャッシュ上限','Terrain cache limit','ちけいキャッシュのじょうげん')}<select value={EARTH_CACHE_PRESETS.includes(budget)?budget:0} disabled={busy} onChange={e=>{const next=Number(e.target.value);if(next){setEarthCacheBudget(next);setBudget(next);}else setBudget(1024*m);}}>{EARTH_CACHE_PRESETS.map(n=><option value={n} key={n}>{storageText(n)}</option>)}<option value="0">{L('カスタム','Custom','じぶんできめる')}</option></select></label>
        {!EARTH_CACHE_PRESETS.includes(budget)&&<label>MiB<input type="number" min="1" max="20480" value={budget/m} onChange={e=>{const next=Number(e.target.value)*m;if(Number.isSafeInteger(next)&&next>=m&&next<=20480*m){setEarthCacheBudget(next);setBudget(next);}}}/></label>}
        <button disabled={busy} onClick={()=>{void clearAtlasCache().then(loadStorage).catch(()=>setMessage(L('一時データを削除できませんでした','Could not clear cached data','いちじデータをけせませんでした')));}}>{L('地形キャッシュを削除','Clear terrain cache','ちけいキャッシュをけす')}</button>
      </div>
      <div className="earth-atlas-chips">
        <button disabled={busy||offline||!!download} onClick={()=>void downloadTerrain()}><Download size={16}/>{size===1000?'1 km × 1 km':'4 km × 4 km'} · {L('標高と地物を先に取得','Download terrain and features','ちけいとちぶつをさきによむ')}</button>
        {download&&<><progress value={download.done} max={download.total} aria-label={L('地域の取得進捗','Area download progress','ちいきのよみこみぐあい')}/>
          <button onClick={()=>downloadController.current?.abort()}>{L('取得を停止','Stop download','よみこみをとめる')}</button></>}
      </div>
      <label><Download size={17}/>{L('地域地物を追加（GeoJSON・PLATEAU CityGML）','Add regional features (GeoJSON or PLATEAU CityGML)','ちいきのちぶつをよむ（GeoJSON・PLATEAU CityGML）')}
        <input key={draftEpoch} disabled={busy} type="file" accept=".geojson,.json,.gml,.xml,application/geo+json" onChange={event=>{
          const file=event.target.files?.[0],epoch=++importEpoch.current;setSource(undefined);setPending(undefined);if(!file||file.size>EARTH_VECTOR_LIMIT)return;
          void file.text().then(async data=>{
            try {
              const features=/\.(?:xml|gml)$/i.test(file.name)?(await import('./importers/citygml.mjs')).cityGmlToFeatures(data,{wide:true}):JSON.parse(data);
              const {VectorIndex}=await import('./vectorAtlas');
              new VectorIndex(makeEarthProject(name,point,size,quality),features);
              if(alive.current&&epoch===importEpoch.current){setSource(JSON.stringify(features));setMessage(file.name);}
            }catch{if(alive.current&&epoch===importEpoch.current)setMessage(L('地物を読み込めませんでした。CityGMLはEPSG:6697に対応します。','Could not import map features. CityGML requires EPSG:6697.','ちぶつをよみこめませんでした。CityGMLはEPSG:6697をつかってね。'));}
          });
        }}/>
      </label>
      <Suspense key={draftEpoch} fallback={null}><LargeBuildPicker languageMode={languageMode} disabled={busy||style==='adventure'} onChange={value=>{if(alive.current&&draftEpoch===restartEpoch.current){setBuild(value);setPending(undefined);}}}/></Suspense>
      <label>{L('バックアップを新しいワールドとして復元','Restore a backup as a new world','バックアップをあたらしいワールドとしてひらく')}
        <input disabled={busy} type="file" accept=".json" onChange={event=>{
          const file=event.target.files?.[0];if(!file)return;
          void import('./atlasTransfer').then(m=>m.importAtlas(file)).then(loadSaves)
            .then(()=>setMessage(L('ワールドを復元しました','World restored','ワールドをもどしました')))
            .catch(()=>setMessage(L('バックアップを復元できませんでした','Could not restore the backup','バックアップをもどせませんでした')));
        }}/></label>
      <p>{L('外観や水深は、現地データにない部分をゲーム用に補っています。','The game estimates building details and water depth where source data is unavailable.','たてもののこまかいかたちやみずのふかさは、データがないぶぶんをゲームでつくります。')}</p>
    </details>
    <footer><a href="https://www.gsi.go.jp/" target="_blank" rel="noreferrer">{L('国土地理院','Geospatial Information Authority of Japan','こくどちりいん')}</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors (ODbL)</a> · <a href="https://versatiles.org/" target="_blank" rel="noreferrer">VersaTiles</a> · <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen Terrain Tiles</a></footer>
  </main>;
}

const SearchPlaces = lazy(() => import('./PlacePicker'));
