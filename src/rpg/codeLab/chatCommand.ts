/** Map and editor use the same 130-character Code Lab command wire format. */
export const LAB_CHAT_MAX_LENGTH = 130;

export function labChatValue(raw: string): string {
  return raw.trim().replace(/^\/lab(?:\s+|$)/i,'').trim();
}


/** Chat keys are names or digit strings, not numbers: "01" stays distinct from "1". */
export function labChatKey(raw: unknown): string | undefined {
  if(typeof raw!=='string'||raw.length>24||raw.trim()!==raw)return undefined;
  const key=raw.toLowerCase().replace(/[０-９]/g,digit=>String.fromCharCode(digit.charCodeAt(0)-0xfee0));
  return /^(?:[a-z][a-z0-9_-]{0,23}|[0-9]{1,24})$/.test(key)?key:undefined;
}

export function labChatValueHasKey(value: string): boolean {
  return value.length<=LAB_CHAT_MAX_LENGTH&&labChatKey(value.trim().split(/\s/,1)[0])!==undefined;
}
