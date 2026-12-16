/** Portable, presentation-only project data. Room authorization is separate. */
export const CREATE_PROJECT_MAX_PLAYERS = 40;
export const CREATE_PROJECT_GENRES = ['build','race','survival','arena','team','cooperative','custom'] as const;
type Genre = typeof CREATE_PROJECT_GENRES[number];
type Item = Record<string, unknown>;
export type CreateProjectMetadata = Readonly<{
  version:1; title:string; description:string; thumbnailKey:string | null; genre:Genre;
  minPlayers:number; maxPlayers:number; timeLimitSeconds:number | null;
}>;
const genres: ReadonlySet<string> = new Set(CREATE_PROJECT_GENRES);
const forbidden = /[\p{Cc}\p{Bidi_Control}]/u;
/** The key is a manifest ID, never a URL or path; the UI resolves it using its trusted manifest. */
const thumbnailId = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const fields = new Set(['version','title','description','thumbnailKey','genre','minPlayers','maxPlayers','timeLimitSeconds']);
function label(value:unknown,max:number,allowEmpty=false):string|null {
  if(typeof value!=='string'||value.length>max*4)return null;
  const normalized=value.trim().normalize('NFC');
  return (allowEmpty||normalized.length>0)&&Array.from(normalized).length<=max&&!forbidden.test(normalized)
    ? normalized : null;
}
function integer(value:unknown,min:number,max:number):value is number {
  return typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;
}
export function parseCreateProjectMetadata(raw:unknown):CreateProjectMetadata|null {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const src=raw as Item;
  const keys=Object.keys(src);
  if(keys.length!==fields.size||keys.some(key=>!fields.has(key))||src.version!==1)return null;
  const title=label(src.title,48),description=label(src.description,160,true);
  const {thumbnailKey,genre,minPlayers,maxPlayers,timeLimitSeconds}=src;
  if(title===null||description===null||
    (thumbnailKey!==null&&(typeof thumbnailKey!=='string'||!thumbnailId.test(thumbnailKey)))||
    (typeof genre!=='string'||!genres.has(genre))||
    !integer(minPlayers,1,CREATE_PROJECT_MAX_PLAYERS)||!integer(maxPlayers,minPlayers,CREATE_PROJECT_MAX_PLAYERS)||
    (timeLimitSeconds!==null&&!integer(timeLimitSeconds,10,7200)))return null;
  return Object.freeze({version:1,title,description,thumbnailKey:typeof thumbnailKey==='string'?thumbnailKey:null,genre:genre as Genre,minPlayers,maxPlayers,timeLimitSeconds:typeof timeLimitSeconds==='number'?timeLimitSeconds:null});
}
