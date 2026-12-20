import type { Stage } from './engine';

/** The game owns audio during play and its still-visible native result, or a full-cabinet library visit. */
export function nativeOwnsRushAudio(stage: Stage, fullCabinetOpen: boolean, isNative: (key: string) => boolean) {
  return fullCabinetOpen || ((stage.tag === 'play' || stage.tag === 'feedback') && isNative(stage.round.entry.key));
}
