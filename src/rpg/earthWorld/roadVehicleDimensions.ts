/** Geometry is authored in metres (one Earth block is one metre). These
 * are visual dimensions, not the deliberately simpler road-cell collider. */
export const EARTH_COUPE_DIMENSIONS={length:4.08,width:1.74,height:1.395,wheelbase:2.435} as const;
export const EARTH_COUPE_WHEEL_RADIUS=.302;
export const EARTH_COUPE_AXLES=[-EARTH_COUPE_DIMENSIONS.wheelbase/2,EARTH_COUPE_DIMENSIONS.wheelbase/2] as const;

// Reference envelope: Yamaha YXZ1000R (123.9 × 64.4 × 68 in, 90.6 in wheelbase).
// The game vehicle is an original unbranded open-frame design.
export const EARTH_BUGGY_DIMENSIONS={length:3.147,width:1.636,height:1.727,wheelbase:2.3} as const;
export const EARTH_BUGGY_WHEEL_RADIUS=.368;
export const EARTH_BUGGY_DRIVER_SEAT={x:.351,y:.747,z:.227} as const;
export const EARTH_BUGGY_AXLES=[-EARTH_BUGGY_DIMENSIONS.wheelbase/2,EARTH_BUGGY_DIMENSIONS.wheelbase/2] as const;
export const EARTH_BUGGY_LAMP={front:1.48,height:.747} as const;

export function earthVehicleLampPosition(kind:'road'|'buggy'){
 return kind==='buggy'?EARTH_BUGGY_LAMP:{front:1.99,height:.60};
}
