import { assetUrl } from '../../../utils/assetPaths';
import { POCKET_ORIGINS } from './genreCatalog';

// The capture gate certifies one WebP per live registry key. Keep CI evidence
// out of the player's bundle and resolve the compact image only when rendered.
export function getRushGameplayThumb(id: string): string | undefined {
  return Object.hasOwn(POCKET_ORIGINS,id)
    ? assetUrl('sprites/after-school-rush/gameplay-thumbs/'+id.replace('/','--')+'.webp')
    : undefined;
}

// Isolated random draw, intentionally independent of the native run's Math.random
// seed and stable for the lifetime of the mounted title.
export function selectRushGameplayThumbs(ids: readonly string[], count: number, unit?: () => number): string[] {
  const cards = [...new Set(ids)].filter(id=>!!getRushGameplayThumb(id));
  let seed = Date.now()>>>0;
  if (typeof globalThis.crypto?.getRandomValues==='function') {
    seed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  }
  const next=unit??(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;});
  for (let j=cards.length-1;j>0;j--) {
    const k=Math.min(j,Math.max(0,Math.floor(next()*(j+1))));
    [cards[j],cards[k]]=[cards[k],cards[j]];
  }
  return cards.slice(0,Math.max(0,count));
}
