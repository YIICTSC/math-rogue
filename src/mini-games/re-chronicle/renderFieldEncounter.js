import {drawLocalForm} from './renderFieldEcology';
import {ECO_FORMS} from './fieldEcology';
import { FIELD_SPECIES } from './fieldEncounter';
import { FIELD_ITEMS } from './fieldEquipment';
const dark=0x202031, light=0xfff6cc;
export function drawFieldEncounter(r,g,motion){
  const f=g.field;if(!f)return;
  const ink=r.batch.style({z:.36,lit:true}), fx=r.fx.style({blend:'add',lit:false,z:.34});
  const on=(x,y)=>x>g.camera-42&&x<g.camera+g.viewWidth+42&&y>g.cameraY-44&&y<g.cameraY+407;
  for(const m of f.mobs){
    if(!m.hp||!on(m.x,m.y))continue;
    const s=FIELD_SPECIES[m.kind],x=Math.round(m.x),y=Math.round(m.y),k=m.face,c=m.stagger?light:m.form?ECO_FORMS[m.form].tint:s.tint;
    const poly=(points,color)=>ink.poly(points.map(([a,b])=>[x+k*a,y+b]),color);
    const dot=(a,b,z,color)=>ink.rect(x+k*a-z/2,y+b,z,z,color);
    const line=(a,b,h,j,w,col)=>ink.line(x+k*a,y+b,x+k*h,y+j,w,col);
    const stride=motion?Math.round(Math.sin(m.clock*.2)*2):0;
    if(m.form&&drawLocalForm(m.form,{poly,dot,line,k:stride,c,clock:m.clock})){
      // Local silhouettes use the same footprint and telegraph overprint below.
    }else if(m.kind==='nibkin'){
      poly([[-11,-8],[-7,-17],[1,-21],[10,-11],[9,-5],[0,-2]],dark);
      poly([[-9,-12],[-3,-18],[8,-12],[4,-7],[-5,-6]],c);
      poly([[4,-17],[16,-20],[10,-12],[7,-10]],light);
      line(-5,-5,-10-stride,-1,3,c);line(3,-5,7+stride,-1,3,c);dot(3,-14,2,dark);
    }else if(m.kind==='foldhare'){
      poly([[-12,-3],[-11,-13],[-3,-20],[10,-14],[14,-5],[3,-2]],c);
      poly([[0,-17],[-6,-31],[-1,-34],[7,-17]],light);
      poly([[4,-17],[6,-36],[10,-35],[10,-16]],c);
      poly([[-11,-12],[-16,-17],[-17,-9]],light);
      line(-9,-10,-1,-5,2,dark);line(1,-2,7+stride,-1,3,light);dot(8,-13,2,dark);
    }else if(m.kind==='wisp'){
      poly([[-14,-10],[-10,-21],[-1,-28],[8,-24],[14,-11],[8,-6],[-5,-6]],dark);
      poly([[-11,-12],[-8,-20],[0,-25],[8,-19],[11,-11]],c);
      line(-10,-9,9,-9,2,light);
      for(const a of [-7,-1,6])line(a,-7,a+stride,1+(a===-1?4:0),2,c);
      dot(4,-18,2,light);
    }else if(m.kind==='bellback'){
      poly([[-18,-5],[-15,-21],[-8,-27],[4,-24],[10,-12],[10,-5]],dark);
      poly([[-14,-8],[-12,-19],[-6,-24],[2,-20],[6,-9]],c);
      line(-11,-13,-3,-19,2,light);line(-3,-19,1,-13,2,light);line(1,-13,-6,-12,2,light);
      for(const a of [-10,-3,4])line(a,-5,a-4+stride,-1,2,c);
      poly([[7,-7],[15,-16],[15,-10],[20,-12],[17,-5]],c);dot(9,-10,3,light);
    }else if(m.kind==='skimmer'){
      poly([[-16,-6],[-23,-15],[-20,-4],[-23,0],[-14,-2]],c);
      poly([[-16,-6],[-5,-13],[8,-12],[17,-5],[6,-1],[-6,-1]],dark);
      poly([[-12,-6],[-3,-11],[6,-10],[12,-6],[0,-3]],c);
      poly([[-4,-8],[1,-21],[5,-20],[4,-9]],light);dot(9,-8,2,light);
    }else{
      poly([[-13,-5],[-13,-19],[-6,-29],[6,-23],[10,-18],[11,-8],[4,-3]],dark);
      poly([[-12,-14],[-8,-23],[0,-24],[7,-16],[3,-11]],c);
      poly([[-6,-15],[-12,-4],[0,-7],[6,-14]],light);
      poly([[3,-23],[6,-34],[11,-31],[11,-24],[19,-20],[9,-19]],c);
      line(-5,-5,-5-stride,-1,3,c);line(3,-5,5+stride,-1,3,c);dot(8,-27,2,dark);
    }
    if(m.phase==='tell'){
      fx.star(x,y-s.body-13,4,0xffd285,.9,1);
      fx.rect(x-1,y-s.body-17,2,5,light,1);
    }
  }
  if(f.reaction&&on(f.reaction.x,f.reaction.y)){const a=f.reaction,h=(26-a.ticks)*.30;if(a.rating>0){fx.star(a.x-6,a.y-h,6,0xffc465,.9,1);fx.star(a.x+5,a.y-h-3,4,0xfff8cb,.9,1);}else fx.ring(a.x,a.y-h,4,2,0xa5cee0,.9);}
  for(const b of f.shots)if(on(b.x,b.y)){fx.band(b.x,b.y,b.x-b.vx*3,b.y-b.vy*3,4,1,0xffbb74,.8);fx.star(b.x,b.y,4,light,1,1);}
  for(const d of f.drops){
    if(!on(d.x,d.y))continue;
    const x=Math.round(d.x),y=Math.round(d.y-11-(motion?Math.sin(d.age*.10)*2:0)),slot=FIELD_ITEMS.find(i=>i.id===d.id)?.slot;
    const c=slot==='weapon'?0xffbf78:slot==='armor'?0xaacbff:slot==='charm'?0xeeb1ff:d.id==='berry'?0xff8c94:0x85e9e9;
    fx.glow(x,y,17,c,.4);
    if(slot==='weapon'){ink.line(x-5,y+6,x+5,y-6,3,c);ink.line(x-7,y+1,x-1,y+6,2,light);}
    else if(slot==='armor'){ink.poly([[x-6,y-5],[x+6,y-5],[x+5,y+2],[x,y+7],[x-5,y+2]],c);ink.line(x,y-4,x,y+4,2,light);}
    else if(slot==='charm'){fx.ring(x,y-2,5,2,c,1);ink.poly([[x,y],[x+3,y+3],[x,y+7],[x-3,y+3]],light);}
    else{ink.poly([[x,y-7],[x+5,y],[x+4,y+5],[x-4,y+5],[x-5,y]],c);}
    fx.star(x+7,y-5,2,light,.9,1);
  }
}
