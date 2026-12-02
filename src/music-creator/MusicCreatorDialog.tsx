import React, {lazy, Suspense, useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import {SlidersHorizontal, X} from 'lucide-react';
import type {LanguageMode} from '../types';
import './musicCreator.css';

const MusicCreator = lazy(() => import('./MusicCreator'));

function copyFor(languageMode: LanguageMode) {
  const L = (ja: string, en: string, hi: string) => languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hi : ja;
  return {
    title: L('学習ローグ ミュージッククリエイター', 'Learning Rogue Music Creator', 'がくしゅうローグ ミュージッククリエイター'),
    description: L('作曲・録音・BGMづくり。ポイント不要。', 'Compose, record and make your own BGM. No points required.', 'さっきょく・ろくおん・BGMづくり。ポイントはいらないよ。'),
    close: L('閉じる', 'Close', 'とじる'),
    loading: L('スタジオを開いています…', 'Opening studio…', 'スタジオをひらいています…'),
  };
}

export function MusicCreatorEntry({languageMode, onOpen}: {languageMode: LanguageMode; onOpen: () => void}) {
  const copy = copyFor(languageMode);
  return <button type="button" className="music-creator-entry" data-gamepad-initial-choice
    aria-label={copy.title} aria-haspopup="dialog" onClick={onOpen}>
    <SlidersHorizontal size={28} aria-hidden="true"/>
    <span><strong>{copy.title}</strong><small>{copy.description}</small></span>
  </button>;
}

export default function MusicCreatorDialog({languageMode, onClose}: {languageMode: LanguageMode; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const copy = copyFor(languageMode);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return createPortal(<dialog ref={dialog} className="music-creator-dialog" aria-label={copy.title}
    data-gamepad-modal data-gamepad-initial-scope="music-creator"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="music-creator-dialog-header"><span>MUSIC STUDIO</span>
      <button type="button" data-gamepad-back data-gamepad-initial-choice aria-label={copy.close} onClick={onClose}>
        <X size={18} aria-hidden="true"/> {copy.close}
      </button>
    </header>
    <div className="music-creator-dialog-body">
      <Suspense fallback={<p role="status">{copy.loading}</p>}><MusicCreator languageMode={languageMode}/></Suspense>
    </div>
  </dialog>, document.body);
}
