import type { IslandConditions } from './engine';

type Input = Pick<IslandConditions, 'day' | 'hour' | 'season' | 'weather'>;
export type ResidentLifeTime = 'morning' | 'afternoon' | 'evening' | 'night';
export type ResidentLifeMood = 'bright' | 'curious' | 'quiet' | 'tired';
export type ResidentLifeContext = Readonly<Omit<Input,'hour'> & {time: ResidentLifeTime; mood: ResidentLifeMood}>;

export function residentLifeHash(value: string): number {
  let hash = 2166136261;
  for (let i=0;i<value.length;i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  hash ^= hash >>> 16;
  return Math.imul(hash, 0x45d9f3b) >>> 0;
}

/** Same clock state and island seed always yield the same mood, including after loading. */
export function residentLifeContext(seed: string, residentId: string, {day,hour,season,weather}: Input): ResidentLifeContext {
  const time:ResidentLifeTime=hour<5||hour>=21?'night':hour<12?'morning':hour<17?'afternoon':'evening';
  const moods:readonly ResidentLifeMood[]=weather==='rain'||weather==='snow'
    ? ['quiet','quiet','curious','tired','bright']
    : time==='night'?['quiet','tired','tired','curious','bright']
    : ['bright','bright','curious','quiet','tired'];
  return {day,season,weather,time,mood:moods[residentLifeHash([seed,residentId,day,season,time].join('|'))%moods.length]};
}
