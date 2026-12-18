import React, { useState } from 'react';
import type { LanguageMode } from '../../types';
import type { KartAvatar } from './avatar';
import './kartAvatarStudio.css';

const sections = [
  ['base', 'ベース', 'ベース', 'Base', '◈'],
  ['face', '顔・表情', 'かお', 'Face', '☺'],
  ['hair', '髪', 'かみ', 'Hair', '≈'],
  ['style', '服・小物', 'ふく・こもの', 'Style', '✦'],
  ['kart', 'カート', 'カート', 'Kart', '▣'],
  ['voice', 'ボイス', 'ボイス', 'Voice', '♫'],
] as const;
export type StudioSection = typeof sections[number][0];
const styles = [
  { labels: ['さわやか', 'さわやか', 'Bright'], design: { outfit:1, hairStyle:1, hair:1, faceShape:0, faceStyle:1, eyeStyle:0, eyeColor:1, expression:1, accessory:0 } },
  { labels: ['クール', 'クール', 'Cool'], design: { outfit:7, hairStyle:8, hair:0, faceShape:2, faceStyle:0, eyeStyle:2, eyeColor:5, expression:3, accessory:4 } },
  { labels: ['ポップ', 'ポップ', 'Pop'], design: { outfit:2, hairStyle:5, hair:4, faceShape:1, faceStyle:2, eyeStyle:5, eyeColor:3, expression:2, accessory:8 } },
] as const;
const paint = [
  { labels: ['スカイ', 'スカイ', 'Sky'], color:1, code:'#52dcff' },
  { labels: ['サンセット', 'サンセット', 'Sunset'], color:5, code:'#ff985c' },
  { labels: ['ライラック', 'ライラック', 'Lilac'], color:2, code:'#ad91ff' },
] as const;
type Words = readonly [string, string, string];

export default function KartAvatarStudio({value, onChange, languageMode, section, setSection, activity}: {
  value: KartAvatar; onChange: (next: KartAvatar) => void; languageMode: LanguageMode;
  activity: 'kart'|'golf'|'vr'|'sports';
  section: StudioSection; setSection: (next: StudioSection) => void;
}) {
  const [guide, setGuide] = useState(false);
  const [style, setStyle] = useState(-1);
  const [color, setColor] = useState(-1);
  const [undo, setUndo] = useState<{before: KartAvatar; applied: KartAvatar}>();
  const t = ([ja, hira, en]: Words) => languageMode==='ENGLISH' ? en : languageMode==='HIRAGANA' ? hira : ja;
  const custom = !!value.customBase;
  const isKart = activity === 'kart';
  const hasVoice = activity==='golf'||activity==='sports';
  const unavailable = (id: StudioSection) =>
    (id==='kart' && !isKart) || (id==='voice' && !hasVoice) ||
    (id==='hair' && (!!value.protagonist || value.species!==0)) ||
    (id==='face' && !!value.protagonist) || (id==='style' && !!value.protagonist && !hasVoice);
  const active = unavailable(section) ? 'base' : section;
  // Only roll back the generated outfit while the exact generated result is still active.
  const canUndo = undo?.applied === value;
  return <>
    <header className="gk-studio-head">
      <div><small>{isKart?'GAKURO GP / PIT STUDIO':activity==='vr'?'AVATAR / VR STUDIO':'AVATAR / CLUB STUDIO'}</small><h3>{isKart?t(['レーサーをつくる','レーサーを つくる','Build your racer']):t(['キャラクターをつくる','キャラクターを つくる','Build your character'])}</h3></div>
      <button type="button" aria-expanded={guide} onClick={()=>{setGuide(!guide);setStyle(-1);setColor(-1);}}>{t(['おまかせ','おまかせ','Quick start'])}</button>
    </header>
    {guide && <section className="gk-studio-guide" aria-label={t(['おまかせ','おまかせ','Quick start'])}>
      <p>{isKart?t(['好みを2つ選んで、オリジナルの人間レーサーを作ります。カートの形は変わりません。','すきなものをふたつ えらびます。カートのかたちは かわりません。','Pick two favorites to build a custom human racer. Your kart shape stays the same.']):t(['好みを2つ選んで、自分だけの人間キャラクターを作ります。','すきなものを ふたつ えらんで、キャラクターを つくります。','Pick two favorites to build a custom human character.'])}</p>
      <fieldset><legend>{t(['1. どんな雰囲気？','1. どんな ふんいき？','1. Choose a vibe'])}</legend><div className="gk-studio-choices">{styles.map((item,i)=><button key={i} type="button" aria-pressed={style===i} onClick={()=>setStyle(i)}>{t(item.labels)}</button>)}</div></fieldset>
      <fieldset><legend>{isKart?t(['2. カートの色は？','2. カートの いろは？','2. Choose a kart color']):t(['2. 服の色は？','2. ふくの いろは？','2. Choose an outfit color'])}</legend><div className="gk-studio-choices">{paint.map((item,i)=><button key={i} type="button" aria-pressed={color===i} onClick={()=>setColor(i)}><i style={{background:item.code}} aria-hidden="true"/>{t(item.labels)}</button>)}</div></fieldset>
      <button className="gk-studio-apply" type="button" disabled={style<0||color<0} onClick={()=>{
        const next: KartAvatar = { ...value, ...styles[style].design, species:0, protagonist:undefined, customBase:undefined, customHair:undefined, originalColors:false, ...(isKart?{kartColor:paint[color].color}:{outfit:paint[color].color}) };
        setUndo({before:value,applied:next}); onChange(next); setSection('face'); setGuide(false);
      }}>{t(['この見た目にする','この みためにする','Use this look'])}</button>
    </section>}
    {!guide && canUndo && <button className="gk-studio-undo" type="button" onClick={()=>{onChange(undo.before);setSection('base');setUndo(undefined);}}>{t(['おまかせを取り消す','おまかせを もどす','Undo quick start'])}</button>}
    <nav className="gk-studio-nav" aria-label={t(['編集するパーツ','へんしゅうする パーツ','Parts to edit'])}>
      {sections.filter(([id])=>!unavailable(id)).map(([id,ja,hira,en,icon])=><button type="button" key={id} data-studio-section={id} aria-pressed={active===id} onClick={()=>setSection(id)}><i aria-hidden="true">{icon}</i>{t([ja,hira,en])}</button>)}
    </nav>
    {active==='face'&&custom&&<p>{t(['顔パーツは選んだ素体のままです。体・肌の色は調整できます。','かおは えらんだ パーツのままです。はだの いろは かえられます。','Your base keeps its face parts. You can adjust its skin tone.'])}</p>}
  </>;
}

