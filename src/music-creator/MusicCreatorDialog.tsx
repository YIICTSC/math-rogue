import React, {lazy, Suspense, useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import type {LanguageMode} from '../types';
import './musicCreator.css';

const MusicCreator = lazy(() => import('./MusicCreator'));

export function musicCreatorCopy(languageMode: LanguageMode) {
  const L = (ja: string, en: string, hi: string) => languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hi : ja;
  return {
    title: L('学習ローグ ミュージッククリエイター', 'Learning Rogue Music Creator', 'がくしゅうローグ ミュージッククリエイター'),
    description: L('作曲・録音・BGMづくり。ポイント不要。', 'Compose, record and make your own BGM. No points required.', 'さっきょく・ろくおん・BGMづくり。ポイントはいらないよ。'),
    titleLines: [L('学習ローグ', 'Learning Rogue', 'がくしゅうローグ'), L('ミュージッククリエイター', 'Music Creator', 'ミュージッククリエイター')],
    badge: L('作曲ツール', 'MUSIC TOOL', 'さっきょく'),
    close: L('閉じる', 'Close', 'とじる'),
    loading: L('スタジオを開いています…', 'Opening studio…', 'スタジオをひらいています…'),
  };
}

export default function MusicCreatorDialog({languageMode, onClose}: {languageMode: LanguageMode; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const copy = musicCreatorCopy(languageMode);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return createPortal(<dialog ref={dialog} className="music-creator-dialog" aria-label={copy.title}
    data-gamepad-modal data-gamepad-initial-scope="music-creator"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <Suspense fallback={<div className="ms-opening"><p role="status">{copy.loading}</p>
      <button type="button" data-gamepad-back aria-label={copy.close} onClick={onClose}><X size={19} aria-hidden="true"/></button>
    </div>}><MusicCreator languageMode={languageMode} onClose={onClose}/></Suspense>
  </dialog>, document.body);
}
