/** Public, informational subset of an invite. Never contains addresses, assets,
 * player identities, world positions, room credentials, or the saved world. */
export const MAX_INVITE_PREVIEW_PLAYERS = 24;
export const MAX_INVITE_PREVIEW_NAME_LENGTH = 48;

const kinds = ['build','race','pvp','last-standing','survival','arena','team','cooperative','custom'] as const;
export type InvitePreviewKind = typeof kinds[number];
const knownKinds: ReadonlySet<string> = new Set(kinds);
export type InvitePreviewStatus = 'open' | 'full' | 'closed';
export type InvitePreviewRules = Readonly<{
  materials: 'infinite' | 'gather' | 'starter';
  allowFlight: boolean;
  allowBuild: boolean;
  allowBreak: boolean;
  goal: 'off' | 'first' | 'all';
  combat: 'off' | 'pvp' | 'last-standing';
}>;
export type InvitePreviewV1 = Readonly<{
  version: 1;
  name: string;
  kind: InvitePreviewKind;
  players: number;
  capacity: number;
  status: InvitePreviewStatus;
  rules: InvitePreviewRules;
}>;

function plainData(value: unknown, keys: readonly string[]): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return null;
  if (Reflect.ownKeys(value).length !== keys.length) return null;
  const data = Object.create(null) as Record<string, unknown>;
  for (const key of keys) {
    const d = Object.getOwnPropertyDescriptor(value,key);
    if (!d?.enumerable || !Object.hasOwn(d,'value')) return null;
    data[key] = d.value;
  }
  return data;
}

export function parseInvitePreview(value: unknown): InvitePreviewV1 | null {
  try {
    const data = plainData(value,['version','name','kind','players','capacity','status','rules']);
    if (!data || data.version !== 1 || typeof data.name !== 'string' || data.name.length > 192 ||
      /[\p{Cc}\p{Bidi_Control}]/u.test(data.name)) return null;
    const name = data.name.trim().normalize('NFC');
    if (!name || Array.from(name).length > MAX_INVITE_PREVIEW_NAME_LENGTH) return null;

    const {kind,players,capacity,status} = data;
    if (typeof players !== 'number' || typeof capacity !== 'number' ||
      !Number.isSafeInteger(players) || !Number.isSafeInteger(capacity) ||
      players < 0 || capacity < 1 || capacity > MAX_INVITE_PREVIEW_PLAYERS || players > capacity ||
      (status !== 'open' && status !== 'full' && status !== 'closed') ||
      (status === 'open' && (players === 0 || players === capacity)) ||
      (status === 'full' && players !== capacity)) return null;

    const r = plainData(data.rules,['materials','allowFlight','allowBuild','allowBreak','goal','combat']);
    if (!r) return null;
    const {materials,allowFlight,allowBuild,allowBreak,goal,combat} = r;
    if ((materials !== 'infinite' && materials !== 'gather' && materials !== 'starter') ||
      typeof allowFlight !== 'boolean' || typeof allowBuild !== 'boolean' || typeof allowBreak !== 'boolean' ||
      (goal !== 'off' && goal !== 'first' && goal !== 'all') ||
      (combat !== 'off' && combat !== 'pvp' && combat !== 'last-standing')) return null;

    const rules: InvitePreviewRules = Object.freeze({materials,allowFlight,allowBuild,allowBreak,goal,combat});
    if (typeof kind !== 'string' || !knownKinds.has(kind) ||
      (kind === 'race' && goal === 'off') ||
      (kind === 'pvp' && combat !== 'pvp') ||
      (kind === 'last-standing' && combat !== 'last-standing')) return null;
    return Object.freeze({version:1,name,kind:kind as InvitePreviewKind,players,capacity,status,rules});
  } catch {
    // An unexpected object cannot reveal data or leave the invite actionable.
    return null;
  }
}
