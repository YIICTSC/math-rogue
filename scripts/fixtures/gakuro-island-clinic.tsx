import React from 'react';
import {createRoot} from 'react-dom/client';
import GakuroIsland from '../../src/mini-games/gakuro-island/GakuroIsland';
import {GameMode} from '../../src/types';
import '../../src/styles.css';

createRoot(document.getElementById('root')!).render(<main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
 <GakuroIsland onBack={()=>{}} languageMode="JAPANESE" problemMode={GameMode.ADDITION}/>
</main>);