// Small original diagrams make neighboring parts easier to distinguish at a glance.
const outlines = [
  'M16 4c-7 0-10 5-10 10 0 7 5 13 10 13s10-6 10-13C26 9 23 4 16 4Z',
  'M16 5C8 5 4 9 4 15s4 10 12 10 12-4 12-10S24 5 16 5Z',
  'M16 4C9 4 5 9 6 15l7 11q3 3 6 0l7-11C27 9 23 4 16 4Z',
  'M16 6C8 1 3 8 7 16q4 7 9 11 5-4 9-11C29 8 24 1 16 6Z',
  'M9 5h14q4 0 4 4v12q0 5-5 5H10q-5 0-5-5V9q0-4 4-4Z',
];
const eyes = [
  'M3 15q5-9 10 0-5 8-10 0Zm16 0q5-9 10 0-5 8-10 0Z',
  'M2 15q6-7 12 0-6 6-12 0Zm16 0q6-7 12 0-6 6-12 0Z',
  'M2 16q6-7 12-3-5 7-12 3Zm16-3q6-4 12 3-7 4-12-3Z',
  'M2 17q6-8 12-3-5 7-12 3Zm16-3q6-5 12 3-7 4-12-3Z',
  'M2 13q6-4 12 3-7 4-12-3Zm16 3q6-7 12-3-5 7-12 3Z',
  'M8 10a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm16 0a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
  'M8 12a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm16 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
];
export function AvatarOptionGlyph({kind,index}: {kind:'faceShape'|'faceStyle'|'eyeStyle';index:number}) {
  return <svg className="gk-studio-glyph" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    {kind==='eyeStyle'?<><path d={eyes[index]} /><circle cx="8" cy="15" r="1.2" fill="currentColor" stroke="none"/><circle cx="24" cy="15" r="1.2" fill="currentColor" stroke="none"/></>:<><path d={outlines[kind==='faceShape'?index:0]}/><path d="M12 13h.01M20 13h.01M13 19q3 3 6 0"/>{kind==='faceStyle'&&index===1&&<path d="M8 17h3m10 0h3" className="gk-studio-cheek"/>}{kind==='faceStyle'&&index===2&&<path d="M8 16h.01m3 1h.01m10 0h.01m3-1h.01"/>}{kind==='faceStyle'&&index===3&&<path d="M22 16h.01"/>}</>}
  </svg>;
}
