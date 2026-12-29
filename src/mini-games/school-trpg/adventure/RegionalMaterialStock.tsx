import {BIOME_IDS} from './content';
import {dayAt} from './world';
import {MATERIAL_NAMES,MATERIAL_GRADE,heldMaterial,materialOrigin,materialTown} from './regionalMaterials';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

export function RegionalMaterialStock({s,t,send,guide=false}:{s:Adventure;t:Local;send:Send;guide?:boolean}){
 const materials=BIOME_IDS.filter(b=>heldMaterial(s,b));
 if(!guide&&!materials.length)return null;
 return <section className="sa-memory" data-quality-material-inventory style={{display:'grid',gap:5}}>
  <strong>{t(['産地の原料','Selected local materials','さんちの ざいりょう'])}</strong>
  {guide&&<p>{t(['街道の周辺活動から原料を1つ分け、一部の製作に追加できます。','Separate one local material in the surroundings menu, then add it to selected recipes.','かいどうの かつどうで ざいりょうを ひとつ わけ、せいさくに たせるよ。'])}</p>}
  {materials.map(b=>{const sample=heldMaterial(s,b)!;return <div key={b} data-quality-held={b} style={{display:'grid',gap:3}}>
   <b>{t(MATERIAL_NAMES[b])} · {t(MATERIAL_GRADE[sample.grade])}</b>
   <small>{t(materialOrigin(sample))} · {t(['第'+dayAt(sample.at)+'日','Day '+dayAt(sample.at),dayAt(sample.at)+'にちめ'])} · +{sample.grade}</small>
   <button type="button" data-quality-return={b} disabled={!materialTown(s)} onClick={()=>send({type:'return-material',biome:b,revision:s.revision})}>{t(['通常素材に戻す（1個）','Return as 1 ordinary material','ふつうの ざいりょうに もどす（1こ）'])}</button>
  </div>})}
  {!materials.length&&<small>{t(['選別品なし','No selected materials','せんべつひん なし'])}</small>}
 </section>;
}
