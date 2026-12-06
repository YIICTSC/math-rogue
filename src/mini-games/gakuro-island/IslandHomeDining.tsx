import {IslandRecipeLearning} from './IslandRecipeLearning';
import {islandIngredientColor} from './recipeLessonData';
import {useState} from 'react';
import {CookingPot, Minus, Package, Plus, UtensilsCrossed} from 'lucide-react';
import type {IslandState} from './engine';
import {DISH_CATALOG,DISH_IDS,type DishId} from './farmCatalog';
import {HOME_MEAL_MAX,type HomeFurniture} from './homeLayout';
import type {DiningAction} from './islandHomeDiningActions';

type Props={state:IslandState;table:HomeFurniture;lang:0|1|2;onAction:(action:DiningAction)=>boolean};
export function IslandHomeDining({state,table,lang,onAction}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const meal=table.meal,owned=DISH_IDS.filter(id=>state.inventory[id]>0);
 const [choice,choose]=useState<DishId>(),[number,setNumber]=useState(1),[confirm,setConfirm]=useState(false);
 const dish=meal?.dish??(choice&&owned.includes(choice)?choice:owned[0]);
 const max=dish?Math.min(HOME_MEAL_MAX-(meal?.servings??0),state.inventory[dish]):0;
 const amount=Math.min(number,Math.max(1,max));
 const meta=dish?DISH_CATALOG[dish]:null;
 const accents=meta?.ingredients.map(([crop])=>islandIngredientColor(crop))??[];
 return <section className="island-dining" data-home-dining={table.x+','+table.z} data-home-dining-servings={meal?.servings??0}>
  <div className="island-dining-heading"><div><span>{L('マイホーム','ISLAND HOME','マイホーム')}</span>
   <h3><UtensilsCrossed size={18}/>{L('島の食卓','Island dining table','しまの しょくたく')}</h3>
   <p>{meal?L(meta!.names[0]+' · '+meal.servings+'皿',meta!.names[1]+' · '+meal.servings+(meal.servings===1?' serving':' servings'),meta!.names[2]+' · '+meal.servings+'さら'):
    L('作った料理を並べよう。','Set out a meal you cooked.','つくった りょうりを ならべよう。')}</p></div>
   <div className="island-dining-tray" aria-hidden="true">{Array.from({length:meal?.servings??0},(_,i)=><span className="island-dining-plate" key={i}>
     {Array.from({length:4},(_,j)=><span key={j} style={{background:accents[j%accents.length]??'#e1a629'}}/>)}
    </span>)}</div>
  </div>
  {confirm&&meal?<div className="island-dining-controls">
   <p>{L('1皿食べてエネルギーを2補充しますか？','Eat one serving to restore 2 energy?','ひとさら たべて エネルギーを 2 ふやす？')}</p>
   <button type="button" data-dining-confirm onClick={()=>{if(onAction({kind:'eat'}))setConfirm(false);}}>{L('食べる','Eat','たべる')}</button>
   <button type="button" data-dining-cancel onClick={()=>setConfirm(false)}>{L('やめる','Cancel','やめる')}</button>
  </div>:<div className="island-dining-controls">
   {!meal&&owned.length>0&&<label>{L('料理を選ぶ','Choose a dish','りょうりを えらぶ')}<select data-dining-choice value={dish} onChange={e=>{choose(e.target.value as DishId);setNumber(1);}}>{owned.map(id=><option key={id} value={id}>{DISH_CATALOG[id].names[lang]} × {state.inventory[id]}</option>)}</select></label>}
   {!meal&&owned.length===0&&<p>{L('料理台で作ると、ここに並べられます。','Cook a dish to set it out here.','りょうりだいで つくると、ここに ならべられるよ。')}</p>}
   {max>0&&dish&&<div className="island-dining-quantity" role="group" aria-label={L('盛り付ける数','Servings to plate','もりつける かず')}>
    <button type="button" data-dining-decrease disabled={amount<=1} onClick={()=>setNumber(amount-1)} aria-label={L('1皿減らす','One fewer serving','ひとさら へらす')}><Minus size={16}/></button>
    <output data-dining-quantity>{amount}</output>
    <button type="button" data-dining-increase disabled={amount>=max} onClick={()=>setNumber(amount+1)} aria-label={L('1皿増やす','One more serving','ひとさら ふやす')}><Plus size={16}/></button>
    <button type="button" data-dining-plate onClick={()=>{if(onAction({kind:'plate',dish,servings:amount}))setNumber(1);}}><CookingPot size={16}/>{L('盛り付ける','Plate','もりつける')}</button>
   </div>}
   {meal&&<><button type="button" data-dining-eat onClick={()=>setConfirm(true)}><UtensilsCrossed size={16}/>{L('1皿食べる','Eat one serving','ひとさら たべる')}</button>
    <button type="button" data-dining-return onClick={()=>{if(onAction({kind:'take'}))setNumber(1);}}><Package size={16}/>{L('残りを持ち物へ','Return leftovers to bag','のこりを もちものへ')}</button></>}
  </div>}
  {dish&&<IslandRecipeLearning dish={dish} servings={meal?.servings??amount} lang={lang} compact/>}
 </section>;
}
