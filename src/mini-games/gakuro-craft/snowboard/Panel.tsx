import React, { useEffect, useRef, useState } from 'react';
import type { GameCommand, HomeGame } from '../homeGames';
import { LENGTH, spawn, type SnowAction } from './slope';
import { mountain } from './scene';
import { slopeAudio } from './audio';
import './snow.css';
type Props = { g: HomeGame; t: (s: string) => string; send: (c: GameCommand) => void; locked: boolean };
const codes: Record<string, string> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'jump',
  KeyZ: 'spin',
  KeyX: 'flip',
  KeyC: 'grab',
  KeyP: 'pause',
};
const labels: Record<string, string> = {
  jump: 'ジャンプ',
  brake: 'ブレーキ',
  left: '左へ',
  right: '右へ',
  pause: '一時停止',
  spin: 'スピン',
  flip: 'フリップ',
  grab: 'グラブ',
};
export default function SnowPanel(props: Props) {
  const { g, t, send, locked } = props;
  const latest = useRef(props);
  latest.current = props;
  const canvas = useRef<HTMLCanvasElement>(null),
    held = useRef(new Map<string, string>());
  const [lost, setLost] = useState(false),
    [retry, setRetry] = useState(0);
  const live = g.phase === 'playing',
    s = g.snow ?? spawn(),
    done = g.phase === 'finished';
  const active = live && !s.paused && !locked;
  const dispatch = (action?: SnowAction) => {
    const { g, locked, send } = latest.current;
    if (locked || g.phase !== 'playing' || (g.snow?.paused && action !== 'pause')) return;
    const keys = new Set(held.current.values());
    send({
      type: 'game_snow',
      key: g.key,
      steer: Number(keys.has('right')) - Number(keys.has('left')),
      brake: keys.has('brake'),
      action,
    });
  };
  const press = (id: string, key: string) => {
    if (held.current.has(id)) return;
    if (['left', 'right', 'brake'].includes(key)) {
      held.current.set(id, key);
      dispatch();
    } else dispatch(key as SnowAction);
  };
  const release = (id: string) => {
    if (held.current.delete(id)) dispatch();
  };
  useEffect(() => {
    if (!active) held.current.clear();
    const key = (e: KeyboardEvent) => {
      const action = codes[e.code];
      if (!action || !live || locked || (!active && action !== 'pause')) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type === 'keyup') release(e.code);
      else if (!e.repeat) press(e.code, action);
    };
    let suspending = false;
    const blur = () => {
      held.current.clear();
      if (!suspending && active) {
        suspending = true;
        dispatch('pause');
      }
    };
    const hide = () => {
      if (document.hidden) blur();
    };
    document.addEventListener('visibilitychange', hide);
    const timer = setInterval(() => {
      if (held.current.size) dispatch();
    }, 220);
    window.addEventListener('keydown', key, true);
    window.addEventListener('keyup', key, true);
    window.addEventListener('blur', blur);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('keyup', key, true);
      window.removeEventListener('blur', blur);
    };
  }, [active, live, locked]);
  useEffect(() => {
    const el = canvas.current!;
    let view: ReturnType<typeof mountain>;
    const fail = (e?: Event) => {
      e?.preventDefault();
      setLost(true);
      if (latest.current.g.snow && !latest.current.g.snow.paused) dispatch('pause');
    };
    try {
      view = mountain(el);
    } catch {
      fail();
      return;
    }
    let fx: ReturnType<typeof slopeAudio> | undefined;
    try {
      fx = slopeAudio();
    } catch {}
    let id = 0,
      last = 0,
      wasActive = false;
    const demo = spawn();
    const draw = (now: number) => {
      const { g, locked } = latest.current,
        run = g.snow ?? demo;
      const playing = g.phase === 'playing' && !run.paused && !locked;
      if (now - last >= (playing ? 0 : 110) || playing !== wasActive) {
        const dt = Math.min(0.08, (now - last) / 1000);
        last = now;
        wasActive = playing;
        if (!document.hidden) view.draw(run, dt);
        fx?.update(run, playing);
      }
      id = requestAnimationFrame(draw);
    };
    el.addEventListener('webglcontextlost', fail);
    id = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(id);
      el.removeEventListener('webglcontextlost', fail);
      view.dispose();
      fx?.dispose();
    };
  }, [retry]);
  const button = (action: string, title: string, hint: string) => (
    <button
      key={action}
      className={'snow-' + action}
      aria-label={t(labels[action])}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        press('p' + e.pointerId, action);
      }}
      onLostPointerCapture={(e) => release('p' + e.pointerId)}
      onPointerCancel={(e) => release('p' + e.pointerId)}
      onPointerUp={(e) => release('p' + e.pointerId)}
      onClick={(e) => {
        if (!e.detail && !['left', 'right', 'brake'].includes(action)) dispatch(action as SnowAction);
      }}
    >
      {title}
      <small>{hint}</small>
    </button>
  );
  const back = () => send({ type: 'game_leave', key: g.key });
  const section = s.d % 480;
  return (
    <section
      className="snow-ride"
      inert={locked}
      role="dialog"
      aria-modal="true"
      aria-label={t('スノーボード')}
    >
      <canvas key={retry} ref={canvas} />
      {active && !lost ? (
        <>
          <div className="snow-dash">
            <div>
              <strong>{Math.round(s.v * 3.6)}</strong> km/h
            </div>
            <div className="snow-distance">
              <b>
                {Math.floor(s.d)} / {LENGTH} m
              </b>
              <div>
                <i style={{ width: (s.d / LENGTH) * 100 + '%' }} />
              </div>
            </div>
            <div>
              <strong>{s.points}</strong> pt
            </div>
            <button onClick={() => dispatch('pause')} aria-label={t('一時停止')}>
              <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden>
                <path d="M4 2h4v16H4zm8 0h4v16h-4z" />
              </svg>
            </button>
          </div>
          <div className="snow-call">
            <b>
              {s.air
                ? (s.lastTrick || 'AIR') + '  ' + s.air.toFixed(2) + 's'
                : s.until > s.time
                  ? s.flash + (s.award ? '  +' + s.award : '')
                  : s.d > 1850
                    ? 'FINISH'
                    : section < 123
                      ? '↖ ' + t('加速') + '　↑ MIX　' + t('大ジャンプ') + ' ↗'
                      : ''}
            </b>
            {s.combo > 1 && <small>COMBO ×{s.combo}</small>}
          </div>
          <div className="snow-controls">
            <div>
              {button('left', '◀︎', 'A')}
              {button('brake', t('ブレーキ'), 'S')}
              {button('right', '▶︎', 'D')}
            </div>
            <div className="snow-air">
              {button('spin', '360°', 'Z')}
              {button('flip', 'FLIP', 'X')}
              {button('grab', 'GRAB', 'C')}
              {button('jump', t('ジャンプ'), 'SPACE')}
            </div>
          </div>
        </>
      ) : (
        <div className="snow-menu">
          <div>
            <b>ALPINE SERIES　 /　 01　 •　 1,920 M</b>
            <h2>{lost ? 'WebGL 2' : done ? 'FINISH' : live ? 'PAUSE' : 'FROSTLINE'}</h2>
            {lost ? (
              <p>{t('3D表示を開始できませんでした。')}</p>
            ) : done ? (
              <p>
                {s.points} pt　/　{s.time.toFixed(2)} s　/　BEST ×{s.best}
                <br />
                {t('加速ゲート')} ×{s.gates}　{t('着地成功')} ×{s.landings - s.falls}
              </p>
            ) : (
              <>
                <p>
                  {t('青いゲートで加速。オレンジの台で大ジャンプ！')}
                  <br />
                  {t('左右で曲がり、空中で技をつないで着地しよう。')}
                </p>
                <p className="snow-keys">
                  A D　← →　 /　SPACE　{t('ジャンプ')}
                  <br />
                  Z　360°　　X　FLIP　　C　GRAB
                </p>
              </>
            )}
            <div className="snow-actions">
              <button
                disabled={locked}
                onClick={() => {
                  if (lost) {
                    setLost(false);
                    setRetry((n) => n + 1);
                  } else if (live) dispatch('pause');
                  else send({ type: 'game_start', key: g.key });
                }}
              >
                {t(lost ? '再試行' : live ? '再開' : done ? 'もう一度遊ぶ' : '滑走スタート')}　›
              </button>
              <button onClick={back}>{t('退出')}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
