import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandVisitGuestWalk} from './src/mini-games/gakuro-island/IslandVisitGuestWalk';
import {decodeIslandVisitSnapshot} from './src/mini-games/gakuro-island/islandVisitSnapshot';
import './src/mini-games/gakuro-island/islandVisitSnapshot.css';

function GuestVisit(){
 const [hash,setHash]=useState(()=>window.location.hash),[ended,showEnded]=useState(false);
 useEffect(()=>{
  const change=()=>{setHash(window.location.hash);showEnded(false);};
  window.addEventListener('hashchange',change);return ()=>window.removeEventListener('hashchange',change);
 },[]);
 const map=decodeIslandVisitSnapshot(hash);
 return <main className="island-visit-snapshot-guest" lang="ja">
  <header><p>学習ローグ · 学ロアイランド</p><h1>島の見学</h1>
   <p>リンクを作った時点の地形です。ホストとは同時に遊べません。</p>
  </header>
  {map&&!ended?<IslandVisitGuestWalk key={hash} lang={0} approvedMap={map} onLeave={()=>{
   window.history.replaceState(null,'',window.location.pathname);
   setHash('');showEnded(true);
  }}/>:<section className="island-visit-snapshot-notice">
   <p role="status">{ended?'見学を終了しました。':'この見学リンクは開けません。送ってくれた人に、リンクをもう一度送ってもらってください。'}</p>
   <a href="./">学習ローグのトップへ</a>
  </section>}
 </main>;
}
const mount=document.getElementById('root');
if(mount)createRoot(mount).render(<GuestVisit/>);
