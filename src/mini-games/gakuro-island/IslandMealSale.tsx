import {useId,useState} from 'react';
import {ChefHat,Coins,Minus,Plus} from 'lucide-react';
import type {IslandState} from './engine';
import {DISH_CATALOG,DISH_IDS,isBakeryDish,type DishId} from './farmCatalog';
import {IslandRecipeLearning} from './IslandRecipeLearning';
import {MEAL_SALE_LIMIT,mealSaleQuote,type MealSaleCode,type MealSaleTicket} from './islandMealSaleActions';
import './islandMealSale.css';

export function IslandMealSale({state,lang,itemName,onSell}:{state:IslandState;lang:0|1|2;itemName:(id:string)=>string;onSell:(t:MealSaleTicket)=>MealSaleCode}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],id=useId();
 const [group,setGroup]=useState<'all'|'kitchen'|'bakery'>('all'),[choice,choose]=useState<DishId>(),[count,setCount]=useState(1);
 const [review,setReview]=useState<MealSaleTicket>(),[notice,setNotice]=useState<{code:MealSaleCode;ticket?:MealSaleTicket}>();
 const [recipe,setRecipe]=useState(false);
 const owned=DISH_IDS.filter(d=>state.inventory[d]>0&&(group==='all'||isBakeryDish(d)===(group==='bakery')));
 const dish=choice&&owned.includes(choice)?choice:owned[0],max=Math.min(MEAL_SALE_LIMIT,dish?state.inventory[dish]:0);
 const quantity=Math.min(count,Math.max(1,max)),quote=dish?mealSaleQuote(state,dish,quantity):undefined;
 const price=dish?DISH_CATALOG[dish].price:0;
 const money=L('島コイン','island coins','しまコイン');
 const serving=L('皿・個','servings','さら・こ');
 const messages:Record<MealSaleCode,string>={
  sold:notice?.ticket?L(DISH_CATALOG[notice.ticket.dish].names[0]+'を売りました。', 'Sold '+DISH_CATALOG[notice.ticket.dish].names[1]+'.',DISH_CATALOG[notice.ticket.dish].names[2]+'を うったよ。'):'',
  stale:L('持ち物やコインが変わりました。内容をもう一度確認してください。','Your bag or balance changed. Review the sale again.','もちものや コインが かわったよ。もういちど たしかめてね。'),
  unavailable:L('商店で料理を売れます。','Sell dishes at the island market.','おみせで りょうりを うれるよ。'),
  'not-enough':L('持っている数を確認してください。','Check how many you have.','もっている かずを たしかめてね。'),
  'coin-cap':L('これ以上、島コインを持てません。数を減らしてください。','Your balance would exceed the limit. Try fewer servings.','しまコインが いっぱいになるよ。うる かずを へらしてね。'),
  'need-energy':L('売るにはエネルギーが1必要です。問題を解くと補充できます。','You need 1 energy to sell. Answer a study question to refill it.','うるには エネルギーが1いるよ。もんだいを とくと ふえるよ。'),
  'save-failed':L('保存できませんでした。料理とコインはそのままです。','Could not save. Your dishes and coins are unchanged.','ほぞん できなかったよ。りょうりと コインは そのまま。'),
 };
 return <section className="island-meal-sale" data-island-meal-sale aria-labelledby={id}>
  <header><div><small>{L('こもれび商店','ISLAND MARKET','こもれび しょうてん')}</small><h3 id={id}><ChefHat size={20}/>{L('料理とパンの買取','Sell meals and bread','りょうりと パンを うる')}</h3></div><b><Coins size={18}/>{state.coins.toLocaleString()}</b></header>
  {review?<div className="island-meal-sale-review" role="group" aria-label={L('売る内容を確認','Confirm the food sale','うる ものを たしかめる')}>
    <strong>{DISH_CATALOG[review.dish].names[lang]}</strong>
    <div className="island-meal-sale-math"><small>{L('1つの価格 × 数','Price each × quantity','ひとつの ねだん × かず')}</small><b>{review.unitPrice} × {review.quantity} = <span>{review.total}</span></b><small>{money} · {L('取引にエネルギー1','1 energy for the sale','うると エネルギー1')}</small></div>
    <div className="island-meal-sale-controls">
     <button type="button" data-meal-sale-cancel onClick={()=>{setReview(undefined);setNotice(undefined);}}>{L('やめる','Cancel','やめる')}</button>
     <button type="button" className="island-primary" data-meal-sale-confirm onClick={()=>{const code=onSell(review);setNotice({code,ticket:review});if(code!=='save-failed'){setReview(undefined);setCount(1);}}}>{L('売って保存','Sell and save','うって ほぞん')}</button>
    </div>
   </div>:<>
    <div className="island-meal-sale-controls" role="group" aria-label={L('種類で絞り込む','Filter by food type','しゅるいで えらぶ')}>
     {(['all','kitchen','bakery'] as const).map((g,i)=><button type="button" key={g} data-meal-sale-filter={g} aria-pressed={group===g} onClick={()=>{setGroup(g);choose(undefined);setCount(1);setNotice(undefined);setRecipe(false);}}>
      {[L('すべて','All','ぜんぶ'),L('料理台','Kitchen','りょうりだい'),L('パン工房','Bakery','パンこうぼう')][i]}</button>)}
    </div>
    {dish?<><label>{L('品物を選ぶ','Choose an item','うる ものを えらぶ')}<select data-meal-sale-dish value={dish} onChange={e=>{choose(e.target.value as DishId);setCount(1);setNotice(undefined);}}>
      {owned.map(d=><option key={d} value={d}>{DISH_CATALOG[d].names[lang]} × {state.inventory[d]}</option>)}
    </select></label>
    <div className="island-meal-sale-controls">
     <button type="button" aria-label={L('数を減らす','One fewer','かずを へらす')} data-meal-sale-less disabled={quantity<=1} onClick={()=>setCount(quantity-1)}><Minus size={16}/></button>
     <output data-meal-sale-quantity>{quantity} {serving}</output>
     <button type="button" aria-label={L('数を増やす','One more','かずを ふやす')} data-meal-sale-more disabled={quantity>=max} onClick={()=>setCount(quantity+1)}><Plus size={16}/></button>
     <button type="button" data-meal-sale-max disabled={quantity>=max} onClick={()=>setCount(max)}>{L('最大','Max','さいだい')} {max}</button>
    </div>
    <p>{L('受け取る額','You receive','もらえる コイン')} <strong data-meal-sale-total>{price*quantity}</strong> {money}</p>
    {(quote?.code==='coin-cap'||quote?.code==='need-energy')&&<p role="status">{messages[quote.code]}</p>}
    <div className="island-meal-sale-controls">
     <button type="button" className="island-primary" data-meal-sale-review disabled={quote?.code!=='ready'} onClick={()=>{if(quote?.code==='ready'){setReview(quote.ticket);setNotice(undefined);}}}>{L('内容を確認','Review sale','うる ものを たしかめる')}</button>
     <button type="button" data-meal-sale-recipe aria-expanded={recipe} onClick={()=>setRecipe(v=>!v)}>{L('1つ分の材料と単位','Ingredients and units for one','ひとつぶんの ざいりょうと たんい')}</button>
    </div>
    {recipe&&<IslandRecipeLearning dish={dish} servings={1} lang={lang} itemName={itemName}/>}
    </>:<p data-meal-sale-empty>{L('売れる料理はありません。料理台やパン工房で作れます。','No meals to sell. Make them at the cooking station or bakehouse.','うれる りょうりが ないよ。りょうりだいか パンこうぼうで つくろう。')}</p>}
   </>}
  {notice&&<p role="status" data-meal-sale-status={notice.code}>
   {messages[notice.code]} {notice.code==='sold'&&notice.ticket&&<b>+{notice.ticket.total} {money}</b>}
  </p>}
 </section>;
}
