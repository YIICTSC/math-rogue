// Local Playwright fixture only. The production route and save are not modified.
import React from 'react';
import {createRoot} from 'react-dom/client';
import ReChronicle from '../../src/mini-games/re-chronicle/ReChronicle';
import {GameMode} from '../../src/types';
createRoot(document.getElementById('root')!).render(
  <ReChronicle problemMode={GameMode.ADDITION} languageMode="JAPANESE" onBack={()=>{}} onFinish={()=>{}}/>
);
