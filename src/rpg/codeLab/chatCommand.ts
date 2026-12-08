/** Map and editor use the same 130-character Code Lab command wire format. */
export const LAB_CHAT_MAX_LENGTH = 130;

export function labChatValue(raw: string): string {
  return raw.trim().replace(/^\/lab(?:\s+|$)/i,'').trim();
}
