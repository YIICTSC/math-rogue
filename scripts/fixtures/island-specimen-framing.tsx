import React from 'react';
import {createRoot} from 'react-dom/client';
import {IslandFossilPreview} from '../../src/mini-games/gakuro-island/IslandFossilPreview';
import '../../src/mini-games/gakuro-island/island.css';
import '../../src/mini-games/gakuro-island/islandMuseum.css';

const query=new URLSearchParams(location.search);
const model=query.get('model')??'fossil-gastropod';
const labels:Record<string,string>={
 'fossil-gastropod':'巻き貝の化石',
 'fossil-dragonfly-wing':'トンボの羽の化石',
 'fossil-eurypterid':'ウミサソリの化石',
 'islandCutlassfish':'タチウオ',
};
createRoot(document.getElementById('root')!).render(
 <div style={{maxWidth:'60rem',margin:'auto',padding:'12px'}}>
  <IslandFossilPreview model={model} label={labels[model]??model} habitat={model==='islandCutlassfish'?'fish':undefined}
    observe={query.has('inventory')?undefined:0}/>
 </div>,
);
