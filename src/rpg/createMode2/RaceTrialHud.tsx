import React from 'react';
import type {LanguageMode} from '../../types';
import './raceTrialHud.css';

export type RaceTrialHudProps = Readonly<{
  checkpoint: number;
  checkpoints: number;
  lap?: number;
  laps?: number;
  elapsedMs: number;
  status: 'ready'|'running'|'finished';
  notice?: 'checkpoint'|'wrong-order'|'respawn'|'lap';
  onStart?: ()=>void;
  onRetry?: ()=>void;
  onNext?: ()=>void;
  languageMode?: LanguageMode;
}>;

function whole(value:number, ceiling:number) {
  return Number.isFinite(value)?Math.min(ceiling,Math.max(0,Math.floor(value))):0;
}

function formatElapsed(ms:number) {
  const tenths=whole(ms/100,359999);
  return Math.floor(tenths/600).toString().padStart(2,'0')+':'+
    Math.floor(tenths/10%60).toString().padStart(2,'0')+'.'+tenths%10;
}

/** Local race display only. The trial runtime owns progress and result. */
export function RaceTrialHud({
  checkpoint,checkpoints,lap=1,laps=1,elapsedMs,status,notice,onStart,onRetry,onNext,languageMode,
}:RaceTrialHudProps) {
  const tr=(ja:string,en:string,hi:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?hi:ja;
  const total=whole(checkpoints,999),passed=whole(checkpoint,total);
  const rounds=Math.max(1,whole(laps,999)),round=Math.max(1,whole(lap,rounds));
  const time=formatElapsed(elapsedMs);
  const isFinished=status==='finished';
  const heading=isFinished?tr('ゴール！','Finish!','ゴール！'):status==='ready'
    ?tr('スタートの準備','Ready to race','スタートの じゅんび'):tr('レース中','Race in progress','レースちゅう');
  const hint=isFinished?tr('最後まで走りきりました。','You completed the course.','さいごまで はしりきりました。'):
    status==='ready'?tr('チェックポイントを順番に通って、ゴールを目指そう。','Visit the checkpoints in order, then head for the finish.','チェックポイントを じゅんばんに とおって、ゴールを めざそう。'):
    notice==='respawn'?tr('最後に通過した地点に戻りました。','Back at the last point you reached.','さいごに とおった ばしょに もどりました。'):
    notice==='wrong-order'?tr('まだ通っていないチェックポイントがあります。','Visit the remaining checkpoints in order.','まだ とおっていない チェックポイントが あります。'):
    notice==='lap'?tr('次の周回に入りました。','A new lap has started.','つぎの しゅうに はいりました。'):
    passed===total?tr('この周のチェックポイントをすべて通過しました。','All checkpoints on this lap are clear.','この しゅうの チェックポイントを ぜんぶ とおりました。'):
    notice==='checkpoint'?tr('チェックポイント通過！','Checkpoint reached!','チェックポイントを とおったよ！'):
    tr('次のチェックポイントを探そう。','Look for the next checkpoint.','つぎの チェックポイントを さがそう。');
  const showActions=(status==='ready'&&onStart)||(isFinished&&(onRetry||onNext));
  return <section className="rpg-race-trial-hud" data-race-status={status} aria-label={tr('一人用タイムトライアル','Solo time trial','ひとりよう タイムトライアル')}>
    <div className="rpg-race-trial-state">
      <span aria-hidden="true" className="rpg-race-trial-icon">{isFinished?'🏁':'◈'}</span>
      <div role="status" aria-atomic="true"><strong>{heading}</strong><p>{hint}</p></div>
    </div>
    <dl className="rpg-race-trial-stats">
      <div><dt>{tr('通過ポイント','Checkpoints','とおった ポイント')}</dt><dd data-testid="race-checkpoints">{passed}<span> / {total}</span></dd></div>
      <div><dt>{tr('周回','Lap','しゅうかい')}</dt><dd data-testid="race-laps">{round}<span> / {rounds}</span></dd></div>
      <div><dt>{tr(isFinished?'記録':'タイム',isFinished?'Final time':'Time',isFinished?'きろく':'タイム')}</dt><dd data-testid="race-time" role="timer">{time}</dd></div>
    </dl>
    {showActions&&<div className="rpg-race-trial-actions">
      {status==='ready'&&onStart&&<button type="button" data-race-primary onClick={onStart}>{tr('スタート','Start','スタート')}</button>}
      {isFinished&&onRetry&&<button type="button" onClick={onRetry}>{tr('もう一度挑戦','Try again','もういちど ちょうせん')}</button>}
      {isFinished&&onNext&&<button type="button" data-race-primary onClick={onNext}>{tr('次へ','Continue','つぎへ')}</button>}
    </div>}
  </section>;
}
