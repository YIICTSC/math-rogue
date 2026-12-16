import React from 'react';
import {createRoot} from 'react-dom/client';
import {IslandDesignStudio} from '../../src/mini-games/gakuro-island/IslandDesignStudio';

createRoot(document.getElementById('root')!).render(<IslandDesignStudio identity={{mode:'real',seed:'ribbon-river',createdAt:4100}}
 lang={0} lowQuality allowAmbience initialJob="shion" onBack={()=>{}}/>);
