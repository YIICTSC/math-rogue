import {PokerDedicatedIcon} from './ItemIcon';
import React from 'react';
import type {LanguageMode} from '../../types';
import {EXTRA_SUPPORTERS,EXTRA_CONSUMABLES,EXTRA_PACKS,EXPANSION_TIERS,EXPANSION_ENGLISH,EXPANSION_HIRAGANA} from './expansion';
import {rivalTraitDescription,type RivalTrait} from './rivalTraits';
import {progressionTier,type PokerProgress} from './progression';
const label=(lang:LanguageMode|undefined,ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;
type RivalRules={trait?:RivalTrait;boss?:string;language?:LanguageMode};
const traitName=(trait:RivalTrait,language?:LanguageMode)=>label(language,trait.name,trait.englishName,trait.hiraganaName);
export function PokerRivalNotes({trait,boss,language}:RivalRules){
 if(!trait&&!boss)return null;
 return <aside className="poker-rival-notes" aria-label={label(language,'対戦の注意','Match rules','たいせんの ちゅうい')}>
  {trait&&<p><strong>{traitName(trait,language)}</strong>{rivalTraitDescription(trait,language)}</p>}
  {boss&&<p className="poker-rival-boss-note"><strong>{label(language,'ボスの追加条件','Additional boss rule','ボスの ついかじょうけん')}</strong>{boss}</p>}
 </aside>;
}
export function PokerRivalWarning({trait,name,boss,language,onClose}:RivalRules&{name:string;onClose:()=>void}){
 const l=(ja:string,en:string,hi:string)=>label(language,ja,en,hi);
 return <div className="poker-rival-warning" data-gamepad-modal data-gamepad-initial-scope="poker-rival-warning" role="dialog" aria-modal="true" aria-label={l('ライバルの特色','Rival specialty','ライバルの とくしょく')}>
  <section><span className="poker-warning-kicker">⚠ {l('対戦の注意','MATCH WARNING','たいせんの ちゅうい')}</span><h2>{name}</h2>{trait&&<div className="poker-trait-rule"><h3>{traitName(trait,language)}</h3><p>{rivalTraitDescription(trait,language)}</p></div>}{boss&&<div className="poker-trait-rule poker-trait-boss"><h3>{l('ボスの追加条件','Additional boss rule','ボスの ついかじょうけん')}</h3><p>{boss}</p></div>}<p className="poker-warning-hint">{l('無効になるカードを避け、相性のよい役と装備で挑もう。','Avoid blocked cards and adapt your hand and equipment.','むこうになるカードを さけて、あう やくとそうびで ちょうせん。')}</p><button data-gamepad-initial-choice onClick={onClose}>{l('戻る','BACK','もどる')} →</button></section>
 </div>;
}
export function PokerUnlockPanel({progress,language,onClose}:{progress:PokerProgress;language?:LanguageMode;onClose:()=>void}){
 const tier=progressionTier(progress),l=(ja:string,en:string,hi:string)=>label(language,ja,en,hi),t=(s:string)=>language==='ENGLISH'?EXPANSION_ENGLISH[s]||s:language==='HIRAGANA'?EXPANSION_HIRAGANA[s]||s:s;
 return <div className="poker-unlock-modal" data-gamepad-modal data-gamepad-initial-scope="poker-unlocks" role="dialog" aria-modal="true" aria-label={l('効果の解禁状況','Effect unlocks','こうかの かいきんじょうきょう')}><section><header><h2>{l('放課後コレクション','AFTER-SCHOOL COLLECTION','ほうかごコレクション')}</h2><button data-gamepad-back data-gamepad-initial-choice onClick={onClose}>{l('閉じる','CLOSE','とじる')} ×</button></header><p>{l('対戦勝利','Wins','たいせんしょうり')} {progress.wins} · {l('クリア','Clears','クリア')} {progress.clears} · {l('到達','Reached','とうたつ')} {progress.bestAnte}</p><div className="poker-unlock-list">{[[l('サポーター','SUPPORTERS','サポーター'),EXTRA_SUPPORTERS],[l('消費カード','CONSUMABLES','しょうひカード'),EXTRA_CONSUMABLES],[l('パック','PACKS','パック'),EXTRA_PACKS]].map(([title,items])=><div key={title as string}><h3>{title as string}</h3>{(items as typeof EXTRA_CONSUMABLES).map(item=>{const required=EXPANSION_TIERS[item.id]||0,open=required<=tier;return <article key={item.id} data-locked={!open}><PokerDedicatedIcon id={item.id} className="h-12 w-12 float-left mr-3"/><b>{open?'✦':'🔒'} {t(item.name)}</b><p>{t(item.description)}</p>{!open&&<small>{l(`勝利${required*3}回・第${required+1}幕到達・クリア${Math.ceil(required/3)}回のいずれか`,`Win ${required*3} matches, reach ante ${required+1}, or clear ${Math.ceil(required/3)} times.`,`しょうり${required*3}かい・だい${required+1}まく・クリア${Math.ceil(required/3)}かいの どれか`)}</small>}</article>;})}</div>)}</div></section></div>;
}
