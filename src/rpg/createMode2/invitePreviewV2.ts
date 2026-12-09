import {parseInvitePreview, type InvitePreviewV1} from './invitePreviewData';

export const MAX_INVITE_PREVIEW_V2_PLAYERS = 40;
export type InvitePreviewV2Status = 'preparing'|'open'|'full'|'closed';
export type InvitePreviewV2 = Readonly<Omit<InvitePreviewV1,'version'|'status'> & {
  version:2;
  /** Number of occupied player seats, including the host while the room is active. */
  players:number;
  status:InvitePreviewV2Status;
}>;
type ViewLanguage = 'JAPANESE'|'HIRAGANA'|'ENGLISH';
export type InvitePreviewV2Display = Readonly<{
  preview:InvitePreviewV2;
  seatsLabel:string;
  statusLabel:string;
  remainingSeats:number;
  canJoin:boolean;
}>;

const keys=['version','name','kind','players','capacity','status','rules'] as const;
type Fields = Record<typeof keys[number],unknown>;
function publicFields(input:unknown):Fields|null {
  if(input===null||typeof input!=='object')return null;
  const prototype=Object.getPrototypeOf(input);
  if((prototype!==null&&prototype!==Object.prototype)||Reflect.ownKeys(input).length!==keys.length)return null;
  const fields=Object.create(null) as Fields;
  for(const key of keys){
    const property=Object.getOwnPropertyDescriptor(input,key);
    if(!property?.enumerable||!Object.hasOwn(property,'value'))return null;
    fields[key]=property.value;
  }
  return fields;
}

/** V2 preview data only, not authority to join or a compatibility coercion.
 * Existing V1 parser and UI stay capped at 24; V1 payloads are not V2.
 */
export function parseInvitePreviewV2(input:unknown):InvitePreviewV2|null {
  try {
    const fields=publicFields(input);
    if(!fields||fields.version!==2)return null;
    const {players,capacity,status}=fields;
    if(typeof players!=='number'||typeof capacity!=='number'||
      !Number.isSafeInteger(players)||!Number.isSafeInteger(capacity)||
      capacity<1||capacity>MAX_INVITE_PREVIEW_V2_PLAYERS||players<0||players>capacity||
      (status!=='preparing'&&status!=='open'&&status!=='full'&&status!=='closed'))return null;
    if((status!=='closed'&&players===0)||(status==='open'&&players===capacity)||(status==='full'&&players!==capacity))return null;

    // Use exactly the same common public metadata, item and text validation as V1.
    // V2's counts and status never cross the V1 side of this component boundary.
    const common=parseInvitePreview({
      version:1,name:fields.name,kind:fields.kind,rules:fields.rules,players:1,capacity:1,status:'full',
    });
    if(!common)return null;
    return Object.freeze({version:2,name:common.name,kind:common.kind,rules:common.rules,players,capacity,status});
  }catch{
    return null;
  }
}

const statusCopy={
  preparing:['開催準備中','Getting ready','かいさい じゅんびちゅう'],
  open:['参加受付中','Open to join','さんか うけつけちゅう'],
  full:['満室','Room full','まんしつ'],
  closed:['開催終了','Ended','かいさい しゅうりょう'],
} as const;

/** Convenience for a future preview surface. A network admission check must still
 * revalidate room availability, identity, version and occupancy before joining. */
export function getInvitePreviewV2Display(input:unknown,language:ViewLanguage='JAPANESE'):InvitePreviewV2Display|null {
  const preview=parseInvitePreviewV2(input);
  if(!preview)return null;
  const lang=language==='ENGLISH'?1:language==='HIRAGANA'?2:0;
  const canJoin=preview.status==='open';
  return Object.freeze({
    preview,
    seatsLabel:preview.players+' / '+preview.capacity,
    statusLabel:statusCopy[preview.status][lang],
    remainingSeats:canJoin?preview.capacity-preview.players:0,
    canJoin,
  });
}
