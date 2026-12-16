import React, {useEffect, useRef, useState} from 'react';
import {Minus, Plus, LocateFixed} from 'lucide-react';
import {earthGeo, earthXY, type EarthProject, type GeoPoint} from './atlas';
import {pixelAt} from './providers/gsi.mjs';

type Layer = 'map'|'photo'|'relief';
const TILE = 256;
const BASE = 'https://cyberjapandata.gsi.go.jp/xyz';
const OSM_RASTER = 'https://tile.openstreetmap.org';
const LAYERS = {
  map: {path:'std', format:'png'},
  photo: {path:'seamlessphoto', format:'jpg'},
  relief: {path:'slopemap', format:'png'},
} as const;
const wrap = (n:number,size:number)=>((n%size)+size)%size;

function coordinates(x: number, y: number, zoom: number): GeoPoint {
  const pixels = TILE * 2 ** zoom;
  return {lat: Math.max(-84.9, Math.min(84.9, Math.atan(Math.sinh(Math.PI * (1-2*y/pixels))) * 180/Math.PI)),
    lon: wrap(x,pixels)/pixels*360-180};
}

type MapProps = {
  focus: GeoPoint;
  point: GeoPoint;
  focusRevision?: number;
  area?: number;
  project?: EarthProject;
  player?: GeoPoint;
  layer: Layer;
  offline?: boolean;
  onSelect: (location: GeoPoint) => void;
  labels: {map:string; zoomIn:string; zoomOut:string; recenter:string};
};

