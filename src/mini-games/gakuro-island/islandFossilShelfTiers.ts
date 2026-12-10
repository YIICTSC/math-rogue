/** New tier fits within the old stand's footprint; it never affects collision. */
const COLUMNS=3, SPACING=.219;
export const FOSSIL_HIGH_SHELF={
  width:.69, depth:.204, z:-.225, top:.224, thickness:.027,
} as const;
export function fossilShelfPose(total:number,index:number){
 const mini=total>1,split=total>COLUMNS,upper=split&&index>=COLUMNS;
 const rowCapacity=split?(upper?total-COLUMNS:COLUMNS):total;
 const column=upper?index-COLUMNS:index;
 return {
  x:mini?(column-(rowCapacity-1)*.5)*SPACING:0,
  y:upper?FOSSIL_HIGH_SHELF.top+.001:0,
  z:upper?FOSSIL_HIGH_SHELF.z:-.015,
  uniformLimit:mini ? .20 : null,
 };
}
