import type { KeyboardEvent, ReactNode } from 'react';
import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import './pocketLibraryPlayer.css';

type Props = {
  children: ReactNode;
  languageMode: LanguageMode;
  onBack: () => void;
};

function keepButtonActivation(event: KeyboardEvent<HTMLButtonElement>) {
  // Several cabinets listen on window (Enter/Space = A/B).
  // Let the browser activate this button without sending that input to the cabinet.
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
}

/** Only the encyclopedia owns this navigation; each cabinet keeps its own game keys and pause. */
export function PocketLibraryPlayer({ children, languageMode, onBack }: Props) {
  return (
    <div className="asr-library-player" data-asr-full-player lang={languageMode === 'ENGLISH' ? 'en' : 'ja'}>
      <header className="asr-library-player-nav">
        <button type="button" data-asr-library-back onClick={onBack}
          onKeyDown={keepButtonActivation} onKeyUp={keepButtonActivation}>
          <span aria-hidden="true">←</span>
          {gameText(languageMode, ['図鑑にもどる', 'Back to library', 'ずかんに もどる'])}
        </button>
      </header>
      <div className="asr-library-player-body">{children}</div>
    </div>
  );
}
