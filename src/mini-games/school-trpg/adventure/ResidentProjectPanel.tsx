import React from 'react';
import { GOODS,type Text } from './content';
import type { Adventure } from './state';
import { daybookWhen } from './townDaybook';
import { projectHasGoods,projectNextTime,projectOperation,residentProject,residentWish,type ProjectOperation } from './residentWishes';
import type { Local,Send } from './ui';
import type { Resident } from './world';
const phases:readonly Text[]=[
 ['相談','Plan','そうだん'],['仕事場に納品','Deliver at work','しごとばに のうひん'],['成果を見に行く','Review together','せいかを みに いく'],
];
const buttons:Record<ProjectOperation,Text>={
 'plan-project':['次の取り組みを相談','Plan the next project','つぎの とりくみを そうだん'],
 'deliver-project':['材料を届ける','Deliver materials','ざいりょうを とどける'],
 'open-project':['一緒に成果を確かめる','Review the completed project','いっしょに せいかを たしかめる'],
};
export function ResidentProjectPanel({s,resident,t,send}:{s:Adventure;resident:Resident;t:Local;send:Send}){
 const friend=s.friends[resident.id],record=friend?.wish;
 if(record?.completedAt===undefined)return null;
 const project=residentProject(resident),p=record.project,done=p?.openedAt!==undefined;
 const phase=done?3:p?.deliveredAt!==undefined?2:p?1:0;
 const action=projectOperation(friend,resident,s.time);
 const next=projectNextTime(friend,resident,s.time);
 const item=GOODS[project.reward].name;
 const wish=residentWish(s.location,resident);
 return <section data-resident-project data-project-stage={phase} style={{display:'grid',gap:7,borderTop:'1px solid var(--sa-line)',paddingTop:10,marginTop:8}}>
  <h3 style={{margin:0}}>{t(['町の共同プロジェクト','Community project','まちの きょうどう プロジェクト'])} · {t(project.title)}</h3>
  <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
   {phases.map((title,idx)=><small key={idx} data-project-phase={idx} style={{textAlign:'center',fontSize:12,padding:4,borderRadius:6,border:'1px solid var(--sa-line)',background:idx<phase?'#2a4940':idx===phase?'#594d33':undefined}}>{idx<phase?'✓ ':idx+1+' '}{t(title)}</small>)}
  </div>
  <p style={{margin:0}}>{t(done?project.success:phase===2?project.delivery:project.ask)}</p>
  {!done&&phase<=1&&<div className="sa-inline" style={{flexWrap:'wrap'}}>
   {project.costs.map(([id,n])=><small key={id} data-project-good={id} className={s.goods[id]>=n?'sa-gold':''}>{t(GOODS[id].name)} {s.goods[id]}/{n}</small>)}
  </div>}
  {!done&&<small data-project-next>{t(phase===0?['願いをかなえた翌日以降、食事・休憩中に相談。','Plan after the first wish, on a later day during a meal or break.','ねがいを かなえた つぎの ひから、しょくじ・きゅうけいに そうだん。']:phase===1?['相談後、仕事の時間に材料を手渡す。','After planning, hand over the materials during work.','そうだんご、しごとの じかんに ざいりょうを わたす。']:['納品の翌日以降、食事・休憩中に成果を確かめる。','A later day after delivery, review the result during a meal or break.','のうひんの つぎの ひから、しょくじ・きゅうけいに せいかを みる。'])}{next!==undefined?' · '+t(daybookWhen(s.time,next)):''}</small>}
  {!done&&<button type="button" data-project-action={phase} disabled={!!s.delve||!action||(phase===1&&!projectHasGoods(s.goods,project))} onClick={()=>action&&send({type:'resident-wish',id:resident.id,operation:action,revision:s.revision})}>{t(buttons[phase===0?'plan-project':phase===1?'deliver-project':'open-project'])}</button>}
  {done&&<strong data-project-complete className="sa-gold">{t(['共同プロジェクト完成！','Community project completed!','きょうどう プロジェクト かんせい！'])}</strong>}
  <small data-project-reward>{t(done?['受け取った記念品','Gift received','うけとった きねんひん']:['完成時の記念品','Completion gift','かんせいじの きねんひん'])}: {t(item)} ×1</small>
  <small>{t(['完成後のひと休みの会話（毎日1回）','After completion: chats at rest or meals (once daily)','かんせいごの ひとやすみの かいわ（1にち1かい）'])}: {wish.hp?'HP':t(['集中','Focus','しゅうちゅう'])} +{(wish.hp||wish.focus)+1} ({t(['従来より+1','One more than before','これまでより+1'])})</small>
 </section>;
}
