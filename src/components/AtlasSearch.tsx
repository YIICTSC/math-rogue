import { UPPER_PROBLEM_CATEGORIES } from '../data/studyUnitCatalog';
import { upperFocus } from '../data/subjects/upperFocus';
import { upperConcepts } from '../data/subjects/upperConcepts';
import React, { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ATLAS_CATEGORIES } from '../data/atlasCatalog';
import { atlasRows } from '../data/subjects/atlas';
import type { SubjectCategoryConfig, SubModeConfig } from '../subjectConfig';
import type { LanguageMode } from '../types';

export type AtlasPick = (category: SubjectCategoryConfig, unit: SubModeConfig) => void;
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-96));

const upperEntries: Record<string, {entries: readonly (readonly string[])[]}> = {...upperConcepts, ...upperFocus};

function buildIndex(upper:boolean) {
  return (upper ? UPPER_PROBLEM_CATEGORIES : ATLAS_CATEGORIES).flatMap(category => category.subModes.map(unit => ({
    category, unit, label: normalize(category.name + ' ' + unit.name),
    entries: (upper ? upperEntries[unit.mode]?.entries ?? [] : atlasRows(unit.mode)).map(row => ({ text: row.join(' · '), keys: row.map(normalize) })),
  })));
}

export function AtlasSearch({language, onPick, upper=false}: {upper?: boolean; language: LanguageMode; onPick: AtlasPick}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query,setQuery] = useState('');
  const [open,setOpen] = useState(false);
  const index = useMemo(() => open ? buildIndex(upper) : [],[open,upper]);
  const L = (ja:string,en:string,kana:string) => language==='ENGLISH'?en:language==='HIRAGANA'?kana:ja;
  const term = normalize(query.trim());
  const results = useMemo(() => index.flatMap(({category,unit,label,entries}) => {
    const exact = term && entries.find(e => e.keys.includes(term));
    const match = exact || (term && entries.find(e => e.keys.some(k=>k.includes(term))));
    if (term && !match && !label.includes(term)) return [];
    return [{category,unit, preview: match ? match.text : entries[0]?.text ?? category.name, rank: exact?0:label.includes(term)?1:2}];
  }).sort((a,b)=>a.rank-b.rank),[index,term]);
  const title = upper ? L('高校以上の単元を検索','Search high school and university units','こうこういじょうのたんげんをけんさく') : L('百科を検索','Search atlas','ひゃっかをけんさく');
  return <>
    <button type="button" aria-label={title} className="rounded-lg border border-cyan-300 bg-slate-900 px-2 text-cyan-100"
      onClick={()=>{setOpen(true);ref.current?.showModal();}}><Search size={16}/></button>
    <dialog ref={ref} aria-label={title} className="m-auto w-[92vw] max-w-xl rounded-xl border border-cyan-600 bg-slate-950 p-3 text-white backdrop:bg-black/80"
      onClose={()=>{setOpen(false);setQuery('');}}>
      <div className="flex items-center gap-2">
        <input autoFocus type="search" value={query} maxLength={64} aria-label={title} placeholder={title}
          onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-slate-800 px-3 py-2 text-base text-white"/>
        <button type="button" aria-label={L('閉じる','Close','とじる')} onClick={()=>ref.current?.close()} className="p-2"><X size={20}/></button>
      </div>
      <div className="flex justify-between py-2 text-xs text-cyan-100">
        <span>{results.length} {L('単元','units','たんげん')}</span>
        {!upper && <a className="underline" target="_blank" rel="noreferrer" href={import.meta.env.BASE_URL+'atlas-sources.txt'}>{L('出典・利用条件','Sources and licenses','しゅってん')}</a>}
      </div>
      <div key={term} className="max-h-[55dvh] overflow-y-auto overscroll-contain">
        {results.map(({category,unit,preview})=><button type="button" key={unit.id}
          className="block w-full border-t border-slate-700 py-2 text-left text-sm hover:bg-slate-800"
          onClick={()=>{onPick(category,unit);ref.current?.close();}}>
          <span className="block font-bold text-yellow-200" data-allow-japanese="true">{category.name} · {unit.name}</span>
          <span className="block text-xs" data-allow-japanese="true">{preview}</span>
        </button>)}
      </div>
    </dialog>
  </>;
}
