import type {IslandMode} from './engine';

export type WinterResidentLedger=Readonly<{version:1; mode:IslandMode; completed:string}>;

export const MAX_MINUTE=100_000_000; // same range as the v1 island clock parser
export const MIN_REAL_YEAR=1969; // includes a western time zone on January 1, epoch minute zero
const MAX_REAL_YEAR=2170; // safe upper bound for that clock range with local civil time
export const PLAY_DAYS_PER_CYCLE=28; // four existing seven-day practice seasons
export const maxIndex=(mode:IslandMode)=>mode==='real'?MAX_REAL_YEAR-MIN_REAL_YEAR:Math.floor(MAX_MINUTE/1440/PLAY_DAYS_PER_CYCLE);
const empty=(mode:IslandMode):WinterResidentLedger=>({version:1,mode,completed:''});

/** Hex bitset, little-endian by nibble. One bit per winter; bounded to <625 chars.
 * A missed winter is not masked by a later completion or a changed system date.
 * A December and its following January/February share one bit.
 */
export function parseWinterResidentLedger(raw:unknown,mode:IslandMode):WinterResidentLedger{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return empty(mode);
  const row=raw as Partial<WinterResidentLedger>,index=maxIndex(mode),limit=Math.floor(index/4)+1;
  if(row.version!==1||row.mode!==mode||typeof row.completed!=='string'||row.completed.length>limit||
    !/^[0-9a-f]*$/.test(row.completed))return empty(mode);
  if(row.completed.length===limit&&parseInt(row.completed[limit-1],16)>=(1<<(index%4+1)))return empty(mode);
  return {version:1,mode,completed:row.completed.replace(/0+$/,'')};
}
