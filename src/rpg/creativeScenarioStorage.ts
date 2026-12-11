import { parseCreativeScenario, type CreativeScenarioV1 } from './creativeScenario';

export const CREATIVE_SCENARIO_STORAGE_KEY = 'rpg-creative-scenario-projects-v1';
export const CREATIVE_SCENARIO_MAX_PROJECTS = 12;
export const CREATIVE_SCENARIO_MAX_STORAGE_BYTES = 1024 * 1024;
export const CREATIVE_SCENARIO_MAX_NAME_LENGTH = 48;

export type CreativeScenarioProject = {
  id: string;
  name: string;
  scenario: CreativeScenarioV1;
  createdAt: number;
  updatedAt: number;
};

export type CreativeScenarioStorageResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: 'invalid' | 'missing' | 'corrupt' | 'unavailable' | 'limit' | 'write' };

type ProjectStorage = Pick<Storage, 'getItem' | 'setItem'>;
type StorageData = { version: 1; projects: CreativeScenarioProject[] };
type Store = { storage: ProjectStorage; data: StorageData };
type SaveInput = { id?: string; name: string; scenario: unknown };

const idFormat = /^[0-9a-f]{32}$/;
const invalidNameCharacters = /[\p{Cc}\p{Bidi_Control}]/u;
const encoder = new TextEncoder();

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && idFormat.test(id);
}

function cleanName(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 512) return null;
  const name = value.trim().normalize('NFC');
  return name && Array.from(name).length <= CREATIVE_SCENARIO_MAX_NAME_LENGTH && !invalidNameCharacters.test(name) ? name : null;
}

function validClock(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
}

function oversized(raw: string): boolean {
  return raw.length > CREATIVE_SCENARIO_MAX_STORAGE_BYTES ||
    encoder.encode(raw).byteLength > CREATIVE_SCENARIO_MAX_STORAGE_BYTES;
}

function decode(raw: string): StorageData | null {
  if (oversized(raw)) return null;
  const value: unknown = JSON.parse(raw);
  if (!record(value, ['version', 'projects']) || value.version !== 1 ||
      !Array.isArray(value.projects) || value.projects.length > CREATIVE_SCENARIO_MAX_PROJECTS) return null;
  const projects: CreativeScenarioProject[] = [];
  const ids = new Set<string>();
  for (const candidate of value.projects) {
    if (!record(candidate, ['id', 'name', 'scenario', 'createdAt', 'updatedAt'])) return null;
    const { id, createdAt, updatedAt } = candidate;
    const name = cleanName(candidate.name);
    if (!validId(id) || ids.has(id) || !name || !validClock(createdAt) || !validClock(updatedAt) || updatedAt < createdAt) return null;
    const scenario = parseCreativeScenario(candidate.scenario);
    if (!scenario) return null;
    ids.add(id);
    projects.push({ id, name, scenario, createdAt, updatedAt });
  }
  return { version: 1, projects };
}

function readStore(provided?: ProjectStorage): CreativeScenarioStorageResult<Store> {
  let storage: ProjectStorage;
  let raw: string | null;
  try {
    storage = provided ?? window.localStorage;
    raw = storage.getItem(CREATIVE_SCENARIO_STORAGE_KEY);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
  if (raw === null) return { ok: true, value: { storage, data: { version: 1, projects: [] } } };
  try {
    const data = decode(raw);
    return data ? { ok: true, value: { storage, data } } : { ok: false, reason: 'corrupt' };
  } catch {
    // Do not replace unreadable or unsupported data with an empty store.
    return { ok: false, reason: 'corrupt' };
  }
}

function commit<T>({ storage, data }: Store, value: T): CreativeScenarioStorageResult<T> {
  try {
    const raw = JSON.stringify(data);
    if (oversized(raw)) return { ok: false, reason: 'limit' };
    storage.setItem(CREATIVE_SCENARIO_STORAGE_KEY, raw);
    return { ok: true, value };
  } catch {
    return { ok: false, reason: 'write' };
  }
}

function newId(existing: CreativeScenarioProject[]): string | null {
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const id = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),
        byte => byte.toString(16).padStart(2,'0')).join('');
      if (!existing.some(project => project.id === id)) return id;
    }
  } catch { /* unavailable in this environment */ }
  return null;
}

