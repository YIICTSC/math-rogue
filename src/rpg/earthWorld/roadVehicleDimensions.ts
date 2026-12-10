/** Geometry is authored in metres (one Earth block is one metre). These
 * are visual dimensions, not the deliberately simpler road-cell collider. */
export const EARTH_COUPE_DIMENSIONS={length:4.08,width:1.74,height:1.395,wheelbase:2.435} as const;
export const EARTH_COUPE_WHEEL_RADIUS=.302;
export const EARTH_COUPE_AXLES=[-EARTH_COUPE_DIMENSIONS.wheelbase/2,EARTH_COUPE_DIMENSIONS.wheelbase/2] as const;

export function earthVehicleLampPosition(kind:'road'|'buggy'){
 return kind==='buggy'?{front:.56,height:.49}:{front:1.99,height:.60};
}
