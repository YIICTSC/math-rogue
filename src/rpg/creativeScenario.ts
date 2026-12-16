import { ALL_MATERIAL_NAMES, CATALOG_BLOCKS, type CatalogBlock, type VoxelItem } from './voxelCatalog';
import { MAP_HEIGHT, MAP_WIDTH } from './worldDimensions';
import { WORLD_SCALE } from './worldLandscape';

export type ScenarioPosition = { x: number; y: number; z: number };
export type ScenarioRotation = 0 | 1 | 2 | 3;
export type ScenarioEdit = ScenarioPosition & { block: CatalogBlock | null; rotation?: ScenarioRotation };
export type ScenarioStartingItem = { item: VoxelItem; quantity: number };
export type ScenarioRules = {
  materials: 'infinite' | 'gather' | 'starter';
  /** Omitted in v1 worlds authored before action restrictions were introduced. */
  allowBuild?: boolean;
  allowBreak?: boolean;
  /** Applied once per participating player, only for the starter materials mode. */
  startingItems?: ScenarioStartingItem[];
  allowFlight: boolean;
  goal: null | { position: ScenarioPosition; mode: 'first' | 'all' };
  combat: 'off' | 'pvp' | 'last-standing';
};

export type CreativeScenarioV1 = {
  version: 1;
  world: { seed: number; start: ScenarioPosition; edits: ScenarioEdit[] };
  rules: ScenarioRules;
};

// The transport must also cap the raw message before JSON decoding.
export const CREATIVE_SCENARIO_MAX_EDITS = 4096;
export const CREATIVE_SCENARIO_MAX_PLAYERS = 24;
export const CREATIVE_SCENARIO_MAX_STARTING_ITEMS = 64;
export const CREATIVE_SCENARIO_MAX_STARTING_QUANTITY = 512;
export const CREATIVE_SCENARIO_MAX_WIRE_BYTES = 512 * 1024;
export const CREATIVE_SCENARIO_GOAL_RADIUS = 1.25;
const minsY = -17; // The base layer at -18 is bedrock, never a portable edit.
const blocks = new Set<string>(CATALOG_BLOCKS);
const owns = Object.hasOwn;

function fields(value: unknown, required: string[], optional: string[] = []): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== null && proto !== Object.prototype) return false;
  const keys = Reflect.ownKeys(value);
  return required.every(key => owns(value, key)) && keys.every(key =>
    typeof key === 'string' && (required.includes(key) || optional.includes(key)) &&
    Object.getOwnPropertyDescriptor(value, key)?.enumerable &&
    owns(Object.getOwnPropertyDescriptor(value, key)!, 'value')
  );
}
function numberIn(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
function position(value: Record<string, unknown>, edit = false): ScenarioPosition | null {
  const { x, y, z } = value;
  if (!numberIn(x, 0, MAP_WIDTH) || x >= MAP_WIDTH ||
      !numberIn(z, 0, MAP_HEIGHT) || z >= MAP_HEIGHT ||
      !numberIn(y, minsY, WORLD_SCALE.ceiling + (edit ? 0 : 1))) return null;
  return !edit || [x, y, z].every(Number.isInteger) ? { x, y, z } : null;
}
function keyOf({x,y,z}: ScenarioPosition) { return `${x},${y},${z}`; }
function insideGoal(at: ScenarioPosition, goal: ScenarioPosition) {
  return Math.hypot(at.x - goal.x, at.y - goal.y, at.z - goal.z) <= CREATIVE_SCENARIO_GOAL_RADIUS;
}

/** Untrusted v1 JSON only. Do not pass the full save or coerce invalid data into defaults. */
export function parseCreativeScenario(value: unknown): CreativeScenarioV1 | null {
  if (!fields(value, ['version','world','rules']) || value.version !== 1 ||
      !fields(value.world, ['seed','start','edits']) ||
      !fields(value.rules, ['materials','allowFlight','goal','combat'], ['allowBuild','allowBreak','startingItems'])) return null;
  const { seed, start: startRaw, edits: editsRaw } = value.world;
  const { materials, allowFlight, goal: goalRaw, combat, allowBuild, allowBreak, startingItems: rawItems } = value.rules;
  if (!numberIn(seed, 0, 0xffffffff) || !Number.isInteger(seed) ||
      !fields(startRaw, ['x','y','z']) || !Array.isArray(editsRaw) ||
      editsRaw.length > CREATIVE_SCENARIO_MAX_EDITS ||
      (materials !== 'infinite' && materials !== 'gather' && materials !== 'starter') ||
      (owns(value.rules, 'allowBuild') && typeof allowBuild !== 'boolean') ||
      (owns(value.rules, 'allowBreak') && typeof allowBreak !== 'boolean') ||
      typeof allowFlight !== 'boolean' ||
      (combat !== 'off' && combat !== 'pvp' && combat !== 'last-standing')) return null;
  let startingItems: ScenarioStartingItem[] | undefined;
  if (owns(value.rules, 'startingItems')) {
    if (materials !== 'starter' || !Array.isArray(rawItems) || rawItems.length > CREATIVE_SCENARIO_MAX_STARTING_ITEMS) return null;
    const seen = new Set<string>();
    startingItems = [];
    for (let i = 0; i < rawItems.length; i++) {
      const entry = Object.getOwnPropertyDescriptor(rawItems, i);
      if (!entry || !owns(entry, 'value') || !fields(entry.value, ['item','quantity'])) return null;
      const { item, quantity } = entry.value;
      if (typeof item !== 'string' || !owns(ALL_MATERIAL_NAMES, item) || seen.has(item) ||
          !numberIn(quantity, 1, CREATIVE_SCENARIO_MAX_STARTING_QUANTITY) || !Number.isInteger(quantity)) return null;
      seen.add(item);
      startingItems.push({ item: item as VoxelItem, quantity });
    }
    startingItems.sort((a,b) => a.item < b.item ? -1 : a.item > b.item ? 1 : 0);
  }
  const start = position(startRaw);
  if (!start) return null;
  let goal: ScenarioRules['goal'] = null;
  if (goalRaw !== null) {
    if (!fields(goalRaw, ['position','mode']) || !fields(goalRaw.position, ['x','y','z']) ||
        (goalRaw.mode !== 'first' && goalRaw.mode !== 'all')) return null;
    const at = position(goalRaw.position);
    if (!at || insideGoal(start, at)) return null;
    goal = { position: at, mode: goalRaw.mode };
  }
  const edits: ScenarioEdit[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < editsRaw.length; i++) {
    const element = Object.getOwnPropertyDescriptor(editsRaw, i);
    if (!element || !owns(element, 'value')) return null;
    const item: unknown = element.value;
    if (!fields(item, ['x','y','z','block'], ['rotation'])) return null;
    const at = position(item, true);
    const { block, rotation } = item;
    if (!at || (block !== null && (typeof block !== 'string' || !blocks.has(block))) ||
        (owns(item, 'rotation') && (block === null || (rotation !== 0 && rotation !== 1 && rotation !== 2 && rotation !== 3)))) return null;
    const key = keyOf(at);
    if (seen.has(key)) return null;
    seen.add(key);
    edits.push({ ...at, block: block as CatalogBlock | null, ...(rotation === undefined ? {} : { rotation: rotation as ScenarioRotation }) });
  }
  edits.sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z);
  return {
    version: 1,
    world: { seed, start, edits },
    rules: {
      materials, allowFlight, goal, combat,
      ...(typeof allowBuild === 'boolean' ? { allowBuild } : {}),
      ...(typeof allowBreak === 'boolean' ? { allowBreak } : {}),
      ...(startingItems === undefined ? {} : { startingItems }),
    },
  };
}

