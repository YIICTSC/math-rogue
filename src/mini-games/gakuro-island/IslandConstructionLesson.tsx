import {ClipboardList,HardHat,MapPin} from 'lucide-react';
import {constructionTutorialStatus} from './islandFacilityConstructionActions';
import {getResidents,type IslandState} from './engine';

type Lang=0|1|2;
const names=[
 ['まめた','Mameta','まめた'],['ゆずは','Yuzuha','ゆずは'],['こむぎ','Komugi','こむぎ'],['しおん','Shion','しおん'],
] as const;
const projects=[
 ['暮らしの入口づくり','Make a welcoming island','くらしの いりぐちづくり'],
 ['みんなが行き来できる島へ','Connect the island','みんなが いきき できる しまへ'],
 ['島に水辺をつくろう','Make space for water','しまに みずべを つくろう'],
 ['島の風景を仕上げよう','Shape the island landscape','しまの けしきを しあげよう'],
] as const;
const briefs=[
 ['みんなが使える場所を一つ作ってみない？ 場所を決めるところから一緒にやろう。','Could you make a new place for everyone? Let’s start by finding a safe plot.','みんなが つかう ばしょを ひとつ つくらない？ ばしょを きめる ところから はじめよう。'],
 ['島に来た人のために、買い物や休憩ができる場所を増やしたいな。','Let’s give visitors another place to shop or take a break.','かいものや ひとやすみが できる ばしょを ふやしたいな。'],
 ['遊んだり学んだりできる場所があるとうれしいな。次の施設を選んでくれる？','Could you choose a new place to play or learn?','あそんだり まなんだり する ばしょが ほしいな。つぎの しせつを えらんでくれる？'],
 ['島らしい景色を楽しめる場所がほしいな。最後の段階の施設を一つ建ててみよう。','Let’s add a place to enjoy the island’s character. Can you build one last project?','しまらしい けしきが たのしめる ばしょが ほしいな。さいごの だんかいの しせつを たててみよう。'],
] as const;
const rewards=[
 ['道づくり','Paths','みちづくり'],['橋づくり・屋外設備','Bridges and fixtures','はしづくり・そとの どうぐ'],
 ['池・水路づくり','Ponds and channels','いけ・すいろづくり'],['高台・まとめ工事','Highlands and full construction plans','たかだい・まとめこうじ'],
] as const;
export const constructionLessonReward=(step:1|2|3|4,lang:Lang)=>rewards[step-1][lang];

export function IslandConstructionLesson({state,lang,view,resident,onAccept}:{
 state:IslandState;lang:Lang;view:'resident'|'planner'|'map'|'workshop';resident?:string;onAccept?:(step:1|2|3|4)=>void
}){
 const info=constructionTutorialStatus(state);
 if(!info||(view==='resident'&&(info.resident!==resident||info.status==='locked')))return null;
 const {step,progress,target,status}=info,name=names[step-1][lang];
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const requester=status==='offered'&&view!=='resident'?getResidents(state).find(r=>r.id===info.resident):undefined;
 return <section className="island-errand island-construction-lesson" data-construction-lesson={status} data-construction-lesson-stage={step} data-construction-requester={info.resident}>
  <h3><ClipboardList aria-hidden="true" size={18}/> {L('島づくりの依頼','Island building request','しまづくりの おねがい')} {step}/4 · {projects[step-1][lang]}</h3>
  {status==='locked'?<><progress aria-label={L('依頼までの達成度','Progress toward the request','おねがい までの たっせいど')} value={progress} max={target}/><p>{L(`達成度 ${progress}/${target}。素材を集めた場所を増やしたり、新しい生き物を見つけたりすると、${name}から依頼が届きます。`,`Milestone ${progress}/${target}. Gather in new spots or discover wildlife to get a request from ${name}.`,`たっせいど ${progress}/${target}。あたらしい ばしょで あつめたり、いきものを みつけたりすると、${name}から おねがいが くるよ。`)}</p></>:
   status==='offered'?view==='resident'?<><p>{briefs[step-1][lang]}</p>
    <button type="button" data-construction-lesson-accept onClick={()=>onAccept?.(step)}>{L('島づくりを手伝う','Accept the building request','しまづくりを てつだう')}</button></>:
    <p><MapPin aria-hidden="true" size={15}/> {L(`${name}から依頼が届きました。島で会って話してみよう。`,`There’s a request from ${name}. Find them on the island and talk to them.`,`${name}が おねがいしたい みたい。しまの なかで あって はなそう。`)} {requester&&<small>({requester.x+1}, {requester.z+1})</small>}</p>:
   view==='planner'?<ol>
    <li>{L('この段階で「建設可能」の施設を一つ選ぶ。','Pick one available facility for this stage.','この だんかいで たてられる しせつを ひとつ えらぼう。')}</li>
    <li>{L('地図の番号から空き区画を選び、入口と道を確認する。','Pick a vacant numbered plot and check its entrance and route.','ちずの ばんごうを えらび、いりぐちと みちを たしかめよう。')}</li>
    <li>{L('「ここに建てる」で完成。今ある建物や道はそのまま。','Choose “Build here”. Existing buildings and paths stay in place.','「ここに たてる」で できあがり。いまの たてものや みちは そのまま。')}</li>
   </ol>:<p>{L('案内所の「島の施設計画」を開いて、この段階の施設を一つ建てよう。', 'Open Island facility plans at Resident Services and build one facility from this stage.', 'あんないじょの「しまの しせつけいかく」を ひらいて、この だんかいの しせつを ひとつ たてよう。')}</p>}
  <p><HardHat aria-hidden="true" size={15}/> {L(`依頼を終えると「${rewards[step-1][lang]}」も使えます。`,`Finish the request to unlock ${rewards[step-1][lang]}.`,`おねがいが おわると「${rewards[step-1][lang]}」も つかえるよ。`)}</p>
 </section>;
}
