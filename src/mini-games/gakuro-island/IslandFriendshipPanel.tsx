import React from 'react';
import {Gift,Heart,MessagesSquare} from 'lucide-react';
import type {IslandState,Item} from './engine';
import {RESIDENT_GIFT_ITEMS,residentFriendship} from './friendship';
import './islandFriendship.css';

type Props={state:IslandState;id:string;name:string;schedule:string;dialogue:string;notice:string;lang:0|1|2;itemName:(item:Item)=>string;onGift:(item:Item)=>void};
export function IslandFriendshipPanel({state,id,name,schedule,dialogue,notice,lang,itemName,onGift}:Props){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const info=residentFriendship(state,id),choices=RESIDENT_GIFT_ITEMS.filter(item=>state.inventory[item]>0);
 const levels=[L('知り合い','Acquaintance','しりあい'),L('顔なじみ','Familiar face','かおなじみ'),L('友だち','Friend','ともだち'),L('大切な友だち','Close friend','たいせつな ともだち')];
 return <div className="island-friendship" data-island-resident={id} data-resident-friendship={info.points}>
  <div className="island-friendship-card"><div className="island-friendship-icon" aria-hidden><MessagesSquare size={24}/></div>
   <div><h3>{name}</h3><p>{schedule}</p></div>
   <div className="island-friendship-level"><Heart size={14} aria-hidden/><strong>{levels[info.level]}</strong><span aria-label={L('なかよし度','Friendship points','なかよしど')}>{info.points}</span></div>
  </div>
  <blockquote>{dialogue}</blockquote>
  <p className="island-friendship-notice" role="status">{notice}</p>
  <h3><Gift size={17} aria-hidden/>{L('贈り物','Gifts','おくりもの')}</h3>
  <p>{L('好物','Favorites','すきな もの')}: {info.likes.map(itemName).join('・')}</p>
  {info.giftedToday?<p data-resident-gifted>{L('きょうの贈り物はもう渡しました。','A gift has already been given today.','きょうは もう おくりものを わたしたよ。')}</p>:
   !choices.length?<p>{L('渡せるものを持っていません。','You have nothing you can give.','わたせる ものを もっていないよ。')}</p>:
   <ul className="island-list">{choices.map(item=><li key={item}><span>{itemName(item)} × {state.inventory[item]}{info.likes.includes(item)&&<small className="island-friendship-liked">{L('好物','Favorite','すきな もの')}</small>}</span>
    <button data-resident-gift={item} onClick={()=>onGift(item)} disabled={state.energy<=0} aria-label={L(itemName(item)+'を渡す','Give '+itemName(item),itemName(item)+'を わたす')}>{L('渡す','Give','わたす')} · 1</button></li>)}</ul>}
  {state.energy<=0&&!info.giftedToday&&choices.length>0&&<p>{L('問題を解くとエネルギーを補充できます。','Solve a problem to replenish energy.','もんだいを とくと エネルギーが ふえるよ。')}</p>}
 </div>;
}
