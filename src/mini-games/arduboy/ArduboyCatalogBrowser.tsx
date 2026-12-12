import {useEffect,useMemo,useRef,useState} from 'react';
import {ARDUBOY_CART_BUILDER_URL,ARDUBOY_CATALOG,ARDUBOY_CATEGORIES,type ArduboyCatalogGame} from './arduboyCatalog';
import './arduboyCatalogBrowser.css';

type Translate=(ja:string,en:string)=>string;
type Props={selectedId:string;open:boolean;t:Translate;onSelect:(game:ArduboyCatalogGame)=>void};
const counts=new Map(ARDUBOY_CATEGORIES.map(g=>[g.id,ARDUBOY_CATALOG.filter(entry=>entry.categoryId===g.id).length]));

export default function ArduboyCatalogBrowser({selectedId,open,t,onSelect}:Props){
 const [category,setCategory]=useState('');
 const [query,setQuery]=useState('');
 const [visible,setVisible]=useState<ReadonlySet<string>>(()=>new Set());
 const [failed,setFailed]=useState<ReadonlySet<string>>(()=>new Set());
 const scroller=useRef<HTMLDivElement>(null);
 const scrollTop=useRef(0);
 const needle=query.trim().normalize('NFKC').toLowerCase();
 const results=useMemo(()=>ARDUBOY_CATEGORIES
  .filter(item=>!category||category===item.id)
  .map(item=>({item,games:ARDUBOY_CATALOG.filter(g=>g.categoryId===item.id&&(!needle||needle==='fx'&&g.isFx||
   (g.title+' '+(g.developer??'')).normalize('NFKC').toLowerCase().includes(needle)))}))
  .filter(g=>g.games.length),[category,needle]);
 const resultCount=results.reduce((n,g)=>n+g.games.length,0);
 useEffect(()=>{
  const root=scroller.current;
  if(!root)return;
  if(typeof IntersectionObserver==='undefined'){
   setVisible(previous=>new Set([...previous,...results.flatMap(group=>group.games.map(game=>game.id))]));
   return;
  }
  const observer=new IntersectionObserver(entries=>{
   const ids:string[]=[];
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const id=(entry.target as HTMLElement).dataset.arduboyThumb;
    if(id)ids.push(id);
    observer.unobserve(entry.target);
   }
   if(ids.length)setVisible(previous=>{
    const added=ids.filter(id=>!previous.has(id));
    return added.length?new Set([...previous,...added]):previous;
   });
  },{root,rootMargin:'72px 0px'});
  root.querySelectorAll('[data-arduboy-thumb]').forEach(el=>observer.observe(el));
  return ()=>observer.disconnect();
 },[results,open]);
 useEffect(()=>{
  if(!open||!scroller.current)return;
  scroller.current.scrollTop=scrollTop.current;
 },[open]);
 function move(end=false){
  if(!scroller.current)return;
  scroller.current.scrollTop=end?scroller.current.scrollHeight:0;
  scrollTop.current=scroller.current.scrollTop;
 }
 function remember(){
  const root=scroller.current;
  if(root?.clientHeight)scrollTop.current=root.scrollTop;
 }
 return <aside id="arduboy-catalog" className="arduboy-library arduboy-catalog-browser" aria-label={t('Cart Builder 全作品','Complete Cart Builder catalog')}>
  <div className="arduboy-panel-head"><div><div className="arduboy-kicker">CART BUILDER / ARDUBOY + FX</div>
    <h2>{t('すべてのゲーム','All games')} <span>{ARDUBOY_CATALOG.length}</span></h2></div></div>
  <div className="arduboy-catalog-filters">
   <input className="arduboy-search" type="search" placeholder={t('作品名・作者・FX','Title, author or FX')} aria-label={t('ゲームを検索','Search games')} value={query} onChange={e=>{move();setQuery(e.target.value);}}/>
   <select value={category} onChange={e=>{move();setCategory(e.target.value);}} aria-label={t('ゲームのカテゴリ','Game category')} data-arduboy-category-select>
    <option value="">{t('全カテゴリ','All categories')}</option>
    {ARDUBOY_CATEGORIES.map(item=><option key={item.id} value={item.id}>{t(item.ja,item.name)} ({counts.get(item.id)})</option>)}
   </select>
  </div>
  <div className="arduboy-list arduboy-catalog-scroll" ref={scroller} onScroll={remember} role="region" aria-label={t('ゲームカード一覧','Game card list')} tabIndex={0}>
   {results.map(({item,games})=><section className="arduboy-catalog-group" key={item.id} data-arduboy-category={item.id}>
    <h3>{t(item.ja,item.name)} <span>{games.length}</span></h3>
    <ul>{games.map(game=><li key={game.id}><button type="button" className="arduboy-game arduboy-catalog-card" data-arduboy-game={game.id}
     aria-pressed={selectedId===game.id} onClick={()=>{remember();onSelect(game);}}>
     <span className="arduboy-catalog-thumb" data-arduboy-thumb={game.id} aria-hidden="true">
      <span>{game.isFx?'FX':'8-BIT'}</span>
      {game.imageUrl&&visible.has(game.id)&&!failed.has(game.id)&&<img src={game.imageUrl} alt="" loading="lazy" decoding="async" crossOrigin="anonymous"
       referrerPolicy="no-referrer" onError={()=>setFailed(previous=>new Set([...previous,game.id]))}/>}
     </span>
     <span className="arduboy-catalog-copy"><strong>{game.title}</strong>{game.developer&&<small>{game.developer}</small>}</span>
     {game.isFx&&<b className="arduboy-catalog-fx" aria-label="Arduboy FX">FX</b>}
    </button></li>)}</ul>
   </section>)}
   {!resultCount&&<p className="arduboy-empty">{t('該当するゲームはありません。','No matching games.')}</p>}
  </div>
  <div className="arduboy-catalog-nav">
   <span role="status" data-arduboy-result-count>{resultCount} / {ARDUBOY_CATALOG.length}</span>
   <a href={ARDUBOY_CART_BUILDER_URL} target="_blank" rel="noreferrer noopener">Cart Builder ↗</a>
   <button type="button" onClick={()=>move()} aria-label={t('一覧の先頭へ','First games')} title={t('一覧の先頭へ','First games')}>↑</button>
   <button type="button" onClick={()=>move(true)} aria-label={t('一覧の末尾へ','Last games')} title={t('一覧の末尾へ','Last games')}>↓</button>
  </div>
 </aside>;
}
