import type {Sport} from '../../three/sportsWardrobe';
import SportsVoicePicker from '../shared/SportsVoicePicker';
import {assetUrl} from '../../utils/assetPaths';
import {PROTAGONISTS} from '../../three/protagonistCatalog';
import { trans } from '../../utils/textUtils';
import type { LanguageMode } from '../../types';
import React,{useEffect,useRef,useState} from 'react';
import{createPortal}from'react-dom';
import '../shared/sportsCharacter.css';
import KartAvatarStudio, { AvatarOptionGlyph, type StudioSection } from './KartAvatarStudio';
import { ACCESSORIES, AVATAR_COLORS, AVATAR_SPECIES, BODY_COLORS, HAIR_COLORS, HAIR_STYLES, KART_SHAPES, EXPRESSIONS, EXPRESSION_ICONS, FACE_SHAPES, FACE_STYLES, EYE_STYLES, EYE_COLORS, type KartAvatar } from './avatar';
export default function AvatarCreator({ value, onChange, languageMode, activity = 'kart', sport }: { value: KartAvatar; onChange: (avatar: KartAvatar) => void; languageMode: LanguageMode; activity?: 'kart' | 'golf' | 'vr' | 'sports'; sport?: Sport }) {
  const [section, setSection] = useState<StudioSection>('base');
  const editor = useRef<HTMLElement>(null);
  const selectSection = (next: StudioSection) => {
    setSection(next);
    const scroll = editor.current?.closest<HTMLElement>('.gk-entry-avatar, .online-collection-controls');
    // Tabs should never leave the new panel scrolled to a previous panel's bottom.
    if (scroll) scroll.scrollTop = 0;
  };
  const show=(next: StudioSection)=>section===next;
  const [picking,setPicking]=useState<'hero'|'base'|'hair'>('hero');
  const trigger=useRef<HTMLButtonElement>(null);
  const [choosing,setChoosing]=useState(false),[group,setGroup]=useState(()=>value.protagonist?.startsWith('high-school-')?'high-school-':value.protagonist?.startsWith('magic-')?'magic-':'elementary-');
  useEffect(()=>{if(!choosing){trigger.current?.focus({preventScroll:true});trigger.current=null;}},[choosing]);
  const t = (text: string) => trans(text, languageMode);
  const options=(label:string,key:'faceShape'|'faceStyle'|'eyeStyle',values:readonly string[]) => <fieldset><legend>{t(label)}</legend><div className={`gk-avatar-options gk-${key}`}>{values.map((name,i)=><button type="button" key={name} aria-pressed={(value[key]??0)===i} onClick={()=>onChange({...value,[key]:i})}>{<AvatarOptionGlyph kind={key} index={i}/>}<span>{t(name)}</span></button>)}</div></fieldset>;
  const colors = (label: string, key: 'body' | 'outfit' | 'hair' | 'bottom' | 'kartColor', palette: string[]) => <fieldset><legend>{t(label)}</legend><div className="gk-avatar-swatches">{palette.map((color, i) => <button type="button" key={color} aria-label={`${t(label)} ${i + 1}`} aria-pressed={(!value.originalColors||key==='kartColor')&&(value[key]??(key==='kartColor'?value.outfit:7)) === i} style={{ '--swatch': color } as React.CSSProperties} onClick={() => onChange({ ...value, [key]: i, ...(key==='kartColor'?{}:{originalColors:false}) })}><span />{(!value.originalColors||key==='kartColor')&&(value[key]??(key==='kartColor'?value.outfit:7)) === i && <b aria-hidden="true">✓</b>}</button>)}</div></fieldset>;
  return <section ref={editor} className="gk-avatar-editor gk-avatar-studio" aria-label={t('キャラクタークリエイト')}>
    <KartAvatarStudio value={value} onChange={onChange} languageMode={languageMode} section={section} setSection={selectSection} activity={activity}/>
    {show('base')&&<fieldset><legend>{t('主人公選択')}</legend><button type="button" onClick={e=>{trigger.current=e.currentTarget;setPicking('hero');setChoosing(true);}}>{value.protagonist?t(PROTAGONISTS.find(p=>p.id===value.protagonist)?.name||'主人公選択'):t('キャラクタークリエイト')} · {t('主人公選択')}</button>{value.protagonist&&<img src={assetUrl(`models/protagonists/${value.protagonist}.png`)} alt="" style={{width:128,height:128,objectFit:'contain',display:'block'}}/>}</fieldset>}
    {choosing&&createPortal(<section className="hero-picker" role="dialog" aria-modal="true" aria-label={t(picking==='hero'?'主人公選択':picking==='base'?'素体を選ぶ':'髪パーツを選ぶ')} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();setChoosing(false);}if(e.key==='Tab'){const items=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([hidden]):not(:disabled)')];if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus();}}}}><header><h2>{t(picking==='hero'?'主人公選択':picking==='base'?'素体を選ぶ':'髪パーツを選ぶ')}</h2><button autoFocus type="button" onClick={()=>setChoosing(false)}>{t('戻る')} ×</button></header><nav>{[{prefix:'elementary-',label:'小学生編'},{prefix:'high-school-',label:'高校編'},{prefix:'magic-',label:'マジック編'}].map(g=><button key={g.prefix} type="button" aria-pressed={group===g.prefix} onClick={()=>setGroup(g.prefix)}>{t(g.label)}</button>)}</nav><div className="hero-picker-grid"><button type="button" hidden={picking!=='hero'} className="hero-custom" aria-pressed={!value.protagonist} onClick={()=>{onChange({...value,protagonist:undefined,customBase:undefined,customHair:undefined});setChoosing(false);}}>＋<span>{t('キャラクタークリエイト')}</span></button>{PROTAGONISTS.filter(p=>p.id.startsWith(group)).map(p=><button type="button" key={p.id} aria-pressed={(picking==='hair'?value.customHair:picking==='base'?value.customBase:value.protagonist)===p.id} onClick={()=>{onChange(picking==='hair'?{...value,customHair:p.id}:picking==='base'?{...value,protagonist:undefined,customBase:p.id,customHair:undefined,species:0}:{...value,protagonist:p.id,customBase:undefined,customHair:undefined,wardrobe:'sport'});setChoosing(false);}}><img loading="lazy" src={assetUrl(`models/protagonists/${p.id}.png`)} alt=""/><span>{t(p.name)}</span></button>)}</div></section>,document.body)}
    {show('voice')&&(activity==='golf'||activity==='sports')&&<SportsVoicePicker avatar={value} onChange={onChange} languageMode={languageMode}/>}
    {activity === 'kart' && show('kart') && <fieldset><legend>{t('カートの形')}</legend><div className="gk-avatar-options gk-kart-shapes">{KART_SHAPES.map((shape, i) => <button type="button" key={shape} aria-pressed={value.kart === i} onClick={() => onChange({ ...value, kart: i })}>{t(shape)}</button>)}</div><small>{t('形は見た目のみ変わります。走行性能は共通です。')}</small></fieldset>}
    {activity==='kart'&&show('kart')&&colors('カートの色','kartColor',AVATAR_COLORS)}
    {activity!=='vr'&&show('base')&&<fieldset><legend>{t('オリジナル人型キャラ')}</legend><button type="button" onClick={e=>{trigger.current=e.currentTarget;setPicking('base');setChoosing(true);}}>{t('各編のパーツで作成')}</button>{value.protagonist&&<button type="button" onClick={()=>onChange({...value,protagonist:undefined,customBase:value.protagonist,customHair:undefined,species:0})}>{t('この主人公から作成')}</button>}{value.customBase&&<p>{t(PROTAGONISTS.find(p=>p.id===value.customBase)?.name||'主人公選択')}</p>}</fieldset>}
    {show('style')&&(value.protagonist||value.customBase)&&(activity==='sports'||activity==='golf'||value.customBase)&&<fieldset><legend>{t('参加する衣装')}</legend><div className="gk-avatar-options">{[{id:'sport',label:'スポーツ衣装'},{id:'regular',label:'通常衣装'},...(value.customBase?[{id:'tennis',label:'テニスウェア'},{id:'basketball',label:'バスケユニフォーム'},{id:'dodgeball',label:'ドッジボールウェア'},{id:'golf',label:'ゴルフウェア'}]:[])].map(o=><button key={o.id} type="button" aria-pressed={(value.wardrobe??'sport')===o.id} onClick={()=>onChange({...value,wardrobe:o.id as KartAvatar['wardrobe']})}>{t(o.label)}</button>)}</div></fieldset>}
    {show('hair')&&value.customBase&&<fieldset><legend>{t('髪のパーツ')}</legend><button type="button" onClick={e=>{trigger.current=e.currentTarget;setPicking('hair');setChoosing(true);}}>{t('髪パーツを選ぶ')}</button><button type="button" onClick={()=>onChange({...value,customHair:undefined})}>{t('素体の髪に戻す')}</button></fieldset>}
    <div hidden={!!value.protagonist}>
    {!value.customBase&&<>
    {show('base')&&<fieldset><legend>{t('キャラクターの種類')}</legend><div className="gk-avatar-species">{AVATAR_SPECIES.map((s, i) => <button type="button" key={s.id} aria-pressed={value.species === i} onClick={() => onChange({ ...value, species: i, accessory:i!==0&&value.accessory>3?0:value.accessory })}><span aria-hidden="true">{s.icon}</span><b>{t(s.name)}</b></button>)}</div></fieldset>}
    {show('face')&&<fieldset><legend>{t('表情')}</legend><div className="gk-avatar-options gk-expressions">{EXPRESSIONS.map((expression, i) => <button type="button" key={expression} aria-pressed={value.expression === i} onClick={() => onChange({ ...value, expression: i })}><span aria-hidden="true">{EXPRESSION_ICONS[i]}</span> {t(expression)}</button>)}</div></fieldset>}
    {show('hair')&&value.species === 0 && <fieldset><legend>{t('髪型')}</legend><div className="gk-avatar-options gk-hairstyles">{HAIR_STYLES.map((style, i) => <button type="button" key={style} aria-pressed={value.hairStyle === i} onClick={() => onChange({ ...value, hairStyle: i })}>{t(style)}</button>)}</div></fieldset>}

    </>}
    {show('face')&&colors('体・肌の色', 'body', BODY_COLORS)}{show('style')&&colors('服の色', 'outfit', AVATAR_COLORS)}{show('hair')&&value.species === 0 && (value.customBase||value.hairStyle !== 11) && colors('髪の色', 'hair', HAIR_COLORS)}
    {show('hair')&&!value.customBase&&value.species === 0 && value.accessory === 2 && <p>{t('ヘルメットを外すと選んだ髪型が見えます。')}</p>}
    {show('face')&&!value.customBase&&value.species===0&&<>{options('顔の輪郭','faceShape',FACE_SHAPES)}{options('顔つき','faceStyle',FACE_STYLES)}{options('目の形','eyeStyle',EYE_STYLES)}<fieldset><legend>{t('瞳の色')}</legend><div className="gk-avatar-swatches">{EYE_COLORS.map((color,i)=><button type="button" key={color} aria-label={`${t('瞳の色')} ${i+1}`} aria-pressed={(value.eyeColor??0)===i} style={{'--swatch':color} as React.CSSProperties} onClick={()=>onChange({...value,eyeColor:i})}><span/>{(value.eyeColor??0)===i&&<b aria-hidden="true">✓</b>}</button>)}</div></fieldset></>}
    {show('style')&&!value.customBase&&<fieldset><legend>{t('アクセサリー')}</legend><div className="gk-avatar-accessories">{ACCESSORIES.map((a, i) => (value.species===0||i<4)&&<button type="button" key={a} aria-pressed={value.accessory === i} onClick={() => onChange({ ...value, accessory: i })}>{t(a)}</button>)}</div></fieldset>}
    {show('style')&&value.customBase&&<>{colors('ボトムの色','bottom',AVATAR_COLORS)}<button type="button" aria-pressed={!!value.originalColors} onClick={()=>onChange({...value,originalColors:true})}>{t('元のキャラの色に戻す')}</button></>}
    </div>
    <small>{t('作成したキャラクターは次回も使えます。')}</small>
  </section>;
}
