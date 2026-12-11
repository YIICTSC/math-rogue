import React,{useEffect,useRef,useState} from 'react';
import {labText,type LabLanguage} from './catalog';
import {labNatureTitle,type LabNatureChoice,type LabNatureKind} from './naturePickerOptions';

export default function LabNaturePicker({language,kind,choices,selected,onSelect,onClose}:{
  language:LabLanguage;kind:LabNatureKind;choices:LabNatureChoice[];selected:string;
  onSelect:(id:string)=>void;onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState('');
  const t=(ja:string,en:string,kana:string)=>labText([ja,en,kana],language);
  const title=labText(labNatureTitle[kind],language);
  const names=choices.filter(row=>[row.label,row.detail??''].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const duplicate=new Map<string,number>();
  useEffect(()=>{if(!dialog.current?.open)dialog.current?.showModal();},[]);
  return <dialog ref={dialog} className="code-lab-sheet code-lab-chat-ready code-lab-nature-picker"
    aria-label={title} onCancel={event=>{event.preventDefault();onClose();}} onKeyDown={event=>event.stopPropagation()}>
    <header><h2>{title}</h2><button type="button" onClick={onClose}>{t('閉じる','Close','とじる')}</button></header>
    {!!choices.length&&<input type="search" aria-label={t('名前で検索','Search by name','なまえで さがす')} placeholder={t('名前で検索','Search by name','なまえで さがす')}
      value={query} onChange={event=>setQuery(event.target.value)}/>}
    {!!selected&&!choices.some(row=>row.id===selected)&&<p role="status">
      {t('前に選んだ対象は、今のワールドでは選べません。閉じると元の設定は残ります。','Your previous choice is unavailable in this world. Closing keeps the original setting.','まえに えらんだ ものは、いまの せかいには いないよ。とじても もとの せっていは のこるよ。')}
    </p>}
    <ul className="code-lab-nature-list">
      {names.map(row=>{
        const key=row.label+' '+(row.detail??'');
        const n=(duplicate.get(key)??0)+1;duplicate.set(key,n);
        const text=n===1?row.label:row.label+' ('+n+')';
        return <li key={row.id}><button type="button" aria-pressed={row.id===selected} onClick={()=>onSelect(row.id)}>
          <strong translate="no">{text}</strong>
          {row.detail&&<span>{row.detail}</span>}
          {row.group&&<small>{labText(row.group,language)}</small>}
        </button></li>;
      })}
    </ul>
    {!choices.length?<p role="status">{t('今のワールドに選べる生き物がいません。農園で飼ってから選んでください。','There are no eligible companions in this world. Raise one on your farm first.','いまの せかいに えらべる いきものが いないよ。のうえんで そだててから えらぼう。')}</p>
      :!names.length?<p role="status">{t('見つかりませんでした。','No matching names.','みつからなかったよ。')}</p>:null}
  </dialog>;
}
