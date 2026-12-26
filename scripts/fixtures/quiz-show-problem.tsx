import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
createRoot(document.getElementById('root')!).render(<div style={{position:'fixed',inset:0}}><MiniGameSelectScreen totalMathCorrect={0} mainClearCount={0} isDebug={false} onSelect={()=>{}} languageMode="JAPANESE" onBack={()=>{}} /></div>);
