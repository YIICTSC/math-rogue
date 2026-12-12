import React from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameScreen, GameMode} from '../../src/types';
import '../../src/styles.css';

createRoot(document.getElementById('root')!).render(
  <MiniGameRouter debugMode isUiPreview screen={GameScreen.MINI_GAME_RE_CHRONICLE}
    problemMode={GameMode.ADDITION} languageMode="ENGLISH" onBack={()=>{}} onFinish={()=>{}}/>
);
