import type {ProtagonistId} from '../../three/protagonistCatalog';

type Names = readonly [ja: string, en: string, hiragana: string];
export const FANTASIA_HEROES = [
  { id: 'traveler', name: ['旅人', 'Traveler', 'たびびと'] },
  { id: 'high-school-warrior', name: ['反逆の高校生', 'Rebel Student', 'はんぎゃくの こうこうせい'] },
  { id: 'magic-akari', name: ['星宮あかり', 'Akari Hoshimiya', 'ほしみや あかり'] },
] as const satisfies readonly {id: 'traveler' | ProtagonistId; name: Names}[];

export type FantasiaHero = (typeof FANTASIA_HEROES)[number]['id'];
export function normalizeFantasiaHero(value: unknown): FantasiaHero {
  return FANTASIA_HEROES.find(hero => hero.id === value)?.id ?? 'traveler';
}
