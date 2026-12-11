import { useRef, useState } from 'react';
import type { World } from '../engine';
import type { LabAction } from './authority';
import { captureClassroomLayout, classroomFileLimit, readClassroomLayout } from './classroom';
import { LabError } from './program';

export default function ClassroomLayoutPanel({world,send,t,download,onError}:{
  world:World;send:(action:LabAction)=>void;t:(ja:string,en:string,kana:string)=>string;
  download:(data:unknown,name:string)=>void;onError:(cause:unknown)=>void;
}) {
  const classroom=world.codeLabClassroom;
  const [name,setName]=useState(classroom?.layout?.name??t('授業の初期配置','Classroom layout','じゅぎょうの はじめの ばしょ'));
  const [confirmation,setConfirmation]=useState<number>();
  const input=useRef<HTMLInputElement>(null);
  const layout=classroom?.layout;
  const save=()=>{
    const value=layout??captureClassroomLayout(world,name);
    if(value)download(value,'code-lab-layout.json');
    else onError(new LabError('blueprint',''));
  };
  return <details>
    <summary>{t('共同ワールドの初期配置','Shared world layout','みんなの ワールドの はじめの ばしょ')}</summary>
    <div className="code-lab-practice">
      <label>{t('配置の名前','Layout name','はいちの なまえ')}
        <input maxLength={72} value={name} onChange={e=>setName(e.target.value)}/>
      </label>
      {layout&&<span><span data-allow-japanese translate="no">{layout.name}</span> · {layout.blocks.length} {t('セル','cells','マス')}</span>}
      <div className="code-lab-sheet-actions">
        {classroom&&<button disabled={!name.trim()} onClick={()=>send({type:'code-lab',command:'classroom-capture',name})}>
          {t('現在の配置を初期配置にする','Set current layout as the starting layout','いまの ばしょを はじめの ばしょに する')}
        </button>}
        <button onClick={save}>{t('初期配置を書き出す','Export starting layout','はじめの ばしょを ファイルに する')}</button>
        {classroom&&<button onClick={()=>input.current?.click()}>{t('初期配置を読み込む','Load starting layout','はじめの ばしょを よみこむ')}</button>}
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={async e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(!file)return;
          try{
            if(file.size>classroomFileLimit)throw new LabError('size','');
            const layout=readClassroomLayout(JSON.parse(await file.text()));
            if(!layout)throw new LabError('blueprint','');
            send({type:'code-lab',command:'classroom-layout',layout});
          }catch(error){onError(error);}
        }}/>
      </div>
      {classroom&&(confirmation===classroom.revision?<div className="code-lab-practice" role="group"
        aria-label={t('共同ワールドの初期化を確認','Confirm shared world reset','みんなの ワールドを もどして いいか かくにん')}>
        <p>{t('全員の作業、荷物、実行中のプログラムを初期配置へ戻します。提出作品と判定は残ります。',
          'This resets everyone’s construction and supplies, and stops running programs. Submissions and grades stay available.',
          'みんなの さぎょうと にもつを もどし、プログラムを とめるよ。だした さくひんと けっかは のこるよ。')}</p>
        <div className="code-lab-sheet-actions">
          <button onClick={()=>{send({type:'code-lab',command:'classroom-reset',revision:classroom.revision});setConfirmation(undefined);}}>
            {t('全員のワールドを戻す','Reset the shared world','みんなの ワールドを もどす')}
          </button>
          <button onClick={()=>setConfirmation(undefined)}>{t('キャンセル','Cancel','やめる')}</button>
        </div>
      </div>:<button onClick={()=>setConfirmation(classroom.revision)}>{t('共同ワールドを初期化','Reset shared world','みんなの ワールドを はじめに もどす')}</button>)}
    </div>
  </details>;
}
