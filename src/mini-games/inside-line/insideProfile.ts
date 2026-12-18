export const INSIDE_ICONS=['🐱','🐶','🐼','🦊','🐧','🐸','🐰','🐻','🌟','🌈','🍉','🚀'] as const;
export const INSIDE_ART_PACKS=['cool','emo','style','anime'] as const;
export type InsideArtPack=typeof INSIDE_ART_PACKS[number];
export const INSIDE_ART_COUNT=16;
export function insideArtIcon(id:string|undefined){
 const matched=id?.match(/^(cool|emo|style|anime)-(0[1-9]|1[0-6])$/);
 return matched?{pack:matched[1] as InsideArtPack,slot:Number(matched[2])-1}:undefined;
}
export const MAX_INSIDE_PHOTO_LENGTH=1500;
export type InsideProfile={name:string;icon:string;photo?:string};
export function cleanInsideProfile(raw:unknown):InsideProfile{
 const p=(raw&&typeof raw==='object'?raw:{}) as Partial<InsideProfile>;
 const name=typeof p.name==='string'?Array.from(p.name.slice(0,96).normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim()).slice(0,16).join(''):'';
 const icon=typeof p.icon==='string'&&insideArtIcon(p.icon)?p.icon:INSIDE_ICONS.find(v=>v===p.icon)??INSIDE_ICONS[0];
 const photo=typeof p.photo==='string'&&p.photo.length<=MAX_INSIDE_PHOTO_LENGTH&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(p.photo)?p.photo:undefined;
 return {name,icon,...(photo?{photo}:{})};
}
export function insideInviteFromSearch(search:string){
 const query=new URLSearchParams(search);
 const value=query.get('inside')?.toUpperCase();
 return [...query].length===1&&value&&/^[2-9A-HJ-NP-Z]{10}$/.test(value)?value:undefined;
}
export function insideEntryFromSearch(search:string):{inviteCode?:string}|undefined{
 const inviteCode=insideInviteFromSearch(search);
 if(inviteCode)return {inviteCode};
 const query=new URLSearchParams(search);
 return [...query].length===1&&query.get('play')==='inside-line'?{}:undefined;
}
export function buildInsideInvite(href:string,code:string){
 const url=new URL(href);url.search='';url.hash='';url.searchParams.set('inside',code);return url.href;
}
