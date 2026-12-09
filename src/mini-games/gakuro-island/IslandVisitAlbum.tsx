import React,{useEffect,useRef,useState} from 'react';
import {ALBUM_CAPACITY,ALBUM_TONES,type AlbumFrame,type AlbumView} from './islandVisitAlbumState';
import type {IslandVisitPreview} from './islandVisitPreview';
import {drawIslandPostcard,scenicIslandFrame} from './islandVisitPostcard';

type Props={map:IslandVisitPreview;album:AlbumView;host:boolean;lang:0|1|2;pending:boolean;result:string;
 take:(frame:AlbumFrame)=>void;remove:(photo:number)=>void};
type CanvasProps={map:IslandVisitPreview;frame:AlbumFrame;label:string;large?:boolean;canvas?:React.RefObject<HTMLCanvasElement|null>};

function Postcard({map,frame,label,large=false,canvas}:CanvasProps){
 const own=useRef<HTMLCanvasElement|null>(null),ref=canvas??own;
 useEffect(()=>{if(ref.current)drawIslandPostcard(ref.current,map,frame);},[map,frame,ref]);
 return <canvas ref={ref} width={large?640:240} height={large?416:156} aria-label={label} role="img"/>;
}

export function IslandVisitAlbum({map,album,host,lang,pending,result,take,remove}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [frame,setFrame]=useState<AlbumFrame>(()=>scenicIslandFrame(map));
 const [selected,setSelected]=useState<number|null>(null),[confirm,setConfirm]=useState<number|null>(null);
 const canvas=useRef<HTMLCanvasElement|null>(null);
 const photo=album.photos.find(p=>p.id===selected),shown=photo??frame;
 const styles={day:L('昼','Daylight','ひる'),sunset:L('夕焼け','Sunset','ゆうやけ'),moon:L('月夜','Moonlight','つきよ')};
 const label=L('島の風景写真','Island landscape photo','しまの ふうけいしゃしん');
 function move(dx:number,dz:number){
  setFrame(f=>({...f,x:Math.max(0,Math.min(map.width-1,f.x+dx)),z:Math.max(0,Math.min(map.height-1,f.z+dz))}));
 }
 function download(){
  if(!canvas.current||!photo)return;
  const link=document.createElement('a');link.href=canvas.current.toDataURL('image/png');
  link.download='island-visit-'+photo.id+'.png';link.click();
 }
 return <section className="island-visit-album" data-visit-album={album.rev} aria-label={L('島の風景アルバム','Island landscape album','しまの ふうけいアルバム')}>
  <header><h3>{L('島の風景アルバム','Island landscape album','しまの ふうけいアルバム')}</h3>
   <b data-visit-photo-count={album.photos.length}>{album.photos.length}/{ALBUM_CAPACITY}</b></header>
  <p>{L('見学を許可した地形だけを撮影します。撮った風景は仲間と見られます。名前や持ち物は写りません。','Frame the island terrain and take a photo for your group. Names and personal items are not included.','けんがくできる ちけいを とって なかまと みよう。なまえや もちものは うつりません。')}</p>
  <figure data-visit-camera={photo?'photo':'live'}><Postcard canvas={canvas} map={map} frame={shown} large label={label}/>
   <figcaption>{photo?L('写真','Photo','しゃしん')+' '+photo.id:styles[shown.tone]}</figcaption>
  </figure>
  {!photo?<div className="island-visit-camera-controls">
   <fieldset><legend>{L('構図','Frame','かまえかた')}</legend>
    {([[0,-1,'↑',L('北へ','North','きた')],[-1,0,'←',L('西へ','West','にし')],
    [1,0,'→',L('東へ','East','ひがし')],[0,1,'↓',L('南へ','South','みなみ')]] as const).map(([x,z,glyph,name])=>
     <button key={glyph} type="button" data-visit-camera-move={name} aria-label={name}
      disabled={frame.x+x<0||frame.x+x>=map.width||frame.z+z<0||frame.z+z>=map.height} onClick={()=>move(x,z)}>{glyph}</button>)}
   </fieldset>
   <fieldset><legend>{L('光','Light','ひかり')}</legend>
    {ALBUM_TONES.map(tone=><button type="button" key={tone} data-visit-camera-tone={tone}
      aria-pressed={frame.tone===tone} onClick={()=>setFrame(f=>({...f,tone}))}>{styles[tone]}</button>)}
   </fieldset>
   <button className="island-visit-shutter" type="button" data-visit-camera-capture disabled={pending||album.photos.length>=ALBUM_CAPACITY}
    onClick={()=>take(frame)}>{L('撮って共有','Capture and share','とって みんなに みせる')}</button>
  </div>:<div className="island-visit-camera-controls">
   <button type="button" onClick={()=>{setSelected(null);setConfirm(null);}}>{L('カメラへ戻る','Back to camera','カメラへ もどる')}</button>
   <button type="button" data-visit-camera-download onClick={download}>{L('PNGを保存','Save PNG','PNGを ほぞん')}</button>
   {host&&(confirm===photo.id?
    <><button type="button" data-visit-camera-confirm disabled={pending} onClick={()=>{remove(photo.id);setConfirm(null);}}>{L('共有からはずす','Remove from album','アルバムから はずす')}</button>
    <button type="button" onClick={()=>setConfirm(null)}>{L('やめる','Cancel','やめる')}</button></>:
    <button type="button" data-visit-camera-remove onClick={()=>setConfirm(photo.id)}>{L('共有を取り消す…','Stop sharing…','きょうゆうを やめる…')}</button>)}
  </div>}
  {album.photos.length>0&&<div className="island-visit-camera-thumbs" aria-label={L('共有した写真','Shared pictures','みんなの しゃしん')}>
   {album.photos.map(p=><button type="button" key={p.id} data-visit-camera-photo={p.id} aria-pressed={selected===p.id}
    onClick={()=>{setSelected(p.id);setConfirm(null);}}>
     <Postcard map={map} frame={p} label={label}/><span>{styles[p.tone]} · {p.id}</span>
   </button>)}</div>}
  {result==='storage'&&<p role="status">{L('写真を保存できませんでした。アルバムは変更していません。','Could not save. The album did not change.','しゃしんを ほぞんできませんでした。アルバムは かわっていません。')}</p>}
  {result==='full'&&<p role="status">{L('このアルバムの上限に達しました。','This album reached its limit.','この アルバムの じょうげんです。')}</p>}
  {result==='stale'&&<p role="status">{L('仲間が先に操作しました。最新のアルバムを見てね。','A visitor changed the album first. Check the latest pictures.','なかまが さきに そうさしました。あたらしい アルバムを みてね。')}</p>}
 </section>;
}
