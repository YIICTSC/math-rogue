import { useRef,useState } from 'react';
import { SCORE_ABILITIES,SCORE_ITEMS,SCORE_TOOLS,previewScoreEquip,type ScorePackHolder,type ToolHand,type ToolId } from './chronicleScorePack';
import { SCORE_AILMENTS,type AilmentId } from './chronicleScoreStatus';
import type { ScoreInput,ScorePlay } from './chronicleScorePlay';
import './chronicleScorePanel.css';

type Lang='JAPANESE'|'HIRAGANA'|'ENGLISH';
type Speech=readonly [string,string,string];
type Display={charge:number;notice:ScorePlay['notice'];effects:readonly (readonly [AilmentId,number])[]};
const words={
 kit:['携行具','けいこうぐ','Field kit'],gear:['楽具を選ぶ','がっきを えらぶ','Select a tool'],
 left:['左手','ひだりて','Left hand'],right:['右手','みぎて','Right hand'],both:['両手','りょうて','Both hands'],
 close:['閉じる','とじる','Close'],store:['しまう','しまう','Stow'],replace:['持ち替える','もちかえる','Replace'],
 carries:['譜面片','ふめんへん','Sheets'],items:['備品','びひん','Supplies'],abilities:['探索能力','たんさくのうりょく','Traversal abilities'],
 ready:['能力オン','つかう','Enable'],pause:['一時停止','いったん とめる','Disable'],
 shelf:['無効化は休息台のみ。再装着はいつでもできる。','やすみばで とめる。いつでも もどせる。','Disable at a rest point; re-enable anywhere.'],
 aim:['照準','しょうじゅん','Aim'],aimUp:['斜め上','ななめうえ','Upward'],aimLevel:['正面','まっすぐ','Straight'],aimDown:['斜め下','ななめした','Downward'],
 hold:['押して溜め、放して使う。消費はMPと別。','おして ため、はなして つかう。MPは つかわない。','Hold to charge, release to use. Does not spend MP.'],
 grip:['片手の楽具は、左手なら近くに広く、右手なら細く遠く届く。両手の楽具は一定。','かたての どうぐは、ひだりが ちかくて ひろい。みぎが ほそくて とおい。','One-handed tools reach wide and short on the left, narrow and far on the right. Two-handed aim stays balanced.'],
 full:['溜め完了','たまった','Fully charged'],seconds:['秒','びょう','s'],
} as const satisfies Record<string,Speech>;
const notices:Record<NonNullable<ScorePlay['notice']>,Speech>={
 supply:['携行具・譜面片・備品を受け取った。','どうぐと ふめんを もらった。','Picked up tools, sheets and supplies.'],
 emptySupply:['補給は満タン。','ほきゅうは まんたん。','Supplies are already full.'],
 empty:['残りがない。補給棚を探そう。','のこりが ない。たなを さがそう。','Nothing left. Find a supply shelf.'],
 loaded:['持ち替えた。譜面片はしまった楽具に残る。','もちかえた。ふめんは そのまま。','Tools swapped. Stowed tools retain their sheets.'],
 held:['持ち替えを確認して。','もちかえを たしかめよう。','Confirm the equipment change.'],
 notNow:['ここでは使えない。','ここでは つかえない。','Cannot do that here.'],
 treated:['備品を使った。','びひんを つかった。','Used a supply.'],
 unneeded:['今は必要ない。備品は減っていない。','いまは いらない。のこりは へらない。','Not needed now. Supply was not spent.'],
 ability:['能力の設定を変更した。','のうりょくを かえた。','Ability setting changed.'],
};
export function ChronicleScorePanel({progress,language,view,atRest,send}:{progress:ScorePackHolder;language:Lang;view:Display;atRest:boolean;send:(input:ScoreInput)=>void}){
 const [open,setOpen]=useState(false),[angle,setAngle]=useState<-1|0|1>(0);
 const [choice,choose]=useState<{hand:ToolHand;tool:ToolId|null}|null>(null);
 const active=useRef<ToolHand|null>(null);
 const t=(line:Speech)=>line[language==='HIRAGANA'?1:language==='ENGLISH'?2:0];
 const pack=progress.scorePack,offer=choice&&previewScoreEquip(progress,choice.hand,choice.tool);
 if(!pack?.owned.length&&!view.effects.length&&!view.notice)return null;
 function begin(hand:ToolHand){active.current=hand;send({kind:'aim',hand,angle});}
 function finish(hand:ToolHand){if(active.current!==hand)return;active.current=null;send({kind:'fire',hand,angle});}
 function cancel(){active.current=null;send({kind:'cancel'});}
 return <aside className="rc-score" aria-label={t(words.kit)}>
  <div className="rc-score-effects" aria-label={t(words.items)}>{view.effects.map(([id,left])=><span key={id} data-effect={id}>
   <b aria-hidden="true">{SCORE_AILMENTS[id].icon}</b>{t(SCORE_AILMENTS[id].name)} {left}{t(words.seconds)}</span>)}</div>
  {view.notice&&<p className="rc-score-notice" role="status">{t(notices[view.notice])}</p>}
  {!!pack?.owned.length&&<div className="rc-score-strip">
   <button type="button" className="rc-score-kit" aria-expanded={open} onClick={()=>{cancel();choose(null);setOpen(!open);}}>{t(words.kit)}</button>
   {!open&&(['left','right'] as const).map(hand=>{
    const id=pack.hands[hand];if(!id)return null;
    const info=SCORE_TOOLS[id],label=t(info.hands===2?words.both:words[hand]);
    return <button className="rc-score-cast" key={hand} type="button" data-score-hand={hand}
     title={t(words.hold)} aria-label={label+' '+t(info.name)+' '+pack.sheets[id]+'/'+info.capacity}
     onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);begin(hand);}}
     onPointerUp={e=>{e.preventDefault();finish(hand);}} onPointerCancel={cancel} onLostPointerCapture={()=>{if(active.current===hand)cancel();}}
     onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();e.stopPropagation();begin(hand);}}}
     onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();finish(hand);}}}>
      <span><b>{label}</b> {t(info.name)}</span><strong>{pack.sheets[id]}/{info.capacity}</strong>
    </button>;
   })}
   {!open&&view.charge>0&&<progress aria-label={t(view.charge>=28?words.full:words.hold)} value={view.charge} max={28}/>}
  </div>}
  {open&&pack&&<section className="rc-score-tray" aria-label={t(words.gear)}>
   <header><b>{t(words.gear)}</b><button type="button" onClick={()=>{choose(null);setOpen(false);}}>{t(words.close)}</button></header>
   <div className="rc-score-angle" role="group" aria-label={t(words.aim)}>{([-1,0,1] as const).map((value,i)=>
    <button type="button" key={value} title={t([words.aimUp,words.aimLevel,words.aimDown][i])}
     aria-label={t([words.aimUp,words.aimLevel,words.aimDown][i])} aria-pressed={angle===value} onClick={()=>setAngle(value)}>{['↗','→','↘'][i]}</button>)}</div>
   <small>{t(words.grip)}</small>
   {pack.owned.map(id=><article key={id} className="rc-score-tool"><b>{t(SCORE_TOOLS[id].name)} · {pack.sheets[id]}/{SCORE_TOOLS[id].capacity}</b><small>{t(SCORE_TOOLS[id].detail)}</small>
    {(SCORE_TOOLS[id].hands===2?['left'] as const:['left','right'] as const).map(hand=><button type="button" key={hand} aria-pressed={pack.hands[hand]===id} onClick={()=>{
     const tool=pack.hands[hand]===id?null:id,preview=previewScoreEquip(progress,hand,tool);
     if(preview?.removed.length&&tool)choose({hand,tool});
     else {send({kind:'equip',hand,tool,replace:!tool});choose(null);}
    }}>{pack.hands[hand]===id?t(words.store):t(SCORE_TOOLS[id].hands===2?words.both:words[hand])}</button>)}</article>)}
   {choice&&offer&&<div role="group" className="rc-score-preview">
    <span>{t(words.store)}: {offer.removed.map(id=>t(SCORE_TOOLS[id].name)).join(' / ')}</span>
    <span>{t(words.left)}: {offer.next.left?t(SCORE_TOOLS[offer.next.left].name):'—'} / {t(words.right)}: {offer.next.right?t(SCORE_TOOLS[offer.next.right].name):'—'}</span>
    <button type="button" onClick={()=>{send({kind:'equip',...choice,replace:true});choose(null);}}>{t(words.replace)}</button>
   </div>}
   <h3>{t(words.items)}</h3><div className="rc-score-items">{(Object.keys(SCORE_ITEMS) as (keyof typeof SCORE_ITEMS)[]).map(id=>
    <button type="button" key={id} disabled={!pack.items[id]} title={t(SCORE_ITEMS[id].label)}
     onClick={()=>send({kind:'item',item:id})}>{t(SCORE_ITEMS[id].name)} ×{pack.items[id]}</button>)}</div>
   <h3>{t(words.abilities)}</h3><small>{t(words.shelf)}</small>
   <div className="rc-score-items">{(Object.keys(SCORE_ABILITIES) as (keyof typeof SCORE_ABILITIES)[]).filter(id=>progress[id]).map(id=>{
    const disabled=pack.disabled.includes(id);
    return <button key={id} type="button" aria-pressed={!disabled} disabled={!disabled&&!atRest}
     onClick={()=>send({kind:'ability',ability:id,enable:disabled})}>{t(SCORE_ABILITIES[id])} · {t(disabled?words.ready:words.pause)}</button>;
   })}</div>
  </section>}
 </aside>;
}
