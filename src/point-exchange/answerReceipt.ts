let sequence = 0;

export function createAnswerReceipt(): string {
  const crypto = globalThis.crypto;
  // randomUUID is absent on non-secure school LAN origins and old WebViews.
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
  if (typeof crypto?.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }
  return `local:${Date.now().toString(36)}:${(++sequence).toString(36)}:${Math.random().toString(36).slice(2)}`;
}
