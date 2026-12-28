import React from 'react';
import {GOODS} from './content';
import {festivalAvailable} from './festival';
import {addressKey} from './world';
import {art,type Local,type Send} from './ui';
import type {Adventure} from './state';

export function FestivalPanel({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const offer=festivalAvailable(s);
 const act=(mode:'sale'|'share')=>send({type:'festival',town:addressKey(s.location),week:offer.week,mode,revision:s.revision});
 const disabled=!offer.open||!!offer.visit||!offer.stocked;
 return <section data-festival="" style={{display:'grid',gap:8,marginBlock:10,border:'1px solid #709589',borderRadius:10,padding:10,background:'#213c39',color:'#fff'}}>
   <div style={{display:'flex',gap:10,alignItems:'center',minWidth:0}}>
    <img src={art('resident-'+offer.host.art)} alt="" width={64} height={64} style={{objectFit:'cover',borderRadius:8}}/>
    <div><strong style={{display:'block',color:'#f2d88d'}}>{t(offer.name)}</strong><small>{t(offer.host.name)} · {t(['週の最初の2日間','First two days of each week','しゅうの はじめの ふつか'])}</small></div>
   </div>
   <small>{t(['町の人と地域の食材・加工品を持ち寄る交流会。週に1回、売るか振る舞うかを選べます。','Bring local produce and crafted goods to the community fair. Choose one sale or contribution per week.','ちいきの しなを もちよる おまつり。しゅうに いっかい、うるか わけあうか えらぼう。'])}</small>
   <div data-festival-stock="" style={{display:'flex',flexWrap:'wrap',gap:10}}>
    <span>{t(GOODS[offer.produce].name)} {s.goods[offer.produce]}/2</span><span>{t(GOODS[offer.craft].name)} {s.goods[offer.craft]}/1</span>
   </div>
   {offer.visit?<strong data-festival-complete="">{t(offer.visit.mode==='sale'?['今週の販売済み','This week’s sale complete','こんしゅうの はんばいずみ']:['今週の共同祭済み','This week’s sharing complete','こんしゅうの おまつりずみ'])}</strong>:
    !offer.open?<strong data-festival-closed="">{t(['次の開催まで','Next fair in','つぎの おまつりまで'])} {offer.daysUntil} {t(['日','days','にち'])}</strong>:null}
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,180px),1fr))',gap:7}}>
    <button type="button" data-festival-sale="" disabled={disabled} onClick={()=>act('sale')} style={{minHeight:48,whiteSpace:'normal',display:'block',textAlign:'center'}}>{t(['祭りで販売','Sell at fair','おまつりで うる'])} +{offer.price} G<br/><small>{t(['信頼＋1 · 1h','Trust +1 · 1h','しんらい＋1 · 1h'])}</small></button>
    <button type="button" data-festival-share="" disabled={disabled} onClick={()=>act('share')} style={{minHeight:48,whiteSpace:'normal',display:'block',textAlign:'center'}}>{t(['みんなに振る舞う','Share with everyone','みんなで わけあう'])}<br/><small>{t(['信頼＋2・評判＋1 · 1h','Trust +2, standing +1 · 1h','しんらい＋2・ひょうばん＋1 · 1h'])}</small></button>
   </div>
   {!offer.stocked&&<small>{t(['必要な食材と加工品を揃えましょう。','Gather the required produce and crafted goods.','ひつような しなを そろえよう。'])}</small>}
 </section>;
}
