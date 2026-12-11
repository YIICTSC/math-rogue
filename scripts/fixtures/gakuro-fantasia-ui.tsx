import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import GakuroFantasia from '../../src/mini-games/gakuro-fantasia/GakuroFantasia';
import '../../src/styles.css';

function Fixture() {
  const [shown,setShown]=useState(true);
  const locale=new URLSearchParams(location.search).get('locale');
  return shown ? <GakuroFantasia languageMode={locale === 'ENGLISH' || locale === 'HIRAGANA' ? locale : 'JAPANESE'} onBack={() => setShown(false)}/>
    : <button type="button" onClick={() => setShown(true)}>Open Fantasia again</button>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
