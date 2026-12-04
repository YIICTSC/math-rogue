import React from 'react';
import {Redo2,Undo2} from 'lucide-react';
import type {IslandPoint} from './engine';
import type {IslandPondEditAction} from './islandPondEdit';
import './islandPondPanel.css';

export type PondChoice={point:IslandPoint;action:IslandPondEditAction;direction:number};
type Props={lang:0|1|2;choices:readonly PondChoice[];selected:PondChoice|undefined;energy:number;cost:number;notice:string;
 onSelect:(choice:PondChoice|undefined)=>void;onConfirm:()=>void;onStudy:()=>void;onUndo:()=>void;onRedo:()=>void;canUndo:boolean;canRedo:boolean;blocked:boolean};
const directions=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']] as const;
export function IslandPondPanel({lang,choices,selected,energy,cost,notice,onSelect,onConfirm,onStudy,onUndo,onRedo,canUndo,canRedo,blocked}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const actionLabel=(action:IslandPondEditAction)=>action==='dig'?L('掘る','Dig','ほる'):L('埋め戻す','Fill','うめもどす');
 return <div className="island-pond-panel">
  <p>{L('オレンジは現在地、濃い青緑は池です。草地の隣に立って場所を選びます。','Orange marks you. Dark teal marks a pond. Stand next to an open grass tile.','オレンジは いまの ばしょ、こい あおみどりは いけ。くさちの となりで ばしょを えらぼう。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('隣の候補','Adjacent sites','となりの ばしょ')}>
   {choices.map(choice=><button key={choice.direction} type="button" data-pond-choice={choice.direction} data-pond-action={choice.action}
    aria-pressed={selected?.direction===choice.direction} disabled={blocked} onClick={()=>onSelect(choice)}>
    {directions[choice.direction][lang]} ・ {actionLabel(choice.action)} ({choice.point.x}, {choice.point.z})
   </button>)}
  </div>
  {!choices.length&&<p>{L('近くに編集できる場所はありません。','There are no editable sites within reach.','ちかくに つくったり うめたり できる ばしょは ないよ。')}</p>}
  <p>{L('エネルギー','Energy','エネルギー')} {energy} / {cost} <small>{L('（操作1回）','(per edit)','（1かい）')}</small></p>
  {selected&&<div className="island-pond-confirm">
   <p>{selected.action==='dig'?L('この1マスに小さな池を掘ります。','Dig a small, one-tile pond here?','ここに 1マスの ちいさな いけを ほる？'):
    L('池を埋め戻して草地に戻します。','Fill this pond and restore the grass?','いけを うめて くさちに もどす？')}</p>
   <div className="island-path-tools">
    <button type="button" data-pond-confirm disabled={blocked||energy<cost} onClick={onConfirm}>{selected.action==='dig'?L('池を掘る','Dig pond','いけを ほる'):L('池を埋め戻す','Fill pond','いけを うめもどす')}</button>
    <button type="button" onClick={()=>onSelect(undefined)}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  <div className="island-path-tools" role="group" aria-label={L('池づくりの編集履歴','Pond edit history','いけづくりの きろく')}>
    <button type="button" data-pond-undo onClick={onUndo} disabled={blocked||!canUndo}><Undo2 size={16}/>{L('元に戻す','Undo','もとに もどす')}</button>
    <button type="button" data-pond-redo onClick={onRedo} disabled={blocked||!canRedo}><Redo2 size={16}/>{L('やり直す','Redo','やりなおす')}</button>
  </div>
  <small>{L('池は保存されます。編集履歴は島を出ると消えます。','Ponds are saved. Edit history clears when you leave the island.','いけは のこります。しまを でると へんしゅうの きろくは きえるよ。')}</small>
  {energy<cost&&<button type="button" disabled={blocked} onClick={onStudy}>{L('問題でエネルギーを回復','Study to gain energy','もんだいで エネルギーを ふやす')}</button>}
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
