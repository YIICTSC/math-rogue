// A low-altitude, forward-scrolling ground pass. Perspective is computed in
// CPU space and drawn in painter's order, not by scaling a flat sky texture.
// Everything between the pilot and a collision still comes from OrbitLayer.
type View={w:number;h:number;skyWidth:number;skyHeight:number;horizon:number}
type Camera={returning:boolean;tick:number;x:number;y:number;lowPower:boolean;coast:boolean}
type P=[number,number]
type XYZ=[number,number,number]
const hash=(n:number)=>{const s=Math.sin(n*12.782+13.11)*358.125;return s-Math.floor(s)}
const wrap=(n:number,d:number)=>((n%d)+d)%d
export function renderSurface(ctx:CanvasRenderingContext2D,V:View,c:Camera){
  const {w,h,horizon,skyWidth:W,skyHeight:H}=V
  const {tick,x,y,coast,lowPower}=c
  const t=tick/60,travel=.616*t,alt=.69+(.62-y)*.08
  const drift=(x-.5)*.19
  const origin=w/2
  const point=(u:number,v:number,z:number):P=>[origin+W*(u-drift)/z,horizon+H*(alt-v)/z]
  const path=(ink:string,ps:P[])=>{
    ctx.beginPath()
    for(const [ax,ay] of ps)ctx.lineTo(ax,ay)
    ctx.closePath();ctx.fillStyle=ink;ctx.fill()
  }
  const shape=(ink:string,...ps:XYZ[])=>path(ink,ps.map(p=>point(...p)))
  const strip=(ink:string,u:number,r:number,a:number,b:number,v=0)=>
    shape(ink,[u-r,v,a],[u+r,v,a],[u+r,v,b],[u-r,v,b])
  const shadow=(u:number,z:number,r:number,color:string)=>{
    const [ax,ay]=point(u,0,z)
    ctx.fillStyle=color;ctx.beginPath()
    ctx.ellipse(ax,ay,W*r/z,H*.05*r/z,0,0,Math.PI*2)
    ctx.fill()
  }
  function block(u:number,v:number,z:number,rx:number,rh:number,rz:number,roof:string,face:string,shade:string){
    const a=z-rz,b=z+rz,l=u-rx,r=u+rx,top=v+rh
    if(u<drift)shape(shade,[r,v,a],[r,v,b],[r,top,b],[r,top,a])
    else shape(shade,[l,v,b],[l,v,a],[l,top,a],[l,top,b])
    shape(face,[l,v,a],[r,v,a],[r,top,a],[l,top,a])
    if(top<alt)shape(roof,[l,top,a],[r,top,a],[r,top,b],[l,top,b])
    else if(v>alt)shape(shade,[l,v,a],[r,v,a],[r,v,b],[l,v,b])
  }
  function shrine(u:number,z:number,i:number){
    const large=i%3===0
    shape('#122d4166',[u-.31,0,z-.22],[u+.29,0,z-.22],[u+.68,0,z+.24],[u+.32,0,z+.36],[u-.28,0,z+.21])
    shadow(u,z,.36,'#102b4361')
    block(u,0,z,.3,.065,.21,'#fffbd5','#bec9d6','#7488a2')
    if(large){
      const top=1.05+.55*hash(i)
      block(u,.06,z,.19,top,.14,'#fffce4','#fff7e7','#8a9cb5')
      block(u,.065,z-.14,.047,top*.85,.015,'#98dfeb','#3386a7','#264561')
      block(u,top-.16,z,.24,.08,.18,'#ffc473','#f8da92','#95634a')
      block(u,top+.06,z,.14,.17,.12,'#fffdea','#e8f2ff','#7499ae')
    }else if(i%3===1){
      // A squat cantilevered way station with cobalt observation glass.
      block(u,.06,z,.18,.13,.15,'#dce9e7','#334f69','#19283a')
      block(u,.13,z,.23,.18,.16,'#f5ebcf','#4d92a5','#215679')
      for(const s of [-.19,0,.19])block(u+s,.12,z-.16,.014,.21,.023,'#efeacf','#fffee9','#8b97a3')
      block(u,.30,z,.29,.055,.2,'#e4dfcb','#fffbea','#8c9aa4')
      block(u,.35,z,.14,.07,.09,'#ffdf92','#fab062','#c77754')
    }else{
      const size=.65
      for(const s of [-1,1]){
        block(u+s*.18,.06,z,.049,size,.08,'#fbfce2','#fff3dd','#8e9db7')
        block(u+s*.18,.08,z-.08,.02,size*.75,.012,'#a9fffb','#395578','#26415b')
      }
      block(u,size,z,.28,.075,.135,'#fffce7','#edf1f9','#798fae')
      block(u,size+.07,z,.18,.05,.11,'#ffe697','#fbd089','#916344')
    }
  }
  function island(u:number,z:number,seed:number){
    const r=.31+hash(seed)*.40,peak=.41+hash(seed+3)*.72
    const rock=['#556378','#887776','#a78065','#caa180','#eccd9d']
    shadow(u,z,r*1.18,'#bbfffacd')
    shadow(u,z,r*1.08,'#367486ab')
    const count=lowPower?5:9,lean=(hash(seed+42)-.5)*.58
    const edge=(i:number,j:number)=>{
      const a=i/count,top=j/3
      const cx=(a*2-1)*(1-top*.19)+lean*top+(hash(seed+i+45*j)-.5)*.12
      return point(u+r*cx,peak*top*(.73+.23*hash(seed+i+8)),z-.15*Math.sin(Math.PI*a))
    }
    for(let i=0;i<count;i++){
      const shadowA=edge(i,0),shadowB=edge(i+1,0)
      const rx=(shadowA[0]+shadowB[0])/2
      path('#15495a66',[shadowA,shadowB,[rx+7,shadowA[1]+.13*H/z],[rx-6,shadowA[1]+.11*H/z]])
      for(let j=0;j<3;j++){
        const l=edge(i,j),a=edge(i,j+1),b=edge(i+1,j+1),q=edge(i+1,j)
        const shade=Math.min(4,Math.floor(3*hash(i+seed+j*31)+i/count*1.8))
        path(rock[shade],[l,a,b,q])
        path(j===1?'#5a395749':'#29384933',[l,b,q])
      }
      const a=edge(i,3),b=edge(i+1,3),ridge=point(u+r*lean,peak,z+.2)
      path(i%2?'#82af61':'#a7ce6b',[a,b,ridge])
      path('#577740',[a,b,[b[0],b[1]+.04*H/z],[a[0],a[1]+.035*H/z]])
    }
  }
  ctx.clearRect(0,0,w,h)
  const floor=ctx.createLinearGradient(0,horizon,0,h)
  floor.addColorStop(0,coast?'#81dfee5c':'#a3c88b35')
  floor.addColorStop(.22,coast?'#0160b754':'#3c903a38')
  floor.addColorStop(.75,coast?'#08778744':'#405b454c')
  floor.addColorStop(1,coast?'#132e57b8':'#1239379f')
  ctx.fillStyle=floor;ctx.fillRect(0,horizon,w,h-horizon)
  // A broad, low contrast column of sunlight, with moving wave crests.
  if(coast){
    const light=ctx.createLinearGradient(w*.55,0,w,0)
    light.addColorStop(0,'#fffbbc00');light.addColorStop(.45,'#fffbbc31');light.addColorStop(1,'#fffbbc00')
    ctx.fillStyle=light;ctx.fillRect(w*.55,horizon,w*.45,h-horizon)
    for(let i=0;i<(lowPower?124:310);i++){
      const f=wrap(hash(i*7)*1.1+t*.123,1.1)
      const d=f*f
      const u=(hash(i+270)-.5)*1.32
      const px=origin+w*(u*(.86+d*.54)-drift*d*.65+Math.sin(i*11+t*.9)*.016)
      const py=horizon+d*(h-horizon)
      const len=w*(.001+(.005+d*.033)*(.25+hash(i+16)))
      const thick=.35+H*(.0006+d*.004)
      const glare=Math.abs(px-w*(.705+d*.12))<w*(.035+.14*d)
      const ink=glare?'#fff9dcaa':i%5===0?'#03437649':i%3===0?'#e4fff995':'#99fafa69'
      path(ink,[[px-len,py],[px+len*.25,py-thick],[px+len,py],[px-len*.4,py+thick*.48]])
    }
  }else{
    // Thin terraces and the articulated white survey road fan out from
    // the same vanishing point as the far entrance.
    for(let i=0;i<(lowPower?55:125);i++){
      const z=.42+wrap(6.8*hash(i+23)-travel,6.8)
      const u=(i%2?1:-1)*(.34+hash(i+113)*2)
      strip(i%3?'#faff854c':'#115a3048',u,.004+hash(3*i)*.02,z,z+.04+hash(8*i)*.22)
    }
    strip('#4f7164',0,.243,.22,13)
    strip('#d9c9ad',0,.223,.22,13)
    strip('#849293',0,.195,.22,13)
    for(const s of [-1,1])strip('#fff5da',s*.177,.008,.22,13)
    for(let i=0;i<24;i++){
      const z=.26+wrap(i*.39-travel,9.36)
      strip('#ffe7a3',0,.006,z,z+.18)
      strip('#52687499',0,.2,z+.17,z+.18)
    }
  }
  // A beacon spur opens to the right of the cove / left of the road.
  // Its bend mirrors together with the physical relay on the boss legs.
  if(tick>=462&&tick<875){
    const n=(coast?1:-1)*(c.returning?-1:1)
    const spur=(d:number)=>n*(.02+.33*Math.sin(Math.min(1,(d-.4)/3)*Math.PI*.65))
    ctx.globalAlpha=Math.min(1,(tick-462)/75,(875-tick)/84)
    for(let j=0;j<22;j++){
      const a=.53+j*.22,b=a+.22
      const u=spur(a),v=spur(b),r=coast?.018:.087
      shape(coast?'#97ffeead':'#cfb796',[u-r,0,a],[u+r,0,a],[v+r,0,b],[v-r,0,b])
      if(!coast)shape('#6e8590',[u-r*.74,0,a],[u+r*.74,0,a],[v+r*.74,0,b],[v-r*.74,0,b])
      if(j%2===1)strip('#fff9bc',u,.014,a,a+.09)
    }
    ctx.globalAlpha=1
  }
  // Side scenery stays outside the playable lane. The last bend deliberately
  // opens into a wide bay / sunny meadow in the final seconds of the flight.
  for(let i=16;i>=0;i--){
    const z=2.15+i*.63-travel
    if(z<.62||z>9)continue
    const sign=i%2?1:-1
    const u=sign*(coast?1.46+hash(i+10)*.3:.92+hash(i+10)*.5)
    ctx.globalAlpha=Math.min(1,(9-z)/4,(z-.62)*2)
    if(coast)island(u,z,i+18)
    else shrine(u,z,i)
  }
  ctx.globalAlpha=1
}
