import React,{useId,useState} from 'react';
import type {LanguageMode} from '../../types';
import './raceCourseEditor.css';

export type RaceCoursePoint = Readonly<{x:number;y:number;z:number}>;
export type RaceCourseDraft = Readonly<{
  start:RaceCoursePoint|null;checkpoints:readonly RaceCoursePoint[];goal:RaceCoursePoint|null;
}>;
export type RaceCourseEditorProps = Readonly<{
  value:RaceCourseDraft;onChange:(next:RaceCourseDraft)=>void;
  currentPosition?:RaceCoursePoint|null;errors?:readonly string[];disabled?:boolean;
  maxCheckpoints?:number;languageMode?:LanguageMode;
}>;
type Target='start'|'goal'|'new'|number;
const axes=['x','y','z'] as const;
const blank={x:'',y:'',z:''};
const toDraft=(p:RaceCoursePoint|null|undefined)=>p?{x:String(p.x),y:String(p.y),z:String(p.z)}:blank;
const getPoint=(value:RaceCourseDraft,target:Target)=>typeof target==='number'?value.checkpoints[target]:target==='new'?null:value[target];
const center=(n:number)=>Number.isSafeInteger(n-.5)&&!Number.isInteger(n);
const valid=(p:RaceCoursePoint|null|undefined):p is RaceCoursePoint=>!!p&&center(p.x)&&Number.isSafeInteger(p.y)&&center(p.z);
const equal=(a:RaceCoursePoint,b:RaceCoursePoint)=>axes.every(axis=>a[axis]===b[axis]);
const labelPoint=(p:RaceCoursePoint|null|undefined,empty:string)=>valid(p)?axes.map(a=>Object.is(p[a],-0)?'0':String(p[a])).join(' · '):empty;
const parse=(value:string)=>{
  const t=value.trim();
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)?Number(t):NaN;
};

/** Editing a course changes only the caller's draft. The caller validates world bounds,
 * supported ground, spacing, and publishes/saves the project separately. */
