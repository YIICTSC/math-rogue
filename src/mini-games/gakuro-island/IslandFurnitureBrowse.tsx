import {useMemo,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Search,X} from 'lucide-react';
import {FURNITURE_QUERY_LIMIT,furnitureBrowseMatches,furnitureBrowseSlice} from './islandFurnitureFilters';
import {RETAIL_FURNITURE,type RetailFurnitureItem} from './islandRetailData';

type Props={display:readonly RetailFurnitureItem[];chosen:RetailFurnitureItem;lang:0|1|2;disabled:boolean;
 onSelect:(id:RetailFurnitureItem)=>void;onSearchFocus:()=>void};

export function IslandFurnitureBrowse({display,chosen,lang,disabled,onSelect,onSearchFocus}:Props){
 const [query,setQuery]=useState(''),[requestedPage,setRequestedPage]=useState(0);
 const input=useRef<HTMLInputElement>(null);
 const matches=useMemo(()=>furnitureBrowseMatches(display,query),[display,query]);
 const {items,total,pageCount,page}=useMemo(()=>furnitureBrowseSlice(matches,requestedPage),[matches,requestedPage]);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const search=L('この売り場の家具を検索','Search furniture at this display','この うりばの かぐを さがす');
 const change=(value:string)=>{setQuery(value);setRequestedPage(0);};
 return <section className="retail-furniture-browse" aria-label={search}>
  <label className="retail-furniture-search">
   <span><Search size={17} aria-hidden="true"/>{search}</span>
   <input ref={input} type="search" data-retail-furniture-search enterKeyHint="search"
    autoComplete="off" spellCheck={false} disabled={disabled} maxLength={FURNITURE_QUERY_LIMIT} value={query}
    placeholder={L('名前、かんたんな読み、英語名','Name, kana or English','なまえ・よみ・えいご')}
    onFocus={onSearchFocus} onChange={e=>change(e.currentTarget.value)}/>
  </label>
  <button type="button" className="retail-furniture-clear" data-retail-furniture-clear disabled={disabled||!query}
   onClick={()=>{change('');input.current?.focus();}} aria-label={L('検索を消す','Clear search','けんさくを けす')}><X size={17} aria-hidden="true"/></button>
  <p className="retail-furniture-count" role="status" aria-live="polite" data-retail-furniture-results={total}>
   {L(`${total}件`,`${total} matches`,`${total}けん`)}
   {pageCount>1?` · ${L('ページ','Page','ページ')} ${page+1} / ${pageCount}`:''}
  </p>
  {items.length>0?<div className="retail-furniture-results">
   {items.map(id=><button key={id} type="button" data-retail-furniture={id} aria-pressed={id===chosen} disabled={disabled}
    onClick={()=>onSelect(id)}>{RETAIL_FURNITURE[id].names[lang]}</button>)}
  </div>:<p className="retail-furniture-empty">{L('この売り場に一致する家具はありません。','No furniture matches at this display.','この うりばに みつからなかったよ。')}</p>}
  {pageCount>1&&<nav className="retail-furniture-pagination" aria-label={L('家具一覧のページ','Furniture pages','かぐ いちらんの ページ')}>
   <button type="button" data-retail-furniture-prev disabled={disabled||page===0} onClick={()=>setRequestedPage(page-1)}><ChevronLeft size={17} aria-hidden="true"/>{L('前へ','Previous','まえへ')}</button>
   <button type="button" data-retail-furniture-next disabled={disabled||page+1>=pageCount} onClick={()=>setRequestedPage(page+1)}>{L('次へ','Next','つぎへ')}<ChevronRight size={17} aria-hidden="true"/></button>
  </nav>}
 </section>;
}
