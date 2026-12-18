import React,{useEffect,useRef,useState} from 'react';
import {INSIDE_ICONS,INSIDE_ART_PACKS,INSIDE_ART_COUNT,insideArtIcon,MAX_INSIDE_PHOTO_LENGTH,type InsideArtPack,type InsideProfile} from './insideProfile';
import cool from './avatars/cool.webp';
import emo from './avatars/emo.webp';
import style from './avatars/style.webp';
import anime from './avatars/anime.webp';
type Translate=(ja:string,en:string)=>string;
const packs={cool,emo,style,anime};
const copy={emoji:['絵文字','Emoji'],photo:['写真','Photo'],cool:['かっこいい','Cool'],emo:['エモい','Dreamy'],style:['おしゃれ','Stylish'],anime:['アニメ','Anime']} as const;
type Category='emoji'|'photo'|InsideArtPack;
const categories:Category[]=['emoji',...INSIDE_ART_PACKS,'photo'];
export function InsideAvatar({profile}:{profile?:Pick<InsideProfile,'icon'|'photo'>}){
 const art=insideArtIcon(profile?.icon);
 return <span className="inl-avatar" aria-hidden="true" data-avatar-art={!profile?.photo&&art?profile?.icon:undefined}>
  {profile?.photo?<img src={profile.photo} alt="" draggable={false}/>:art?
  <span className="inl-avatar-sprite" style={{backgroundImage:'url('+packs[art.pack]+')',backgroundPosition:(art.slot%4)*100/3+'% '+Math.floor(art.slot/4)*100/3+'%'}}/>
  :profile?.icon??INSIDE_ICONS[0]}</span>;
}
export function InsideProfilePicker({value,onChange,t}:{value:InsideProfile;onChange:(v:InsideProfile)=>void;t:Translate}){
 const [category,setCategory]=useState<Category>('emoji');
 const [camera,setCamera]=useState(false),[warning,setWarning]=useState(''),[ready,setReady]=useState(false);
 const video=useRef<HTMLVideoElement>(null),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(!camera)return;
  let active=true;let stream:MediaStream|undefined;
  navigator.mediaDevices?.getUserMedia({video:{facingMode:'user',width:{ideal:320},height:{ideal:320}},audio:false}).then(s=>{
   if(!active){s.getTracks().forEach(track=>track.stop());return;}
   stream=s;
   if(video.current){video.current.srcObject=s;void video.current.play().catch(()=>{});}
  }).catch(()=>{if(active){setWarning(t('カメラを使えません。イラストや絵文字を選べます。','The camera is unavailable. Try an illustration or emoji.'));setCamera(false);}});
  return ()=>{active=false;stream?.getTracks().forEach(track=>track.stop());};
 },[camera]); // Capture the locale when opening.
 const stop=()=>{setCamera(false);setReady(false);};
 const choose=(icon:string,photo?:string)=>{onChange({...value,icon,photo});dialog.current?.close();};
 const take=()=>{
  const v=video.current;if(!v||!v.videoWidth||!v.videoHeight)return;
  const square=Math.min(v.videoWidth,v.videoHeight),canvas=document.createElement('canvas');
  for(const size of [48,36,28]){
   canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');if(!ctx)break;
   ctx.drawImage(v,(v.videoWidth-square)/2,(v.videoHeight-square)/2,square,square,0,0,size,size);
   const photo=canvas.toDataURL('image/jpeg',0.59);
   if(photo.length<=MAX_INSIDE_PHOTO_LENGTH){choose(value.icon,photo);stop();return;}
  }
  setWarning(t('撮影できませんでした。イラストや絵文字を選べます。','Could not capture the photo. Try an illustration or emoji.'));stop();
 };
 const options=category==='photo'?[]:category==='emoji'?INSIDE_ICONS:Array.from({length:INSIDE_ART_COUNT},(_,i)=>category+'-'+String(i+1).padStart(2,'0'));
 return <div className="inl-profile">
  <label>{t('参加名（ニックネーム・任意）','Nickname (optional)')}<input value={value.name} maxLength={32} autoComplete="off" onChange={e=>onChange({...value,name:e.target.value})} placeholder={t('空欄なら調査員番号','Leave empty for a number')}/></label>
  <button type="button" className="inl-icon-opener" onClick={()=>{setCategory(value.photo?'photo':insideArtIcon(value.icon)?.pack??'emoji');setWarning('');dialog.current?.showModal();}}>
   <InsideAvatar profile={value}/>{t('アイコンを選ぶ','Choose an icon')}</button>
  <p>{t('本名や学校名は使わないでください。','Do not use real names or school names.')}</p>
  <dialog ref={dialog} className="inl-icon-picker" aria-label={t('参加者アイコンを選ぶ','Choose player icon')} onClose={stop}>
   <div className="inl-icon-picker-body">
    <header><div><small>{t('調査員プロフィール','INVESTIGATOR PROFILE')}</small><h2>{t('アイコンを選ぶ','Choose an icon')}</h2></div><button type="button" onClick={()=>dialog.current?.close()}>{t('閉じる','Close')}</button></header>
    <nav aria-label={t('アイコンの種類','Icon categories')}>{categories.map(id=><button key={id} type="button" aria-pressed={id===category} onClick={()=>{stop();setWarning('');setCategory(id);}}>{t(copy[id][0],copy[id][1])}</button>)}</nav>
    {category==='photo'?<section className="inl-icon-photo">
     <p>{t('使うと選んだ写真だけが、同じ部屋の参加者に表示されます。ほかの人を写さないでください。','Only the photo you accept is visible to players in this room. Do not photograph other people.')}</p>
     {!camera?<button type="button" onClick={()=>{setWarning('');if(!navigator.mediaDevices?.getUserMedia){setWarning(t('この端末ではカメラを使えません。','Camera is not available on this device.'));return;}setCamera(true);}}>{t(value.photo?'写真を撮り直す':'カメラで写真を撮る',value.photo?'Retake photo':'Take a photo')}</button>
     :<div className="inl-camera"><video ref={video} onLoadedData={()=>setReady(true)} autoPlay playsInline muted /><button type="button" disabled={!ready} onClick={take}>{t('この写真を使う','Use this photo')}</button><button type="button" onClick={stop}>{t('やめる','Cancel camera')}</button></div>}
     {value.photo&&<button type="button" onClick={()=>choose(value.icon)}>{t('写真を外す','Remove photo')}</button>}
     {warning&&<p role="status">{warning}</p>}
    </section>:<div className="inl-icon-grid" aria-label={t('アイコン一覧','Available icons')}>
     {options.map((icon,i)=><button key={icon} type="button" aria-pressed={!value.photo&&icon===value.icon}
       aria-label={category==='emoji'?t('アイコン '+icon,'Icon '+icon):t(copy[category][0]+' '+(i+1),copy[category][1]+' '+(i+1))} onClick={()=>choose(icon)}>
       <InsideAvatar profile={{icon}}/>
     </button>)}
    </div>}
   </div>
  </dialog>
 </div>;
}
