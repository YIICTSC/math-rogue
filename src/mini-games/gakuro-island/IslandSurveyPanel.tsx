import React from 'react';
import {foundSurveyItem,surveyCompleted,SURVEY_ROUTES,SURVEY_SPOTS,type Find,type SurveyAction,type SurveyView} from './islandSharedSurvey';

const habitats=[
 ['花畑','Flower beds','はなばたけ','🌼'],
 ['草原','Meadow','くさはら','🌱'],
 ['林','Woodland','はやし','🌳'],
 ['浜辺','Beach','はまべ','🏖️'],
] as const;
const findings:Record<Find,readonly [string,string,string,string]>={
 butterfly:['チョウ','Butterfly','チョウ','🦋'],
 ladybug:['テントウムシ','Ladybug','テントウムシ','🐞'],
 beetle:['カブトムシ','Beetle','カブトムシ','🪲'],
 dragonfly:['トンボ','Dragonfly','トンボ','🪷'],
 grasshopper:['バッタ','Grasshopper','バッタ','🦗'],
 firefly:['ホタル','Firefly','ホタル','✨'],
 shell:['虹色の貝がら','Rainbow shell','にじいろの かいがら','🐚'],
 fossil:['葉っぱの化石','Leaf fossil','はっぱの かせき','🍃'],
 bottle:['古いガラスびん','Old glass bottle','ふるい ガラスびん','🫙'],
};
type Props={
 board:SurveyView;lang:0|1|2;pending:boolean;result:string;
 act:(action:SurveyAction,spot?:number)=>void;
};
export function IslandSurveyPanel({board,lang,pending,result,act}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const complete=surveyCompleted(board),finished=complete&&board.route===SURVEY_ROUTES-1;
 const discovery=board.spots.filter(foundSurveyItem);
 return <section className="island-visit-survey" data-visit-survey={board.rev} aria-label={L('みんなの自然探検','Nature survey','みんなの しぜんたんけん')}>
  <header><h3>{L('みんなの自然探検','Nature survey','みんなの しぜんたんけん')}</h3>
   <span>{L('コース','Route','コース')} <b>{board.route+1}/{SURVEY_ROUTES}</b></span></header>
  <p>{L('手がかりを調べて、虫にはあみ、埋まった宝にはスコップ。見つけた人と拾う人が違っても大丈夫！','Look for clues, then choose a net for insects or a shovel for buried treasure. You can take turns.','てがかりを しらべよう。むしは あみ、うまった たからは スコップ。べつの なかまが とっても いいよ。')}</p>
  <div className="island-visit-survey-grid">{board.spots.map((spot,i)=>{
   const find=foundSurveyItem(spot)?findings[spot]:null, place=habitats[i][lang];
   const hint=spot==='unknown'?L('まだ調べていない','Not searched yet','まだ しらべていない'):
    spot==='wings'?L('羽の音がする','Wings are fluttering','はねの おとが する'):
    spot==='shine'?L('土の下で光っている','Something glints under the soil','つちの したで ひかっている'):
    spot==='empty'?L('ここにはなかった','Nothing here','ここには なかった'):find?.[lang];
   function tool(action:SurveyAction,label:string){
    return <button type="button" disabled={pending} data-visit-survey-act={action} aria-label={place+'：'+label} onClick={()=>act(action,i)}>{label}</button>;
   }
   return <article key={SURVEY_SPOTS[i]} className="island-visit-survey-spot" data-visit-survey-spot={i} data-survey-state={spot}>
    <div><span aria-hidden="true">{find?.[3]??habitats[i][3]}</span> <strong>{place}</strong></div>
    <div className="island-visit-survey-clue" aria-live="polite">{hint}</div>
    {spot==='unknown'&&tool('inspect',L('調べる','Search','しらべる'))}
    {(spot==='wings'||spot==='shine')&&<div className="island-visit-survey-tools">
     {tool('net',L('あみ','Net','あみ'))}{tool('dig',L('スコップ','Shovel','スコップ'))}
    </div>}
   </article>;
  })}</div>
  <footer>
   <output data-visit-finds={discovery.length} aria-live="polite">📗 {L('発見ノート','Field notebook','はっけんノート')} <b>{board.route*3+discovery.length}/9</b></output>
   {complete&&!finished&&<button type="button" disabled={pending} data-visit-survey-next onClick={()=>act('next')}>{L('次のコースへ','Next route','つぎの コースへ')}</button>}
   {finished&&<strong role="status">{L('全コースの探検完了！','All routes explored!','ぜんぶの コースを たんけんしたよ！')}</strong>}
  </footer>
  {result==='wrong-tool'&&<p role="status">{L('この手がかりには、別の道具を試してみよう。','Try the other tool for this clue.','べつの どうぐを ためしてみよう。')}</p>}
  {result==='storage'&&<p role="status">{L('保存できなかったため、発見ノートは変えていません。','Could not save. The notebook did not change.','ほぞんできなかったので、ノートは かわりませんでした。')}</p>}
  {result==='stale'&&<p role="status">{L('仲間が先に作業しました。最新の手がかりを見てね。','Someone went first. Check the latest clue.','なかまが さきに しらべました。あたらしい てがかりを みてね。')}</p>}
 </section>;
}
