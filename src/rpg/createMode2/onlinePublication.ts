import { CREATE_ACTION_IDS, parseCreateActionPolicy, type CreateActionId, type CreateActionPolicyV1 } from './actionPolicy';
import { parseCreateProjectDefinition } from './projectDefinition';
import { CREATE_PROJECT_MAX_PLAYERS, parseCreateProjectMetadata } from './projectMetadata';

export const ONLINE_PUBLICATION_VERSION = 1;
export const ONLINE_PUBLICATION_MAX_PLAYERS = CREATE_PROJECT_MAX_PLAYERS;
export const ONLINE_PUBLICATION_MAX_BYTES = 1024;
export type OnlineLateJoin = 'join' | 'spectate' | 'closed';
type PublicGenre = 'build' | 'custom';
type PublicMaterials = 'infinite' | 'gather' | 'starter';

export type OnlinePublicationV1 = Readonly<{
  version: typeof ONLINE_PUBLICATION_VERSION;
  availability: 'preview-only';
  title: string;
  genre: PublicGenre;
  materials: PublicMaterials;
  actionPolicy: CreateActionPolicyV1;
  seating: Readonly<{
    minimum: number;
    maximum: number;
    hostCounts: true;
    lateJoin: OnlineLateJoin;
  }>;
}>;

// Publish only options represented by the current restricted v2 trial. Future
// versions must not silently advertise active but unimplemented mechanics.
const previewableActions: ReadonlySet<CreateActionId> = new Set(['blockPlace','blockBreak','itemGather']);
const privateContactOrAddress = /(?:\b[a-z][a-z0-9+.-]*:\/\/|\b(?:www\.|mailto:)|[^\s@]+@[^\s@]+\.[^\s@]+)/i;

function ownData(value: unknown, keys: readonly string[]): Record<string, unknown> | null {
  if(typeof value!=='object'||value===null)return null;
  const proto=Object.getPrototypeOf(value);
  if((proto!==Object.prototype&&proto!==null)||Reflect.ownKeys(value).length!==keys.length)return null;
  const out:Record<string,unknown>=Object.create(null);
  for(const key of keys){
    const descriptor=Object.getOwnPropertyDescriptor(value,key);
    if(!descriptor?.enumerable||!Object.hasOwn(descriptor,'value'))return null;
    out[key]=descriptor.value;
  }
  return out;
}

function parseSeating(value:unknown):OnlinePublicationV1['seating']|null {
  const s=ownData(value,['minimum','maximum','hostCounts','lateJoin']);
  if(!s)return null;
  const {minimum,maximum,hostCounts,lateJoin}=s;
  if(typeof minimum!=='number'||typeof maximum!=='number'||!Number.isSafeInteger(minimum)||!Number.isSafeInteger(maximum)||
    minimum<1||minimum>maximum||maximum>ONLINE_PUBLICATION_MAX_PLAYERS||hostCounts!==true||
    (lateJoin!=='join'&&lateJoin!=='spectate'&&lateJoin!=='closed'))return null;
  return Object.freeze({minimum,maximum,hostCounts,lateJoin});
}

/** Receiver-side informational parser. This value never grants access to a room. */
export function parseOnlinePublication(value:unknown):OnlinePublicationV1|null {
  try {
    const record=ownData(value,['version','availability','title','genre','materials','actionPolicy','seating']);
    if(!record||record.version!==ONLINE_PUBLICATION_VERSION||record.availability!=='preview-only')return null;
    const {title,genre,materials}=record;
    if((genre!=='build'&&genre!=='custom')||
      (materials!=='infinite'&&materials!=='gather'&&materials!=='starter')||
      typeof title!=='string'||title.length>192||privateContactOrAddress.test(title.normalize('NFKC')))return null;
    const seating=parseSeating(record.seating);
    const rawPolicy=ownData(record.actionPolicy,['version','actions']);
    if(!seating||!rawPolicy||!ownData(rawPolicy.actions,CREATE_ACTION_IDS))return null;
    const actionPolicy=parseCreateActionPolicy(rawPolicy);
    if(!actionPolicy||CREATE_ACTION_IDS.some(id=>actionPolicy.actions[id]&&!previewableActions.has(id)))return null;
    const meta=parseCreateProjectMetadata({
      version:1,title,genre,minPlayers:seating.minimum,maxPlayers:seating.maximum,
      timeLimitSeconds:null,description:'',thumbnailKey:null,
    });
    if(!meta)return null;
    const publication={
      version:ONLINE_PUBLICATION_VERSION,availability:'preview-only',title:meta.title,genre,materials,actionPolicy,seating,
    } as const;
    if(new TextEncoder().encode(JSON.stringify(publication)).byteLength>ONLINE_PUBLICATION_MAX_BYTES)return null;
    return Object.freeze(publication);
  } catch {
    return null;
  }
}

/** Call with the explicitly selected saved project's definition, not its storage
 * record, runtime World, or client state. No constructor spreads source records.
 */
export function buildOnlinePublication(input:unknown,lateJoin:OnlineLateJoin='closed'):OnlinePublicationV1|null {
  const definition=parseCreateProjectDefinition(input);
  if(!definition)return null;
  const {metadata,scenario,actionPolicy,raceCourse}=definition;
  if(raceCourse||scenario.rules.goal!==null||scenario.rules.combat!=='off'||metadata.timeLimitSeconds!==null)return null;
  return parseOnlinePublication({
    version:ONLINE_PUBLICATION_VERSION,
    availability:'preview-only',
    title:metadata.title,
    genre:metadata.genre,
    materials:scenario.rules.materials,
    actionPolicy,
    // The host occupies one seat; max 40 means 39 guests, not 40.
    seating:{minimum:metadata.minPlayers,maximum:metadata.maxPlayers,hostCounts:true,lateJoin},
  });
}
