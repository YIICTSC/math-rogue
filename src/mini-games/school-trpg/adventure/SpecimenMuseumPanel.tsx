import {FurniturePreview} from './FurnitureCatalog';
import {BookOpen, FlaskConical} from 'lucide-react';
import {BIOMES,FOES,GOODS,type Text} from './content';
import {CANOPY_HABITATS,REGION_DEFS} from './expeditionRegions';
import {seasonAt} from './journeyContent';
import {regionalMastery} from './journeyState';
import {canExhibit,grantValue,museumEligible,SPECIMENS,SPECIMEN_IDS,specimenComparison} from './specimenMuseum';
import type {Adventure,Action} from './state';
import {dayAt,townAt} from './world';

type Props={s:Adventure;t:(value:Text)=>string;send:(a:Action)=>unknown};
const originLabel={field:['野外採集','Field collection','やがい さいしゅう'],region:['地方探検','Regional expedition','ちほう たんけん'],landmark:['遺跡調査','Landmark survey','いせき ちょうさ']} satisfies Record<string,Text>;
export function SpecimenMuseumPanel({s,t,send}:Props){
 if(!museumEligible(s))return null;
 const book=s.journey.museum,discovered=Object.keys(book?.samples??{}).length,exhibited=Object.keys(book?.exhibits??{}).length;
 return <section className="sa-panel" data-specimen-museum>
  <div className="sa-section-row"><h2><FlaskConical size={20}/>{t(['標本博物館','Specimen museum','ひょうほん はくぶつかん'])}</h2>
    <span className="sa-gold">{t(['発見','Found','はっけん'])} {discovered}/{SPECIMEN_IDS.length} · {t(['展示','Exhibited','てんじ'])} {exhibited}/{SPECIMEN_IDS.length}</span>
  </div>
  <div data-specimen-museum-art style={{display:"flex",alignItems:"center",gap:6}}><span style={{flex:"0 0 40px",width:40,height:40}}><FurniturePreview id={20000248}/></span><span style={{flex:"0 0 40px",width:40,height:40}}><FurniturePreview id={20000252}/></span>  <p className="sa-hint">{t(['自分で採集した産地を記録する。町で各標本を1個寄贈し、奨励金か研究報酬を選ぼう。各種類一度だけ。','Record your own field discoveries. In town, donate one material per type for either a grant or a research reward, once per type.','じぶんで とった さんちを きろく。まちで ひょうほんを1つ おさめ、おかねか けんきゅうの ほうしゅうを えらぶ。1しゅるい いちど。'])}</p></div>
  <p className="sa-hint"><BookOpen size={14} style={{display:"inline-block",verticalAlign:"middle",marginInlineEnd:5}}/> {t(['研究発表には、実戦で観察した弱点研究の記録が必要。','Research presentations require a weakness studied in a real winning battle.','けんきゅうは せんとうで じゃくてんを しらべて かった きろくが ひつよう。'])}</p>
  <div className="sa-collection-grid">
    {SPECIMEN_IDS.map(id=>{
      const sample=book?.samples[id],exhibit=book?.exhibits[id],place=sample&&townAt(sample.place),comparison=specimenComparison(s,id);
      return <article key={id} className="sa-panel" data-specimen={id} data-specimen-found={!!sample} data-specimen-exhibited={!!exhibit} style={{display:'grid',gap:5,minWidth:0,alignContent:'start'}}>
        <strong>{sample?t(SPECIMENS[id]):'？ '+t(SPECIMENS[id])}</strong>
        {sample&&place?<>
          <small data-specimen-origin>{t(place.name)} · {t(BIOMES[place.biome].name)} · {t(originLabel[sample.kind])}{sample.region?' · '+t(REGION_DEFS[sample.region].name):''} · {t(['日','Day','ひ'])} {dayAt(sample.at)}</small>
          {sample.canopy&&<small data-canopy-provenance={sample.canopy.cell}>{t(CANOPY_HABITATS[sample.canopy.cell as keyof typeof CANOPY_HABITATS].name)} · {t(seasonAt(sample.at-1).name)} · {t(['採集','Harvested','さいしゅう'])} ×{sample.canopy.quantity}</small>}
          <small>{t(['産地の遠征遺物','Origin relic routes','さんちの いぶつ'])} {regionalMastery(s,place.biome)}/4</small>
          <small>{t(GOODS[id].name)}: {s.goods[id]} · {t(['寄贈1個・2時間','Donate 1 · 2 hours','きぞう1こ・2じかん'])}</small>
          {exhibit?<strong data-specimen-receipt>{exhibit.mode==='grant'?t(['奨励金受領済み','Grant received','おかねを うけとった'])+' '+grantValue(id)+'G':t(['研究発表済み','Research presented','けんきゅう はっぴょうずみ'])+' · '+t(FOES[exhibit.comparison!].name)}</strong>:
          <>
            <button type="button" data-exhibit-mode="grant" disabled={!canExhibit(s,id,'grant')} onClick={()=>send({type:'museum-exhibit',id,mode:'grant',revision:s.revision})}>{t(['展示して奨励金','Exhibit for grant','てんじして おかね'])} +{grantValue(id)}G</button>
            <small>{comparison===undefined?t(['弱点研究記録なし','Weakness research not yet earned','じゃくてん けんきゅう なし']):t(['比較対象','Compare with','くらべる まもの'])+' · '+t(FOES[comparison].name)}</small>
            <button type="button" data-exhibit-mode="research" disabled={!canExhibit(s,id,'research')} onClick={()=>send({type:'museum-exhibit',id,mode:'research',revision:s.revision})}>{t(['研究発表','Present research','けんきゅう はっぴょう'])} · {t(['ひらめき','Inspiration','ひらめき'])} +{s.inspiration<5?1:0} · XP +3</button>
          </>}
        </>:<small>{t(['未発見：購入ではなく採集や発見をする','Undiscovered: collect or discover, not buy','みはっけん：かうのではなく、さいしゅうする'])}</small>}
      </article>;
    })}
  </div>
 </section>;
}
