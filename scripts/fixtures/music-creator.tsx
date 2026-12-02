import React from 'react';
import {createRoot} from 'react-dom/client';
import PointExchange from '../../src/point-exchange/PointExchange';
import {audioService} from '../../src/services/audioService';
import '../../src/styles.css';

function Harness() {
  return <main className="start-menu-root" style={{height:'100dvh',color:'white',background:'#112133'}}>
    <PointExchange languageMode="JAPANESE"/>
    <button onClick={async () => {
      await audioService.unlockAudio();
      audioService.setBgmMode('OSCILLATOR');
      await audioService.playBGM('battle');
    }}>Battle music harness</button>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Harness/>);
