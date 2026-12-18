import { useState } from 'react';
import type { LanguageMode } from '../../types';
import type { KartAvatar } from './avatar';
import './kartAvatarStudio.css';

const sections = [
  ['base', 'ベース', 'ベース', 'Base', '◈'],
  ['face', '顔・表情', 'かお', 'Face', '☺'],
  ['hair', '髪', 'かみ', 'Hair', '≈'],
  ['style', '服・小物', 'ふく・こもの', 'Style', '✦'],
  ['kart', 'カート', 'カート', 'Kart', '▣'],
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

export default function KartAvatarStudio({value, onChange, languageMode, section, setSection}: {
  value: KartAvatar; onChange: (next: KartAvatar) => void; languageMode: LanguageMode;
  section: StudioSection; setSection: (next: StudioSection) => void;
}) {
  const [guide, setGuide] = useState(false);
  const [style, setStyle] = useState(-1);
  const [color, setColor] = useState(-1);
  const [undo, setUndo] = useState<{before: KartAvatar; applied: KartAvatar}>();
  const t = ([ja, hira, en]: Words) => languageMode==='ENGLISH' ? en : languageMode==='HIRAGANA' ? hira : ja;
  const custom = !!value.customBase;
  const unavailable = (id: StudioSection) => (value.protagonist || (id==='hair' && value.species !== 0)) && id!=='base' && id!=='kart';
  const active = unavailable(section) ? 'base' : section;
  // Only roll back the generated outfit while the exact generated result is still active.
  const canUndo = undo?.applied === value;
  return <>
    <header className="gk-studio-head">
      <div><small>GAKURO GP / PIT STUDIO</small><h3>{t(['レーサーをつくる','レーサーを つくる','Build your racer'])}</h3></div>
      <button type="button" aria-expanded={guide} onClick={()=>{setGuide(!guide);setStyle(-1);setColor(-1);}}>{t(['おまかせ','おまかせ','Quick start'])}</button>
    </header>
    {guide && <section className="gk-studio-guide" aria-label={t(['おまかせ','おまかせ','Quick start'])}>
      <p>{t(['好みを2つ選んで、オリジナルの人間レーサーを作ります。カートの形は変わりません。','すきなものをふたつ えらびます。カートのかたちは かわりません。','Pick two favorites to build a custom human racer. Your kart shape stays the same.'])}</p>
      <fieldset><legend>{t(['1. どんな雰囲気？','1. どんな ふんいき？','1. Choose a vibe'])}</legend><div className="gk-studio-choices">{styles.map((item,i)=><button key={i} type="button" aria-pressed={style===i} onClick={()=>setStyle(i)}>{t(item.labels)}</button>)}</div></fieldset>
      <fieldset><legend>{t(['2. カートの色は？','2. カートの いろは？','2. Choose a kart color'])}</legend><div className="gk-studio-choices">{paint.map((item,i)=><button key={i} type="button" aria-pressed={color===i} onClick={()=>setColor(i)}><i style={{background:item.code}} aria-hidden="true"/>{t(item.labels)}</button>)}</div></fieldset>
      <button className="gk-studio-apply" type="button" disabled={style<0||color<0} onClick={()=>{
        const next: KartAvatar = { ...value, ...styles[style].design, species:0, protagonist:undefined, customBase:undefined, customHair:undefined, originalColors:false, kartColor:paint[color].color };
        setUndo({before:value,applied:next}); onChange(next); setSection('face'); setGuide(false);
      }}>{t(['この見た目にする','この みためにする','Use this look'])}</button>
    </section>}
    {!guide && canUndo && <button className="gk-studio-undo" type="button" onClick={()=>{onChange(undo.before);setSection('base');setUndo(undefined);}}>{t(['おまかせを取り消す','おまかせを もどす','Undo quick start'])}</button>}
    <nav className="gk-studio-nav" aria-label={t(['編集するパーツ','へんしゅうする パーツ','Parts to edit'])}>
      {sections.filter(([id])=>!unavailable(id)).map(([id,ja,hira,en,icon])=><button type="button" key={id} aria-pressed={active===id} onClick={()=>setSection(id)}><i aria-hidden="true">{icon}</i>{t([ja,hira,en])}</button>)}
    </nav>
    {active==='face'&&custom&&<p>{t(['顔パーツは選んだ素体のままです。体・肌の色は調整できます。','かおは えらんだ パーツのままです。はだの いろは かえられます。','Your base keeps its face parts. You can adjust its skin tone.'])}</p>}
  </>;
}
