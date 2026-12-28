import React,{useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {GOODS,GOOD_IDS,type Good} from './content';
import {carriedWeight,carryCapacity,travelLoad} from './frontierState';
import {pantryCabinets,pantryCapacity} from './pantry';
import type {Adventure,Garden} from './state';
import {addressKey} from './world';
import type {Local,Send} from './ui';
export function PantryPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const [good,select]=useState<Good>('grain');
 const {capacity,count,roomBonus}=pantryCapacity(home),stored=home.pantry?.[good]??0,cabinets=pantryCabinets(home),free=Math.max(0,capacity-count);
 const sendAmount=(mode:'deposit'|'withdraw',amount:number)=>send({type:'pantry',mode,good,amount,town:addressKey(s.location),revision:s.revision});
 const available=Math.min(free,s.goods[good]);
 return <section data-pantry="" style={{display:'grid',gap:8,flexBasis:'100%',minWidth:0,border:'1px solid #66877d',borderRadius:10,padding:9,width:'100%'}}>
  <header style={{display:'flex',alignItems:'center',gap:9}}>
   {cabinets.length>0&&<div style={{width:65,height:65,flexShrink:0,overflow:'hidden'}}><img data-pantry-art="" src={assetUrl('sprites/frontier-quarter/codex/webp/'+cabinets[0].prop.file+'.webp')} alt="" style={{width:130,height:130,maxWidth:'none',objectFit:'contain'}}/></div>}
   <div><strong>{t(['町の保管庫','Town storehouse','まちの ほかんこ'])}</strong><div data-pantry-capacity="">{count}/{capacity} · {t(['収納室ボーナス','Storage room bonus','しゅうのうしつ ボーナス'])} +{roomBonus}</div></div>
  </header>
  <small>{t(['家具に品物を預けて、旅の荷物を軽くしましょう。町ごとの保管で、帰宅時に受け取れます。時間や費用はかかりません。','Store supplies in your furniture to travel lighter. Each town keeps its own stock; retrieve it on returning home. No time or fee.','かぐに しなを あずけて たびの にもつを かるくしよう。まちごとに ほかんされ、かえると うけとれるよ。じかんも おかねも かからないよ。'])}</small>
  <div data-pantry-load="" style={{display:'flex',gap:12,flexWrap:'wrap'}}><span>{t(['荷重','Load','にもつ'])} {carriedWeight(s)}/{carryCapacity(s)}</span><span>{t(['移動負担','Travel penalty','いどうの ふたん'])} +{travelLoad(s)}h</span></div>
  {!s.frontier.rules.weather&&<small>{t(['移動負担は渇きと地形の影響をオンにしたとき適用されます。','Travel penalties apply when thirst and terrain effects are enabled.','かわきと ちけいの えいきょうを オンにすると いどうの ふたんが かかるよ。'])}</small>}
  {count>capacity&&<small data-pantry-overflow="">{t(['家具を減らしたため保管庫が満杯です。預けた品は消えず、いつでも受け取れます。','Storage is over capacity after furniture was removed. Your stock is safe and can always be withdrawn.','かぐが へって ほかんこが いっぱい。あずけた しなは きえないよ。'])}</small>}
  <label style={{display:'grid',gap:3}}>{t(['預ける品物・受け取る品物','Choose item','しなを えらぶ'])}
   <select data-pantry-good="" value={good} onChange={e=>select(e.target.value as Good)} style={{width:'100%',minHeight:44,color:'#232729',background:'#fff'}}>
   {GOOD_IDS.map(id=><option key={id} value={id}>{t(GOODS[id].name)} · {t(['手持ち','Carried','てもと'])} {s.goods[id]} / {t(['保管','Stored','ほかん'])} {home.pantry?.[id]??0}</option>)}
   </select></label>
  <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6}}>
   <div style={{display:'grid',gap:5}}>{[1,5,available].map((n,i)=><button type="button" style={{minHeight:44,whiteSpace:'normal'}} key={i} data-pantry-deposit={i} disabled={n<1||available<n} onClick={()=>sendAmount('deposit',n)}>{i===2?t(['預けられるだけ','Deposit all possible','あずけられるだけ']):t(['預ける','Deposit','あずける'])} {n}</button>)}</div>
   <div style={{display:'grid',gap:5}}>{[1,5,stored].map((n,i)=><button type="button" style={{minHeight:44,whiteSpace:'normal'}} key={i} data-pantry-withdraw={i} disabled={n<1||stored<n} onClick={()=>sendAmount('withdraw',n)}>{i===2?t(['すべて受け取る','Withdraw all','すべて うけとる']):t(['受け取る','Withdraw','うけとる'])} {n}</button>)}</div>
  </div>
  <div data-pantry-stock="" style={{display:'flex',gap:8,flexWrap:'wrap'}}>{GOOD_IDS.filter(id=>home.pantry?.[id]).map(id=><small key={id}>{t(GOODS[id].name)} ×{home.pantry?.[id]}</small>)}</div>
 </section>;
}
