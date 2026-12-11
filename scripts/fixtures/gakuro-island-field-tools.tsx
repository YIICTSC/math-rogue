import React from "react";
import {GameMode} from "../../src/types";
import {createRoot} from 'react-dom/client';
import GakuroIsland from '../../src/mini-games/gakuro-island/GakuroIsland';
import '../../src/styles.css';

createRoot(document.getElementById('root')!).render(
 <main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
  <GakuroIsland onBack={()=>{}} languageMode="JAPANESE" problemMode={GameMode.ADDITION}/>
 </main>,
);

import * as engine from '../../src/mini-games/gakuro-island/engine';
import * as catalog from '../../src/mini-games/gakuro-island/islandFieldToolCatalog';
import * as functions from '../../src/mini-games/gakuro-island/islandFieldTools';
Object.assign(window,{islandFieldToolFixture:{engine,catalog,functions}});
