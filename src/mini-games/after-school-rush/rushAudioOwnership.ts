import type { Stage } from './engine';

/** The game owns audio only during real play (including an in-place pause) or a standalone full-cabinet visit. */
export function nativeOwnsRushAudio(stage: Stage, fullCabinetOpen: boolean, isNative: (key: string) => boolean) {
  return fullCabinetOpen || (stage.tag === 'play' && isNative(stage.round.entry.key));
}
