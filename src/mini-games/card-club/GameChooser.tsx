import React,{useMemo,useState} from 'react';
import {definition,type GameId} from './catalog';
import {GENRES,GENRE_LABELS,searchGames,genreMatches,RECOMMENDED_GENRE} from './discovery';
import {recommendedGenrePosition} from './recommendedModel';
import './recommendedGenres.css';

export function GameChooser({english,l,onChoose,people,selected}:{
  english:boolean;l:(jp:string,en:string)=>string;onChoose:(id:GameId,seats?:number)=>void;people?:number;selected?:GameId;
}){
  const [query,setQuery]=useState(''),[genre,setGenre]=useState(RECOMMENDED_GENRE);
  const [seatCount,setSeatCount]=useState<number>();
  const [sort,setSort]=useState('default');
  const available=useMemo(()=>searchGames('','','available').map(g=>({
    ...g,
    seats:definition(g.id as GameId).players.filter(n=>n>=(people??0)),
  })).filter(g=>g.seats.length>0),[people]);
  const options=useMemo(()=>[...new Set(available.flatMap(g=>g.seats))].sort((a,b)=>a-b),[available]);
  const counts=useMemo(()=>new Map(GENRES.map(g=>[g,available.filter(game=>genreMatches(game.id,game.category,g)).length])),[available]);
  const activeSeats=seatCount!==undefined&&options.includes(seatCount)?seatCount:undefined;
  const activeGenre=counts.get(genre)?genre:'';
  const playable=useMemo(()=>{
    const byId=new Map(available.map(g=>[g.id,g]));
    const matches=searchGames(query,activeGenre,'available')
      .map(g=>byId.get(g.id))
      .filter(g=>g!==undefined)
      .filter(g=>activeSeats===undefined||g.seats.includes(activeSeats));
    if(sort==='fewest')return matches.sort((a,b)=>Math.min(...a.seats)-Math.min(...b.seats));
    if(sort==='most')return matches.sort((a,b)=>Math.max(...b.seats)-Math.max(...a.seats));
    return matches;
  },[available,query,activeGenre,activeSeats,sort]);

  const grouped=activeGenre===RECOMMENDED_GENRE&&sort==='default'&&!query.trim();
  return <>
    <div className="cc-recommended-filter" role="group" aria-label={l('おすすめゲーム','Recommended games')}>
      <button type="button" aria-pressed={activeGenre===RECOMMENDED_GENRE} onClick={()=>setGenre(activeGenre===RECOMMENDED_GENRE?'':RECOMMENDED_GENRE)}>{l('★ おすすめゲーム','★ Recommended games')} · {counts.get(RECOMMENDED_GENRE)??0}</button>
      {activeGenre===RECOMMENDED_GENRE&&<p>{l('おすすめから選ぶ。ジャンルごとに基本から並べています。人数・名前でも絞り込めます。','Recommended games start with the basics in each genre. Filter by seats or name.')}</p>}
    </div>
    <div className="cc-search-tools">
      <label>{l('名前・ジャンルで検索','Search names or genres')}<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={l('例：神経衰弱、ポーカー、トリック','e.g. Memory, poker, trick')}/></label>
      <label>{l('ゲームのジャンル','Game genre')}<select value={activeGenre} onChange={e=>setGenre(e.target.value)}><option value="">{l('すべてのジャンル','All genres')}</option>{GENRES.filter(g=>(counts.get(g)||0)>0).map(g=><option key={g} value={g}>{english?GENRE_LABELS[g]:l(g,GENRE_LABELS[g])} · {counts.get(g)} {l('種が遊べます','available')}</option>)}</select></label>
      <label>{l('対応人数','Player count')}<select value={activeSeats??''} onChange={e=>setSeatCount(e.target.value?Number(e.target.value):undefined)}>
        <option value="">{l('すべての人数','Any number')}</option>
        {options.map(n=><option key={n} value={n}>{n}{l('人',n===1?' player':' players')}</option>)}
      </select></label>
      <label>{l('並べ替え','Sort by')}<select value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="default">{l('既定順','Default order')}</option>
        <option value="fewest">{l('最少人数が少ない順','Fewest required')}</option>
        <option value="most">{l('最大人数が多い順','Most supported')}</option>
      </select></label>
    </div>
    <div className="cc-search-summary">
      <p role="status" className="cc-search-count">{l('遊べるゲーム','Available games')}: {playable.length}</p>
      {(query||activeGenre||activeSeats!==undefined)&&<button onClick={()=>{setQuery('');setGenre('');setSeatCount(undefined);}}>{l('絞り込みを解除','Clear filters')}</button>}
    </div>
    <div className="cc-games">{playable.map((g,i)=>{
      const d=definition(g.id as GameId);
      const position=grouped?recommendedGenrePosition(g.id):undefined;
      const first=position?.index===1;
      const heading=grouped&&(i===0||playable[i-1].category!==g.category);
      return <React.Fragment key={g.id}>
        {heading&&<h2 className="cc-recommended-genre-heading" data-recommended-genre={g.category}>{l(g.category,GENRE_LABELS[g.category])} <span>{playable.filter(game=>game.category===g.category).length}</span></h2>}
        <button data-game-id={d.id} data-recommended-genre-index={position?.index} data-recommended-first={first?'true':undefined} aria-pressed={selected===undefined?undefined:selected===d.id} onClick={()=>onChoose(d.id,activeSeats)}>
        <small>{english?GENRE_LABELS[g.category]:l(g.category,GENRE_LABELS[g.category])} · {g.seats.join(' / ')} {l('人','players')}{first&&<span className="cc-recommended-first-label">{l('基本から','Start with basics')}</span>}</small>
        <h2>{english?g.english:l(g.name,g.english)}</h2><p>{l(d.rule,d.englishRule)}</p>
      </button></React.Fragment>;
    })}</div>
    {!playable.length&&<p className="cc-empty-search">{l('一致するゲームがありません。検索語・ジャンル・人数を変更してください。','No matching games. Try another name, genre or player count.')}</p>}
  </>;
}
