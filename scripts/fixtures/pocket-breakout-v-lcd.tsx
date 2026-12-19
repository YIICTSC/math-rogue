import {createRoot} from 'react-dom/client';
import {hasLcdKana} from '../../src/mini-games/after-school-rush/pocket/lcdKana';
import BreakoutVPilot from '../../src/mini-games/after-school-rush/pocket/breakout-v/BreakoutVPilot';
const params=new URLSearchParams(location.search);
const language=params.has('en')?'en':'ja';
const labels=['よみこめない','よみこみ','スタート','いちじていし','クリア','しゅうりょう','つぎのたま','みほん'];
document.documentElement.dataset.bvMissingKana=labels.filter(label=>!hasLcdKana(label)).join(' ');
document.body.style.cssText='margin:0;min-height:100dvh;background:#080d1c';
if(params.has('mono')){
  // Verification filter only: the existing native pilot does not expose a
  // standalone palette switch. This proves the kana also read without color.
  const style=document.createElement('style');style.textContent='.bv-screen { filter:grayscale(1) }';document.head.append(style);
}
createRoot(document.getElementById('root')!).render(<BreakoutVPilot language={language}/>);
