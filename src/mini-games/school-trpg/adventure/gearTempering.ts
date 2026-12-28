import { AFFIXES, type Affix, type Goods } from './content';
import { affordable, advance, note, spendGoods, type Adventure, type Gear } from './state';
import { adjustGearCaps, gearName } from './inventory';

export type TemperChoice = 'reinforce' | Affix;

// A single irreversible alteration per ordinary item. The player can keep
// a favorite weapon's identity rather than repeatedly rolling a higher rarity.
export function temperAvailable(s: Adventure, gear: Gear) {
  return !s.delve && !s.journey.expedition && !s.surfaceTrip && !s.landmarkTrail &&
    !s.ecologyTrail && !s.travelerTrail && !s.shelterTrail &&
    !gear.tempered && !gear.masterwork && !Object.values(s.frontier.lent).includes(gear.id);
}

export function temperCost(gear: Gear, choice: TemperChoice): Partial<Goods> {
  const slot: Partial<Goods> = gear.slot === 'weapon' ? { timber: 2 } :
    gear.slot === 'coat' ? { thread: 3 } : { relic: 1 };
  return { ...slot, ore: choice === 'reinforce' ? 5 : 3, ...(choice === 'reinforce' ? {} : { relic: 1 + (slot.relic ?? 0) }) };
}

export function temperChoices(s: Adventure, gear: Gear): TemperChoice[] {
  return temperAvailable(s, gear)
    ? ['reinforce', ...(gear.affix ? (Object.keys(AFFIXES) as Affix[]).filter(a => a !== gear.affix) : [])]
    : [];
}

export function temperGear(s: Adventure, id: string, choice: TemperChoice, revision: number): boolean {
  const gear = s.gear.find(item => item.id === id);
  if (!gear || revision !== s.revision || !temperChoices(s, gear).includes(choice)) return false;
  const cost = temperCost(gear, choice);
  if (!affordable(s, cost)) return false;
  spendGoods(s, cost);
  if (choice === 'reinforce') {
    gear.power++;
    gear.tempered = 'reinforced';
  } else {
    gear.affix = choice;
    gear.tempered = 'refitted';
  }
  adjustGearCaps(s);
  advance(s, 2);
  const name = gearName(gear);
  note(s, choice === 'reinforce'
    ? [name[0] + 'を鍛え直した。性能＋1。', 'Reinforced ' + name[1] + ': power +1.']
    : [name[0] + 'の付与効果を交換した。', 'Refitted ' + name[1] + ': replaced its affix.'], 'good');
  return true;
}
