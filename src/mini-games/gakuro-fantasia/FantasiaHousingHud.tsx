import {useEffect, useId, useRef} from 'react';
import type {LanguageMode} from '../../types';
import {
  FANTASIA_HOME_PRICE, FANTASIA_HOME_STORAGE_CAPACITY, fantasiaHousingStorageWeight,
  type FantasiaHousing, type FantasiaHousingAction,
} from './fantasiaHousing';
import {inventoryStats, itemIds, items, type Inventory, type Item, type ItemId} from './fantasiaInventory';
import './fantasiaHousingHud.css';

type Near = 'door' | 'exit' | 'storage' | null;
type Mode = 'purchase' | 'storage';
type Copy = readonly [string, string, string];
const home: Copy = ['風待ちの家', 'Windward Home', 'かぜまちの いえ'];
const storage: Copy = ['収納', 'Storage', 'しゅうのう'];
const itemCopy: Record<ItemId, readonly [string, string]> = {
  twig: ['Windcall twig','かぜなりの えだ'], herb: ['Dewglow herb','つゆひかりそう'],
  ore: ['Micairon','うんもてつ'], thread: ['Madder thread','あかねいと'],
  shard: ['Star fragment','ほしの かけら'], tea: ['Dewglow tea','つゆひかりちゃ'],
  draught: ['Starlight draught','ほしあかりの ひやく'], stick: ['Traveler staff','たびの つえ'],
  blade: ['Cloudcutter blade','くもきりの けん'], bow: ['Windstride bow','かぜわたりの ゆみ'],
  coat: ['Madder cloak','あかねぞめの がいとう'], vest: ['Mica breastplate','うんもの むねあて'],
  charm: ['Evening star pendant','よいぼしの くびかざり'],
};
const nameByLang = (lang: LanguageMode, copy: Copy) => copy[lang === 'ENGLISH' ? 1 : lang === 'HIRAGANA' ? 2 : 0];

export function FantasiaHousingHud({lang,near,owned,notice,onUse}:{
  lang:LanguageMode;near:Near;owned:boolean;notice:string;onUse:()=>void;
}) {
  if (!near && !notice) return null;
  const t = (copy:Copy) => nameByLang(lang,copy);
  const action = near === 'door' ? (owned ? 'enter' : 'purchase') : near === 'exit' ? 'leave' : 'storage';
  const label:Copy = action === 'enter' ? ['家に入る','Enter home','いえに はいる']
    : action === 'purchase' ? ['家を買う','Buy home','いえを かう']
    : action === 'leave' ? ['外に出る','Leave home','そとに でる'] : storage;
  return <aside className="gf-housing-hud" aria-label={t(home)}>
    {notice && <p role="status">{notice}</p>}
    {near && <button type="button" data-housing-action={action} onClick={onUse}>
      <span aria-hidden="true">{action==='storage'?'▤':'⌂'}</span>{t(label)}
    </button>}
  </aside>;
}

