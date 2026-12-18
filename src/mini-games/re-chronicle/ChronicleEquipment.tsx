import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronLeft, Gem, Shield, Sword } from 'lucide-react';
import type { LanguageMode } from '../../types';
import type { ChronicleProgress } from './save';
import { EQUIPMENT_SLOTS, getEquippedItem, getEquipmentStats, getOwnedEquipment, previewEquipment, type EquipmentSlot, type FieldItem } from './fieldEquipment';
import './chronicleEquipment.css';

const words={
  title:['装備','そうび','Equipment'],
  back:['戻る','もどる','Back'],
  weapon:['武器','ぶき','Weapon'],
  armor:['防具','ぼうぐ','Armor'],
  charm:['お守り','おまもり','Charm'],
  empty:['なし','なし','Empty'],
  slots:['装備する場所','そうびする ばしょ','Equipment slots'],
  inventory:['持っている装備','もっている そうび','Owned equipment'],
  chooseSlot:['場所を選んで、持っている装備を見よう。','ばしょを えらんで、もっている そうびを みよう。','Select a slot to see what you can equip.'],
  noItems:['この場所に装備できるものはまだありません。','ここに そうびできる ものは まだ ありません。','Nothing to equip in this slot yet.'],
  attack:['攻撃','こうげき','ATK'],
  defense:['防御','ぼうぎょ','DEF'],
  current:['現在','げんざい','Current'],
  preview:['変更後','へんこうご','After'],
  equip:['装備する','そうびする','Equip'],
  unequip:['外す','はずす','Unequip'],
  equipped:['装備中','そうびちゅう','Equipped'],
  removeDesc:['この装備を外し、空欄にします。','この そうびを はずし、なにも つけない。','Remove the item and leave the slot empty.'],
  changed:['装備を変更しました。','そうびを へんこうした。','Equipment updated.'],
  failed:['装備を変更できませんでした。','そうびを へんこう できなかった。','Could not change this equipment.'],
} as const;
const slotIcon={weapon:Sword,armor:Shield,charm:Gem};
type Stats={attack:number;defense:number};
type Props={
  progress:ChronicleProgress;
  languageMode?:LanguageMode;
  hero:{name:string;portraitUrl?:string};
  vitals?:{hp:number;maxHp:number;mp:number;maxMp:number};
  onEquip:(slot:EquipmentSlot,id:string|null)=>boolean;
  onClose:()=>void;
};

