export type RoadPedal='accelerator'|'brake';
/** A press that stops the vehicle never changes gear mid-hold. Make a fresh
 * press after release while stopped to back up. Simultaneous pedals brake. */
export class RoadPedalInput {
 private gas=false;
 private pedal:'brake'|'reverse'|undefined;
 private reverseReady=false;
 private brakeWithGas=false;

 set(button:RoadPedal,pressed:boolean,stopped:boolean){
  if(button==='accelerator'){
   this.gas=pressed;
   if(pressed){
    this.reverseReady=false;
    if(this.pedal)this.brakeWithGas=true;
    if(this.pedal==='reverse')this.pedal='brake';
   }
  }else if(pressed){
   if(this.pedal)return;
   this.pedal=stopped&&this.reverseReady&&!this.gas?'reverse':'brake';
   this.reverseReady=false;
   this.brakeWithGas=this.gas;
  }else if(this.pedal){
   this.reverseReady=this.pedal==='brake'&&stopped&&!this.gas&&!this.brakeWithGas;
   this.pedal=undefined;this.brakeWithGas=false;
  }
 }

 get controls(){return {throttle:this.pedal==='reverse'?-1:this.gas&&!this.pedal?1:0,
  brake:this.pedal==='brake',pressed:this.gas||!!this.pedal};}
 get readyToReverse(){return this.reverseReady;}
 reset(){this.gas=false;this.pedal=undefined;this.reverseReady=false;this.brakeWithGas=false;}
}
