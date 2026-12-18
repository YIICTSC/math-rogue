import { scoreGrip,scoreSupplyIn,SCORE_TOOLS } from './chronicleScorePack';
export function drawChronicleScore(renderer,g,motion){
 const kit=g.score;if(!kit)return;
 const line=renderer.fx.style({blend:'add',lit:false,z:.395});
 const shelf=scoreSupplyIn(g.progress.room);
 if(shelf&&shelf.x>g.camera-68&&shelf.x<g.camera+g.viewWidth+68&&shelf.y>g.cameraY-16&&shelf.y<g.cameraY+416){
  const b=renderer.batch.style({z:.41,lit:true});
  b.rect(shelf.x-14,shelf.y-24,28,24,0x705570);b.rect(shelf.x-15,shelf.y-25,30,3,0xf2c482);
  b.rect(shelf.x-9,shelf.y-20,18,13,0x33283e);b.rect(shelf.x-5,shelf.y-18,10,8,0xf1da9b);
  line.rect(shelf.x-3,shelf.y-15,6,1,0xffe8b2,.73);
 }
 if(kit.aim){
  const p=g.player,a=kit.aim,c=SCORE_TOOLS[a.tool].color,grip=scoreGrip(a.tool,a.hand),x=p.x+p.face*grip.forward,y=p.y-grip.height*p.gravity;
  for(let i=1;i<=4;i++){const u=x+p.face*i*8,v=y+a.angle*i*5;line.rect(u,v,1+(kit.amount>=28?1:0),2,c,.72);}
 }
 for(const glyph of kit.glyphs){
  const c=SCORE_TOOLS[glyph.tool].color;
  line.rect(glyph.x-3,glyph.y-2,6,4,c,.88);
  if(motion)line.band(glyph.x-glyph.vx*2,glyph.y-glyph.vy*2,glyph.x,glyph.y,glyph.charge?3:2,1,c,.56);
 }
}
