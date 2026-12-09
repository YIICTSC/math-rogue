import {useEffect,useRef,useState,type RefObject} from 'react';
import {Camera,Download,X} from 'lucide-react';
import {captureStudioScene,type StudioCaptureSource} from './islandStudioCapture';
import type {VacationVillaId} from './islandVacationVillas';
import './islandVacationPhoto.css';

type Photo={url:string;source:StudioCaptureSource;inside:boolean};
export function IslandVacationPhoto({scene,id,inside,lang,paused}:{scene:RefObject<HTMLDivElement|null>;id:VacationVillaId;inside:boolean;lang:0|1|2;paused:boolean}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [photo,setPhoto]=useState<Photo|null>(null),[pending,setPending]=useState(false),[failed,setFailed]=useState(false);
 const request=useRef(0),busy=useRef(false);
 useEffect(()=>()=>{request.current++;},[]);
 useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo.url);},[photo]);
 const take=async()=>{
  if(paused||busy.current)return;
  busy.current=true;const ticket=++request.current;
  setPending(true);setFailed(false);
  try{
   const image=await captureStudioScene(scene.current);
   if(ticket!==request.current)return;
   if(!image){setFailed(true);return;}
   setPhoto({url:URL.createObjectURL(image.blob),source:image.source,inside});
  }catch{if(ticket===request.current)setFailed(true);}
  finally{if(ticket===request.current){busy.current=false;setPending(false);}}
 };
 return <aside className="island-vacation-photo" data-vacation-photo>
  <div className="island-studio-row">
   <button type="button" data-vacation-photo-take disabled={pending||paused} onClick={()=>void take()}><Camera size={18}/>{pending?L('撮影中…','Taking photo…','さつえいちゅう…'):L('記念写真を撮る','Take a souvenir photo','きねんしゃしんを とる')}</button>
  </div>
  {failed&&<p role="status">{L('撮影できませんでした。庭や室内の表示を待ってから、もう一度試してください。','Could not take a photo. Wait for the room or garden to appear and try again.','しゃしんを とれませんでした。にわや へやが でたら、もういちど ためしてね。')}</p>}
  {photo&&<figure data-vacation-photo-preview={photo.source}>
   <img src={photo.url} alt={photo.inside?L('撮影した別荘の室内','Souvenir photo of the villa interior','とった べっそうの へや'):L('撮影した別荘の庭','Souvenir photo of the villa garden','とった べっそうの にわ')}/>
   <figcaption>{(photo.inside?L('別荘の室内','Villa interior','べっそうの へや'):L('別荘の庭','Villa garden','べっそうの にわ'))+' · '+(photo.source==='3d'?'3D':L('軽量表示','Lightweight view','けいりょう ひょうじ'))}</figcaption>
   <div className="island-studio-row">
    <a className="island-vacation-download" href={photo.url} download={'island-'+id+'-'+(photo.inside?'interior':'garden')+'.png'} data-vacation-photo-download><Download size={18}/>{L('PNGを保存','Save PNG','PNGを ほぞん')}</a>
    <button type="button" onClick={()=>setPhoto(null)}><X size={17}/>{L('写真を閉じる','Close photo','しゃしんを とじる')}</button>
   </div>
  </figure>}
 </aside>;
}
