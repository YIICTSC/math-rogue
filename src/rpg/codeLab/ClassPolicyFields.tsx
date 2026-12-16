import { useState } from 'react';
import type { LanguageMode } from '../../types';
import { sandboxItemName } from '../MachineryInspector';
import type { World } from '../engine';
import { CATALOG_BLOCKS } from '../voxelCatalog';
import type { LabArea, LabClassRules } from './authority';
import { labText, type LabLanguage } from './catalog';
import { editorGroups, type EditorGroup } from './editorBlocks';
import type { LabWords } from './catalog';

type ClassPolicy = Pick<LabClassRules,'operations'|'materials'|'areas'>;
export type ClassBlockChoice = {id:string;group:EditorGroup;title:LabWords};
const initialArea:LabArea={left:24,right:32,front:24,back:32};
const areaLimits={left:'X min',right:'X max',front:'Z min',back:'Z max'} as const;

export default function ClassPolicyFields({rules,players,choices,language,languageMode,onApply}: {
  rules?:LabClassRules;players:World['players'];choices:ClassBlockChoice[];language:LabLanguage;languageMode:LanguageMode;
  onApply:(policy:ClassPolicy)=>void;
}) {
  const [operations,setOperations]=useState(rules?.operations);
  const [materials,setMaterials]=useState(rules?.materials);
  const [areas,setAreas]=useState(rules?.areas??{});
  const [members,setMembers]=useState<string[]>([]);
  const [area,setArea]=useState(initialArea);
  const [material,setMaterial]=useState('');
  const l=(ja:string,en:string,kana:string)=>labText([ja,en,kana],language);
  const roster=Object.values(players).filter(p=>!p.spectator);
  const validArea=area.left<=area.right&&area.front<=area.back&&Object.values(area).every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=10_000);
  return <details className="code-lab-class-policy">
    <summary>{l('命令・素材・班の作業区画','Blocks, materials, and group areas','めいれい・そざい・はんの ばしょ')}</summary>
    <label className="code-lab-check"><input type="checkbox" checked={!!operations}
      onChange={e=>setOperations(e.target.checked?['start','run','do']:undefined)}/>
      {l('使える命令を選ぶ','Choose allowed blocks','つかえる めいれいを えらぶ')}
    </label>
    {operations&&Object.entries(editorGroups).map(([group,{title}])=>{
      const items=choices.filter(choice=>choice.group===group);
      return items.length>0&&<details key={group}><summary>{labText(title,language)}</summary>
        {items.map(item=><label className="code-lab-check" key={item.id}>
          <input type="checkbox" checked={operations.includes(item.id)} onChange={e=>setOperations(
            e.target.checked?[...operations,item.id]:operations.filter(id=>id!==item.id))}/>{labText(item.title,language)}
        </label>)}
      </details>;
    })}
    <label className="code-lab-check"><input type="checkbox" checked={!!materials}
      onChange={e=>setMaterials(e.target.checked?[]:undefined)}/>
      {l('使える建材を選ぶ','Choose allowed building materials','つかえる けんざいを えらぶ')}
    </label>
    {materials&&<>
      <label>{l('建材','Building material','けんざい')}<select value={material} onChange={e=>setMaterial(e.target.value)}>
        <option value="">{l('建材を選ぶ','Choose a material','けんざいを えらぶ')}</option>
        {CATALOG_BLOCKS.filter(block=>!materials.includes(block)).map(block=><option key={block} value={block}>{sandboxItemName(block,languageMode)}</option>)}
      </select></label>
      <button disabled={!material||materials.length>=128} onClick={()=>{setMaterials([...materials,material]);setMaterial('');}}>
        {l('建材を許可','Allow material','この けんざいを つかう')}
      </button>
      <div className="code-lab-sheet-actions">{materials.map(block=><button key={block} onClick={()=>setMaterials(materials.filter(id=>id!==block))}>
        {sandboxItemName(block,languageMode)} ×
      </button>)}</div>
    </>}
    <fieldset className="code-lab-coordinates">
      <legend>{l('班の作業区画','Group work area','はんの ばしょ')}</legend>
      {(Object.keys(areaLimits) as (keyof LabArea)[]).map(edge=><label key={edge}>{areaLimits[edge]}
        <input type="number" min={-10000} max={10000} step={1} value={area[edge]}
          onChange={e=>setArea({...area,[edge]:e.currentTarget.valueAsNumber||0})}/>
      </label>)}
    </fieldset>
    <small>{l('同じ班を選び、区画を割り当てます。通常のワールド操作にも区画が適用されます。',
      'Select group members to give them the same area. The area also applies to regular world actions.',
      'おなじ はんの ひとを えらんで、ばしょを きめよう。ふつうの せかいでも この ばしょを つかうよ。')}</small>
    <details><summary>{l('班の参加者','Group members','はんの ひと')}</summary>
      {roster.map(player=><label key={player.id} className="code-lab-check">
        <input type="checkbox" checked={members.includes(player.id)} onChange={e=>setMembers(
          e.target.checked?[...members,player.id]:members.filter(id=>id!==player.id))}/>{player.name}
      </label>)}
    </details>
    <button disabled={!members.length||!validArea} onClick={()=>setAreas({...areas,...Object.fromEntries(members.map(id=>[id,area]))})}>
      {l('選んだ班に割り当て','Assign area to selected group','えらんだ はんに ばしょを きめる')}
    </button>
    {Object.entries(areas).map(([id,assigned])=><div className="code-lab-file" key={id}>
      <span>{players[id]?.name??id} · X {assigned.left}–{assigned.right} · Z {assigned.front}–{assigned.back}</span>
      <button onClick={()=>setAreas(Object.fromEntries(Object.entries(areas).filter(([member])=>member!==id)))}>
        {l('割り当て解除','Remove assignment','ばしょを はずす')}
      </button>
    </div>)}
    <button onClick={()=>onApply({operations,materials,areas:Object.keys(areas).length?areas:undefined})}>
      {l('授業の制限を適用','Apply class restrictions','じゅぎょうの きまりを つかう')}
    </button>
  </details>;
}
