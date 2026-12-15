import {PROTAGONISTS} from '../../three/protagonistCatalog'
import type {Flight} from './flight'

export const albumPilots=PROTAGONISTS.filter(h=>/^(high-school|magic)-/.test(h.id))
export const albumFeats=['starlight','cartographer','ace','extreme','mixed','secret'] as const
export type AlbumFeat=typeof albumFeats[number]
export type Postcard=`pilot:${string}`|`feat:${AlbumFeat}`
export const pilotPostcard=(id:string):Postcard=>`pilot:${id}`
export const featPostcard=(id:AlbumFeat):Postcard=>`feat:${id}`
export const allPostcards:readonly Postcard[]=[...albumPilots.map(h=>pilotPostcard(h.id)),...albumFeats.map(featPostcard)]
const valid=new Set<string>(allPostcards)
export function cleanPostcards(raw:unknown):Postcard[]{
  if(!Array.isArray(raw))return []
  return [...new Set(raw.slice(0,allPostcards.length*4).filter((x):x is Postcard=>typeof x==='string'&&valid.has(x)))]
}
export function postcardsFor(r:Flight):Postcard[]{
  const won:Postcard[]=valid.has(pilotPostcard(r.pilot))?[pilotPostcard(r.pilot)]:[]
  const routeSet=new Set(r.book.path.map(p=>p.route))
  if(r.stars>=40)won.push(featPostcard('starlight'))
  if((r.book.finds??[]).filter(route=>routeSet.has(route)).length>=4)won.push(featPostcard('cartographer'))
  if(r.difficulty==='hard')won.push(featPostcard('ace'))
  if(r.difficulty==='extreme')won.push(featPostcard('extreme'))
  if(r.book.path.some(({op,mix})=>op==='mix'&&['add','sub','mul','div'].every(k=>mix.includes(k as typeof mix[number]))))won.push(featPostcard('mixed'))
  if(routeSet.has('mist')||routeSet.has('flare'))won.push(featPostcard('secret'))
  return won
}
