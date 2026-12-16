import React,{useEffect,useMemo,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {trans} from '../../utils/textUtils';
import {sandboxItemName} from '../MachineryInspector';
import {VoxelIcon} from '../VoxelWorkshopPanel';
import {BLOCK_GROUPS,VOXEL_CATALOG,type CatalogBlock} from '../voxelCatalog';
import type {LabMaterialField} from './editorBlocks';

export default function LabMaterialPicker({languageMode,field,onSelect,onClose}:{
  languageMode:LanguageMode;
  field:LabMaterialField;
  onSelect:(id:string)=>void;
  onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState('all');
  const l=(ja:string,en:string,kana:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?kana:ja;
  const title=l('素材を選ぶ','Choose a material','そざいを えらぶ');
  useEffect(()=>{if(!dialog.current?.open)dialog.current?.showModal();},[]);
  const byId=useMemo(()=>Object.fromEntries(field.getOptions().flatMap(option=>option==='separator'?[]:[[
    option[1],sandboxItemName(option[1],languageMode),
  ]])),[field,languageMode]);
  const options=Object.entries(byId).filter(([id,name])=>{
    const kind=VOXEL_CATALOG[id as CatalogBlock]?.group??'items';
    return (group==='all'||kind===group)&&(name.toLowerCase().includes(query.trim().toLowerCase())||id.includes(query.trim().toLowerCase()));
  });
  const hasItems=Object.keys(byId).some(id=>!Object.hasOwn(VOXEL_CATALOG,id));
  return <dialog ref={dialog} className="code-lab-sheet code-lab-chat-ready code-lab-material-picker"
    aria-label={title} onCancel={event=>{event.preventDefault();onClose();}} onKeyDown={event=>event.stopPropagation()}>
    <header><h2>{title}</h2><button onClick={onClose}>{l('閉じる','Close','とじる')}</button></header>
    <div className="code-lab-material-filters">
      <input type="search" aria-label={l('素材を検索','Search materials','そざいを さがす')} value={query} onChange={event=>setQuery(event.target.value)}/>
      <select aria-label={l('素材カテゴリ','Material category','そざいの なかま')} value={group} onChange={event=>setGroup(event.target.value)}>
        <option value="all">{l('すべて','All','すべて')}</option>
        {Object.entries(BLOCK_GROUPS).map(([id,label])=><option key={id} value={id}>{languageMode==='ENGLISH'?id:trans(label,languageMode)}</option>)}
        {hasItems&&<option value="items">{l('アイテム','Items','アイテム')}</option>}
      </select>
    </div>
    <div className="code-lab-material-grid">
      {options.map(([id,name])=><button key={id} type="button" aria-label={name} aria-pressed={field.getValue()===id}
        data-material={id} onClick={()=>onSelect(id)}><VoxelIcon block={id}/><span>{name}</span></button>)}
      {!options.length&&<p role="status">{l('該当する素材がありません。','No matching materials.','あてはまる そざいが ないよ。')}</p>}
    </div>
  </dialog>;
}