export function RaceCourseEditor({value,onChange,currentPosition,errors=[],disabled=false,maxCheckpoints=12,languageMode}:RaceCourseEditorProps) {
  const t=(ja:string,en:string,hi:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?hi:ja;
  const errorId=useId();
  const [selected,setSelected]=useState<Target>('start');
  const [edit,setEdit]=useState<{target:Target;point:ReturnType<typeof toDraft>}>();
  const [error,setError]=useState<'coordinates'|'duplicate'|'full'>();
  const target=typeof selected==='number'&&selected>=value.checkpoints.length?'new':selected;
  const oldPoint=getPoint(value,target),coords=edit?.target===target?edit.point:toDraft(oldPoint);
  const max=Number.isInteger(maxCheckpoints)?Math.max(0,Math.min(12,maxCheckpoints)):12;
  const select=(next:Target)=>{setSelected(next);setEdit(undefined);setError(undefined);};
  const start=t('スタート','Start','スタート'),goal=t('ゴール','Finish','ゴール');
  const checkpoint=t('チェックポイント','Checkpoint','チェックポイント');
  const add=t('＋ チェックポイント','＋ Add checkpoint','＋ ポイントを ふやす');
  const missing=t('未設置','Not set','まだ');
  const describe=(item:Target)=>typeof item==='number'?checkpoint+' '+(item+1):item==='start'?start:item==='goal'?goal:add;
  const mayPlace=target!=='new'||value.checkpoints.length<max;
  const errorCopy=error==='coordinates'?t('XとZはマスの中央（10.5など）、Yは整数で入力してください。','Use cell centers such as 10.5 for X and Z, and a whole number for Y.','X と Z は マスの まんなか（10.5 など）、Y は せいすうを いれてね。'):
    error==='duplicate'?t('同じ場所に別の地点があります。','Another marker already uses those coordinates.','おなじ ばしょに べつの めじるしが あるよ。'):
    error==='full'?t('チェックポイントの上限に達しました。','You reached the checkpoint limit.','ポイントを これいじょう ふやせないよ。'):null;

  function place(point:RaceCoursePoint|null|undefined){
    if(disabled)return;
    if(!mayPlace){setError('full');return;}
    if(!valid(point)){setError('coordinates');return;}
    const markers:Array<readonly [Target,RaceCoursePoint|null]>=[['start',value.start],['goal',value.goal],...value.checkpoints.map((p,i)=>[i,p] as const)];
    if(markers.some(([id,p])=>id!==target&&p&&equal(p,point))){setError('duplicate');return;}
    const copy={x:point.x,y:point.y,z:point.z};
    if(target==='new'){
      onChange({...value,checkpoints:[...value.checkpoints,copy]});select(value.checkpoints.length);
    }else if(typeof target==='number'){
      onChange({...value,checkpoints:value.checkpoints.map((p,i)=>i===target?copy:p)});select(target);
    }else{
      onChange({...value,[target]:copy});select(target);
    }
  }
  function move(delta:-1|1){
    if(disabled||typeof target!=='number'||!value.checkpoints[target+delta])return;
    const next=[...value.checkpoints];[next[target],next[target+delta]]=[next[target+delta],next[target]];
    onChange({...value,checkpoints:next});select(target+delta);
  }
  function remove(){
    if(disabled||!oldPoint)return;
    if(typeof target==='number'){
      onChange({...value,checkpoints:value.checkpoints.filter((_,i)=>i!==target)});
      select(value.checkpoints.length>1?Math.min(target,value.checkpoints.length-2):'new');
    }else if(target!=='new'){
      onChange({...value,[target]:null});select(target);
    }
  }
  const pick=(item:Target,point:RaceCoursePoint|null)=>(
    <button type="button" aria-pressed={target===item} onClick={()=>select(item)} aria-label={describe(item)+' · '+labelPoint(point,missing)}>
      <strong>{describe(item)}</strong><small>{labelPoint(point,missing)}</small>
    </button>
  );

  return <section className="rpg-race-course-editor" aria-label={t('一人用レースのコース編集','Solo race course editor','ひとりよう レースの コースを つくる')}>
    <header><h3>{t('コースの目印','Course markers','コースの めじるし')}</h3>
      <p>{t('通る順に並べます。チェックポイントは最大'+max+'個。','Put the checkpoints in order. Maximum: '+max+'.','とおる じゅんばんに ならべよう。ポイントは '+max+'こまで。')}</p>
    </header>
    <fieldset disabled={disabled} className="rpg-race-course-grid" aria-label={t('コースの目印','Course markers','コースの めじるし')}>
      <div className="rpg-race-course-list">
        {pick('start',value.start)}
        <ol aria-label={checkpoint}>
          {value.checkpoints.map((point,index)=><li key={index}>{pick(index,point)}</li>)}
        </ol>
        <button type="button" aria-pressed={target==='new'} disabled={value.checkpoints.length>=max} onClick={()=>select('new')}>{add}</button>
        {pick('goal',value.goal)}
      </div>
      <div className="rpg-race-course-details" aria-describedby={errorCopy?errorId:undefined}>
        <strong>{describe(target)}</strong>
        <div className="rpg-race-course-actions">
          <button type="button" disabled={!valid(currentPosition)||!mayPlace} onClick={()=>place(currentPosition)}>
            {t('現在地に置く','Use current position','いまいる ばしょに おく')}
          </button>
          {typeof target==='number'&&<>
            <button type="button" disabled={target===0} onClick={()=>move(-1)}>{t('↑ 先にする','↑ Move earlier','↑ さきに する')}</button>
            <button type="button" disabled={target>=value.checkpoints.length-1} onClick={()=>move(1)}>{t('↓ 後にする','↓ Move later','↓ あとに する')}</button>
          </>}
          {oldPoint&&<button type="button" onClick={remove}>{t('削除','Remove','けす')}</button>}
        </div>
        <small className="rpg-race-course-help">{t('X・Zはマスの中央（例：10.5）、Yは足元の高さ（整数）','X and Z: cell centers (e.g. 10.5). Y: ground height (whole number).','X・Z は マスの まんなか（れい：10.5）、Y は あしもとの たかさ（せいすう）')}</small>
        <div className="rpg-race-course-coordinates">
          {axes.map(axis=><label key={axis}>{axis.toUpperCase()}<input
            type="text" inputMode="decimal" autoComplete="off" value={coords[axis]} maxLength={24}
            aria-invalid={error==='coordinates'||undefined}
            onChange={event=>{setEdit({target,point:{...coords,[axis]:event.currentTarget.value}});setError(undefined);}}
          /></label>)}
          <button type="button" disabled={!mayPlace} onClick={()=>place({x:parse(coords.x),y:parse(coords.y),z:parse(coords.z)})}>
            {t('座標で置く','Set coordinates','ざひょうで おく')}
          </button>
        </div>
        {errorCopy&&<p className="rpg-race-course-error" id={errorId} role="alert">{errorCopy}</p>}
      </div>
    </fieldset>
    {errors.length>0&&<ul className="rpg-race-course-error" role="alert">{errors.map((error,i)=><li key={i}>{error}</li>)}</ul>}
  </section>;
}
