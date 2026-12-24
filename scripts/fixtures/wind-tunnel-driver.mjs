import assert from 'node:assert/strict';

export const tunnelSave='learning-rogue:windtunnel-weather-courier:v1';
export const tunnelButtons={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'KeyZ',32:'KeyX',64:'Escape'};
export const tunnelFields=['phase','age','x','y','velocity','shields','mask','points','charge','guard','event','serial','active','trim','motor','passed','needed','finish','left','wind','room','front','ring1x','ring1y','ring2x','ring2y','ring3x','ring3y'];
export const captureRecipe={frames:50,preLaunch:0,intendedWidth:256,intendedHeight:128,locale:'HIRAGANA',palette:'pocket',
 sha256:'78ea1fe9a4cddde77b126b2980271d248506eda1fbcd49b88b65bc6e1375c16d',
 state:{phase:0,active:1,passed:1,mask:1,shields:3,room:8,x:20572,y:7610,velocity:50}};

// Standard physical key commands generated from a look-ahead pilot. The browser proof feeds only
// input, never sets engine pixels or simulation memory. The five-frame hold pulses use normal keys.
export function flightPlan(core,stage=0,short=true,afterWait=0,holdFrames=5){
 core.tunnel_begin(stage,+short,1);
 for(let i=0;i<afterWait;i++)core.tunnel_tick(0);
 const g=core.tunnel_get,plan=[];
 for(let i=0,button=0;i<480&&!g(0);i++){
  if(i%holdFrames===0){
   const x=g(2)/256,y=g(3)/256,v=g(4)/256,look=Math.floor(x+7);
   const middle=x=>(core.tunnel_wall(x,0)+core.tunnel_wall(x,1))/512;
   let t=middle(look);
   for(let k=0;k<g(16);k++){
    const rx=g(22+k*2),ry=g(23+k*2),d=Math.abs(rx-look);
    if(d<24)t+=(ry-middle(rx))*(24-d)/24;
   }
   button=(i===0||y+v*9>t)?32:0;
  }
  plan.push(button);core.tunnel_tick(button);
 }
 assert.equal(g(0),1,'the flight plan must physically clear');
 return plan;
}
