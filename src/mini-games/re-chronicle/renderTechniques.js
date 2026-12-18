// Effects are driven by the same age, position, facing and attack radius as combat.
import { CHRONICLE_TECHNIQUES } from './chronicleCombat';

const hues={line:0xbaebff,arc:0x8ef9cc,cut:0xffcb83,bloom:0xc8a9ff,guard:0xffeba2};
const glints=0xfff7e2;
export function drawChronicleTechnique(r,combat,motion){
  const cast=combat?.cast, technique=cast&&CHRONICLE_TECHNIQUES[cast.id];
  if(!technique)return;
  const {x,y,face,age,fromX,fromY,gravity}=cast,{kind,life,range}=technique;
  const main=technique.color??hues[kind], fade=Math.max(.18,Math.min(1,1-age/life));
  const fx=r.fx.style({blend:'add',lit:false,z:.33});
  if(kind==='line'||kind==='arc'){
    const tail=motion?Math.min(27,Math.abs(x-fromX)):8;
    fx.band(x,y,x-tail*face,y+(kind==='arc'?3*gravity:0),6,1,main,fade*.72);
    fx.star(x,y,kind==='arc'?8:6,glints,.91,1);
    if(kind==='arc')fx.ring(x,y,9,2,main,fade*.8);
    if(motion)for(let i=1;i<=3;i++)fx.rect(x-i*7*face,y+((age+i*4)%7-3)*2,2,1,main,fade*.66);
  }else if(kind==='cut'){
    const extent=Math.max(15,range*(cast.triggered?1:.54)), origin=fromY;
    const a=fromX+extent*.19*face, b=fromX+extent*.52*face, c=fromX+extent*face;
    fx.band(a,origin-13,b,origin-15,2,5,main,.7*fade);
    fx.band(b,origin-15,c,origin,5,1,main,.85*fade);
    fx.band(c,origin,b,origin+13,1,5,glints,.75*fade);
    fx.band(b,origin+13,a,origin+8,5,1,main,.63*fade);
    if(cast.triggered)fx.star(c,origin,6,glints,.79*fade,1);
  }else if(kind==='bloom'){
    const size=cast.triggered?range:Math.min(range,17+age*3);
    fx.ring(x,y,size,2,main,.68*fade);
    fx.ring(x,y,size*.71,2,glints,.54*fade);
    for(let i=0;i<6;i++){
      const theta=i*Math.PI/3+(motion?age*.013:0);
      const cx=x+size*Math.cos(theta),cy=y+size*Math.sin(theta);
      fx.star(cx,cy,5,main,fade*.87,1);
    }
  }else if(kind==='guard'){
    const radius=range||32;
    fx.ring(x,y,radius,2,main,.82*fade);
    for(const s of [-1,1])fx.star(x+s*radius*.72,y-radius*.72,5,glints,.8*fade,1);
  }
}
