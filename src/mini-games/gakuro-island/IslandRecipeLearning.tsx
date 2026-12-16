import {useState} from 'react';
import {BookOpen,Scale,Utensils} from 'lucide-react';
import {DISH_CATALOG,type DishId,type DishIngredient} from './farmCatalog';
import {PRACTICE_UNITS,recipeLearningCard,type FoodClue} from './recipeLessonData';
import './islandRecipeLearning.css';

type Lang=0|1|2;
type Words=readonly [string,string,string];
type Unit=(typeof PRACTICE_UNITS)[number];
const clues:Record<FoodClue,{label:Words;hint:Words}>={
 grain:{label:['穀物','Grains','こくもつ'],hint:['米や小麦の炭水化物は、体を動かすエネルギーのもとになります。','Carbohydrates in rice and wheat are a source of energy.','こめや こむぎの たんすいかぶつは、からだを うごかす もと。']},
 produce:{label:['野菜・海藻','Vegetables & seaweed','やさい・かいそう'],hint:['野菜や海藻は食物繊維などをとれる食材です。','Vegetables and seaweed can provide dietary fibre.','やさいや かいそうには しょくもつせんい などが あるよ。']},
 protein:{label:['魚・肉・大豆など','Fish, meat & soy','さかな・にく・だいず など'],hint:['魚、肉、豆腐などは、体をつくるたんぱく質を含みます。','Fish, meat, and tofu contain protein, which helps build the body.','さかな・にく・とうふ などには、からだを つくる たんぱくしつが あるよ。']},
 dairy:{label:['乳製品','Dairy','にゅうせいひん'],hint:['牛乳などには、骨をつくる材料の一つ、カルシウムが含まれます。','Milk contains calcium, one of the building blocks of bone.','ぎゅうにゅうには、ほねを つくる もとの カルシウムが あるよ。']},
 fruit:{label:['果物','Fruit','くだもの'],hint:['果物にはビタミンや食物繊維などが含まれます。','Fruit can provide vitamins and dietary fibre.','くだものには ビタミンや しょくもつせんい などが あるよ。']},
};
const unitLabel:Record<Unit,Words>={g:['g（グラム）','g (grams)','g（グラム）'],mL:['mL（ミリリットル）','mL (millilitres)','mL（ミリリットル）'],count:['個・皿','Pieces or servings','こ・さら']};
type Props={dish:DishId;servings:number;lang:Lang;itemName?:((id:DishIngredient[0])=>string);compact?:boolean};
export function IslandRecipeLearning(props:Props){
 return <RecipeCard key={props.dish} {...props}/>;
}
function RecipeCard({dish,servings,lang,itemName,compact}:Props){
 const [answer,choose]=useState<Unit>(),L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const data=recipeLearningCard(dish,servings),{portions,ingredients,measure,mathExample}=data;
 const from=mathExample.number,to=from*portions,u=mathExample.unit==='count'?L('個','piece(s)','こ'):mathExample.unit;
 const question=measure==='volume'?L('液体のかさを表す単位は？','Which unit measures the volume of a liquid?','えきたいの かさを あらわすのは？'):
  measure==='weight'?L('はかりで食材の重さを表す単位は？','Which unit measures the weight of an ingredient?','はかりで ざいりょうの おもさを あらわすのは？'):
  L('切っていない果物など、ものの数を数えるには？','How can we count whole fruit or other individual items?','くだもの など、ものの かずを かぞえるには？');
 return <details className="island-recipe-learning" data-island-recipe-learning={dish}>
  <summary><BookOpen size={17} aria-hidden="true"/><strong>{L('分量・単位と食材のひみつ','Portions, units & food clues','ぶんりょう・たんいと しょくざいの ひみつ')}</strong></summary>
  <div className="island-recipe-learning-body">
   <header><h3>{DISH_CATALOG[dish].names[lang]}</h3><span data-recipe-serving-count={portions}>{L(portions+'皿分',portions+(portions===1?' serving':' servings'),portions+'さらぶん')}</span></header>
   {!compact&&itemName&&<div className="island-portion-totals">
    <p>{L('ゲームの材料：1皿分 × 皿数 = 必要な数','Game ingredients: per serving × servings = total','ゲームの ざいりょう：1さらぶん × さらの かず = いる かず')}</p>
    <ul>{ingredients.map(({id,perPlate,total})=><li key={id}><span>{itemName(id)}</span><b data-recipe-total={id} data-recipe-units={total}>{perPlate} × {portions} = {total}</b></li>)}</ul>
    <p>{L('作った料理は食べたり、家の食卓に並べたり、売ったり、住人に贈ったりできます。','Eat, plate, sell, or give cooked meals to residents.','つくった りょうりは、たべる・しょくたくに ならべる・うる・じゅうみんに わたす ことが できるよ。')}</p>
   </div>}
   <div className="island-units-practice">
    <h4><Scale size={17} aria-hidden="true"/>{question}</h4>
    <div role="group" aria-label={L('単位を選ぶ','Choose a unit','たんいを えらぶ')}>{PRACTICE_UNITS.map(unit=><button type="button" key={unit} data-recipe-unit={unit} aria-pressed={answer===unit} onClick={()=>choose(unit)}>{unitLabel[unit][lang]}</button>)}</div>
    {answer&&<p role="status" data-recipe-unit-result={answer===mathExample.unit?'correct':'retry'}>{answer===mathExample.unit?
     L('正解！ たとえば1皿分が '+from+' '+u+' なら、'+portions+'皿分は '+from+' × '+portions+' = '+to+' '+u+'。',
       'Correct! If one serving uses '+from+' '+u+', then '+portions+' servings use '+from+' × '+portions+' = '+to+' '+u+'.',
       'せいかい！ 1さらぶんが '+from+' '+u+' なら、'+portions+'さらぶんは '+from+' × '+portions+' = '+to+' '+u+'。'):
     L('数・重さ・かさのどれを表すか、見比べてみよう。','Try again: are you counting, weighing, or measuring volume?','かず・おもさ・かさの どれか、くらべて みよう。')}</p>}
   </div>
   <div className="island-food-clues">
    <h4><Utensils size={17} aria-hidden="true"/>{L('食材から見つける栄養のヒント','Nutrition clues from ingredients','しょくざいから みつける えいようの ヒント')}</h4>
    {data.clues.length?<ul>{data.clues.map(k=><li key={k} data-recipe-clue={k}><b>{clues[k].label[lang]}</b><span>{clues[k].hint[lang]}</span></li>)}</ul>:
     <p>{L('このカードは代表的な食材を取り上げています。','This card highlights selected ingredients.','この カードでは おもな ざいりょうを しょうかいするよ。')}</p>}
   </div>
   <small>{L('ゲーム内の個数や練習の数値は、実際のレシピ・栄養量ではありません。','Game counts and practice figures are not real recipe quantities or nutrition values.','ゲームや れんしゅうの かずは、ほんとうの ぶんりょうや えいようの りょうでは ないよ。')}</small>
  </div>
 </details>;
}
