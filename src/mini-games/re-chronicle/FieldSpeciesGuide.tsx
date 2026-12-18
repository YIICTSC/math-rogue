import { ECO_ELEMENTS, ECO_FAMILY,ECO_FORMS,strikingElement,wardElement,type EcoKind } from './fieldEcology';
import {FIELD_ITEMS} from './fieldEquipment';import {FIELD_SPECIES} from './fieldEncounter';
import type {ChronicleProgress} from './save';
export function FieldSpeciesGuide({progress:p,language}:{progress:ChronicleProgress;language?:string}){
 const n=language==='ENGLISH'?2:language==='HIRAGANA'?1:0,t=(a:string,b:string,c:string)=>[a,b,c][n];
 const heard=p.folio?.seen??[],forms=p.folio?.seenForms??[];if(!heard.length)return null;
 const name=(k:EcoKind)=>n===2?FIELD_SPECIES[k].en:n===1?({nibkin:'ぺんさきこびと',foldhare:'おりほんうさぎ',wisp:'ともしわたくらげ',bellback:'なるいしやどかり',skimmer:'あしふでとびうお',kilnrook:'えつけよろいどり'})[k]:FIELD_SPECIES[k].ja;
 const weakness=t('弱点','じゃくてん','Weakness'),guard=t('耐性','たいせい','Resists'),loot=t('回収済みの装備','ひろった そうび','Recovered gear');
 return <details className="rc-eco-guide"><summary>{t('生態と相性','せいたいと あいしょう','Ecology and affinities')}</summary>
 <p>{t('装備中の攻撃属性','いまの こうげき','Current attack')}: {ECO_ELEMENTS[strikingElement(p)][n]} · {t('防具の守り','いまの まもり','Ward')}: {ECO_ELEMENTS[wardElement(p)][n]}</p>
 <small>{t('攻撃属性はお守り（水綴り＝水流・灯綿＝灯）が優先。お守りなしで鳴石のくさびを着けると響き。','こうげきは おまもりの ぞくせい。おまもりなしの なるいしは ひびき。','A seal or seed sets the attack element; with no charm, the wedge gives chime.')}</small>
 {heard.map(k=>{const e=ECO_FAMILY[k],item=FIELD_ITEMS.find(i=>i.id===FIELD_SPECIES[k].loot&&p.fieldGear?.owned.includes(i.id));return <details key={k}><summary>{name(k)}</summary><p>{e.note[n]}</p><p>{weakness}: {ECO_ELEMENTS[e.weak][n]} · {guard}: {ECO_ELEMENTS[e.resists][n]}</p>{item&&<p>{loot}: {n===2?item.nameEn:item.nameJa}</p>}</details>})}
 {forms.map(k=>{const e=ECO_FORMS[k];return <details key={k}><summary>{e.name[n]}</summary><p>{e.note[n]}</p><p>{weakness}: {ECO_ELEMENTS[e.weak][n]} · {guard}: {ECO_ELEMENTS[e.resists][n]}</p></details>})}</details>;
}