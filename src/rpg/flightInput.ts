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

// Physical WASD keys still work with Shift, Caps Lock and non-Latin input.
const physicalMoveKey: Readonly<Record<string,string>> = {
 KeyW:'w', KeyA:'a', KeyS:'s', KeyD:'d', ArrowUp:'arrowup', ArrowLeft:'arrowleft', ArrowDown:'arrowdown', ArrowRight:'arrowright',
};
export function rpgMoveKey({code,key}: Pick<KeyboardEvent,'code'|'key'>) {
 return Object.hasOwn(physicalMoveKey,code)?physicalMoveKey[code]:key.toLowerCase();
}
