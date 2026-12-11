import type { LanguageMode } from '../../types';
import { sandboxItemName } from '../MachineryInspector';
import type { Blueprint } from '../blueprints';
import { CATALOG_BLOCKS } from '../voxelCatalog';
import { labText, type LabLanguage, type LabWords } from './catalog';
import { CLASSROOM_MAX, CLASSROOM_MIN, PRACTICE_HEIGHT_MAX, PRACTICE_HEIGHT_MIN, LAB_FIXTURES, readLabPractice, type LabPractice } from './coursework';
import type { LessonFixture } from './lessons';
import { labError, type LabPosition } from './program';
import { labBox } from './shapes';
import { fromWorldXYZ, toWorldXYZ } from './worldAxes';

const fixtures:Record<LessonFixture,LabWords>={
  flat:['平地','Open field','ひらち'],stone:['採掘場','Quarry','いしを ほる ばしょ'],circuit:['回路実験室','Circuit workshop','かいろの じっけんしつ'],
  rail:['鉄道','Railway','てつどう'],store:['倉庫と加工設備','Warehouse and workshop','そうこと かこうじょう'],
  garden:['畑','Garden','はたけ'],pets:['畑と動物','Garden and animals','はたけと どうぶつ'],trench:['溝','Trench','みぞ'],
};
const goalNames:Record<LabPractice['objective']['kind'],LabWords>={
  position:['ガクロイドが到着','Gakuroid reaches a position','ガクロイドが つく'],
  blocks:['範囲に建材を置くか取り除く','Place or clear blocks in an area','ばしょに ブロックを おく・とる'],
  signal:['装置が信号を受け取る','A device receives a signal','そうちに しんごうを おくる'],
};
const axes=['x','y','z'] as const;
export interface PracticeDraft {
  fixture:LessonFixture;
  kind:LabPractice['objective']['kind'];
  target:LabPosition;
  corner:LabPosition;
  material:string;
  signal:number;
  layoutName:string;
  origin:LabPosition;
}
export const firstPractice:PracticeDraft={fixture:'flat',kind:'position',target:{x:30,y:0,z:28},corner:{x:30,y:0,z:28},
  material:'plank',signal:15,layoutName:'',origin:{x:26,y:0,z:23}};

export function draftPractice(draft:PracticeDraft, blueprints:Blueprint[]) {
  const pattern=blueprints.find(item=>item.name===draft.layoutName);
  if(draft.layoutName&&!pattern)labError('blueprint',draft.layoutName);
  const objective=draft.kind==='position'?{kind:'position',cell:draft.target}:
    draft.kind==='signal'?{kind:'signal',cell:draft.target,level:draft.signal}:
      {kind:'blocks',cells:labBox(draft.target,draft.corner),material:draft.material||null};
  return readLabPractice({fixture:draft.fixture,objective,...(pattern?{layout:{origin:draft.origin,pattern}}:{})})??labError('classroom');
}

export default function PracticeFields({draft,onChange,blueprints,language,languageMode}:{draft:PracticeDraft;
  onChange:(value:PracticeDraft)=>void;blueprints:Blueprint[];language:LabLanguage;languageMode:LanguageMode}) {
  const l=(ja:string,en:string,kana:string)=>labText([ja,en,kana],language);
  const edit=(fields:Partial<PracticeDraft>)=>onChange({...draft,...fields});
  const compassNames={x:l('東','east','ひがし'),y:l('北','north','きた'),z:l('上','up','うえ')};
  const limits={x:[CLASSROOM_MIN,CLASSROOM_MAX],y:[-CLASSROOM_MAX,-CLASSROOM_MIN],z:[PRACTICE_HEIGHT_MIN,PRACTICE_HEIGHT_MAX]};
  const coordinate=(field:'target'|'corner'|'origin',name:string)=>{
    const map=toWorldXYZ(draft[field]);
    return <fieldset className="code-lab-coordinates">
      <legend>{name}</legend>
      {axes.map(axis=><label key={axis}>{axis.toUpperCase()} · {compassNames[axis]}<input aria-label={`${name} ${axis.toUpperCase()}`} type="number" step={1}
        min={limits[axis][0]} max={limits[axis][1]} value={map[axis]}
        onChange={e=>{const at={...map,[axis]:Number(e.target.value)};edit({[field]:fromWorldXYZ(at.x,at.y,at.z)});}}/></label>)}
    </fieldset>;
  };
  return <section className="code-lab-practice">
    <label>{l('実習ワールド','Practice world','れんしゅうの せかい')}
      <select value={draft.fixture} onChange={e=>edit({fixture:e.target.value as LessonFixture})}>
        {LAB_FIXTURES.map(fixture=><option key={fixture} value={fixture}>{labText(fixtures[fixture],language)}</option>)}
      </select>
    </label>
    <label>{l('初期配置の設計図','Starting blueprint','さいしょに おく せっけいず')}
      <select value={draft.layoutName} onChange={e=>edit({layoutName:e.target.value})}>
        <option value="">{l('設計図を使わない','Use the default layout','そのままの ばしょを つかう')}</option>
        {blueprints.map(pattern=><option key={pattern.name} value={pattern.name}>{pattern.name}</option>)}
      </select>
    </label>
    {draft.layoutName&&coordinate('origin',l('設計図の配置座標','Blueprint origin','せっけいずを おく ざひょう'))}
    <label>{l('達成条件','Objective','クリアの じょうけん')}
      <select value={draft.kind} onChange={e=>edit({kind:e.target.value as PracticeDraft['kind']})}>
        {Object.entries(goalNames).map(([key,name])=><option key={key} value={key}>{labText(name,language)}</option>)}
      </select>
    </label>
    {coordinate('target',l('目標座標','Target position','もくひょうの ざひょう'))}
    {draft.kind==='blocks'&&<>
      {coordinate('corner',l('範囲の反対の角','Opposite corner','はんたいの かど'))}
      <label>{l('完成時の建材','Required material','できた ときの そざい')}
        <select value={draft.material} onChange={e=>edit({material:e.target.value})}>
          <option value="">{l('空ける','Clear the space','あけて おく')}</option>
          {CATALOG_BLOCKS.map(block=><option key={block} value={block}>{sandboxItemName(block,languageMode)}</option>)}
        </select>
      </label>
    </>}
    {draft.kind==='signal'&&<label>{l('達成時の信号強度','Target signal strength','クリアの しんごうの つよさ')}
      <input type="number" min={0} max={15} step={1} value={draft.signal} onChange={e=>edit({signal:Number(e.target.value)})}/>
    </label>}
  </section>;
}
