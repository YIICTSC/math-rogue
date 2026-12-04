import type { LanguageMode } from '../../../types';
import { Sprite } from '../art';
import { gameText } from '../copy';
import type { State } from '../originals/model';
import { courseRallyPhase } from './physics';
import type { ActionSpec } from './types';
import './course-rally.css';

export function CourseRallyScene({ spec, state, mode }: { spec: ActionSpec; state: State; mode: LanguageMode }) {
  const course = courseRallyPhase(spec, state);
  const say = (ja: string, en: string, hira: string) => gameText(mode, [ja, en, hira]);
  const message = {
    read: say('守備を見て！', 'Watch the defender!', 'まもりを みて！'),
    choose: say('返せ！', 'Return!', 'かえせ！'),
    scored: say('空いたコースへ返球！', 'Return landed!', 'あいた ほうへ かえせた！'),
    blocked: say('守備に止められた', 'The defender blocked the return', 'まもりに とめられた'),
  }[course.phase];
  return <div aria-hidden="true" className="asr-course-court" data-course-phase={course.phase}>
    <div className="asr-course-lanes">
      {([0, 1] as const).map(lane => <div key={lane} className="asr-course-lane"
        data-defender={lane === course.defender} data-selected={course.selected === lane}>
        <b>{lane === 0 ? say('← 左', '← Left', '← ひだり') : say('右 →', 'Right →', 'みぎ →')}</b>
        {course.selected === lane && <span className="asr-course-shot" aria-hidden="true">{course.phase === 'blocked' ? '×' : '✓'}</span>}
      </div>)}
      <div className="asr-course-defender" data-lane={course.defender}><Sprite name="ghost-cat" /><strong>{say('守備', 'Guard', 'まもり')}</strong></div>
    </div>
    <div className="asr-course-net" />
    <strong className="asr-course-signal">{message}</strong>
  </div>;
}