export default function ChronicleEquipment({progress,languageMode='JAPANESE',hero,vitals,onEquip,onClose}:Props){
  const [slot,setSlot]=useState<EquipmentSlot|null>(null);
  const [candidate,setCandidate]=useState<FieldItem|null|undefined>(undefined);
  const [response,setResponse]=useState<'changed'|'failed'|null>(null);
  const [revision,bumpRevision]=useState(0);
  const root=useRef<HTMLElement>(null);
  const exit=useRef<HTMLButtonElement>(null);
  const returnedSlot=useRef<EquipmentSlot|null>(null);
  const mode=languageMode==='ENGLISH'?2:languageMode==='HIRAGANA'?1:0;
  const t=(key:keyof typeof words)=>words[key][mode];
  const titleOf=(item:FieldItem)=>mode===2?item.nameEn:item.nameJa;
  const descriptionOf=(item:FieldItem)=>mode===2?item.descriptionEn:item.descriptionJa;
  const current=getEquipmentStats(progress);
  const equipped=slot?getEquippedItem(progress,slot):null;
  const items=slot?getOwnedEquipment(progress,slot):[];
  const choiceId=candidate?.id??null;
  const preview=slot&&candidate!==undefined?previewEquipment(progress,slot,choiceId):null;
  const changed=preview&&choiceId!==(equipped?.id??null);
  const selectSlot=(next:EquipmentSlot)=>{
    returnedSlot.current=next;
    setSlot(next);
    setCandidate(getEquippedItem(progress,next)??undefined);
    setResponse(null);
  };
  const back=()=>{
    if(!slot){onClose();return;}
    setSlot(null);setCandidate(undefined);setResponse(null);
  };
  useEffect(()=>{
    if(slot){
      const picked=root.current?.querySelector<HTMLButtonElement>('.rc-equipment-item[aria-pressed="true"]')
        ??root.current?.querySelector<HTMLButtonElement>('.rc-equipment-item');
      (picked??exit.current)?.focus();
    }else if(returnedSlot.current){
      root.current?.querySelector<HTMLButtonElement>(`[data-equip-slot="${returnedSlot.current}"]`)?.focus();
    }else root.current?.querySelector<HTMLButtonElement>('[data-equip-slot]')?.focus();
  },[slot]);
  const handleKeys=(event:KeyboardEvent<HTMLElement>)=>{
    if(event.key==='Escape'){
      event.preventDefault();event.stopPropagation();back();return;
    }
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    const target=event.target;
    if(!(target instanceof HTMLElement))return;
    const group=target.closest<HTMLElement>('[data-equip-focus-group]');
    if(!group)return;
    const groupButtons=Array.from(group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const index=groupButtons.indexOf(target as HTMLButtonElement);
    if(index<0||groupButtons.length<2)return;
    event.preventDefault();event.stopPropagation();
    const delta=event.key==='ArrowDown'?1:-1;
    groupButtons[(index+delta+groupButtons.length)%groupButtons.length]?.focus();
  };
  const commit=()=>{
    if(!slot||!changed)return;
    if(onEquip(slot,choiceId)){bumpRevision(i=>i+1);setResponse('changed');}
    else setResponse('failed');
  };
  return <section className="rc-equipment" ref={root} role="dialog" aria-modal="true" aria-label={t('title')}
    data-gamepad-modal onKeyDownCapture={handleKeys} data-equipment-state={slot?'choose':'slots'} data-equipment-revision={revision}>
    <div className="rc-equipment-sheet">
      <header className="rc-equipment-header">
        <div><span>RE:CHRONICLE</span><h2>{t('title')}</h2></div>
        <button ref={exit} type="button" onClick={back} data-gamepad-back><ChevronLeft size={17} aria-hidden="true"/>{t('back')}</button>
      </header>
      <div className="rc-equipment-body">
        <aside className="rc-equipment-character" aria-label={hero.name}>
          <div className="rc-equipment-identity">
            {hero.portraitUrl&&<img src={hero.portraitUrl} alt="" decoding="async"/>}
            <b>{hero.name}</b>
          </div>
          {vitals&&<div className="rc-equipment-vitals"><span>HP {vitals.hp}/{vitals.maxHp}</span><span>MP {vitals.mp}/{vitals.maxMp}</span></div>}
          <dl className="rc-equipment-stats" aria-live="polite">
            {(['attack','defense'] as const).map(stat=><Stat key={stat} label={t(stat)} stat={stat} current={current} preview={preview} currentText={t('current')} nextText={t('preview')}/>)}
          </dl>
        </aside>
        <div className="rc-equipment-inventory">
          {slot?<div className="rc-equipment-chooser">
            <h3>{t(slot)} · {t('inventory')}</h3>
            <div className="rc-equipment-items" data-equip-focus-group>
              {items.length===0&&<p className="rc-equipment-hint">{t('noItems')}</p>}
              {items.map(item=><button key={item.id} className="rc-equipment-item" type="button"
                aria-pressed={candidate?.id===item.id} onClick={()=>{setCandidate(item);setResponse(null);}}>
                <span>{titleOf(item)}</span>
                {equipped?.id===item.id&&<small><Check size={14} aria-hidden="true"/>{t('equipped')}</small>}
              </button>)}
              {equipped&&<button className="rc-equipment-item" type="button" aria-pressed={candidate===null} onClick={()=>{setCandidate(null);setResponse(null);}}>{t('unequip')}</button>}
            </div>
            {candidate!==undefined&&<footer className="rc-equipment-detail">
              <div><h4>{candidate?titleOf(candidate):t('empty')}</h4>
              <p>{candidate?descriptionOf(candidate):t('removeDesc')}</p></div>
              <button type="button" className="rc-primary" onClick={commit} disabled={!changed}>{candidate===null?t('unequip'):t('equip')}</button>
            </footer>}
          </div>:<div className="rc-equipment-slots" data-equip-focus-group>
            <h3>{t('slots')}</h3>
            {EQUIPMENT_SLOTS.map(key=>{
              const Icon=slotIcon[key],item=getEquippedItem(progress,key);
              return <button key={key} type="button" data-equip-slot={key} onClick={()=>selectSlot(key)}>
                <Icon size={18} aria-hidden="true"/><span><small>{t(key)}</small>
                  <b className={item?'':'rc-equipment-empty'}>{item?titleOf(item):t('empty')}</b></span>
                <ArrowRight size={16} aria-hidden="true"/>
              </button>;
            })}
            <p className="rc-equipment-hint">{t('chooseSlot')}</p>
          </div>}
          {response&&<p role="status">{t(response)}</p>}
        </div>
      </div>
    </div>
  </section>;
}

function Stat({label,stat,current,preview,currentText,nextText}:{label:string;stat:'attack'|'defense';current:Stats;preview:Stats|null;currentText:string;nextText:string}){
  const before=current[stat],after=preview?.[stat],delta=after===undefined?0:after-before;
  return <div data-equip-stat={stat}>
    <dt>{label}</dt><dd><span aria-label={`${currentText} ${before}`}>{before}</span>
      {after!==undefined&&<><ArrowRight size={12} aria-hidden="true"/><strong data-delta={Math.sign(delta)} aria-label={`${nextText} ${after}`}>{after}</strong>
        {delta!==0&&<small data-delta={Math.sign(delta)}>{delta>0?<ArrowUp size={12} aria-hidden="true"/>:<ArrowDown size={12} aria-hidden="true"/>}{delta>0?'+':''}{delta}</small>}</>}
    </dd>
  </div>;
}
