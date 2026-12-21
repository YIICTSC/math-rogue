import type { KeyboardEvent, ReactNode } from 'react';
import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import { usePocketSoundPreference } from './pocketSound';
import './pocketLibraryPlayer.css';

type Props = {
  children: ReactNode;
  languageMode: LanguageMode;
  onBack: () => void;
  soundKey?: string;
};

function keepButtonActivation(event: KeyboardEvent<HTMLButtonElement>) {
  // Several cabinets listen on window (Enter/Space = A/B).
  // Let the browser activate this button without sending that input to the cabinet.
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
}

function CabinetSound({id,languageMode}:{id:string;languageMode:LanguageMode}) {
  const sound=usePocketSoundPreference(id);
  const label=gameText(languageMode,['ゲーム音','Game sounds','ゲームおん']);
  return <button type="button" style={{marginInlineStart:8}} aria-label={label} aria-pressed={sound.enabled}
    onClick={()=>sound.setEnabled(!sound.enabled)} onKeyDown={keepButtonActivation} onKeyUp={keepButtonActivation}>
      {label} {sound.enabled?'🔊':'🔇'}
    </button>;
}

/** Only the encyclopedia owns this navigation; each cabinet keeps its own game keys and pause. */
export function PocketLibraryPlayer({ children, languageMode, onBack, soundKey }: Props) {
  return (
    <div className="asr-library-player" data-asr-full-player lang={languageMode === 'ENGLISH' ? 'en' : 'ja'}>
      <header className="asr-library-player-nav">
        <button type="button" data-asr-library-back onClick={onBack}
          onKeyDown={keepButtonActivation} onKeyUp={keepButtonActivation}>
          <span aria-hidden="true">←</span>
          {gameText(languageMode, ['図鑑にもどる', 'Back to library', 'ずかんに もどる'])}
        </button>
        {soundKey&&<CabinetSound id={soundKey} languageMode={languageMode}/>}
      </header>
      <div className="asr-library-player-body">{children}</div>
    </div>
  );
}