export default function AtlasMap({focus, point, focusRevision, area, project, player, layer, offline, onSelect, labels}: MapProps) {
  const [zoom,setZoom] = useState(14);
  const [center,setCenter] = useState(focus);
  const [bounds,setBounds] = useState({width:0,height:0});
  const [loadError,setLoadError] = useState(false);
  const [osmFallback,setOsmFallback] = useState(false);
  const element = useRef<HTMLDivElement>(null);
  const hand = useRef<{id:number; x:number; y:number; px:number; py:number; moved:boolean}|undefined>(undefined);
  useEffect(()=>{setCenter(focus);},[focus.lat,focus.lon,focusRevision]);
  useEffect(()=>{setLoadError(false);setOsmFallback(false);},[layer,zoom,offline,focus.lat,focus.lon]);
  useEffect(()=>{
    const host = element.current;
    if(!host)return;
    const track = ()=>setBounds({width:host.clientWidth,height:host.clientHeight});
    track();
    const observer = new ResizeObserver(track);
    observer.observe(host);
    return ()=>observer.disconnect();
  },[]);
  const pan = pixelAt(center.lat,center.lon,zoom), span = TILE * 2 ** zoom;
  const left = pan.x - bounds.width/2, top = pan.y - bounds.height/2;
  const tileNodes: React.ReactNode[] = [];
  const endpoint = LAYERS[layer], zoomLimit = layer==='relief'?15:18;
  const activeLayer = zoom > zoomLimit ? LAYERS.map : endpoint;
  const useOsm = activeLayer===LAYERS.map&&(center.lat<24||center.lat>47||center.lon<122||center.lon>154);
  if(!offline&&bounds.width&&bounds.height){
    for(let j=Math.floor(top/TILE);j<=Math.floor((top+bounds.height)/TILE);j++){
      if(j<0||j>=2**zoom)continue;
      for(let i=Math.floor(left/TILE);i<=Math.floor((left+bounds.width)/TILE);i++){
        const tile=`${zoom}/${wrap(i,2**zoom)}/${j}`;
        const osmUrl=`${OSM_RASTER}/${tile}.png`;
        tileNodes.push(<img key={`${useOsm?'osm':activeLayer.path}:${zoom}:${i},${j}`} className="earth-map-tile" alt="" draggable={false}
          width={TILE} height={TILE} referrerPolicy={useOsm?'strict-origin-when-cross-origin':'no-referrer'}
          style={{left:i*TILE-left,top:j*TILE-top}}
          src={useOsm?osmUrl:`${BASE}/${activeLayer.path}/${tile}.${activeLayer.format}`}
          onError={e=>{
            const image=e.currentTarget;
            if (activeLayer===LAYERS.map&&image.src!==osmUrl) {
              image.referrerPolicy='strict-origin-when-cross-origin';
              image.src=osmUrl;
              setOsmFallback(true);
            } else setLoadError(true);
          }}/>);
      }
    }
  }
  const at = (geo:GeoPoint)=>{
    const p=pixelAt(geo.lat,geo.lon,zoom);
    return {left:wrap(p.x-pan.x+span/2,span)-span/2+bounds.width/2,top:p.y-top};
  };
  const selected = at(point);
  const frame = area ? {lo:earthGeo(point,{x:-area/2,z:-area/2}),hi:earthGeo(point,{x:area/2,z:area/2})} : undefined;
  const geoFrame = frame?.lo&&frame.hi?{a:at(frame.lo),b:at(frame.hi)}:undefined;
  const localization = player&&at(player);
  const choose = (x:number,y:number)=>{
    const geo=coordinates(left+x,top+y,zoom);
    if(project&&project.size){
      const target=earthXY(project,geo);
      if(Math.abs(target.x)>=project.size/2||Math.abs(target.z)>=project.size/2)return;
    }
    onSelect(geo);
  };
  return <div className="earth-atlas-map-shell">
    <div className="earth-atlas-map" ref={element} role="application" tabIndex={0} aria-label={labels.map}
      data-tile-error={loadError} data-testid="earth-atlas-map"
      onPointerDown={e=>{
        if(e.button!==0)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        hand.current={id:e.pointerId,x:e.clientX,y:e.clientY,px:pan.x,py:pan.y,moved:false};
      }}
      onPointerMove={e=>{
        const start=hand.current;
        if(start?.id!==e.pointerId)return;
        const dx=e.clientX-start.x,dy=e.clientY-start.y;
        if(Math.hypot(dx,dy)>5)start.moved=true;
        if(start.moved)setCenter(coordinates(start.px-dx,start.py-dy,zoom));
      }}
      onPointerUp={e=>{
        const start=hand.current;hand.current=undefined;
        if(start?.id!==e.pointerId||start.moved)return;
        const host=e.currentTarget,rect=host.getBoundingClientRect();
        const x=(e.clientX-rect.left)*host.offsetWidth/rect.width-host.clientLeft;
        const y=(e.clientY-rect.top)*host.offsetHeight/rect.height-host.clientTop;
        if(x>=0&&y>=0&&x<host.clientWidth&&y<host.clientHeight)choose(x,y);
      }}
      onPointerCancel={()=>{hand.current=undefined;}}
      onKeyDown={e=>{
        const move:Record<string,[number,number]>={ArrowUp:[0,-56],ArrowDown:[0,56],ArrowLeft:[-56,0],ArrowRight:[56,0]};
        if(move[e.key]){e.preventDefault();setCenter(coordinates(pan.x+move[e.key][0],pan.y+move[e.key][1],zoom));}
        if(e.key==='Enter'){e.preventDefault();choose(bounds.width/2,bounds.height/2);}
        if(e.key==='+'||e.key==='=')setZoom(v=>Math.min(18,v+1));
        if(e.key==='-')setZoom(v=>Math.max(4,v-1));
      }}>
      {tileNodes}
      {geoFrame&&<span className="earth-area-box" style={{left:geoFrame.a.left,top:geoFrame.a.top,width:geoFrame.b.left-geoFrame.a.left,height:geoFrame.b.top-geoFrame.a.top}}/>}
      <span className="earth-map-target" style={selected}/>
      {localization&&<span className="earth-map-player" style={localization}/>}
    </div>
    <div className="earth-map-controls">
      <button type="button" aria-label={labels.zoomIn} onClick={()=>setZoom(v=>Math.min(18,v+1))}><Plus size={19}/></button>
      <button type="button" aria-label={labels.zoomOut} onClick={()=>setZoom(v=>Math.max(4,v-1))}><Minus size={19}/></button>
      <button type="button" aria-label={labels.recenter} onClick={()=>setCenter(player??focus)}><LocateFixed size={19}/></button>
    </div>
    <span className="earth-map-source">
      {!useOsm&&<a href="https://maps.gsi.go.jp/help/termsofuse.html" target="_blank" rel="noreferrer">GSI Maps</a>}
      {osmFallback&&!useOsm&&' · '}
      {(osmFallback||useOsm)&&<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
    </span>
  </div>;
}
