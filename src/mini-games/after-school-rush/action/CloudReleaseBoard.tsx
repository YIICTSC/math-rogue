import { useRef } from 'react';
import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import type { State } from '../originals/model';
import { cloudReading, type ReleaseEdge } from './cloudRelease';
import { S } from './physics';
import type { ActionSpec } from './types';
import './cloud-release.css';

export function CloudReleaseBoard({ spec, state, mode }: { spec: ActionSpec; state: State; mode: LanguageMode }) {
  const l = (ja:string,en:string,hira:string) => gameText(mode,[ja,en,hira]);
  const view = cloudReading(spec, state[S.SEED], state[S.STOP], state[S.T]);
  const note = state[S.EVENT] === 1 ? l('短すぎる。押し続けると上がるよ','Too short. Keep holding to rise','みじかいよ。おしつづけると あがるよ')
    : state[S.EVENT] === 2 ? l('指定の雲の高さと違う','Missed the marked cloud’s height','しるしの くもの たかさと ちがう')
      : state[S.EVENT] === 3 ? l('観測口が閉じていた','The hatch was closed','かんそくぐちが しまっていた')
        : state[S.RESULT] === 1 ? l('観測成功！','Observation complete!','かんそく せいこう！')
          : view.checkRoof ? view.roof ? l('観測口：開','Hatch: open','かんそくぐち：あき') : l('観測口：閉','Hatch: closed','かんそくぐち：とじ')
            : view.multiple ? l('★がついた雲へ','Aim for the ★ cloud','★が ついた くもへ')
              : l('★雲の高さで離す','Release at the ★ cloud','★の くもの たかさで はなす');
  return <div className="asr-cloud-board" data-hatch={view.checkRoof ? view.roof ? 'open' : 'closed' : undefined} data-fit={view.fit}
    data-failure={state[S.EVENT] > 0 ? state[S.EVENT] : undefined}>
    <strong>{note}</strong>
    <div className="asr-cloud-lane" aria-hidden="true">
      {(view.multiple ? [.36,.72] : [.36]).map((height,index)=><span className="asr-cloud-line" key={index} style={{bottom:`${height*100}%`}}
        data-target={index===view.targetIndex}>{index===view.targetIndex ? '★ ☁' : '☁'}</span>)}
      <span className="asr-cloud-balloon" style={{bottom:`${view.height*100}%`}}>◉</span>
    </div>
  </div>;
}

export function CloudReleaseControl({ enabled, held, mode, onEdge }: {
  enabled: boolean; held: boolean; mode: LanguageMode; onEdge: (edge:ReleaseEdge, owner:string)=>void;
}) {
  const ptr=useRef<number | null>(null);
  return <div className="asr-cloud-control">
    <button type="button" data-cloud-hold aria-pressed={held} disabled={!enabled}
      onPointerDown={ev=>{
        if (ev.button !== 0 || ptr.current !== null) return;
        ev.preventDefault();
        ev.currentTarget.setPointerCapture(ev.pointerId);
        ptr.current=ev.pointerId;onEdge('press',`pointer:${ev.pointerId}`);
      }}
      onPointerUp={ev=>{if(ptr.current!==ev.pointerId)return;ptr.current=null;onEdge('release',`pointer:${ev.pointerId}`);}}
      onPointerCancel={ev=>{if(ptr.current!==ev.pointerId)return;ptr.current=null;onEdge('cancel',`pointer:${ev.pointerId}`);}}
      onLostPointerCapture={ev=>{if(ptr.current!==ev.pointerId)return;ptr.current=null;onEdge('cancel',`pointer:${ev.pointerId}`);}}>
      {gameText(mode,['押し続ける → 離す（Z / Space）','Hold → Release (Z / Space)','おしつづける → はなす（Z / スペース）'])}
    </button>
  </div>;
}
