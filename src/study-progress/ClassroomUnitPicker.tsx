import React,{useEffect,useRef,useState} from 'react';
import {classroomUnitGroups} from './classroomUnits';
import {transProblemSubjectName} from '../utils/textUtils';

type Props={target:'all'|number;available:number;english?:boolean;onClose():void;onApply(unitId:string):void};
export default function ClassroomUnitPicker({target,available,english,onClose,onApply}:Props){
  const t=(ja:string,en:string)=>english?en:ja;
  const dialog=useRef<HTMLDialogElement>(null);
  const [subject,setSubject]=useState<string>('MATH_GRADES');
  const group=classroomUnitGroups.find(option=>option.id===subject)??classroomUnitGroups[0];
  const [grade,setGrade]=useState<number|null>(group.grades[0]);
  const [unit,setUnit]=useState('');
  const units=group.units.filter(candidate=>candidate.grade===grade),valid=units.some(candidate=>candidate.id===unit);
  useEffect(()=>{const node=dialog.current;node?.showModal();return()=>{node?.close();};},[]);
  return <dialog ref={dialog} className="sp-classroom-picker" aria-labelledby="sp-classroom-picker-title"
    onCancel={e=>{e.preventDefault();onClose();}}>
    <form onSubmit={e=>{e.preventDefault();if(valid&&available>0)onApply(unit);}}>
      <h2 id="sp-classroom-picker-title">{target==='all'?t('全体の単元を変更','Change the class unit'):
        t('出席番号 '+target+' の単元を変更','Change unit for attendance no. '+target)}</h2>
      <p>{target==='all'?t('切替に同意している参加者 '+available+' 人が対象です。','Applies to '+available+' learners who consented.'):
        t('現在の問題や対戦を中断せず、切替できるところから指定単元を始めます。','The selected unit starts at a safe point without interrupting an active question or match.')}</p>
      <label htmlFor="sp-classroom-subject">{t('教科','Subject')}</label>
      <select id="sp-classroom-subject" value={group.id} onChange={e=>{
        const found=classroomUnitGroups.find(c=>c.id===e.target.value);if(!found)return;
        setSubject(found.id);setGrade(found.grades[0]);setUnit('');
      }}>{classroomUnitGroups.map(c=><option key={c.id} value={c.id}>{transProblemSubjectName(c.label,english?'ENGLISH':'JAPANESE')}</option>)}</select>
      <label htmlFor="sp-classroom-grade">{t('学年','Grade')}</label>
      <select id="sp-classroom-grade" value={grade??0} disabled={group.grades[0]===null} onChange={e=>{setGrade(Number(e.target.value)||null);setUnit('');}}>
        {group.grades.map(g=><option key={g??0} value={g??0}>{g===null?t('学年指定なし','No grade'):
          english?(g<=6?'Grade '+g:'Junior high '+(g-6)):(g<=6?'小学'+g+'年':'中学'+(g-6)+'年')}</option>)}
      </select>
      <label htmlFor="sp-classroom-unit">{t('単元','Unit')}</label>
      <select id="sp-classroom-unit" value={unit} required onChange={e=>setUnit(e.target.value)}>
        <option value="" disabled>{t('実施する単元を選ぶ','Choose a unit')}</option>
        {units.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <div className="sp-classroom-picker-actions"><button type="button" onClick={onClose}>{t('キャンセル','Cancel')}</button>
        <button type="submit" className="sp-primary" disabled={!valid||!available}>{t('適用する','Apply unit')}</button></div>
    </form>
  </dialog>;
}
