import { AtlasSearch, type AtlasPick } from './AtlasSearch';
import React from 'react';
import { PROFESSIONAL_CATEGORIES } from '../data/studyUnitCatalog';
import type { LanguageMode } from '../types';
import type { ProblemSetView } from '../utils/localePreferences';

const tracks = [
  ['standard', '小中', 'しょうちゅう', 'Grades 1–9'],
  ['upper', '高校以上', 'こうこういじょう', 'High school+'],
  ['professional', '社会人', 'しゃかいじん', 'Careers'],
  ['atlas', '百科', 'ひゃっか', 'Atlas'],
  ['nativeEnglish', '英語圏児童向け', 'えいごけんじどうむけ', 'Native English'],
] as const;

export function ProblemSetTabs({view, languageMode, onChange, onPick}: {
  view: ProblemSetView;
  onPick: AtlasPick;
  languageMode: LanguageMode;
  onChange: (view: ProblemSetView) => void;
}) {
  return <div className="flex shrink-0 justify-center gap-1 py-1">
    {tracks.map(([id, ja, kana, en]) => (
      <button key={id} type="button" aria-pressed={view === id}
        onClick={() => { if (view !== id) onChange(id); }}
        className={`min-w-0 flex-1 max-w-40 rounded-lg border px-1 py-2 text-[10px] sm:text-xs font-black leading-tight ${
          view === id ? 'border-yellow-300 bg-yellow-400 text-slate-950' : 'border-cyan-300/70 bg-slate-900 text-cyan-100 hover:bg-cyan-950'
        }`}>
        {languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? kana : ja}
      </button>
    ))}
    {(view==='atlas' || view==='upper') && <AtlasSearch upper={view==='upper'} language={languageMode} onPick={onPick}/>}
  </div>;
}

const chapters = new Map<string, number>();
for (const category of PROFESSIONAL_CATEGORIES) {
  let number = 0;
  for (const unit of category.subModes) {
    if (!unit.name.includes('／')) chapters.set(unit.mode, ++number);
  }
}

export const examClass = (mode: string) => chapters.has(mode) ? 'col-span-full mt-2 border-l-4 border-l-cyan-300' : '';

export function examLabel(mode: string, label: string, language: LanguageMode) {
  if (!mode?.startsWith('PRO_')) return label;
  const chapter = chapters.get(mode);
  if (!chapter) return label.split('／').pop();
  const prefix = language === 'ENGLISH' ? `Ch. ${chapter} · Review`
    : language === 'HIRAGANA' ? `だい${chapter}しょう・まとめ` : `第${chapter}章・総合`;
  return <><span className="mr-2 inline-block rounded bg-black/30 px-1.5 py-0.5 text-cyan-100">{prefix}</span><span>{label}</span></>;
}
