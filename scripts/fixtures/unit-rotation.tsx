import React from 'react';
import { createRoot } from 'react-dom/client';
import ModeSelectionScreen from '../../src/components/ModeSelectionScreen';
import '../../src/styles.css';

createRoot(document.getElementById('root')!).render(<main style={{height:'100dvh'}}>
  <ModeSelectionScreen languageMode="JAPANESE" onBack={() => {}} onSelectMode={mode => {
    document.body.dataset.chosenMode = mode;
  }}/>
</main>);
