import {BIOMES} from './content';
import {yardRooms} from './plot';
import {note,type Adventure,type Garden} from './state';
import {addressKey,townAt,type Address} from './world';

export const CITY_HOME_ID='player-home';
export type CityLandAction={type:'city-land-buy';town:string;quote:number;revision:number};
export const cityLandPrice=(s:Adventure)=>45+BIOMES[townAt(s.location).biome].risk*7;
export const cityDwelling=(s:Adventure)=>s.workshop[addressKey(s.location)];

/** All pre-existing homes already carry land rights. A newly purchased lot
 * starts with no assumed house; its actual roofed rooms determine the marker. */
export function cityHomeBuilt(s:Adventure){
 const home=cityDwelling(s);
 return !!home&&(!home.cityLand||yardRooms(home).some(room=>room.roofHeight!==null&&room.boundary.some(id=>home.walls?.[id]?.kind==='door')));
}

export function validCityLand(home:Garden,key:string,s:Adventure,validAddress:(address:Address)=>boolean){
 if(home.cityLand===undefined)return true;
 const place=s.knownTowns[key];
 return home.cityLand===true&&!!place&&validAddress(place)&&addressKey(place)===key;
}
export function cityLandReady(s:Adventure){
 const town=addressKey(s.location),place=s.knownTowns[town];
 return !!place&&addressKey(place)===town&&!cityDwelling(s)
   &&!s.delve&&!s.regionExpedition&&s.fallenAt===null&&s.gold>=cityLandPrice(s);
}
/** One purchase, one address. Existing houses and other towns are never
 * overwritten; every subsequent edit uses the ordinary validated yard actions. */
export function buyCityLand(s:Adventure,action:CityLandAction){
 if(action.town!==addressKey(s.location)||action.revision!==s.revision||action.quote!==cityLandPrice(s)||!cityLandReady(s))return false;
 s.gold-=action.quote;
 s.workshop[action.town]={cityLand:true,level:1,planted:[]};
 note(s,['土地の利権を購入した。床・壁・扉を組み合わせて自由な住まいを建てよう。','Land rights acquired. Build your own home with floors, walls and doors.','とちを かった。ゆか、かべ、とびらを つかって すまいを つくろう。'],'good');
 return true;
}