/** Build only voxel data; apply over a freshly generated surface, never over a private save. */
export function creativeScenarioVoxelSnapshot(scenario: CreativeScenarioV1) {
  const edits: Record<string, CatalogBlock | null> = {};
  const rotations: Record<string, ScenarioRotation> = {};
  for (const edit of scenario.world.edits) {
    const key = keyOf(edit);
    edits[key] = edit.block;
    if (edit.rotation !== undefined) rotations[key] = edit.rotation;
  }
  return { edits, rotations, revision: 1, terrainVersion: 2 as const };
}

export type ScenarioFinish = { tick: number; ids: string[] };
export type CreativeScenarioMatch = {
  ids: string[];
  lastTick: number;
  finishes: ScenarioFinish[];
  eliminated: string[];
  survivalResult: null | { tick: number; winner: string | null };
};
export type ScenarioObservation = { id: string; position?: ScenarioPosition; eliminated?: boolean };

/** Fixed start roster. Late arrivals spectate; do not add them to an active race. */
export function createCreativeScenarioMatch(scenario: CreativeScenarioV1, participantIds: readonly string[]): CreativeScenarioMatch | null {
  const min = scenario.rules.combat === 'last-standing' ? 2 : 1;
  if (participantIds.length < min || participantIds.length > CREATIVE_SCENARIO_MAX_PLAYERS ||
      participantIds.some(id => typeof id !== 'string' || id.length === 0 || id.length > 128) ||
      new Set(participantIds).size !== participantIds.length) return null;
  return { ids: [...participantIds].sort(), lastTick: -1, finishes: [], eliminated: [], survivalResult: null };
}

/** Advance once per authoritative simulation tick, not per incoming packet.
 * Positions/eliminations must come from host simulation, never from claimed client state.
 * Feed all participants together per tick for same-tick ties. Disconnect grace/forfeit
 * and respawns are owned by the host. Competitive modes should disable warps.
 */
export function advanceCreativeScenarioMatch(
  scenario: CreativeScenarioV1, match: CreativeScenarioMatch,
  hostTick: number, observations: readonly ScenarioObservation[],
): CreativeScenarioMatch {
  if (!Number.isSafeInteger(hostTick) || hostTick <= match.lastTick || observations.length > match.ids.length) return match;
  const seen = new Set<string>();
  for (const observed of observations) {
    if (!match.ids.includes(observed.id) || seen.has(observed.id)) return match;
    seen.add(observed.id);
  }
  const eliminated = new Set(match.eliminated);
  const survival = scenario.rules.combat === 'last-standing';
  if (survival && !match.survivalResult) {
    for (const observed of observations) if (observed.eliminated === true) eliminated.add(observed.id);
  }
  const alive = match.ids.filter(id => !eliminated.has(id));
  const survivalResult = match.survivalResult ??
    (survival && alive.length <= 1 ? { tick: hostTick, winner: alive[0] ?? null } : null);
  const goal = scenario.rules.goal;
  const finished = new Set(match.finishes.flatMap(group => group.ids));
  const arrived = goal && (goal.mode === 'all' || match.finishes.length === 0) ?
    observations.filter(o => o.position && !eliminated.has(o.id) && !finished.has(o.id) && insideGoal(o.position, goal.position)).map(o => o.id).sort() : [];
  return {
    ...match, lastTick: hostTick, eliminated: [...eliminated].sort(), survivalResult,
    finishes: arrived.length ? [...match.finishes, { tick: hostTick, ids: arrived }] : match.finishes,
  };
}
