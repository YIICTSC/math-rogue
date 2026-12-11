import {useState} from 'react';
import {Camera,Columns2} from 'lucide-react';
import {IslandStudioView} from './IslandStudioView';
import {STUDIO_FURNITURE,STUDIO_OPTIONS,type StudioJob,type StudioItem,type StudioPlan} from './islandDesignStudio.ts';
import {readStudioPhoto,saveStudioPhoto} from './islandStudioPhoto';
import type {VillaIdentity} from './islandVillaLayout';
import './islandStudioComparison.css';

const interiorKeys=['wall','floor','light'] as const;
const exteriorKeys=['site','exterior','garden','season','time','weather'] as const;
export function IslandStudioComparison({identity,job,inside,plan,lang,readonly=false}:{identity:VillaIdentity;job:StudioJob;inside:boolean;plan:StudioPlan;lang:0|1|2;readonly?:boolean}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [photo,setPhoto]=useState(()=>readStudioPhoto(identity,job,inside)),[open,setOpen]=useState(false),[confirm,confirmReplace]=useState(false),[notice,setNotice]=useState('');
 function capture(){
  if(readonly)return;
  if(!saveStudioPhoto(identity,job,inside,plan)){
   setNotice(L('保存できませんでした。前の比較写真はそのままです。','Could not save. Your previous comparison is unchanged.','ほぞんできません。まえの しゃしんは そのままです。'));return;
  }
  setPhoto({inside,plan});setNotice(L('比較用に保存しました。','Saved a comparison view.','くらべる しゃしんを ほぞんしたよ。'));confirmReplace(false);
 }
 if(readonly&&!photo)return null;
 const changed=photo?(inside?interiorKeys:exteriorKeys).filter(key=>photo.plan.options[key]!==plan.options[key]):[];
 const furniture=photo&&inside?(Object.keys(STUDIO_FURNITURE) as StudioItem[]).filter(id=>photo.plan.pieces[id]!==plan.pieces[id]):[];
 const tile=(value:number|undefined)=>value===undefined?L('なし','Absent','なし'):(value%5+1)+' / '+(Math.floor(value/5)+1);
 return <aside className="island-studio-comparison" data-studio-comparison>
  <div className="island-studio-row">
   {!readonly&&<button type="button" data-studio-save-compare onClick={()=>{if(photo)confirmReplace(true);else capture();}}><Camera size={17}/>{L('比較用の写真を残す','Keep a comparison photo','くらべる しゃしんを のこす')}</button>}
   {photo&&<button type="button" aria-expanded={open} data-studio-toggle-compare onClick={()=>{setOpen(!open);confirmReplace(false);}}><Columns2 size={17}/>{open?L('比較を閉じる','Close comparison','くらべるのを やめる'):L('前の写真と比べる','Compare with earlier photo','まえの しゃしんと くらべる')}</button>}
  </div>
  {confirm&&<div className="island-studio-row">
   <span>{L('前の比較写真を、今の画面で置き換えますか？','Replace the previous comparison photo?','まえの しゃしんを いまの がめんで おきかえる？')}</span>
   <button type="button" data-studio-replace-compare onClick={capture}>{L('置き換える','Replace','おきかえる')}</button>
   <button type="button" onClick={()=>confirmReplace(false)}>{L('やめる','Cancel','やめる')}</button>
  </div>}
  {open&&photo&&<div className="island-studio-compare-pair" data-studio-compare-pair>
   <figure><figcaption>{L('前の写真','Earlier photo','まえの しゃしん')}</figcaption><IslandStudioView job={job} inside={inside} plan={photo.plan} visit={null} lowQuality/></figure>
   <figure><figcaption>{L('いまの設計','Current design','いまの せっけい')}</figcaption><IslandStudioView job={job} inside={inside} plan={plan} visit={null} lowQuality/></figure>
   <div className="island-studio-compare-summary">
    <p>{inside?L('室内の同じ角度で比較','Same interior angle','しつないを おなじ かどから くらべる'):L('庭の同じ角度で比較','Same garden angle','にわを おなじ かどから くらべる')}</p>
    {(changed.length>0||furniture.length>0)?<ul>
     {changed.map(key=><li key={key}>{STUDIO_OPTIONS[key][photo.plan.options[key]][lang]} → {STUDIO_OPTIONS[key][plan.options[key]][lang]}</li>)}
     {furniture.map(id=><li key={id}>{STUDIO_FURNITURE[id][lang]}：{tile(photo.plan.pieces[id])} → {tile(plan.pieces[id])}</li>)}
    </ul>:<p>{L('見た目の変更はありません。','There are no visual changes.','みために へんこうが ありません。')}</p>}
   </div>
  </div>}
  {notice&&<p role="status">{notice}</p>}
 </aside>;
}
