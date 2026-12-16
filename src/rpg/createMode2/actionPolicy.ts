/** Author-facing action switches from the Create Mode 2.0 roadmap.
 * These are capabilities, not a list of network messages or keybindings.
 */
export const CREATE_ACTION_IDS = Object.freeze([
  'flight', 'dash', 'jump', 'doubleJump',
  'blockPlace', 'blockBreak', 'itemGather', 'itemCraft', 'itemUse', 'itemTransfer',
  'vehicleUse', 'enemyCombat', 'playerCombat', 'friendlyFire',
  'fallDamage', 'waterDamage', 'environmentDamage', 'naturalRecovery', 'respawn', 'learning',
] as const);

export type CreateActionId = typeof CREATE_ACTION_IDS[number];
export type CreateActionFlags = Readonly<Record<CreateActionId, boolean>>;
export type CreateActionPolicyV1 = Readonly<{ version: 1; actions: CreateActionFlags }>;

const knownActions: ReadonlySet<string> = new Set(CREATE_ACTION_IDS);
// Only immutable results we built can skip reparsing. Do not memoize untrusted mutable input.
const canonical = new WeakSet<object>();

function plainRecord(input: unknown): input is object {
  if (typeof input !== 'object' || input === null) return false;
  const prototype = Object.getPrototypeOf(input);
  return prototype === Object.prototype || prototype === null;
}

function ownsData(object: object, key: PropertyKey): PropertyDescriptor | undefined {
  const descriptor = Object.getOwnPropertyDescriptor(object, key);
  return descriptor?.enumerable && Object.hasOwn(descriptor, 'value') ? descriptor : undefined;
}

function finalize(actions: Record<CreateActionId, boolean>): CreateActionPolicyV1 {
  const policy = Object.freeze({ version: 1 as const, actions: Object.freeze(actions) });
  canonical.add(policy);
  return policy;
}

/** Read only own enumerable boolean fields; reject unknown fields and versions.
 * Missing flags default to false and serialization emits all 20 in the same order.
 */
export function parseCreateActionPolicy(input: unknown): CreateActionPolicyV1 | null {
  try {
    if (typeof input === 'object' && input !== null && canonical.has(input)) return input as CreateActionPolicyV1;
    if (!plainRecord(input) || Reflect.ownKeys(input).length !== 2 ||
        ownsData(input, 'version')?.value !== 1) return null;
    const raw: unknown = ownsData(input, 'actions')?.value;
    if (!plainRecord(raw)) return null;
    for (const key of Reflect.ownKeys(raw)) {
      if (typeof key !== 'string' || !knownActions.has(key) ||
          typeof ownsData(raw, key)?.value !== 'boolean') return null;
    }
    const actions = {} as Record<CreateActionId, boolean>;
    for (const id of CREATE_ACTION_IDS) actions[id] = ownsData(raw, id)?.value === true;
    return finalize(actions);
  } catch {
    // Non-JSON objects (such as revoked Proxy instances) are not valid input either.
    return null;
  }
}

/** Safe construction for application-authored defaults and explicit legacy migrations. */
export function createActionPolicy(flags: Partial<CreateActionFlags> = {}): CreateActionPolicyV1 {
  const policy = parseCreateActionPolicy({ version: 1, actions: flags });
  if (policy) return policy;
  return parseCreateActionPolicy({ version: 1, actions: {} })!;
}

/** A policy lookup fails closed. Keep legacy/ordinary worlds on their existing path;
 * callers should use this only for worlds configured to run a new Create project.
 * Compound checks (e.g. PvP plus friendly fire, jump plus double jump where needed)
 * must test the applicable capabilities rather than allowing one to imply another.
 */
export function createActionAllowed(policy: unknown, action: unknown): boolean {
  if (typeof action !== 'string' || !knownActions.has(action)) return false;
  return parseCreateActionPolicy(policy)?.actions[action as CreateActionId] === true;
}
