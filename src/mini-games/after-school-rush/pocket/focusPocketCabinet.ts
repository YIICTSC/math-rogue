/** A loading cabinet must not move focus away from the host's Return action. */
export function focusPocketCabinet(cabinet: HTMLElement | null | undefined) {
  if (!cabinet) return;
  const host = cabinet.closest('[data-asr-full-player]');
  if (host && host.querySelector('[data-asr-library-back]') === cabinet.ownerDocument.activeElement) return;
  cabinet.focus({ preventScroll: true });
}
