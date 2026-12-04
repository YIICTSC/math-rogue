import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import AcademySportsEntry from '../../src/mini-games/academy-sports/AcademySportsEntry';

createRoot(document.querySelector('#root')!).render(<AcademySportsEntry sport="soccer" onClose={()=>{}}
  renderGame={session=><div data-test-match={session?.view.match?.id??'solo'}>{session?.view.phase??'solo'}</div>}/>);