export function listCreativeScenarioProjects(storage?: ProjectStorage): CreativeScenarioStorageResult<CreativeScenarioProject[]> {
  const store = readStore(storage);
  if (store.ok === false) return store;
  return { ok: true, value: store.value.data.projects.sort((a,b) => b.updatedAt - a.updatedAt || b.createdAt - a.createdAt || a.id.localeCompare(b.id)) };
}

export function loadCreativeScenarioProject(id: string, storage?: ProjectStorage): CreativeScenarioStorageResult<CreativeScenarioProject> {
  if (!validId(id)) return { ok: false, reason: 'invalid' };
  const store = readStore(storage);
  if (store.ok === false) return store;
  const project = store.value.data.projects.find(candidate => candidate.id === id);
  return project ? { ok: true, value: project } : { ok: false, reason: 'missing' };
}

function append(store: Store, name: string, scenario: CreativeScenarioV1): CreativeScenarioStorageResult<CreativeScenarioProject> {
  const { projects } = store.data;
  if (projects.length >= CREATIVE_SCENARIO_MAX_PROJECTS) return { ok: false, reason: 'limit' };
  const id = newId(projects);
  if (id === null) return { ok: false, reason: 'unavailable' };
  const now = Date.now();
  const project = { id, name, scenario, createdAt: now, updatedAt: now };
  projects.push(project);
  return commit(store, project);
}

/** Save a validated scenario only. Pass an existing id to replace that project's contents. */
export function saveCreativeScenarioProject(input: SaveInput, storage?: ProjectStorage): CreativeScenarioStorageResult<CreativeScenarioProject> {
  if (!input || (input.id !== undefined && !validId(input.id))) return { ok: false, reason: 'invalid' };
  const name = cleanName(input.name);
  const scenario = parseCreativeScenario(input.scenario);
  if (!name || !scenario) return { ok: false, reason: 'invalid' };
  const store = readStore(storage);
  if (store.ok === false) return store;
  if (input.id === undefined) return append(store.value, name, scenario);
  const { projects } = store.value.data;
  const index = projects.findIndex(project => project.id === input.id);
  if (index < 0) return { ok: false, reason: 'missing' };
  const previous = projects[index];
  const project = { ...previous, name, scenario, updatedAt: Math.max(previous.updatedAt, Date.now()) };
  projects[index] = project;
  return commit(store.value, project);
}

/** The caller can supply a localized copy name; names are not used as identity. */
export function duplicateCreativeScenarioProject(id: string, name?: string, storage?: ProjectStorage): CreativeScenarioStorageResult<CreativeScenarioProject> {
  if (!validId(id)) return { ok: false, reason: 'invalid' };
  const store = readStore(storage);
  if (store.ok === false) return store;
  const project = store.value.data.projects.find(candidate => candidate.id === id);
  if (!project) return { ok: false, reason: 'missing' };
  const duplicateName = name === undefined ? project.name : cleanName(name);
  if (!duplicateName) return { ok: false, reason: 'invalid' };
  return append(store.value, duplicateName, project.scenario);
}

export function deleteCreativeScenarioProject(id: string, storage?: ProjectStorage): CreativeScenarioStorageResult<void> {
  if (!validId(id)) return { ok: false, reason: 'invalid' };
  const store = readStore(storage);
  if (store.ok === false) return store;
  const { projects } = store.value.data;
  const index = projects.findIndex(project => project.id === id);
  if (index < 0) return { ok: false, reason: 'missing' };
  projects.splice(index, 1);
  return commit(store.value, undefined);
}
