/** A local East / North / Up grid (cells, not a national survey CRS).
 * The engine, saved v1 programs, editor legacy ops, and network cells retain
 * their original East / Up / South layout and origin.
 */
type Cell={x:number;y:number;z:number};
const clean=(n:number)=>n===0?0:n;
export const toWorldXYZ=({x,y,z}:Cell):Cell=>({x,y:clean(-z),z:y});
export const fromWorldXYZ=(x:number,y:number,z:number):Cell=>({x,y:z,z:clean(-y)});
export const formatWorldXYZ=(cell:Cell)=>Object.values(toWorldXYZ(cell)).join(', ');
export const coordinateAliases:Readonly<Record<string,string>>=Object.freeze(Object.assign(Object.create(null),{
  worldXYZ:'pos', relativeXYZ:'relative', northY:'z', heightZ:'y', sizeXYZ:'pos',
}));
