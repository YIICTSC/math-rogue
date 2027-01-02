import {ClipboardList,CheckCircle2,Footprints,Search,Package} from 'lucide-react';
import {dungeonSurveyStatus,surveyReward,SURVEY_NAMES,SURVEY_WALKS,SURVEY_INSPECTS,SURVEY_SALVAGES,SURVEY_MODES} from './dungeonSurvey';
import {supplyHere,supplyCount,SUPPLY_NAMES} from './dungeonSupply';
import type {Adventure} from './state';
import {floorKey} from './world';
import type {Local,Send} from './ui';
type Status=NonNullable<ReturnType<typeof dungeonSurveyStatus>>;
function counts(status:Status,t:Local){
 const {survey,progress}=status;
 if(!survey||!progress)return '';
 return survey.mode==='survey'?t(['歩査','Walk','ほさ'])+' '+Math.min(SURVEY_WALKS,progress.walked)+'/'+SURVEY_WALKS+' · '+t(['調査','Inspect','ちょうさ'])+' '+Math.min(SURVEY_INSPECTS,progress.inspected)+'/'+SURVEY_INSPECTS:t(['回収','Collect','かいしゅう'])+' '+Math.min(SURVEY_SALVAGES,progress.salvaged)+'/'+SURVEY_SALVAGES;
}
export function DungeonSurveyHud({s,t}:{s:Adventure;t:Local}){
 const d=s.delve;if(!d||d.surface||d.encounter||!s.floors[floorKey(s.location,d.floor)]?.survey)return null;
 const status=dungeonSurveyStatus(s);if(!status?.survey)return null;
 const {survey,progress}=status;
 return <small className="sa-survey-hud" data-survey-hud={survey.reportedAt!==undefined?'reported':progress?.done?'return':'active'}>
 <ClipboardList size={12}/> {survey.reportedAt!==undefined?t(['報告済','Reported','ほうこくずみ']):<>{counts(status,t)}{progress?.done?' · '+(status.atEntrance?t(['報告','Report','ほうこく']):t(['入口へ','Return to entry','いりぐちへ'])):''}</>}
 </small>;
}
export function DungeonSurveyPanel({s,t,send,goMap,compact=false}:{s:Adventure;t:Local;send:Send;goMap?:()=>void;compact?:boolean}){
 const status=dungeonSurveyStatus(s);if(!status||s.delve?.encounter)return null;
 const {survey,progress,atEntrance}=status,d=s.delve!;
 if(!survey&&!atEntrance)return null;
 const reward=(mode:typeof SURVEY_MODES[number])=>{const r=surveyReward(mode,d.floor);return r.gold+' G · EXP '+r.xp+' · '+t(SUPPLY_NAMES[r.good])+' ×1'};
 const cache=supplyHere(s);
 return <section className="sa-find sa-dungeon-survey" data-dungeon-survey={survey?survey.reportedAt!==undefined?'reported':progress?.done?'return':'active':'offer'}>
 <h3><ClipboardList size={17}/> {t(['現地調査依頼','Field survey','げんち ちょうさ いらい'])} {survey?.reportedAt!==undefined&&<CheckCircle2 size={17}/>}</h3>
 {!survey?<><p className="sa-hint">{t(['この階で1件を選び、調査後に入口へ戻って報告。途中で地上に帰っても進捗は残ります。','Choose one survey per floor, then physically return to the entrance to report. Progress persists through town visits.','1かい 1けん。ちょうさの あとで いりぐちへ。ちじょうへ かえっても きろくは のこる。'])}</p>
 <div className="sa-survey-options">{SURVEY_MODES.map(mode=><button type="button" data-survey-start={mode} key={mode} disabled={mode==='survey'?!status.canSurvey:!status.canSalvage} onClick={()=>send({type:'dungeon-survey',operation:'start',mode,depth:d.floor,revision:s.revision})}><b>{t(SURVEY_NAMES[mode])}</b><span>{mode==='survey'?t(['新たに6マスを歩き、特徴物を1件調べる','Walk 6 new tiles and inspect 1 new feature','あたらしい 6マスを あるき、1かしょ しらべる']):t(['未回収の宝箱・採取場を2件攻略','Resolve 2 uncollected chests or gathering sites','まだの たからばこ・さいしゅばを 2つ'])}</span><small>{reward(mode)}</small>{(mode==='survey'?!status.canSurvey:!status.canSalvage)&&<small>{t(['未調査の地点が不足','Not enough new sites','まだの ばしょが たりない'])}</small>}</button>)}</div></>:<>
 <div className="sa-survey-status"><strong>{t(SURVEY_NAMES[survey.mode])}</strong><span data-survey-counts>{counts(status,t)}</span></div>
 {survey.reportedAt!==undefined?<small>{t(['報酬受領済み（1回のみ）','Reward claimed (once)','ほうしゅう うけとりずみ（1かい）'])}: {reward(survey.mode)}</small>:<>
 <div className="sa-survey-bars">{(survey.mode==='survey'?[{n:progress!.walked,max:SURVEY_WALKS,icon:<Footprints size={14}/>,text:t(['歩査','Walk','ほさ'])},{n:progress!.inspected,max:SURVEY_INSPECTS,icon:<Search size={14}/>,text:t(['調査','Inspect','ちょうさ'])}]:[{n:progress!.salvaged,max:SURVEY_SALVAGES,icon:<Package size={14}/>,text:t(['回収','Collect','かいしゅう'])}]).map(q=><div key={q.text}>{q.icon}<span>{q.text} {Math.min(q.n,q.max)}/{q.max}</span><progress value={Math.min(q.n,q.max)} max={q.max}/></div>)}</div>
 <small>{t(['報酬','Reward','ほうしゅう'])}: {reward(survey.mode)}</small>
 {cache&&<small>{t(['補給箱','Supply cache','ほきゅうばこ'])} · {supplyCount(cache)} {t(['個収納中','stored','こ'])} · {t(['見取り図から移動','Use automap to reach it','みとりずから いどう'])}</small>}
 {progress?.done?<p className="sa-survey-return">{t(atEntrance?['目標達成！ ここで報告しよう。','Objective complete! Report here.','もくひょう たっせい！ ここで ほうこく。']:['目標達成！ 入口まで実際に戻って報告しよう。','Objective complete! Return physically to the entrance to report.','もくひょう たっせい！ いりぐちへ もどって ほうこく。'])}</p>:<small>{t(['途中で地上に戻っても記録は残ります。','Progress persists when you return to town.','ちじょうへ もどっても きろくは のこる。'])}</small>}
 {atEntrance?<><button className="sa-primary" type="button" data-survey-report disabled={!progress?.done} onClick={()=>send({type:'dungeon-survey',operation:'report',depth:d.floor,revision:s.revision})}>{t(['調査を報告する','Report survey','ちょうさを ほうこくする'])}</button>{!compact&&<details><summary>{t(['依頼を取り下げる','Withdraw survey','いらいを とりさげる'])}</summary><button type="button" data-survey-abandon onClick={()=>send({type:'dungeon-survey',operation:'abandon',depth:d.floor,revision:s.revision})}>{t(['報酬なしで取り下げる','Withdraw without reward','ほうしゅうなしで とりさげる'])}</button></details>}</>:goMap&&progress?.done?<button type="button" data-survey-gomap onClick={goMap}>{t(['見取り図で入口へ','Open automap for entrance','みとりずで いりぐちへ'])}</button>:null}
 </>}
 </>}
 </section>;
}
