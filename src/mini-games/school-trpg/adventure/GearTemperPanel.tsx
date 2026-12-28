import './gearTempering.css';
import { AFFIXES, GOODS, GOOD_IDS } from './content';
import { affordable, type Adventure, type Gear } from './state';
import { temperChoices, temperCost } from './gearTempering';
import type { Local, Send } from './ui';

export function GearTemperPanel({s, gear, send, t}: {s: Adventure; gear: Gear; send: Send; t: Local}) {
  const choices = temperChoices(s, gear);
  if (gear.tempered) return <small className="sa-gold" data-tempered={gear.tempered}>{t(gear.tempered === 'reinforced'
    ? ['鍛え直し済み · 性能＋1', 'Reinforced · power +1', 'きたえなおしずみ・せいのう＋1']
    : ['付与交換済み', 'Refitted', 'ふよこうかんずみ'])}</small>;
  if (!choices.length) return null;
  return <details className="sa-temper-panel">
    <summary>{t(['工房で装備を調整する', 'Adjust at the workshop', 'こうぼうで そうびを ちょうせい'])}</summary>
    <p>{t(['各装備につき一度だけ。どちらか一つを選択（2時間）。',
      'Once per item. Choose one permanent adjustment (2 hours).',
      'そうびごとに いちどだけ。どちらか ひとつ（2じかん）。'])}</p>
    {gear.affix && <small>{t(['現在の付与効果：', 'Current affix: ', 'いまの ふよこうか：'])}{t(AFFIXES[gear.affix].hint)}</small>}
    <div className="sa-temper-choices">{choices.map(choice => {
      const costs=temperCost(gear,choice);
      return <button type="button" key={choice} disabled={!affordable(s,costs)}
        data-temper-choice={choice} onClick={() => send({type:'temper-gear',id:gear.id,choice,revision:s.revision})}>
        <b>{choice === 'reinforce'
          ? t(['性能強化', 'Reinforce', 'せいのうきょうか']) + ' ' + gear.power + ' → ' + (gear.power+1)
          : t(['付与交換：', 'Refit: ', 'ふよこうかん：']) + t(AFFIXES[choice].hint)}</b>
        <small>{GOOD_IDS.filter(id=>costs[id]).map(id=>t(GOODS[id].name)+' ×'+costs[id]).join(' · ')}</small>
      </button>
    })}</div>
  </details>;
}
