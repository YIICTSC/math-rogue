import React, { useCallback, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Play } from 'lucide-react';
import GoHomeDash from '../../components/GoHomeDash';
import { GameMode, type LanguageMode } from '../../types';
import './waitingHomeDash.css';

type LobbyQuestions = Pick<ComponentProps<typeof GoHomeDash>, 'problemMode' | 'problemModePool' | 'answerMode' | 'assignment'>;

export default function WaitingHomeDash({ languageMode, problemMode = GameMode.MIXED, problemModePool, answerMode, assignment }: LobbyQuestions & { languageMode: LanguageMode }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const launch = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    dialog.current?.close();
    setOpen(false);
    launch.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const current = dialog.current;
    if (!open || !current) return;
    if (!current.open) current.showModal();
    // The focused Start button disappears during gameplay, so Escape may target the document.
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !current.open) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      window.removeEventListener('keydown', handleEscape, true);
      if (current.open) current.close();
    };
  }, [open, close]);

  const L = (ja: string, en: string, hi: string) => languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hi : ja;
  const title = L('帰宅ダッシュ一発アウト', 'One-hit Home Dash', 'きたくダッシュいっぱつアウト');

  return <div className="online-waiting-dash">
    <button ref={launch} type="button" className="online-waiting-dash-launch" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <span><strong>{L('待っている間に遊ぼう', 'Play while you wait', 'まっているあいだにあそぼう')}</strong>
      <small>{title} · HP 1</small></span>
      <Play aria-hidden="true" size={20} />
    </button>
    {open && createPortal(
      <dialog ref={dialog} className="online-waiting-dash-stage" aria-label={title}
        onCancel={event => { event.preventDefault(); close(); }}>
        <header>
          <b>{title} · HP 1</b>
          <button type="button" autoFocus onClick={close}><ArrowLeft aria-hidden="true" size={18} />
            {L('待合室に戻る', 'Back to waiting room', 'まちあいしつにもどる')}
          </button>
        </header>
        <div className="online-waiting-dash-frame">
          <GoHomeDash onBack={close} problemMode={problemMode} problemModePool={problemModePool}
            answerMode={answerMode} assignment={assignment} languageMode={languageMode}
            initialHp={1} initialMaxHp={1} stopBgmOnUnmount exitEnabled={false} />
        </div>
      </dialog>, document.body)}
  </div>;
}
