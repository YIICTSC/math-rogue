import {IslandRecipeLearning} from './IslandRecipeLearning';
import {islandIngredientColor} from './recipeLessonData';
import {useState} from 'react';
import {CookingPot, Minus, Package, Plus, UtensilsCrossed} from 'lucide-react';
import type {IslandState} from './engine';
import {DISH_CATALOG,DISH_IDS,type DishId} from './farmCatalog';
import {HOME_MEAL_MAX,tableMealParts,type HomeFurniture} from './homeLayout';
import {MEAL_ENERGY} from './islandPreparedMeals';
import type {DiningAction} from './islandHomeDiningActions';

type Props={state:IslandState;table:HomeFurniture;lang:0|1|2;onAction:(action:DiningAction)=>boolean};
export function IslandHomeDining({state,table,lang,onAction}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const meal=tableMealParts(table.meal),total=meal.reduce((n,m)=>n+m.servings,0);
 const owned=DISH_IDS.filter(id=>state.inventory[id]>0);
 const [toPlate,choose]=useState<DishId>(),[number,setNumber]=useState(1);
 const [toServe,selectMeal]=useState<DishId>(),[confirm,setConfirm]=useState<DishId>();
 const dish=toPlate&&owned.includes(toPlate)?toPlate:table.meal&&owned.includes(table.meal.dish)?table.meal.dish:owned[0];
 const active=meal.find(m=>m.dish===toServe)??meal[0];
 const pending=meal.find(m=>m.dish===confirm);
 const max=dish?Math.min(HOME_MEAL_MAX-total,state.inventory[dish]):0;
 const amount=Math.min(number,Math.max(1,max));
 const count=(n:number)=>L(n+'皿',n+(n===1?' serving':' servings'),n+'さら');
 const label=(dishId:DishId)=>DISH_CATALOG[dishId].names[lang];
 const clearCount=()=>setNumber(1);
 return <section className="island-dining" data-home-dining={table.x+','+table.z} data-home-dining-servings={total}>
  <div className="island-dining-heading"><div><span>{L('マイホーム','ISLAND HOME','マイホーム')}</span>
   <h3><UtensilsCrossed size={18}/>{L('島の食卓','Island dining table','しまの しょくたく')}</h3>
   <p>{total?L('並べた料理：'+total+' / '+HOME_MEAL_MAX+'皿',
    'Plates on the table: '+total+' / '+HOME_MEAL_MAX,'ならべた りょうり：'+total+' / '+HOME_MEAL_MAX+'さら'):
    L('作った料理を並べよう。','Set out a meal you cooked.','つくった りょうりを ならべよう。')}</p></div>
   <div className="island-dining-tray" aria-hidden="true">{meal.flatMap(m=>{
    const accents=DISH_CATALOG[m.dish].ingredients.map(([crop])=>islandIngredientColor(crop));
    return Array.from({length:m.servings},(_,i)=><span className="island-dining-plate" key={m.dish+':'+i}>
     {Array.from({length:4},(_,j)=><span key={j} style={{background:accents[j%accents.length]??'#e1a629'}}/>)}
    </span>);
   })}</div>
  </div>
  {meal.length>0&&<div className="island-dining-controls" role="group" aria-label={L('食卓にある料理','Dishes on the table','しょくたくに ある りょうり')}>
   {meal.map(m=><button type="button" key={m.dish} disabled={Boolean(pending)} data-dining-dish={m.dish}
    aria-pressed={active?.dish===m.dish} onClick={()=>selectMeal(m.dish)}>{label(m.dish)} · {count(m.servings)}</button>)}
  </div>}
  {pending?<div className="island-dining-controls">
   <p>{L(label(pending.dish)+'を1皿食べてエネルギーを'+MEAL_ENERGY+'補充しますか？',
    'Eat one serving of '+label(pending.dish)+' to restore '+MEAL_ENERGY+' energy?',
    label(pending.dish)+'を ひとさら たべて エネルギーを '+MEAL_ENERGY+' ふやす？')}</p>
   <button type="button" data-dining-confirm onClick={()=>{if(onAction({kind:'eat',dish:pending.dish}))setConfirm(undefined);}}>{L('食べる','Eat','たべる')}</button>
   <button type="button" data-dining-cancel onClick={()=>setConfirm(undefined)}>{L('やめる','Cancel','やめる')}</button>
  </div>:<div className="island-dining-controls">
   {total<HOME_MEAL_MAX&&owned.length>0&&<label>{L('盛り付ける料理','Dish to plate','もりつける りょうり')}<select data-dining-choice value={dish} onChange={e=>{choose(e.target.value as DishId);clearCount();}}>{owned.map(id=><option key={id} value={id}>{label(id)} × {state.inventory[id]}</option>)}</select></label>}
   {!total&&owned.length===0&&<p>{L('料理台で作ると、ここに並べられます。','Cook a dish to set it out here.','りょうりだいで つくると、ここに ならべられるよ。')}</p>}
   {max>0&&dish&&<div className="island-dining-quantity" role="group" aria-label={L('盛り付ける数','Servings to plate','もりつける かず')}>
    <button type="button" data-dining-decrease disabled={amount<=1} onClick={()=>setNumber(amount-1)} aria-label={L('1皿減らす','One fewer serving','ひとさら へらす')}><Minus size={16}/></button>
    <output data-dining-quantity>{amount}</output>
    <button type="button" data-dining-increase disabled={amount>=max} onClick={()=>setNumber(amount+1)} aria-label={L('1皿増やす','One more serving','ひとさら ふやす')}><Plus size={16}/></button>
    <button type="button" data-dining-plate onClick={()=>{if(onAction({kind:'plate',dish,servings:amount})){clearCount();selectMeal(dish);}}}><CookingPot size={16}/>{L('盛り付ける','Plate','もりつける')}</button>
   </div>}
   {active&&<><button type="button" data-dining-eat onClick={()=>setConfirm(active.dish)}><UtensilsCrossed size={16}/>{L('選んだ料理を1皿食べる','Eat one selected serving','えらんだ りょうりを ひとさら たべる')}</button>
    {total>1&&<button type="button" data-dining-return-one onClick={()=>{if(onAction({kind:'take',dish:active.dish}))clearCount();}}><Package size={16}/>{L('選んだ料理を1皿戻す','Return one selected serving','えらんだ りょうりを ひとさら もどす')}</button>}
    <button type="button" data-dining-return onClick={()=>{if(onAction({kind:'take'}))clearCount();}}><Package size={16}/>{L('残りを全部戻す','Return all leftovers','のこりを ぜんぶ もどす')}</button></>}
  </div>}
  {active?<IslandRecipeLearning key={active.dish} dish={active.dish} servings={active.servings} lang={lang} compact/>:
   dish&&<IslandRecipeLearning key={dish} dish={dish} servings={amount} lang={lang} compact/>}
 </section>;
}
