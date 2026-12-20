// Deterministic choices from visible motion, never writes runtime state.
export function steerTide(x,y,burst,light,goal){
 if(burst)return 0;
 if(!light){
  if(y<40)return 2|16;
  return x<goal?2|32:0;
 }
 const targetY=light.y-8,offset=x-light.x,dx=Math.abs(offset),side=offset>0?1:2;
 if(y<targetY-3)return side|16;
 if(dx>11&&y>=targetY-1)return side|32;
 if(y>targetY+5&&dx>4)return side|32;
 if(y>targetY+5)return (offset>0?1:2)|32;
 // Cross within touching distance under normal drift. Touch does not require color.
 return side;
}