export function FantasiaHousingDialog({lang,mode,inventory,housing,notice,onAction,onClose}:{
  lang:LanguageMode;mode:Mode;inventory:Inventory;housing:FantasiaHousing|null;notice:string;
  onAction:(action:FantasiaHousingAction)=>void;onClose:()=>void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    close.current?.focus({preventScroll:true});
    return () => {if (element.open) element.close();};
  }, []);

  const t = (copy:Copy) => nameByLang(lang,copy);
  const price=FANTASIA_HOME_PRICE, canBuy=!housing && inventory.coins >= price;
  const weight=housing ? fantasiaHousingStorageWeight(housing) : 0;
  const stats=inventoryStats(inventory);
  const listed=itemIds.filter(item => inventory.bag[item] || housing?.storage[item]);
  const inBag = t(['所持','Carried','もちもの']);
  const inChest = t(['収納','Stored','しゅうのう']);
  const deposit = t(['預ける','Store one','あずける']);
  const withdraw = t(['取り出す','Take one','とりだす']);

  return <dialog ref={dialog} className="gf-housing-dialog" aria-labelledby={id}
      onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="gf-housing-panel">
      <header>
        <div>{t(home)}</div>
        <h2 id={id}>{t(mode==='purchase'?['家の購入','Buy this home','いえを かう']:storage)}</h2>
      </header>
      <div className="gf-housing-body">
        {mode==='purchase' ? <>
          <p>{t(['風待ちの家を買うと、室内の箱に持ち物をしまえます。','Own Windward Home and store your items in its chest.','いえを かうと、なかの はこに もちものを しまえます。'])}</p>
          <dl className="gf-housing-weights">
            <div><dt>{t(['価格','Price','ねだん'])}</dt><dd>{t([`${price} コイン`,`${price} coins`,`${price} コイン`])}</dd></div>
            <div><dt>{t(['所持コイン','Your coins','もっている コイン'])}</dt><dd>{inventory.coins}</dd></div>
          </dl>
          {!canBuy && !housing && <p>{t(['コインが足りません。','You don’t have enough coins.','コインが たりません。'])}</p>}
        </> : <>
          <dl className="gf-housing-weights">
            <div><dt>{t(['箱の重さ','Chest load','はこの おもさ'])}</dt><dd>{weight} / {FANTASIA_HOME_STORAGE_CAPACITY}</dd></div>
            <div><dt>{t(['持ち物の重さ','Bag load','もちものの おもさ'])}</dt><dd>{stats.weight} / {stats.capacity}</dd></div>
          </dl>
          {listed.length ? <ul className="gf-housing-items">{listed.map(itemId=>{
            const item:Item=items[itemId], carried=inventory.bag[itemId]??0, stored=housing?.storage[itemId]??0;
            const equipped=Boolean(item.slot && inventory.equipped[item.slot]===itemId);
            const canDeposit=Boolean(housing && carried > (equipped ? 1 : 0) && weight+item.weight<=FANTASIA_HOME_STORAGE_CAPACITY);
            const canWithdraw=Boolean(housing && stored && stats.weight+item.weight<=stats.capacity);
            const [en,hi]=itemCopy[itemId], label=t([item.name,en,hi]);
            return <li key={itemId}>
              <div><strong>{label}</strong><small>{inBag} {carried} · {inChest} {stored}{equipped ? ' · '+t(['装備中','Equipped','そうびちゅう']) : ''}</small></div>
              <div className="gf-housing-item-actions">
                <button type="button" data-housing-deposit={itemId} aria-disabled={!canDeposit} aria-label={`${label}: ${deposit}`}
                  onClick={()=>{if(canDeposit)onAction({type:'deposit',id:itemId});}}>{deposit}</button>
                <button type="button" data-housing-withdraw={itemId} aria-disabled={!canWithdraw} aria-label={`${label}: ${withdraw}`}
                  onClick={()=>{if(canWithdraw)onAction({type:'withdraw',id:itemId});}}>{withdraw}</button>
              </div>
            </li>;
          })}</ul> : <p>{t(['収納できる持ち物がありません。','There are no items to move.','いどうできる もちものが ありません。'])}</p>}
        </>}
      </div>
      <footer>
        <p role="status" className="gf-housing-feedback">{notice}</p>
        <div>
          <button ref={close} type="button" data-housing-action="close" onClick={onClose}>
            {t(mode==='purchase'?['やめる','Cancel','やめる']:['閉じる','Close','とじる'])}
          </button>
          {mode==='purchase' && <button type="button" data-housing-action="confirm" disabled={!canBuy}
            onClick={()=>onAction({type:'buy'})}>
            {t([`${price}コインで買う`,`Buy for ${price} coins`,`${price}コインで かう`])}
          </button>}
        </div>
      </footer>
    </div>
  </dialog>;
}
