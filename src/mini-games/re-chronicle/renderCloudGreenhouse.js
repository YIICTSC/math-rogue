// Cloud-growing station, with draw coordinates driven by the same room geometry as collision.
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,movingPlatformAt,canUsePassage} from './world';
import {tideAnnexDoor,tideAnnexRamps} from './renderTideAnnex';
import {GREENHOUSE_WATERWHEEL} from './cloudGreenhouseRooms';
const ink=[0x151e2e,0x212d38,0x344451,0x486370,0x719497,0xb3c7bb,0xe7efcf];
const leaf=[0x102e31,0x1c4240,0x2c5c4d,0x42835c,0x78a86d,0xb2cd89,0xe3efb3];
const glass=[0x142d43,0x204258,0x355d72,0x508698,0x73aab0,0xb1d9ce,0xe8f5dc];
const copper=[0x2e2435,0x49333d,0x6b494c,0x956650,0xbd8a63,0xe7bd82,0xffe1ad];
const bloom=[0x32263a,0x55344b,0x794761,0xa85b76,0xd38b91,0xf0b2a8,0xffe9ba];
const dawn=[0x2a2b42,0x504052,0x7b5d64,0xab7f69,0xd2ab80,0xf1d59b,0xffedc1];
export const greenhouseRamps=[...tideAnnexRamps,ink,leaf,glass,copper,bloom,dawn];
export const greenhouseEnvironment={ambient:{near:[.45,.53,.48],far:[.34,.44,.51]},sun:{dir:[-.4,.9],color:[.99,.91,.74],intensity:.63},fog:{near:[.06,.10,.115],far:[.14,.19,.21],start:.61,strength:.19},bloom:{threshold:.82,intensity:.38,radius:5,halo:.09}};
const plantDeck=makeStyle({z:.42,occ:85,shade:'bevel'});
const profiles={
 cloudseedPorch:{seed:331,roof:leaf,glow:dawn,sky:glass,pitch:172,knots:[[245,320],[668,210],[1031,155],[1293,310]]},
 fogglassFernery:{seed:347,roof:glass,glow:leaf,sky:glass,pitch:215,knots:[[240,279],[520,378],[766,454],[1170,331],[1499,260]]},
 trellisChimney:{seed:359,roof:leaf,glow:copper,sky:glass,pitch:155,knots:[[230,770],[462,603],[652,432],[414,249],[717,151]]},
 cisternCanopy:{seed:367,roof:copper,glow:glass,sky:glass,pitch:227,knots:[[244,167],[562,292],[863,432],[1270,528]]},
 blossomGantry:{seed:383,roof:bloom,glow:dawn,sky:glass,pitch:230,knots:[[241,294],[504,308],[803,304],[1094,304],[1455,211]]},
 sunwheelBed:{seed:397,roof:copper,glow:dawn,sky:dawn,pitch:183,knots:[[217,407],[490,373],[805,306],[1080,210],[1347,159]]},
 windseedLoft:{seed:419,roof:leaf,glow:bloom,sky:dawn,pitch:263,knots:[[223,382],[509,370],[763,266],[1010,224],[1390,152]]},
};
const layers=[{name:'strata',z:.968,parallax:.17,occ:0},{name:'distant',z:.879,parallax:.34,occ:0},{name:'houses',z:.74,parallax:.65,occ:0},{name:'craft',z:.563,parallax:1,occ:0},{name:'soil',z:.455,parallax:1,occ:118}];
function stem(b,x,y,k,lean=1,col=leaf){
 let u=x,v=y;
 for(let j=1;j<=7;j++){
  const a=x+lean*k*j*j*.63,c=y-k*j*9;
  b.line(u,v,a,c,col[3],2);u=a;v=c;
  for(const sign of [-1,1]){
   const tip=a+sign*(23-j*2)*k;
   b.poly([[a,c],[tip,c-(10+j)*k],[tip-sign*3*k,c-4*k],[a,c+2*k]],col[sign===1?4:2]);
  }
 }
}
function flower(b,x,y,r,col=bloom){
 for(let j=0;j<5;j++){const a=j*Math.PI*.4;b.disc(x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,r*.45,col[4]);}
 b.disc(x,y,r*.37,dawn[5]);
}
function pot(b,x,y,k){b.poly([[x-18*k,y-24*k],[x+18*k,y-24*k],[x+12*k,y],[x-11*k,y]],copper[2]);b.rect(x-20*k,y-26*k,40*k,4*k,copper[4]);}
function pane(b,x,y,w,h,col){
 const a=x+w*.5; b.line(x,y+h,x,y+23,col[2],3);b.line(x,y+23,a,y,col[3],4);b.line(a,y,x+w,y+23,col[3],3);b.line(a,y,a,y+h,col[2],2);
 b.line(x+8,y+36,x+w*.24,y+20,col[4],1);b.line(x,y+68,x+w,y+68,col[2],2);
}
function rim(b,x,y,r,a=copper){b.disc(x,y,r+3,ink[1]);b.disc(x,y,r,a[3]);b.disc(x,y,r-4,ink[1]);for(let i=0;i<6;i++){const t=Math.PI*i/3;b.line(x,y,x+Math.cos(t)*(r-4),y+Math.sin(t)*(r-4),a[4],3);}b.disc(x,y,6,a[5]);}
function board(b,x,y,w,h,root=false){
 b.rect(x,y,w,h,root?ink[1]:copper[1]);b.rect(x,y,w,3,root?leaf[5]:copper[5]);b.rect(x,y+3,w,3,leaf[2]);
 for(let xx=x+7;xx<x+w-9;xx+=27)b.rect(xx,y+7,Math.min(w+x-xx,11),2,root?ink[3]:copper[3]);
 if(root)for(let xx=x+16;xx<x+w-9;xx+=81){b.line(xx,y+9,xx+9,y+23,leaf[2],2);b.line(xx+9,y+23,xx+2,y+40,leaf[1],2);}
}
const scenes={
 cloudseedPorch(b,r){for(const [x,k] of [[385,.85],[518,1.2],[740,1.36],[1212,1.05]]){pot(b,x,r.floor-9,k);stem(b,x,r.floor-31*k,k);flower(b,x+25*k,r.floor-81*k,7*k,dawn);}pane(b,45,210,205,235,copper);},
 fogglassFernery(b){for(let i=0;i<13;i++){const x=470+i*61,k=.83+(i%4)*.23;stem(b,x,598,k,i%2?1:-1);if(i%3===0)stem(b,x+17,597,.65,-1,glass);}for(const x of [111,251,1334,1532]){pot(b,x,419,.77);stem(b,x,398,.92,-1);}},
 trellisChimney(b,r){for(let j=0;j<8;j++){const y=122+j*97;pane(b,68,y,142,132,leaf);stem(b,132,y+130,.72,1);}for(const x of [340,448]){b.line(x,151,x,867,copper[2],4);rim(b,x,176,17);}for(let y=310;y<840;y+=132){b.line(741,y-54,717,y+27,leaf[2],4);flower(b,726,y,8,bloom);}},
 cisternCanopy(b,r){for(let i=0;i<4;i++){const x=294+i*282,top=260+i*68; b.poly([[x,top+24],[x+28,top],[x+113,top],[x+145,top+24],[x+145,r.floor],[x,r.floor]],glass[1]);pane(b,x+8,top+14,129,r.floor-top-15,glass);b.line(x+75,top,x+75,top-49,copper[3],9);}const pt=GREENHOUSE_WATERWHEEL;b.line(pt.x,pt.y-36,pt.x,pt.y-120,copper[2],11);b.line(pt.x,pt.y-120,1389,pt.y-120,copper[2],11);b.line(1389,pt.y-120,1389,pt.y-54,copper[2],11);},
 blossomGantry(b,r){for(const x of [350,520,766,1009,1224,1516]){b.line(x,159,x+42,233,leaf[2],3);b.line(x+42,233,x+79,165,leaf[2],3);for(let k=0;k<5;k++){const a=x+22+k*11;flower(b,a,218+Math.sin(k)*9,6+(k%2)*3);}}for(const x of [473,1151]){b.line(x,239,x,429,copper[2],8);rim(b,x,254,22);}b.line(473,254,1151,254,copper[2],3);},
 sunwheelBed(b,r){for(const [x,y,rad] of [[459,383,95],[940,247,119],[1280,160,72]]){rim(b,x,y,rad,copper);for(let j=0;j<12;j++){const a=Math.PI*j/6;flower(b,x+Math.cos(a)*rad,y+Math.sin(a)*rad,6,dawn);}}for(let i=0;i<7;i++)stem(b,330+i*124,579,.65,i%2?1:-1,leaf);},
 windseedLoft(b){for(const [x,y] of [[363,292],[631,236],[918,183],[1191,145]]){b.line(x-56,y-54,x+76,y-54,copper[3],4);for(let j=0;j<4;j++){const u=x-35+j*26,h=38+(j%3)*12;b.line(u,y-53,u,y-53+h,leaf[3],2);b.poly([[u,y-55+h],[u+8,y-48+h],[u+3,y-35+h],[u-6,y-43+h]],dawn[3+j%2]);}}}
};
export function buildCloudGreenhouse(id,w,h){
 const t=profiles[id],room=ROOMS[id],W=room.width+108,H=room.height;
 return bakeScene({seed:t.seed,view:[w,h],size:[W,H],layers,stages:[{name:'glasshouse layers and true landings',paint({layers:L}){
 const sky=L.strata.brush({z:.966,occ:0});for(let y=0;y<H;y+=10)sky.rect(0,y,W,10,t.sky[Math.min(3,1+Math.floor(y*3/H))]);
 const far=L.distant.brush({z:.874,occ:0});
 for(let i=-1;i<W/132+1;i++){const x=i*132,v=98+(Math.abs(61*i+t.seed)%151);far.poly([[x-75,H],[x-65,v+119],[x-12,v+42],[x+11,v],[x+59,v+107],[x+89,H]],ink[2]);}
 const hall=L.houses.brush({z:.733,occ:0});
 for(let i=-1;i<W/t.pitch+2;i++){const x=i*t.pitch;pane(hall,x,75+(i%2)*22,t.pitch,H-32,t.roof);if(id==='trellisChimney'||id==='cisternCanopy')pane(hall,x,362+(i%2)*21,t.pitch,H-342,t.roof);}
 const civil=L.craft.brush({z:.554,occ:0});scenes[id](civil,room);
 for(const [x,y] of t.knots){civil.rect(x-6,y-5,12,3,copper[2]);civil.poly([[x-4,y],[x+4,y],[x+6,y+7],[x,y+13],[x-6,y+7]],t.glow[5]);}
 const b=L.soil.brush({z:.455,occ:118});for(const [x,k] of room.floorSegments??[[0,room.width]])board(b,x,room.floor,k,H-room.floor,true);
 for(const [x,y,k,v] of room.platforms)board(b,x,y,k,v,true);
 for(const [x,y,k,v] of room.oneWayPlatforms??[])board(b,x,y,k,v,false);
 }}]});
}
export function drawCloudGreenhouse(r,game,w,motion){
 const {progress,tick,camera,cameraY}=game,id=progress.room,room=ROOMS[id],t=profiles[id];
 const on=(x,y,p=70)=>x>=camera-p&&x<camera+w+p&&y>=cameraY-p&&y<cameraY+360+p;
 const b=r.batch.style(plantDeck),fx=r.fx.style({blend:'add',lit:false,z:.43});
 for(const plat of room.movingPlatforms??[]){const [x,y,ww,hh]=movingPlatformAt(plat,tick);if(!on(x+ww/2,y,ww/2+70))continue;
  b.poly([[x,y],[x+ww,y],[x+ww-11,y+hh+2],[x+10,y+hh+2]],copper[2]);b.rect(x,y,ww,3,copper[5]);
  for(let j=10;j<ww-14;j+=15)b.line(x+j,y+3,x+j+4,y+hh,2,leaf[4]);}
 if(id==='cisternCanopy'){const {x,y:fy}=GREENHOUSE_WATERWHEEL,y=fy-30,active=progress.discovered.includes('sapwheelLatch');
  if(on(x,y)){b.disc(x,y,19,copper[2]);b.disc(x,y,14,ink[1]);for(let j=0;j<4;j++){const a=Math.PI*j*.5+(active&&motion?(tick%180)*Math.PI/90:0);b.line(x,y,x+Math.cos(a)*13,y+Math.sin(a)*13,3,active?glass[5]:copper[5]);}
  b.disc(x,y,4,dawn[5]);} if(active)for(let i=0;i<9;i++){const u=x+((i*89+(motion?tick*.7:0))%792);if(on(u,fy-120))fx.rect(u,fy-120,13,2,glass[5],.72);}}
 for(const p of room.passages){if(!on(p.at.x,p.at.y))continue;if((p.requires==='seedReturn'||p.link==='greenhouseBeaconGate')&&!canUsePassage(progress,p))continue;tideAnnexDoor(r,game,p,motion);}
 for(let i=0;i<t.knots.length;i++){const [x,y]=t.knots[i];if(!on(x,y,106))continue;
 r.addLight({x,y:y+5,color:hexToLinear(t.glow[5]),intensity:.57,radius:113,kind:'point'});fx.band(x,y+7,x+23,y+91,5,24,t.glow[4],.085);
 if(motion)for(let j=0;j<5;j++){const q=(tick*.22+j*14+i*9)%64;fx.rect(x-18+j*9+Math.sin(q*.07)*4,y-q+43,2,1,t.glow[5],.42);}}
}
