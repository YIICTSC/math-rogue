import React,{useEffect,useRef,useState} from 'react';
import {INSIDE_ICONS,MAX_INSIDE_PHOTO_LENGTH,type InsideProfile} from './insideProfile';
type Translate=(ja:string,en:string)=>string;
export function InsideAvatar({profile}:{profile?:Pick<InsideProfile,'icon'|'photo'>}){
 return <span className="inl-avatar" aria-hidden="true">{profile?.photo?<img src={profile.photo} alt="" draggable={false}/>:profile?.icon??INSIDE_ICONS[0]}</span>;
}
export function InsideProfilePicker({value,onChange,t}:{value:InsideProfile;onChange:(v:InsideProfile)=>void;t:Translate}){
 const [camera,setCamera]=useState(false),[warning,setWarning]=useState(''),[ready,setReady]=useState(false);
 const video=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  if(!camera)return;
  let active=true;let stream:MediaStream|undefined;
  navigator.mediaDevices?.getUserMedia({video:{facingMode:'user',width:{ideal:320},height:{ideal:320}},audio:false}).then(s=>{
   if(!active){s.getTracks().forEach(track=>track.stop());return;}
   stream=s;
   if(video.current){video.current.srcObject=s;void video.current.play().catch(()=>{});}
  }).catch(()=>{if(active){setWarning(t('カメラを使えません。絵文字アイコンを選べます。','The camera is unavailable. You can choose an emoji instead.'));setCamera(false);}});
  return ()=>{active=false;stream?.getTracks().forEach(track=>track.stop());};
 },[camera]); // Capture the locale when opening.
 const stop=()=>{setCamera(false);setReady(false);};
 const take=()=>{
  const v=video.current;if(!v||!v.videoWidth||!v.videoHeight)return;
  const square=Math.min(v.videoWidth,v.videoHeight),canvas=document.createElement('canvas');
  for(const size of [48,36,28]){
   canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');if(!ctx)break;
   ctx.drawImage(v,(v.videoWidth-square)/2,(v.videoHeight-square)/2,square,square,0,0,size,size);
   const photo=canvas.toDataURL('image/jpeg',0.59);
   if(photo.length<=MAX_INSIDE_PHOTO_LENGTH){onChange({...value,photo});stop();return;}
  }
  setWarning(t('撮影できませんでした。絵文字アイコンを選べます。','Could not save this photo. You can choose an emoji instead.'));stop();
 };
 return <div className="inl-profile">
  <label>{t('参加名（ニックネーム・任意）','Nickname (optional)')}<input value={value.name} maxLength={32} autoComplete="off" onChange={e=>onChange({...value,name:e.target.value})} placeholder={t('空欄なら調査員番号','Leave empty for a number')}/></label>
  <div className="inl-profile-icons" aria-label={t('参加者アイコン','Player icon')}><InsideAvatar profile={value}/>{INSIDE_ICONS.map(icon=><button key={icon} type="button" aria-pressed={!value.photo&&icon===value.icon} aria-label={t('アイコン '+icon,'Icon '+icon)} onClick={()=>{stop();onChange({...value,icon,photo:undefined});}}>{icon}</button>)}</div>
  <p>{t('本名や学校名は使わないでください。学校では絵文字がおすすめです。撮った写真は使うと選んだ場合だけ部屋の参加者に表示されます。ほかの人を写さないでください。','Do not use real names or school names. For school, use an emoji. If you use a camera photo, everyone in the room can see it. Do not photograph others.')}</p>
  {!camera?<button type="button" onClick={()=>{setWarning('');if(!navigator.mediaDevices?.getUserMedia){setWarning(t('この端末ではカメラを使えません。','Camera is not available on this device.'));return;}setCamera(true);}}>{t(value.photo?'写真を撮り直す':'カメラで写真を撮る',value.photo?'Retake photo':'Take a photo')}</button>
  :<div className="inl-camera"><video ref={video} onLoadedData={()=>setReady(true)} autoPlay playsInline muted /><button type="button" disabled={!ready} onClick={take}>{t('この写真を使う','Use this photo')}</button><button type="button" onClick={stop}>{t('やめる','Cancel camera')}</button></div>}
  {value.photo&&<button type="button" onClick={()=>{stop();onChange({...value,photo:undefined});}}>{t('写真を外す','Remove photo')}</button>}
  {warning&&<p role="status">{warning}</p>}
 </div>;
}
