import React, { useMemo, useRef, useState, type ReactNode } from 'react';
import type { World } from '../engine';
import type { LabSubmission } from './authority';
import { classArchiveFileLimit, readClassArchive, submissionWorld, type LabClassArchive } from './classArchive';
import type { LabRoomAssignment } from './coursework';
import { labError } from './program';
import { labTextCode } from './textCode';

type Translate=(ja:string,en:string,kana:string)=>string;
type Display=(world:World)=>ReactNode;

export function SubmissionLayout({assignment,record,viewer,renderWorld,t}:{
  assignment:LabRoomAssignment;record:Pick<LabSubmission,'artifact'|'name'>;viewer:string;renderWorld:Display;t:Translate;
}) {
  const [open,setOpen]=useState(false);
  const {artifact,name}=record;
  const preview=useMemo(()=>open?submissionWorld(assignment,{artifact,name},viewer):undefined,[open,assignment,artifact,name,viewer]);
  if(!record.artifact)return null;
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{t('提出した建築を表示','View submitted construction','だされた たてものを みる')}</summary>
    {preview&&<div className="code-lab-submission-world">{renderWorld(preview)}</div>}
  </details>;
}

export default function ClassArchivePanel({viewer,t,canExport,request,renderWorld,gradeLabel,onError}:{
  viewer:string;t:Translate;canExport:boolean;request:()=>void;renderWorld:Display;
  gradeLabel:(state:LabSubmission['state'])=>string;onError:(error:unknown)=>void;
}) {
  const files=useRef<HTMLInputElement>(null);
  const [archive,setArchive]=useState<LabClassArchive>();
  const [selection,setSelection]=useState('');
  const record=archive?.submissions.find(row=>row.id===selection);
  return <section className="code-lab-assignment">
    <h3>{t('授業記録','Class records','じゅぎょうの きろく')}</h3>
    <div className="code-lab-sheet-actions">
      <button disabled={!canExport} onClick={request}>{t('授業記録を書き出す','Export class records','じゅぎょうの きろくを かきだす')}</button>
      <button onClick={()=>files.current?.click()}>{t('授業記録を読み込む','Open class records','じゅぎょうの きろくを よみこむ')}</button>
      <input ref={files} type="file" accept=".json,application/json" hidden data-testid="code-lab-class-archive-file" onChange={async event=>{
        const file=event.currentTarget.files?.[0];event.currentTarget.value='';
        if(!file)return;
        try {
          if(file.size>classArchiveFileLimit*3)labError('size');
          const saved=readClassArchive(await file.text());
          setArchive(saved);setSelection(saved.submissions[0]?.id??'');
        }catch(error){onError(error);}
      }}/>
    </div>
    {archive&&<>
      <h4 data-allow-japanese translate="no">{archive.assignment.title}</h4>
      <time dateTime={new Date(archive.savedAt).toISOString()}>{new Date(archive.savedAt).toLocaleString()}</time>
      <small>{t('書き出した時点の記録','Records at export time','かきだした ときの きろく')}</small>
      {!!archive.submissions.length&&<label>
        {t('提出作品','Submission','だされた さくひん')}
        <select value={selection} onChange={event=>setSelection(event.target.value)}>
          {archive.submissions.map((row,index)=><option key={row.id} value={row.id} data-allow-japanese translate="no">
            {row.name??index+1} · {gradeLabel(row.state)}
          </option>)}
        </select>
      </label>}
      {record&&<>
        <strong>{gradeLabel(record.state)} · {record.steps} {t('ステップ','steps','ステップ')} · {(record.activeMs/1000).toFixed(1)} s</strong>
        <p data-allow-japanese translate="no">{record.reflection}</p>
        <pre data-allow-japanese translate="no">{labTextCode(record.program,'javascript')}</pre>
        <SubmissionLayout assignment={archive.assignment} record={record} viewer={viewer} renderWorld={renderWorld} t={t}/>
      </>}
    </>}
  </section>;
}
