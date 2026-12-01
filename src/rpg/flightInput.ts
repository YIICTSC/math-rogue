/** Double tap is edge-triggered; auto-repeat or a continuously held stick never retriggers it. */
export const FLIGHT_TAP_MS=350;
export const FLIGHT_VERTICAL_REPEAT_MS=65;
export class ForwardFlightTap {
 private held=false;
 private lastTap=-Infinity;
 active=false;
 update(forward:boolean,now:number){
  if(forward===this.held)return this.active;
  this.held=forward;
  if(!forward){this.active=false;return false;}
  this.active=now-this.lastTap<=FLIGHT_TAP_MS;
  this.lastTap=this.active?-Infinity:now;
  return this.active;
 }
 reset(){this.held=false;this.active=false;this.lastTap=-Infinity;}
}
