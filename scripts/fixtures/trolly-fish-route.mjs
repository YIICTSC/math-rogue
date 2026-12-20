// Uses observed real cargo geometry only; the caller performs genuine input.
export function steerCourier(y,objects){
 const parcel=objects.filter(o=>o.kind===0&&o.x>=18).sort((a,b)=>a.x-b.x)[0];
 return !parcel||Math.abs(y-parcel.y)<=1?0:y<parcel.y?8:4;
}
export function parseCourier(tape){
 return tape.split(';').filter(Boolean).map(s=>{const [x,y,kind,seq]=s.split(',').map(Number);return{x,y,kind,seq};});
}
