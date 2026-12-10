/** New tiers fit within the old stand's footprint and never affect collision. */
const COLUMNS=3, SPACING=.219;
export const FOSSIL_HIGH_SHELF={
 width:.69,depth:.204,z:-.225,top:.224,thickness:.027,supportX:.284,supportWidth:.036,supportDepth:.045,
} as const;
export const FOSSIL_TOP_SHELF={
 width:.69,depth:.192,z:-.225,top:.454,thickness:.022,supportX:.332,supportWidth:.021,supportDepth:.034,
} as const;
export function fossilShelfPose(total:number,index:number){
 const mini=total>1,row=Math.floor(index/COLUMNS);
 const rowCapacity=Math.min(COLUMNS,total-row*COLUMNS),column=index-row*COLUMNS;
 const shelf=row===0?undefined:row===1?FOSSIL_HIGH_SHELF:FOSSIL_TOP_SHELF;
 return {
  x:mini?(column-(rowCapacity-1)*.5)*SPACING:0,
  y:shelf?shelf.top+.001:0,
  z:shelf?.z??-.015,
  uniformLimit:mini?(row===2?.174:.20):null,
 };
}
