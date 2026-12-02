import React from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import PointExchange from '../../src/point-exchange/PointExchange';
import {audioService} from '../../src/services/audioService';
import '../../src/styles.css';

function Harness() {
  const locale = new URLSearchParams(window.location.search).get('locale');
  const languageMode = locale === 'ENGLISH' || locale === 'HIRAGANA' ? locale : 'JAPANESE';
  return <main className="start-menu-root" style={{height:'100dvh',color:'white',background:'#112133'}}>
    <MiniGameSelectScreen languageMode={languageMode} totalMathCorrect={0} mainClearCount={0} isDebug={false}
      onSelect={() => {}} onBack={() => {}}/>
    <aside style={{position:'absolute', bottom:0, right:0, zIndex:12}}>
    <PointExchange languageMode="JAPANESE"/>
    <button onClick={async () => {
      await audioService.unlockAudio();
      audioService.setBgmMode('OSCILLATOR');
      await audioService.playBGM('battle');
    }}>Battle music harness</button>
    </aside>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Harness/>);
