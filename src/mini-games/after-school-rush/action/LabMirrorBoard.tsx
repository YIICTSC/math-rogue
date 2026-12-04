import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import type { State } from '../originals/model';
import { evaluateBeam, labMirrorCourse, MIRROR_H, MIRROR_W, mirrorKey, type MirrorAction } from './labMirror';
import { S } from './physics';
import type { ActionSpec } from './types';
import './lab-mirror.css';

export function LabMirrorBoard({spec,state,mode,enabled,onAction}:{
  spec:ActionSpec;state:State;mode:LanguageMode;enabled:boolean;onAction:(action:MirrorAction)=>void;
}){
  const course=labMirrorCourse(spec.tier??0,state[S.SEED]);
  const mask=state[S.MASK], detected=state[S.EVENT]>=0?evaluateBeam(course,mask):undefined;
  const l=(ja:string,en:string,hira:string)=>gameText(mode,[ja,en,hira]);
  const note=state[S.EVENT]===0?l('すべての受光点に光が届いた！','Every sensor lit up!','すべての うけぐちに ひかりが とどいた！')
    :state[S.EVENT]===2?l('×枠に光が当たった。鏡を見直そう','The beam hit ×. Check the mirrors','×に ひかりが あたった。かがみを みなおそう')
      :state[S.EVENT]===3?l('光がループした。鏡を見直そう','The beam looped. Check the mirrors','ひかりが まわりつづけた。かがみを みなおそう')
        :state[S.EVENT]===1?l('届いていない★がある。鏡を見直そう','A ★ is still dark. Check the mirrors','ひかりが とどかない ★がある。かがみを みなおそう')
          :course.difficulty===2?l('＋で2方向へ。すべての★を点灯し、×には当てない','+ splits the beam. Light both ★ and avoid ×','＋で ふたつに わかれる。★に とどけ、×を よける')
            :course.difficulty===0?l('右向きの光は「／」で上、「＼」で下へ','A beam moving right turns up at ／ and down at ＼','みぎに すすむ ひかりは「／」で うえ、「＼」で した')
              :l('4枚の鏡を通り、×を避けて★へ','Route through four mirrors to ★, avoiding ×','4まいの かがみを とおり、×を よけて ★へ');
  const known=new Map(course.mirrors.map((v,i)=>[mirrorKey(v),i]));
  const targets=course.sensors.map(mirrorKey), danger=course.hazards.map(mirrorKey), reached=detected?.hits.map(mirrorKey);
  return <div className="asr-lab-mirror" data-beam-state={state[S.EVENT]}
    onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.stopPropagation();if(event.repeat)event.preventDefault();}}}>
    <output role="status" aria-live="polite">{note}</output>
    <div className="asr-mirror-grid">
      {Array.from({length:MIRROR_W*MIRROR_H},(_,i)=>{
        const x=i%MIRROR_W,y=Math.floor(i/MIRROR_W), key=mirrorKey([x,y]), mirror=known.get(key);
        if(mirror!==undefined){
          const rise=(mask&(1<<mirror))===0;
          return <button type="button" key={key} disabled={!enabled} data-lab-mirror={mirror} aria-pressed={rise}
            aria-label={l(`鏡 ${mirror+1} ${rise?'右上がり':'右下がり'}`,`Mirror ${mirror+1} ${rise?'slash':'backslash'}`,`かがみ ${mirror+1} ${rise?'みぎあがり':'みぎさがり'}`)}
            onClick={()=>onAction({kind:'toggle',index:mirror})}><span aria-hidden="true">{rise?'╱':'╲'}</span></button>;
        }
        const star=targets.includes(key), split=!!course.splitter&&key===mirrorKey(course.splitter);
        return <span key={key} className="asr-mirror-cell" data-lit={reached?.includes(key)||undefined} data-hazard={danger.includes(key)||undefined}
          data-split={split||undefined}>
          {star?'★':danger.includes(key)?'×':key===mirrorKey(course.emitter)?'➜':split?(course.branchY===1?'⊕↓':'⊕↑'):''}
        </span>;
      })}
      {detected&&<svg className="asr-mirror-beams" viewBox={`0 0 ${MIRROR_W} ${MIRROR_H}`} preserveAspectRatio="none" aria-hidden="true">
        {detected.lines.map((branch,i)=><polyline key={i} points={branch.map(([x,y])=>`${x+.5},${y+.5}`).join(' ')}/>)}
      </svg>}
    </div>
    <button type="button" data-lab-emit disabled={!enabled} onClick={()=>onAction({kind:'emit'})}>
      {l('光を通す','Send beam','ひかりを とおす')}
    </button>
  </div>;
}
