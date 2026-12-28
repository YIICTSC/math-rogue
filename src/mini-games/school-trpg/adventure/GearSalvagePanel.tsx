import { Hammer } from 'lucide-react';
import { type Text } from './content';
import { canRecoverGear, quickSalvageOre, recoveryQuote } from './gearSalvage';
import type { Adventure,Gear } from './state';
import type { Local,Send } from './ui';
import './gearSalvage.css';

const materialNames={timber:['木材','Timber','もくざい'],thread:['魔糸','Moonthread','まいと'],relic:['遺物片','Relic shard','いぶつへん']} satisfies Record<string,Text>;

export function GearSalvagePanel({s,gear,send,t}:{s:Adventure;gear:Gear;send:Send;t:Local}) {
  if(!canRecoverGear(s,gear))return null;
  const q=recoveryQuote(gear);
  return <details className="sa-salvage-panel" data-recovery-panel>
    <summary>{t(['工房で精密分解','Careful dismantling at workshop','こうぼうで せいみつぶんかい'])}</summary>
    <p>{t(['通常の分解で得られる鉱石の一部を装備固有の素材に替えます。','Exchange some of the ore from ordinary salvage for a material suited to this gear.','ふつうの ぶんかいで もらえる こうせきの いちぶを そうびの ざいりょうに かえます。'])}</p>
    <div className="sa-salvage-quote">
      <div><small>{t(['通常分解','Ordinary salvage','ふつうの ぶんかい'])}</small><b>{t(['鉱石','Ore','こうせき'])} ×{quickSalvageOre(gear)}</b></div>
      <div><small>{t(['精密分解の回収素材','Careful recovery','せいみつぶんかいで もらえるもの'])}</small>
        {q.ore>0&&<b data-recovery-good="ore">{t(['鉱石','Ore','こうせき'])} ×{q.ore}</b>}
        <b data-recovery-good={q.material}>{t(materialNames[q.material])} ×{q.amount}</b>
      </div>
    </div>
    <small data-recovery-fee>{t(['工賃','Service fee','こうちん'])} {q.fee} G · {q.hours}{t(['時間','h','じかん'])} ({t(['所持金','Gold held','おかね'])} {s.gold} G)</small>
    <small className="sa-salvage-warning">{t(['確定すると装備は失われます。','This permanently consumes the item.','かくていすると そうびは なくなります。'])}</small>
    <button type="button" data-recovery-confirm disabled={s.gold<q.fee} onClick={()=>send({type:'recover-gear',id:gear.id,revision:s.revision})}>
      <Hammer size={16}/>{t(['確定して精密分解','Confirm careful dismantling','かくていして せいみつぶんかい'])}
    </button>
    {s.gold<q.fee&&<small className="sa-salvage-warning">{t(['工賃不足','Insufficient gold','おかねが たりない'])} {q.fee-s.gold} G</small>}
  </details>;
}
