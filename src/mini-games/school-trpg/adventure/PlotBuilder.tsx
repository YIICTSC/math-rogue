import {BundleOrder,CourierOrders} from './CourierOrders';
import {stallMarket,workshopYield,courierShifts,gardenFacilities,marketPrice,nextHarvest} from './life';
import React,{useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {affordable} from './state';
import {GOOD_IDS,RECIPES,GOODS,type Goods,type Text} from './content';
import type {Garden,Adventure} from './state';
import type {Local,Send} from './ui';
import {props,propFor,canWalk,owner,spanOf,footprint,fits,costOf,resourceOf,frameOf,shapeOf,LIMIT} from './plot';

const materials:Text[]=[['木材','Timber','もくざい'],['石材','Stone','いし'],['レンガ','Brick','れんが'],['青磁','Celadon','せいじ']];
const shapes:Text[]=[['床','Floor','ゆか'],['壁','Wall','かべ'],['土台','Platform','どだい'],['階段','Stairs','かいだん']];
const rise=[5,42,21,21];
export function PlotBuilder({home,s,t,send}:{home:Garden;s:Adventure;t:Local;send:Send}){
 const {tray,stall,recipes}=gardenFacilities(s);
 const market=stall?stallMarket(s):null;
 const shifts=recipes.length?courierShifts(s):[];
 const ripe=nextHarvest(s);
 const [walker,walk]=useState<number|null>(null);
 const [cell,select]=useState(12);
 const [mat,material]=useState(0);
 const [part,shape]=useState(1);
 const [flip,turn]=useState(false);
 const [preview,show]=useState(true);
 const [object,choose]=useState<number|null>(null);
 const [dir,rotate]=useState(0);
 const piece=object!==null?object+dir:mat*4+part+(flip?16:0);
 const anchor=owner(home.plot,cell);
 const top=home.plot?.[anchor>=0?anchor:cell]??[];
 const resource=resourceOf(piece);
 const cost=costOf(piece);
 const ok=fits(home.plot,cell,piece);
 const can=ok&&s.goods[resource]>=cost;
 const slots=Array.from({length:25},(_,i)=>({i,x:i%5,y:Math.floor(i/5)})).sort((a,b)=>a.x+a.y-b.x-b.y);
 return <section className="sa-build-yard">
 <h3>{t(['立体建築','Build in layers','たてものづくり'])} · {cell%5+1},{Math.floor(cell/5)+1} · {top.length}/{LIMIT}</h3>
 <button type="button" disabled={walker===null&&top.some(n=>shapeOf(n)===1||n>=32)} onClick={()=>walk(walker===null?cell:null)}>{walker===null?t(['ここから試し歩き','Test walk here','ためしあるき']):t(['建築に戻る','Resume building','けんちくに もどる'])}</button>
 {walker!==null&&<div className="sa-inline">{[-5,-1,5,1].map((step,i)=><button type="button" key={step} disabled={!canWalk(home.plot,walker,walker+step)} onClick={()=>{select(walker+step);walk(walker+step)}}>{['↗','↖','↙','↘'][i]}</button>)}</div>}
 <div className="sa-inline">{materials.map((name,i)=><button type="button" key={i} aria-pressed={object===null&&mat===i} onClick={()=>{choose(null);material(i)}}>{t(name)}</button>)}</div>
 <div className="sa-inline">{shapes.map((name,i)=><button type="button" key={i} aria-pressed={object===null&&part===i} onClick={()=>{choose(null);shape(i)}}>{t(name)}</button>)}</div>
 <div className="sa-inline">{props.slice(0,3).map(p=><button type="button" key={p.id} data-object={p.id} aria-pressed={object===p.id} onClick={()=>choose(p.id)}>{t(p.name)}</button>)}
 <select aria-label={t(['家具と装飾','Furniture and decor','かぐと かざり'])} value={object!==null&&object>43?object:''} onChange={e=>choose(Number(e.target.value)||null)} style={{maxWidth:'100%',color:'#232729',background:'#fff',minHeight:40}}>
 <option value="">{t(['家具と装飾','Furniture and decor','かぐと かざり'])}</option>
 {props.slice(3).map(p=><option key={p.id} value={p.id}>{t(p.name)} · {p.span?.join('×')}</option>)}
 </select>
 {object!==null&&<button type="button" data-turn={dir} onClick={()=>rotate((dir+1)%4)}>{t(['回転','Rotate','かいてん'])} · {['↘','↙','↖','↗'][dir]}</button>}</div>
 {(tray||stall||recipes.length>0)&&walker===null&&<div className="sa-inline" data-garden-services="">
 <strong>{t(GOODS.grain.name)} ×{s.goods.grain} · {s.gold} G</strong>
 {recipes.map(recipe=>{
  const cost:Partial<Goods>=RECIPES[recipe].cost;
  const ready=affordable(s,cost);
  return <details key={recipe} data-work-order={recipe}>
   <summary>{t(GOODS[recipe].name)} ×{workshopYield(s,recipe)} · {GOOD_IDS.filter(id=>cost[id]).map(id=>t(GOODS[id].name)+' '+s.goods[id]+'/'+cost[id]).join(' · ')}</summary>
   <div className="sa-inline">
    <button type="button" disabled={!ready} onClick={()=>send({type:'craft',recipe})}>{t(['自分で作る','Make it myself','じぶんで つくる'])} · 1h · +5 XP</button>
    <small>{t(['加工を頼む（収穫・配達と合わせて1人1日1回）','Ask a friend (one job per day including harvests and deliveries)','かこうを たのむ（しゅうかく・はいたつと あわせて ひとり いちにち いっかい）'])}</small>
    {!shifts.length&&<span>{t(['町に残る友達が必要です。','Befriend a local who stays in town.','まちに のこる ともだちが ひつようです。'])}</span>}
    {shifts.map(({person,time})=><button type="button" data-craft-worker={person.id} key={person.id} disabled={!ready||s.gold<1||time!==s.time} onClick={()=>send({type:'craft',recipe,worker:person.id})}>
     {t(person.name)} · {time===s.time?'1 G · 0h':'+'+(time-s.time)+'h'}
    </button>)}
   </div>
  </details>;
 })}
 {tray&&<>
 <span>{t(['育苗トレー · 収穫時に穀物＋1／区画','Seedling tray · +1 grain per plot at harvest','なえどこ · ひとくかく ごとに こくもつ＋1'])}</span>
 <button type="button" data-sow="" disabled={!s.goods.seed||home.planted.length>=home.level*2} onClick={()=>send({type:'build',mode:'plant'})}>{t(['種まき','Sow','たねまき'])} · {s.goods.seed}</button>
 <button type="button" data-reap="" disabled={!ripe} onClick={()=>send({type:'build',mode:'harvest'})}>{t(['収穫','Harvest','しゅうかく'])} · {ripe}</button>
 {ripe>0&&<details data-harvest-jobs="">
  <summary>{t(['収穫を頼む','Request harvest','しゅうかくを たのむ'])} · 1 G · 0h</summary>
  <small>{t(['勤務中の友達に依頼。加工・配達と合わせて1人1日1回。経験値は自分で収穫した時のみ。','Ask a friend on duty. One job per day including deliveries. Only harvesting yourself earns XP.','はたらく ともだちに たのもう。はいたつと あわせて ひとり いちにち いっかい。けいけんちは じぶんで とった ときだけ。'])}</small>
  {courierShifts(s).map(({person,time})=><button type="button" key={person.id} data-harvest-worker={person.id} disabled={time!==s.time||s.gold<1} onClick={()=>send({type:'build',mode:'harvest',worker:person.id})}>
   {t(person.name)} · {time===s.time?ripe:'+'+(time-s.time)+'h'}
  </button>)}
 </details>}
 {home.planted.length>0&&!ripe&&<small>{t(['収穫まで','Until harvest','しゅうかくまで'])} {Math.min(...home.planted)-s.time}h</small>}
 </>}
 {stall&&<button type="button" data-sell-grain="" disabled={!s.goods.grain} onClick={()=>send({type:'trade',good:'grain',sell:true})}>{t(['露店で穀物を売る','Sell grain at stall','みせで こくもつを うる'])} · +{marketPrice(s,'grain',true)} G</button>}
 {market&&<details data-shop="" style={{flexBasis:'100%',minWidth:0}}>
  <summary>{t(['加工品を売る','Sell crafted goods','つくったものを うる'])} · {t(GOODS[market.featured].name)} {market.claimed?t(['特別分完売','Special sold','とくべつぶん かんばい']):'+4 G'}</summary>
  <small>{t(['町ごとに本日の人気商品1個だけ＋4G。差額は1回分の完成品をすべて売る場合と材料を売る場合の比較（手数料を除く）。','One local favorite earns 4 G extra daily. Difference compares selling a whole batch with selling its ingredients before fees.','まちごとに にんきの しな ひとつだけ ＋4G。さがくは いっかいぶんの しなと ざいりょうの うりねの ちがい。てすうりょうは べつ。'])}</small>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,165px),1fr))',gap:7}}>
  {market.offers.map(({good,price,bonus,difference,yieldCount})=><div className="sa-inline" key={good}>
   <button type="button" style={{minHeight:44,width:'100%',whiteSpace:'normal'}} data-stall-good={good} data-special={bonus} data-price={price} disabled={!s.goods[good]}
    onClick={()=>send({type:'trade',good,sell:true,stallOrder:bonus?market.id:undefined})}>
    {t(GOODS[good].name)} ×{s.goods[good]} · {t(['1個売る','Sell one','ひとつ うる'])} +{price} G
   </button>
   <small>{bonus?'+4 G '+t(['込み','included','こみ'])+' · ':''}{t(['差額','Difference','さがく'])} ×{yieldCount} {difference>0?'+':''}{difference} G</small>
  </div>)}
  </div>
 </details>}
 {stall&&<><CourierOrders s={s} send={send} t={t}/><BundleOrder s={s} send={send} t={t} atStall/></>}
 </div>}
 <div style={{overflow:'auto'}}>
 <svg viewBox="0 0 420 442" style={{display:'block',minWidth:370,width:'100%',maxHeight:510}}>
 <defs><image id="yard-kit" href={assetUrl('sprites/frontier-quarter/codex/webp/buildkit.webp')} width={1254} height={1254}/></defs>
 {slots.map(({i,x,y})=><g key={i} transform={`translate(${210+40*(x-y)} ${236+20*(x+y)})`}>     <polygon points="-40,0 0,-20 40,0 0,20" fill={i===cell?(can?'#3b8069':'#8e4345'):'#1b3538'} stroke="#82958a"/></g>)}
 {slots.map(({i,x,y})=>{
   const stack=home.plot?.[i]??[];
   const items=walker===null&&i===cell&&preview&&ok?[...stack,piece]:stack;
   let h=0;
   return <g key={i} transform={`translate(${210+40*(x-y)} ${236+20*(x+y)})`}>

     {items.map((n,j)=>{
       const f=frameOf(n),k=shapeOf(n),base=h;
       const prop=propFor(n);
       if(prop){
         const d=prop.order?.[n-prop.id]??n-prop.id;
         const [w,h]=spanOf(n);
         const [ax,ay]=prop.anchor??[0.5,1-14/prop.size];
         return <svg key={j} data-frame={n} opacity={j===stack.length?0.55:1}
           x={20*(w-h)-prop.size*ax} y={10*(w+h-2)-base-prop.size*ay} width={prop.size} height={prop.size}
           viewBox={`${d%2} ${Math.floor(d/2)} 1 1`} overflow="hidden">
           <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/'+prop.file+'.webp')}/>
         </svg>
       }
       h+=rise[k];
       const ghost=j===stack.length;
       return <g key={j} opacity={ghost?0.55:1} transform={`translate(0 ${-base}) scale(${n>=16?-1:1} 1)`}>
        <svg x={-40} y={20-rise[k]-40} width={80} height={40+rise[k]} preserveAspectRatio="none" overflow="hidden"
          viewBox={`${k*313.5+[30,34,9,7][k]} ${Math.floor(f/4)*313.5+[104,26,49,24][k]} ${[274,245,294,277][k]} ${[169,285,253,285][k]}`}>
          <use href="#yard-kit"/>
        </svg>
       </g>
     })}
     {walker===i&&<svg x={-30} y={-h-52} width={60} height={60} viewBox="256 0 256 256" overflow="hidden">
       <image href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')} width={512} height={512}/>
     </svg>}
   </g>
 })}
 {slots.map(({i,x,y})=><polygon key={i} data-plot={i} role="button" tabIndex={0} aria-label={t(['区画','Plot','くかく'])+' '+(x+1)+','+(y+1)}
  transform={`translate(${210+40*(x-y)} ${236+20*(x+y)})`} points="-40,0 0,-20 40,0 0,20" fill="transparent" stroke={i===cell||walker===null&&preview&&footprint(cell,piece).includes(i)?'#ffdc74':'transparent'} strokeWidth={2}
  onClick={()=>walker===null&&select(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(walker===null)select(i)}}}/>)}
 </svg></div>
 <div className="sa-inline">
 <button type="button" disabled={object!==null} aria-pressed={flip} onClick={()=>turn(!flip)}>{t(['反転','Mirror','はんてん'])}</button>
 <button type="button" aria-pressed={preview} onClick={()=>show(!preview)}>{t(['プレビュー','Preview','みほん'])}</button>
 <button type="button" disabled={walker!==null||!can} onClick={()=>send({type:'plot',cell,piece})}>{t(['設置','Place','おく'])} · {t(GOODS[resource].name)} {s.goods[resource]}/{cost}</button>
 <button type="button" disabled={walker!==null||!top.length} onClick={()=>send({type:'plot',cell,piece:null})}>{t(['最上段を回収','Reclaim top','うえを はずす'])}</button>
 </div>
 <small role="status">{!ok?t(['上限または支えが不適切です。土台の上に積めます。','Height or support limit. Stack on platforms.','どだいの うえに おこう']):!can?t(['材料不足','Missing materials','ざいりょうが たりません']):t(['地面を選んで設置。回収すると材料が戻ります。','Select a plot and place. Reclaim returns materials.','ばしょを えらんで おこう'])}</small>
 </section>
}
