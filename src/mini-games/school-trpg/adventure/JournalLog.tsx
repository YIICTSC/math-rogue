import React, { useEffect, useMemo, useRef, useState } from 'react'
import { DiceResult, type Local } from './ui'
import type { Adventure } from './state'
import { dayAt, hourAt } from './world'
import { JOURNAL_CATEGORIES, journalRows, normalizeJournalSearch, type JournalCategory } from './journalRecords'
import './journalLog.css'

type Row = ReturnType<typeof journalRows>[number]
export function useJournalNotifications(s:Adventure) {
  const rows = useMemo(()=>journalRows(s.journal),[s.journal])
  const known=useRef({id:s.id,keys:new Set(rows.map(row=>row.key))})
  const [unread,setUnread]=useState<Set<string>>(()=>new Set())
  useEffect(()=>{
    const keys=new Set(rows.map(row=>row.key)), old=known.current
    known.current={id:s.id,keys}
    setUnread(previous=>old.id!==s.id?new Set():new Set([...previous,...rows.filter(row=>!old.keys.has(row.key)).map(row=>row.key)].filter(key=>keys.has(key))))
  },[rows,s.id])
  return {rows,unread,markRead:()=>setUnread(new Set())}
}
export function JournalLog({rows, unread, markRead, t}:{rows:Row[];unread:Set<string>;markRead:()=>void;t:Local}) {
  const [category,setCategory]=useState<JournalCategory|'all'>('all'),[query,setQuery]=useState('')
  const [onlyNew,setOnlyNew]=useState(false)
  const search=normalizeJournalSearch(query)
  const filtered=rows.filter(row=>(category==='all'||category===row.category)&&(!onlyNew||unread.has(row.key))&&(!search||[...row.entry.text,t(JOURNAL_CATEGORIES[row.category])].some(text=>typeof text==='string'&&normalizeJournalSearch(text).includes(search))))
  return <div className="sa-journal-log">
    <div className="sa-journal-summary">
      <span>{t(['記録','Records','きろく'])} {rows.length} · {t(['新着','New','しんちゃく'])} {unread.size}</span>
      <button type="button" onClick={()=>{markRead();setOnlyNew(false)}} disabled={!unread.size}>{t(['すべて既読','Mark all read','すべて きどく'])}</button>
    </div>
    <div className="sa-journal-controls">
      <label>{t(['分類','Category','ぶんるい'])}<select data-journal-category value={category} onChange={e=>setCategory(e.target.value as typeof category)}>
        <option value="all">{t(['すべて','All','すべて'])} ({rows.length})</option>
        {Object.entries(JOURNAL_CATEGORIES).map(([key,label])=><option key={key} value={key}>{t(label)} ({rows.filter(row=>row.category===key).length})</option>)}
      </select></label>
      <label>{t(['検索','Search','けんさく'])}<input data-journal-search type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t(['出来事の言葉','Event keywords','できごとの ことば'])}/></label>
      <label className="sa-journal-new"><input data-journal-new type="checkbox" checked={onlyNew} onChange={e=>setOnlyNew(e.target.checked)}/>{t(['新着だけ','New only','しんちゃく だけ'])}</label>
    </div>
    <p className="sa-journal-count" role="status">{t(['表示','Showing','ひょうじ'])} {filtered.length} / {rows.length}</p>
    {!filtered.length?<div className="sa-journal-empty">{rows.length?t(['条件に合う記録はありません。','No matching events.','あてはまる きろくは ありません。']):t(['まだ旅の記録はありません。','No journey events yet.','まだ たびの きろくは ありません。'])}
      {(category!=='all'||query||onlyNew)&&<button type="button" onClick={()=>{setCategory('all');setQuery('');setOnlyNew(false)}}>{t(['条件を解除','Reset filters','じょうけんを もどす'])}</button>}</div>:
    <ol className="sa-event-list sa-journal-events">
      {filtered.map(({entry,key,category})=><li key={key} data-tone={entry.tone} data-journal-entry={category} data-new={unread.has(key)}>
        <div className="sa-journal-meta"><small>{t(['日','Day','にち'])} {dayAt(entry.dayHour)} · {String(hourAt(entry.dayHour)).padStart(2,'0')}:00</small>
        <span className="sa-journal-tag">{t(JOURNAL_CATEGORIES[category])}</span>{unread.has(key)&&<span className="sa-journal-unread">{t(['新着','New','しんちゃく'])}</span>}</div>
        <p>{t(entry.text)}</p>{entry.check&&<DiceResult check={entry.check} t={t}/>}
      </li>)}
    </ol>}
    <small className="sa-journal-limit">{t(['旅の手帳には直近36件を記録します。新着はこの旅の画面を開いている間の出来事です。','The journal retains the 36 most recent events. New events are tracked while this journey screen remains open.','たびの てちょうには さいきんの 36けんを きろくします。しんちゃくは この がめんを ひらいている あいだの できごとです。'])}</small>
  </div>
}
