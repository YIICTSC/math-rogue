import {GUIDE_HALL_FURNITURE,GUIDE_HALL_STATIONS} from './islandGuideHallLayout';
import {RESORT_MOODS,RESORT_MOOD_IDS} from './islandResortData';
import {CINEMA_SEATS} from './islandCinemaActions';
import type {BufferGeometry,Mesh,MeshLambertMaterial} from 'three';
import {GYM_CONES, GYM_LINE, SCHOOL_STATIONS} from './islandCampusActions';
import {LIBRARY_STATIONS} from './islandLibraryActions';
import {LIBRARY_BOOK_IDS, LIBRARY_BOOKS} from './islandLibraryData';
import {SKY_CONSOLE} from './islandObservatoryActions';
import {SPACE_PLANETS,SPACE_STANDS} from './museumSpaceData';
import {CAFE_COUNTER,CAFE_FURNITURE} from './islandCafeActions';
import {LUNCH_COUNTER,LUNCH_TABLES} from './islandLunchActions';
import {BAKERY_STATIONS} from './islandBakeryActions';
import {BAKERY_KEEPER,BAKERY_SHOWCASE} from './islandBakerySeason';
import {WIND_BENCHES,WIND_STAGE} from './islandWindHallActions';
import {WIND_NOTES} from './islandWindHallData';
import {PARK_POND,PARK_SCATTER,PARK_STATION} from './islandParkActions';
import {decodeDiningDisplay} from './islandDiningDisplay';

export type CivicRoom='guideHall'|'windHall'|'park'|'school'|'gym'|'library'|'sky'|'space'|'cinema'|'weatherLab'|'seedShop'|'camp'|'hotSpring'|'townHall'|'airport'|'fair'|'supermarket'|'resort'|'clothes'|'salon'|'harbor'|'bank'|'post'|'cafe'|'lunch'|'bakery';
type Piece=Mesh<BufferGeometry,MeshLambertMaterial>;
type Shape=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>Piece;
type Builder={box:Shape;orb:Shape;roll:Shape;tip:Shape;retain:(mesh:Piece)=>void;paint:(mesh:Piece,color:string)=>void};

// Furniture aligns with the existing walkable/interactive grid. No walls or
// hitboxes are created here; the DOM remains the only source of game actions.
export function buildCivicRoom(kind:CivicRoom,{box,orb,roll,tip,retain,paint}:Builder){
 const white='#fff0cd',gold='#ffcf62',oak='#a96e43',paper='#fff4dd';
 const cues:Piece[]=[],status:Piece[]=[];
 const cue=(x:number,z:number)=>{const m=box(gold,x,.008,z,.86,.016,.87);m.visible=false;retain(m);cues.push(m);};
 const book=(x:number,y:number,z:number,color:string)=>{
  box(color,x,y,z,.46,.073,.38);box(paper,x,y+.045,z,.405,.027,.33);box(color,x,y+.063,z,.016,.024,.31);
 };
 const leaf=(x:number,z:number)=>{
  roll('#ad6f4e',x,.18,z,.33,.36,.33);
  for(const [i,dx] of [-.11,0,.11].entries())orb(i===1?'#6b9b61':'#7fb079',x+dx,.49+(i%2)*.10,z,.17,.40,.16).rotation.z=-dx*5;
 };

 if(kind==='guideHall'){
  const projects:Piece[][]=[[],[],[],[]];
  const showAt=(index:number,...pieces:Piece[])=>{for(const m of pieces){retain(m);m.visible=false;projects[index].push(m);}};
  for(const {x,z,kind:fixture} of GUIDE_HALL_FURNITURE){
   if(fixture==='wallInfo'){
    box('#b57d55',x,.93,z,.87,.83,.13);box('#64917b',x,.93,z+.076,.76,.68,.032);
    for(const [dx,dy,color] of [[-.19,.11,'#fff0ca'],[.10,.045,'#eabba2'],[.22,-.105,'#edf0bd']] as const){
     box(color,x+dx,.95+dy,z+.10,.155,.19,.018);
     for(const j of [-1,0,1])box('#89755d',x+dx,.95+dy+j*.033,z+.112,.088,.01,.012);
    }
    for(const dx of [-.32,.32])box('#875f42',x+dx,.43,z+.04,.09,.77,.19);
   }else if(fixture==='counter'){
    box('#569780',x,.28,z,.84,.54,.78);box('#ffdaa1',x,.59,z,.94,.12,.92);
    book(x+.12,.70,z,'#67a5aa');roll('#e8ab62',x-.28,.70,z+.19,.19,.11,.19);orb(gold,x-.28,.794,z+.19,.10,.079,.10);
   }else if(fixture==='shelf'){
    for(const dx of [-.4,.4])box(oak,x+dx,.60,z,.11,1.19,.56);
    for(const level of [.19,.52,.83,1.13])box('#c38a58',x,level,z,.84,.085,.60);
    for(const [i,color] of ['#9aaf8c','#da9872','#8db3b5'].entries())box(color,x-.23+i*.23,.66,z,.20,.19,.43);
    for(const [i,color] of ['#d39b60','#965d4e','#cc9c5d'].entries())roll(color,x-.23+i*.23,.31,z,.15,.16,.32).rotation.x=Math.PI/2;
   }else if(fixture==='bench'){
    box(oak,x,.25,z,.86,.48,.74);box('#d79a64',x,.52,z,.96,.14,.87);
    box('#4b6067',x-.13,.62,z,.39,.06,.28);box('#617074',x-.13,.69,z,.18,.13,.18);box('#506773',x-.13,.77,z,.44,.09,.21);
    box('#85644c',x+.25,.616,z+.18,.36,.045,.051).rotation.y=-.65;
    box('#677c83',x+.35,.64,z+.285,.10,.076,.175).rotation.y=-.65;
   }else if(fixture==='display'){
    box('#67867c',x,.24,z,.86,.46,.80);box('#f6d7a2',x,.49,z,.96,.12,.88);
    // Four original table-top models. Hidden pieces stay out of the shared static mesh batch.
    showAt(0,box(oak,x,.83,z,.13,.57,.16),box('#a0bd92',x,.99,z+.09,.55,.21,.063),
      tip('#eff3d3',x+.13,.99,z+.131,.13,.14,.045));
    showAt(1,...[-.29,.29].flatMap(dx=>[-.19,.19].map(dz=>roll(oak,x+dx,.80,z+dz,.056,.50,.056))),
      ...[-2,-1,0,1,2].flatMap(i=>{
       const color=i%2?'#ffedc0':'#5d9ab8';
       return [box(color,x+i*.134,1.057,z,.135,.061,.49),box(color,x+i*.134,1.002,z+.239,.135,.079,.044)];
      }));
    showAt(2,box('#c28352',x,.69,z,.60,.27,.47),box('#784c39',x,.832,z,.49,.045,.35),
      ...[-.14,0,.14].map(dx=>orb('#dbad67',x+dx,.89,z,.16,.17,.15)),
      ...[-.28,.28].map(dx=>box('#ecc18b',x+dx,.70,z,.072,.27,.48)));
    showAt(3,box('#708585',x,.585,z,.45,.09,.38),box('#ffca72',x,.81,z,.31,.36,.29),
      tip('#67847f',x,1.071,z,.44,.22,.41),
      ...[-.161,.161].flatMap(dx=>[-.145,.145].map(dz=>roll('#587367',x+dx,.81,z+dz,.055,.40,.055))));
   }else{
    box('#886949',x,.20,z,.82,.37,.54);box('#91a77d',x,.40,z,.87,.14,.63);box('#799576',x,.58,z-.24,.83,.26,.12);
   }
  }
  for(const {x,z} of Object.values(GUIDE_HALL_STATIONS))cue(x,z);
  return (active,progress)=>{cues.forEach((m,i)=>{m.visible=i===active;});projects.forEach((row,i)=>row.forEach(m=>{m.visible=progress===i+1;}));};
 }

 if(kind==='windHall'){
  const {x,z}=WIND_STAGE;
  for(const {x:bx,z:bz} of WIND_BENCHES){
   box('#81573f',bx,.23,bz,.79,.43,.67);
   box('#cb847c',bx,.49,bz,.84,.15,.73);
   box('#af626e',bx,.68,bz+.265,.84,.32,.13);
   for(const dx of [-.31,.31])box('#edb682',bx+dx,.49,bz,.082,.17,.59);
  }
  box('#7a3e55',x,.17,z,.98,.32,.98);
  box('#dfab72',x,.36,z,1.00,.12,1.00);
  box('#dfb991',x,.70,z,.86,.085,.36);
  for(const sx of [-.37,.37])box('#9e613f',x+sx,.655,z,.075,.56,.08);
  const chimes=WIND_NOTES.map((n,i)=>{
   const dx=(i-1)*.24,y=.54-i*.035;
   roll('#d2aa7d',x+dx,.682,z,.025,.16,.028);
   const bar=roll(n.color,x+dx,y,z,.112,.23+i*.05,.112);
   const glow=orb(gold,x+dx,y,z+.089,.12,.18,.031);retain(glow);return {bar,glow,color:n.color};
  });
  for(const sx of [-1,1])for(let j=0;j<8;j++){
   box(j%2?'#965370':'#ae637e',x+sx*(2.0+j*.16),.82,-.57,.167,1.45,.136);
  }
  for(const ix of [1,4,7])orb('#efbd73',ix,1.36,-.236,.22,.19,.19);
  cue(x,z+1);
  return (active,progress)=>{
   const open=(progress&1)!==0;
   cues[0].visible=open&&(progress&2)!==0;
   chimes.forEach(({bar,glow,color},i)=>{const on=open&&i===active;paint(bar,on?gold:color);glow.visible=on;});
  };
 }

 if(kind==='park'){
  const {x,z}=PARK_STATION;
  for(const p of PARK_POND){
   box('#b9c995',p.x,.012,p.z,1.01,.029,1.01);
   box('#71b2b9',p.x,.028,p.z,.99,.022,.99);
   for(const dx of [-.19,.16])box('#aee1dc',p.x+dx,.043,p.z+.12,.21,.012,.018);
  }
  box('#a08762',x,.19,z,.98,.37,.92);
  for(const [i,color] of ['#77a767','#dc8d66','#72a9b4'].entries()){
   const bx=x+(i-1)*.279;
   box(color,bx,.514,z,.258,.50,.36);
   box('#3e6557',bx,.775,z-.008,.229,.056,.35);
   box(i===0?paper:i===1?'#ffd2a7':'#cff2ec',bx,.552,z+.180,.14,.12,.016);
  }
  for(const [tx,tz] of [[-.76,.2],[1.0,-.76],[6.3,-.76],[8.76,.51]]){
   roll('#956b4f',tx,.48,tz,.18,.96,.18);
   for(const [dx,dy,dz] of [[0,0,0],[.27,-.15,.05],[-.22,-.14,-.03]])orb('#76a873',tx+dx,1.13+dy,tz+dz,.61,.73,.62);
  }
  const litter=PARK_SCATTER.map(spots=>spots.map(({x:px,z:pz},i)=>{
   const shadow=orb('#edddac',px,.014,pz,.39,.022,.37);
   const item=i===0?box(paper,px,.075,pz,.20,.045,.21):roll(i===1?'#d47f60':'#8ebfc6',px,.13,pz,.157,.20,.145);
   if(i===0)item.rotation.y=.28;
   const top=i===0?box('#c4a16d',px,.100,pz,.095,.010,.028):roll(i===1?'#f3d6a9':'#598f9b',px,.233,pz,.10,.054,.104);
   const pieces=[shadow,item,top];pieces.forEach(retain);return pieces;
  }));
  cue(x,z+1);
  return (active,progress)=>{
   const pattern=progress>>3, picked=progress&7;
   litter.forEach((items,j)=>items.forEach((pieces,i)=>pieces.forEach(m=>{m.visible=j===pattern&&!(picked&(1<<i));})));
   cues[0].visible=active===0;
  };
 }

 if(kind==='bakery'){
  const shelf='#946248',bricks='#b26f56',lip='#d99874',flour='#ffe6ad',iron='#543b35';
  const {pantry,mixer,oven}=BAKERY_STATIONS;
  for(const {x,z} of [pantry,mixer,oven])cue(x,z+1);
  box(shelf,pantry.x,.66,pantry.z,1.04,1.30,.71);
  for(const y of [.42,.78,1.15]){
   box('#d2a479',pantry.x,y,pantry.z+.22,.91,.053,.46);
   for(const dx of [-.24,.01,.25])roll(y<.5?'#86a58c':flour,pantry.x+dx,y+.116,pantry.z+.23,.18,.20,.21);
  }
  box(shelf,mixer.x,.31,mixer.z,.96,.60,.81);box('#e4ba87',mixer.x,.666,mixer.z,.99,.108,.90);
  roll('#75a89c',mixer.x,.796,mixer.z,.54,.18,.52);
  roll('#aed0bb',mixer.x,.893,mixer.z,.52,.063,.50);
  const dough=orb('#ecca8e',mixer.x,.944,mixer.z,.39,.156,.36);
  const ready=orb('#fff0b9',mixer.x,1.053,mixer.z,.48,.273,.45);
  for(const x of [oven.x-.45,oven.x+.45])box(bricks,x,.66,oven.z,.20,1.25,.79);
  box(bricks,oven.x,.266,oven.z,1.02,.52,.79);
  roll(bricks,oven.x,1.245,oven.z,.98,.76,.50).rotation.x=Math.PI/2;
  box('#bc8666',oven.x,1.5,oven.z-.29,.28,.53,.25);
  box(iron,oven.x,.745,oven.z+.081,.66,.70,.44);
  orb(iron,oven.x,1.059,oven.z+.20,.67,.45,.28);
  for(const x of [oven.x-.42,oven.x+.42])for(const y of [.38,.64,.90,1.16])box(lip,x,y,oven.z+.410,.17,.033,.032);
  box(lip,oven.x,.475,oven.z+.35,.81,.068,.30);
  const fire=orb('#f8aa4d',oven.x,.643,oven.z+.336,.32,.25,.096);
  const flame=tip('#ffe39b',oven.x+.029,.714,oven.z+.37,.133,.22,.073);
  const loaf=orb('#c57944',oven.x,.551,oven.z+.46,.39,.13,.22);
  const score=box('#ffd796',oven.x,.609,oven.z+.46,.2,.02,.03);score.rotation.y=.38;
  const k=BAKERY_KEEPER,d=BAKERY_SHOWCASE;
  const staff=[orb('#714c3f',k.x,1.04,k.z-.06,.44,.41,.38),orb('#e7b895',k.x,1.035,k.z+.06,.43,.34,.34),
   orb('#8b7466',k.x,.68,k.z-.06,.45,.50,.41),box(white,k.x,.72,k.z+.15,.21,.23,.035),
   orb('#fff0cf',k.x,1.282,k.z-.05,.48,.22,.43),...[-.082,.082].map(dx=>orb('#432d26',k.x+dx,1.073,k.z+.225,.04,.045,.025))];
  box('#a97657',d.x,.30,d.z,.64,.60,.48);
  box('#edd4ab',d.x,.64,d.z,.72,.08,.56);
  const samples=['#d96567','#efbf55','#d88949','#76a66a'].map((color,index)=>{
   const tray=roll('#fff0cd',d.x,.714,d.z,.57,.034,.44);
   const loaf=orb('#c88a4b',d.x,.815,d.z,index===3?.45:.36,.19,index===0?.34:.28);
   const filling=orb(color,d.x,.88,d.z+.065,index===3?.36:.24,.073,.11);
   const scores=[-.08,.08].map(x=>box('#ffe0a5',d.x+x,.90,d.z-.035,.021,.027,.11));
   return [tray,loaf,filling,...scores];
  });
  [dough,ready,fire,flame,loaf,score,...staff,...samples.flat()].forEach(retain);
  return (active,progress)=>{
   const open=(progress&1)===1,stage=(progress>>1)&3,baked=(progress&8)!==0;
   cues.forEach((o,i)=>{o.visible=i===active;});
   dough.visible=stage===1;ready.visible=stage===2;
   fire.visible=open&&!baked;flame.visible=fire.visible;loaf.visible=baked;score.visible=baked;
   staff.forEach(o=>{o.visible=open;});
   const showcase=progress>>4;
   samples.forEach((group,i)=>{for(const part of group)part.visible=open&&showcase===i+1;});
  };
 }
 if(kind==='cafe'||kind==='lunch'){
  const cafe=kind==='cafe',tone=cafe?'#79543d':'#508777',top=cafe?'#c69061':'#d6bd8a';
  const {x,z}=cafe?CAFE_COUNTER:LUNCH_COUNTER;
  box(tone,x,.36,z,.94,.70,.85);box(top,x,.755,z,.97,.12,.92);
  if(cafe){
   box('#435b55',x-.14,.927,z-.13,.56,.26,.35);box('#b8c5ad',x-.14,1.073,z-.13,.52,.047,.32);
   for(const n of [-.27,-.04]){roll('#e6c884',x+n,.96,z+.066,.068,.065,.067);roll(white,x+n,.861,z+.15,.125,.087,.12);}
   box('#82604e',x+.30,.91,z+.18,.235,.19,.27);
   for(const px of [.05,5.98])for(const py of [.72,1.02]){
    box(tone,px,py,-.24,.67,.055,.32);
    for(const dx of [-.17,.05,.20])roll(py>.9?'#dcaf77':'#e2d8ad',px+dx,py+.108,-.20,.12,.15,.13);
   }
  }else{
   for(const dx of [-.28,0,.28]){
    box('#b9ccbd',x+dx,.846,z+.04,.25,.072,.45);box('#7eaaa0',x+dx,.893,z+.04,.24,.03,.43);
    box('#f6d29b',x+dx,.922,z+.028,.15,.042,.07);
   }
   for(const px of [1.1,4.90]){
    box('#769a8d',px,.48,-.22,.78,.92,.41);
    box('#eaf0df',px,.59,.02,.64,.63,.055);
    for(const dx of [-.25,.03,.23])box('#d8c194',px+dx,.63,.061,.091,.28,.021);
   }
  }
  const clerk=[orb(cafe?'#744b35':'#5c6753',x,1.18,z-.72,.47,.32,.40),
   orb('#e7b895',x,1.09,z-.62,.45,.40,.38),orb(cafe?'#876947':'#658f74',x,.70,z-.70,.46,.47,.37),
   box(white,x,.69,z-.50,.25,.22,.026),...[-.086,.086].map(dx=>orb('#412e29',x+dx,1.1,z-.437,.038,.047,.020))];
  if(!cafe)clerk.push(box('#f4ffe4',x,1.293,z-.63,.45,.091,.36));
  clerk.forEach(retain);
  cue(x,z+1);
  const servings:Piece[][]=[];
  const dishes=cafe?CAFE_FURNITURE.slice(0,2):LUNCH_TABLES;
  for(const [i,{x:px,z:pz}] of dishes.entries()){
   if(cafe){
    roll(tone,px,.291,pz,.21,.56,.21);roll(top,px,.563,pz,.79,.099,.79);
    for(const dx of [-.37,.37]){roll('#866051',px+dx,.17,pz,.205,.28,.255);roll('#d9b091',px+dx,.328,pz,.22,.063,.25);}
    const base=[roll(white,px-.12,.645,pz,.34,.055,.34),roll('#a46745',px-.12,.713,pz,.23,.095,.23),
     roll('#fff3d1',px+.19,.699,pz+.13,.132,.151,.132),roll('#845846',px+.19,.777,pz+.13,.114,.024,.114)];
    servings.push(base);base.forEach(retain);
   }else{
    for(const dx of [-.28,.28])for(const dz of [-.24,.24])box(tone,px+dx,.25,pz+dz,.068,.5,.075);
    box(top,px,.524,pz,.76,.096,.91);
    for(const dx of [-.39,.39])box(tone,px+dx,.293,pz,.14,.062,.68);
    const base=[box('#8cbaaa',px,.603,pz,.55,.047,.70),
     roll(white,px-.12,.661,pz-.12,.24,.056,.25),orb('#d8a262',px-.12,.708,pz-.12,.156,.084,.159),
     roll('#dfaa72',px+.106,.668,pz+.085,.23,.073,.24),box('#f2efe0',px-.11,.689,pz+.20,.106,.15,.106)];
    servings.push(base);base.forEach(retain);
   }
   if(i===0&&cafe)leaf(.08,1.9);
  }
  return (active,progress)=>{
   const {open,served,menu}=decodeDiningDisplay(progress);
   cues[0].visible=active===0;
   clerk.forEach(o=>{o.visible=open;});
   servings.forEach((group,i)=>{
    group.forEach(o=>{o.visible=cafe?served>i:served>0;});
    if(cafe)paint(group[1],['#b78345','#bc7276','#a87355'][menu%3]);
    else paint(group[3],menu===4?'#e27373':menu===5?'#b68254':'#dfaa72');
   });
  };
 }
 if(kind==='bank'||kind==='post'){
  const bank=kind==='bank',body=bank?'#477e71':'#be6459',trim=bank?'#c2aa73':'#e3a367';
  for(const [i,x] of [1,3,5].entries()){
   box(body,x,.38,1,1.22,.74,.63);box(oak,x,.805,1,1.32,.13,.73);cue(x,2);
   box(trim,x,.56,1.327,.68,.28,.025);
   if(bank){
    for(let j=0;j<=i;j++)roll(gold,x-.26+j*.21,.925,1.12,.19,.10+j*.033,.19);
    box(paper,x+.20,.893,.88,.30,.037,.22);
   }else{
    for(let j=0;j<=i;j++)box(j%2?trim:paper,x-.2+j*.19,.905,1.06,.18,.082,.31).rotation.y=.14*j;
    box('#913f45',x+.30,.988,.83,.23,.28,.20);
   }
  }
  if(bank){
   box('#416761',3,.86,-.18,1.52,1.53,.47);
   roll('#9ebeaa',3,.89,.075,.94,.085,.94).rotation.x=Math.PI/2;
   roll('#4e7872',3,.89,.141,.72,.082,.72).rotation.x=Math.PI/2;
   for(let j=0;j<4;j++)box('#decea2',3,.89,.208,.62,.074,.037).rotation.z=j*Math.PI/4;
  }else{
   box('#974a43',3,.87,-.23,1.37,1.50,.36);
   for(const x of [2.63,3,3.37])for(const y of [.45,.78,1.11,1.44]){
    box('#e1ab83',x,y,.0,.29,.27,.14);box('#673c36',x,y+.05,.081,.18,.032,.027);
   }
   roll(body,6.16,.62,.31,.58,1.17,.58);orb(body,6.16,1.22,.31,.58,.28,.58);
   box(paper,6.16,1.10,.60,.31,.064,.04);
  }
  const staffX=bank?4.05:1.99;
  const clerk=[
   orb('#5d4135',staffX,1.21,.39,.49,.31,.43),orb('#e5b69a',staffX,1.115,.49,.45,.40,.40),
   orb(body,staffX,.75,.41,.49,.43,.40),box(white,staffX,.79,.62,.21,.20,.025),
   ...[-.09,.09].map(dx=>orb('#402f2c',staffX+dx,1.14,.687,.041,.047,.024)),
  ];
  if(!bank)clerk.push(box(body,staffX,1.344,.48,.47,.097,.48));
  clerk.forEach(retain);leaf(.07,.66);
  return (active,open)=>{cues.forEach((o,i)=>{o.visible=i===active;});clerk.forEach(o=>{o.visible=open===1;});};
 }
 if(kind==='harbor'){
  const blue='#296a7c',pine='#ad7b50',white='#fff0cd',moss='#7ea384';
  box('#579ba8',3,.014,-.63,7.1,.08,1.45);
  for(const x of [.3,1.8,3.3,4.9,6.3])box('#9acec7',x,.066,-.66,.59,.021,.052);
  for(const x of [.1,1.6,3.14,4.7,6.28])box(pine,x,.425,.18,.086,.85,.092);
  box(pine,3.08,.85,.19,6.42,.081,.081);
  for(const [i,x] of [1,3,5].entries()){
   box(blue,x,.40,1,.96,.76,.49);box(pine,x,.815,.92,1.15,.10,.67);cue(x,2);
   if(i!==2){
    box('#467477',x,.965,.984,.69,.21,.35);
    box(white,x,1.082,.995,.58,.036,.26);
    box('#579d9e',x+.13,1.108,.98,.20,.026,.11);
   }else{
    box(white,x,1.19,1,.94,.10,.43);
    roll(blue,x,1.41,.93,.09,.47,.095);
    tip('#dc8b6d',x,1.65,.93,.38,.11,.30);
   }
  }
  box('#cf7e60',4.95,.18,-.79,1.29,.26,.45);
  box('#f9eed0',4.96,.346,-.79,1.17,.078,.40);
  box(blue,4.82,.455,-.82,.48,.219,.37);
  box('#aedbd3',4.82,.490,-.615,.34,.093,.032);
  box(white,4.82,.574,-.82,.54,.058,.45);
  for(const [i,x] of [1.04,2.30,3.51].entries()){
   orb(['#eec56b','#5dc7b6','#dc7c90'][i],x,.223,-.75,.162,.205,.16);
   box(white,x,.222,-.75,.135,.038,.162);
  }
  orb('#d9ad88',.64,1.13,2.96,.43,.41,.38);orb(moss,.64,.73,2.96,.50,.46,.42);
  box(blue,.64,1.30,2.96,.46,.108,.36);
  return active=>cues.forEach((o,i)=>{o.visible=i===active;});
 }
 if(kind==='salon'){
  const mint='#8bb6ad',rose='#b9708d',cream='#fff2d4',wood='#a77c6a';
  for(const [i,x] of [1,3,5].entries()){
   box(wood,x,.40,.92,1.35,.74,.48);
   box(cream,x,.79,1.0,1.42,.09,.70);
   orb(rose,x,1.43,.85,.96,1.22,.13);
   orb(mint,x,1.43,.927,.805,1.05,.049);
   box('#c3dcd5',x-.19,1.52,.956,.122,.43,.012);
   for(const [j,dx] of [-.45,.45].entries()){
    roll(j?rose:mint,x+dx,.897,1.12,.145,.195,.149);
    box(cream,x+dx,1.006,1.12,.087,.046,.085);
   }
   if(i!==1){roll(wood,x,.16,1.83,.126,.32,.134);orb(rose,x,.355,1.83,.56,.19,.49);}
   cue(x,2);
  }
  box(rose,.70,.40,3.55,.84,.82,.63);box(cream,.70,.84,3.55,.89,.091,.70);
  orb('#dfb099',.71,1.28,3.11,.38,.39,.36);orb('#795c77',.71,1.45,3.08,.44,.21,.35);
  orb(mint,.70,1.046,3.11,.45,.37,.40);box(cream,.70,1.10,3.321,.124,.077,.021);
  leaf(5.66,3.33);
  return active=>cues.forEach((o,i)=>{o.visible=i===active;});
 }
 if(kind==='clothes'){
  const navy='#355d70',leather='#b38349',gold='#f2c77b';
  for(const [i,x] of [1,3,5].entries()){
   box('#dcad87',x,.15,.92,1.27,.26,.60);
   for(const dx of [-.53,.53])box(navy,x+dx,.79,.92,.084,1.39,.114);
   box(navy,x,1.48,.93,1.14,.10,.11);cue(x,2);
   if(i===1){
    box(leather,x,1.14,.94,.70,.82,.091);box('#a7d0ce',x,1.14,1.00,.57,.69,.044);
    box('#e6eacf',x-.12,1.23,1.027,.18,.28,.012);
   }else for(const [j,dx] of [-.29,0,.29].entries()){
    const color=['#dc7b8d','#438e9c','#b18251'][(i+j)%3];
    box(color,x+dx,1.077,.936,.215,.362,.11);box(gold,x+dx,1.296,.94,.172,.050,.08);
    box('#fff4d7',x+dx,1.009,1.003,.103,.079,.023);
   }
  }
  box(navy,.70,.49,3.65,.90,.97,.62);box(leather,.70,.99,3.65,.96,.105,.70);box('#7c9aa0',.88,1.13,3.65,.26,.175,.19);
  orb('#d6a475',.74,1.38,3.15,.41,.39,.36);orb('#c98578',.74,1.13,3.15,.47,.44,.40);
  box(gold,.74,1.50,3.16,.45,.121,.34);
  return active=>cues.forEach((o,i)=>{o.visible=i===active;});
 }
 if(kind==='resort'){
  const teak='#b78d5f',green='#527f73',cream='#ffeed1',gold='#f4c876';
  // Open lookout: the water and island silhouettes sit beyond the rail.
  const sea=box('#77aab1',3,.039,-.62,7.13,.075,1.18);
  const horizon=box('#8dcbd0',3,.22,-1.06,7.15,.38,.37);
  const islands=[
   orb('#83a96f',.46,.45,-1.04,1.90,.79,.59),
   orb('#83a96f',1.61,.32,-1.00,1.21,.49,.54),
   orb('#83a96f',3.0,.21,-.97,1.27,.33,.55),
   orb('#83a96f',5.58,.39,-.95,1.72,.68,.54)
  ];
  const waves=[[-.04,.2,-.62],[1.22,.11,-.46],[2.12,.18,-.89],[3.81,.13,-.59],[5.03,.15,-.57],[5.93,.18,-.80]].map(([x,y,z],i)=>box(cream,x,y,z,.55+(i%2)*.22,.027,.073));
  const disk=orb(gold,4.83,1.65,-1.12,.48,.48,.13);
  const stars=[[.40,1.57],[1.62,1.62],[2.44,1.94],[3.42,1.52],[5.53,1.58],[6.29,1.71]].map(([x,y])=>orb(cream,x,y,-1.14,.068,.068,.044));
  const lights:Piece[]=[];
  [sea,horizon,disk,...islands,...waves,...stars].forEach(retain);
  for(const x of [-.45,.45,1.54,2.54,3.46,4.46,5.52,6.46]){
   box(green,x,.45,.03,.078,.86,.078);
  }
  for(const x of [.48,2.10,3.83,5.48]){
   box(green,x,.81,.03,1.3,.085,.098);
   box(teak,x,.42,.033,1.26,.052,.042);
  }
  for(const [i,x] of [1,3,5].entries()){
   box(teak,x,.33,1,1.13,.14,.58);
   for(const dx of [-.43,.43])box(green,x+dx,.17,1,.081,.33,.32);
   box(i===1?'#cf9f78':'#8ab1a4',x,.47,.78,1.04,.27,.083);
   cue(x,2);
  }
  // Lighthouse on a headland; opposite shore has three lanterns.
  roll(cream,3.0,.63,-.91,.31,.89,.28);
  roll('#b75e51',3.0,.44,-.90,.326,.14,.292);
  lights.push(orb(gold,3.0,1.10,-.90,.26,.19,.212));
  tip('#a95648',3.0,1.25,-.90,.39,.25,.37);
  for(const x of [5.15,5.62,6.04]){
   roll(teak,x,.50,-.88,.059,.67,.060);
   lights.push(box(gold,x,.80,-.87,.19,.24,.19));
   tip('#426d69',x,.96,-.87,.28,.14,.28);
  }
  lights.forEach(retain);
  for(const [i,x] of [.55,5.60].entries()){
   roll(teak,x,.78,4.28,.10,1.51,.10);tip(i?'#e4ae73':'#5b9a94',x,1.52,4.28,1.16,.23,1.13);
   box(teak,x,.26,4.28,.52,.076,.40);
  }
  orb('#d8ac86',.55,1.11,3.18,.41,.42,.36);
  orb('#58978e',.55,.68,3.16,.52,.47,.42);
  roll('#e2c577',.55,1.38,3.16,.47,.09,.44);
  box(cream,.57,.80,3.372,.13,.081,.027);
  for(const dx of [-.076,.076])orb('#3f5452',.55+dx,1.14,3.356,.036,.044,.020);
  return (active,progress)=>{
   const mk=RESORT_MOOD_IDS[progress]??'day',m=RESORT_MOODS[mk];
   cues.forEach((o,i)=>{o.visible=i===active;});
   paint(sea,m.sea);paint(horizon,m.sea);
   islands.forEach(o=>paint(o,m.island));waves.forEach(o=>paint(o,m.light));
   disk.position.y=mk==='dusk'?1.10:1.70;
   paint(disk,m.light);stars.forEach(o=>{o.visible=mk==='night';});
   lights.forEach(o=>paint(o,mk==='day'?'#d2b889':m.light));
  };
 }
 if(kind==='supermarket'){
  const deep='#35665b',oak='#b08a57',cream='#fbedcb',glass='#95cfc7';
  for(const x of [1,3]){
   box(deep,x,.54,.78,1.48,1.04,.50);
   for(const y of [.25,.58,.91])box(cream,x,y,1.02,1.51,.08,.52);
   cue(x,2);
  }
  for(const [i,x] of [.48,.82,1.16,1.50].entries()){
   const hues=['#e3b67f','#867351','#8baf78','#d99176'];
   box(hues[i],x,.78,1.06,.23,.31,.23);box(cream,x,.79,1.186,.173,.10,.025);
   orb(hues[(i+1)%4],x,.39,1.079,.212,.17,.181);
   box(hues[(i+2)%4],x,.988,1.02,.25,.105,.198);
  }
  box(glass,3,.485,1.279,1.41,.465,.039);
  for(let i=0;i<4;i++){
   const x=2.47+i*.351;
   box(i%2?'#b7d7d2':'#e1dbac',x,.65,1.048,.242,.092,.219);
   box(i%2?'#f3c66f':'#99bb9d',x,.352,1.06,.25,.15,.19);
   roll(i%2?'#cdad72':'#89aa75',x,1.02,1.04,.133,.23,.13);
  }
  box(deep,5,.32,1.02,1.57,.60,.75);box(cream,5,.649,1.02,1.59,.08,.79);
  box('#4d5f57',4.77,.710,1.025,.77,.046,.48);
  for(const x of [4.51,4.73,4.95])box('#b7c6bb',x,.738,1.02,.045,.018,.419);
  box('#315150',5.45,.83,.876,.332,.29,.18);
  const display=box(glass,5.45,.907,.985,.27,.091,.027);retain(display);
  const slip=box(cream,5.40,.725,1.20,.220,.029,.238);retain(slip);
  cue(5,2);
  for(const z of [3.65,4.10]){
   box(oak,.63,.206,z,.67,.29,.36);
   for(const [i,dx] of [-.19,0,.19].entries())orb(['#d0a851','#a7b879','#d28560'][i],.63+dx,.403,z,.17,.18,.17);
  }
  orb('#d5a17c',5.83,1.15,.63,.40,.43,.35);
  orb(deep,5.83,.71,.61,.53,.48,.41);roll('#e2c577',5.83,1.40,.63,.48,.10,.46);
  for(const dx of [-.08,.08])orb('#334543',5.83+dx,1.18,.809,.036,.043,.020);
  return (active,progress)=>{
   cues.forEach((o,i)=>{o.visible=i===active;});
   slip.visible=progress>=2;
   paint(display,progress>=2?'#e8ce7c':progress===1?'#e6e6a8':glass);
  };
 }
 if(kind==='fair'){
  const berry='#963c62',cream='#fff0c5',gold='#efbe55',mint='#68aaa5';
  box(berry,1,.30,1,1.38,.54,.68);box(cream,1,.61,1,1.48,.12,.78);
  box(berry,1,1.44,.89,1.49,.12,.95);
  for(const x of [.34,1.66])roll(gold,x,.99,1.29,.09,.76,.09);
  for(let i=0;i<7;i++)box(i%2?cream:berry,.37+i*.21,1.36,1.35,.20,.18,.10);
  for(const x of [.85,1.15])box(gold,x,.69,1.2,.22,.026,.14).rotation.y=(x-1)*4;
  box('#613c66',3,.46,1,1.43,.87,.64);box(gold,3,.91,1,1.47,.085,.71);
  box(cream,3,1.32,.53,1.40,.083,.18);
  for(const [i,x] of [2.58,3,3.42].entries()){
   roll(gold,x,1.17,.63,.041,.31,.041);
   orb([gold,'#8a78ae','#dc627e'][i],x,.99,.63,.29,.33,.20);
   roll(berry,x,.804,.63,.14,.058,.12);
  }
  [1,3,5].forEach(x=>cue(x,2));
  // All rotating parts retain their geometry so repainting the play state is cheap.
  const mx=5,mz=1,r=.53;
  roll(berry,mx,.13,mz,1.42,.26,1.42);roll(gold,mx,.27,mz,1.37,.075,1.37);
  roll(gold,mx,.90,mz,.115,1.35,.115);
  tip(berry,mx,1.55,mz,1.52,.39,1.50);roll(cream,mx,1.36,mz,1.56,.087,1.55);orb(gold,mx,1.81,mz,.21,.16,.21);
  const pieces:Piece[]=[];
  for(const [i,c] of [mint,'#d57781','#7e74a7'].entries()){
   const a=i*Math.PI*2/3,x=mx+Math.cos(a)*r,z=mz+Math.sin(a)*r;
   pieces.push(roll(gold,x,.83,z,.038,1.00,.038),
    orb(c,x,.55,z,.32,.16,.21),box(cream,x+.09,.64,z,.093,.19,.11),
    orb(c,x+.14,.73,z,.19,.11,.134),tip(c,x+.11,.805,z-.037,.060,.113,.062),
    tip(c,x+.12,.805,z+.037,.060,.113,.062),
    box(cream,x-.086,.435,z+.065,.046,.15,.046),box(cream,x+.085,.435,z-.065,.046,.15,.046),
    orb('#593b59',x-.16,.54,z,.095,.15,.077));
  }
  const anchors=pieces.map(o=>{retain(o);return o.position.clone();});
  orb('#7b4f43',.53,1.25,4.67,.48,.49,.40);orb('#d79e81',.53,1.18,4.79,.34,.34,.22);
  orb(berry,.53,.76,4.65,.53,.53,.42);box(gold,.54,.84,4.86,.12,.13,.033);
  for(const dx of [-.067,.067])orb('#3c334c',.53+dx,1.21,4.903,.041,.047,.016);
  return (active,progress)=>{
   cues.forEach((o,i)=>{o.visible=i===active;});
   const angle=progress>=10?(progress-10)*Math.PI*2:0,cs=Math.cos(angle),sn=Math.sin(angle);
   pieces.forEach((o,i)=>{
    const p=anchors[i],x=p.x-mx,z=p.z-mz;
    o.position.set(mx+x*cs-z*sn,p.y,mz+x*sn+z*cs);o.rotation.y=-angle;
   });
  };
 }
 if(kind==='airport'){
  const blue='#365872',cream='#f5edd7',yellow='#e7bb65',glass='#8dbed6',red='#b9604e';
  for(const [i,x] of [1,3,5].entries()){
   box(i===2?'#4a7f98':blue,x,.28,1,1.31,.53,.65);box(cream,x,.59,1,1.44,.105,.77);
   box(glass,x,.37,1.348,1.06,.21,.028);cue(x,2);
  }
  box(blue,1,1.28,.20,1.35,.75,.12);
  for(let i=0;i<3;i++){
   orb([red,yellow,'#9ed9c8'][i],.55,.98+i*.22,.274,.09,.09,.045);
   box(cream,1.08,.98+i*.22,.273,.67,.038,.031);
  }
  box(blue,3,.69,1,.61,.12,.46);box('#acd0c7',3,.766,1,.55,.048,.40);
  box(blue,3.49,.86,.89,.29,.41,.09);
  box('#abd9c2',3.49,.93,.944,.22,.10,.033);
  for(const [i,x] of [2.25,3.80].entries()){
   box(i?red:yellow,x,.21,2.91,.40,.38,.24);box(blue,x,.415,2.91,.18,.042,.063);
   for(const dx of [-.12,.12])box(blue,x+dx,.040,2.90,.078,.068,.079);
  }
  box('#688e9d',5,1.19,.22,1.60,.96,.06);
  box(glass,5,1.20,.258,1.51,.87,.037);
  box('#546977',5,1.02,.284,1.49,.28,.016);
  for(const x of [4.49,4.83,5.17,5.51])box(cream,x,1.01,.298,.18,.035,.022);
  box('#485d6d',5,.66,1,.74,.061,.53);
  box('#97bdc4',5,.88,1,.063,.42,.063);
  const plane=[
   orb(cream,5,1.26,1.08,1.12,.25,.29),box(yellow,5.02,1.23,1.08,.49,.066,.99),
   orb(glass,5.26,1.35,1.08,.32,.093,.19),box(red,4.53,1.43,1.08,.18,.34,.069),
   box(cream,4.535,1.245,1.08,.21,.044,.44),orb(blue,4.91,1.12,1.24,.13,.14,.06),orb(blue,5.26,1.13,1.18,.11,.12,.076)
  ];
  const anchors=plane.map(o=>{retain(o);return o.position.clone();});
  const cueLights=[1,3,5].map(x=>{const p=orb('#accbd2',x,.382,1.37,.11,.105,.035);retain(p);return p;});
  // Sora's navy uniform, brass name badge and cap.
  orb('#e1ad85',.50,1.12,4.65,.43,.44,.36);orb(blue,.50,.71,4.62,.56,.48,.43);
  roll(blue,.5,1.40,4.63,.49,.11,.45);box(blue,.5,1.36,4.82,.31,.041,.19);
  box(yellow,.60,.82,4.852,.14,.072,.028);
  for(const dx of [-.082,.082])orb('#303f4d',.5+dx,1.14,4.833,.036,.045,.017);
  return (active,progress)=>{
   cues.forEach((o,i)=>{o.visible=i===active;});
   cueLights.forEach((o,i)=>paint(o,progress>i?yellow:'#accbd2'));
   const travel=progress>=10?progress-10:0;
   plane.forEach((o,i)=>{o.position.copy(anchors[i]);o.position.x+=travel*.66;o.position.y+=travel*travel*.72;o.visible=travel<.99;});
  };
 }
 if(kind==='townHall'){
  const teal='#40746b',light='#ce9a75',cream='#f3dabb',leafGreen='#77a088';
  for(const [i,x] of [1,3,5].entries()){
   box(teal,x,.285,1,1.32,.52,.76);box(light,x,.577,1,1.40,.103,.83);
   box(cream,x,.36,1.392,.79,.25,.025);
   box(teal,x,1.19,.30,1.08,.69,.12);box(cream,x,1.19,.37,.96,.57,.042);
   if(i===0)for(const [j,h] of [.24,.36,.18,.32,.26].entries())box(leafGreen,x-.34+j*.17,.96+h/2,.404,.10,h,.04);
   if(i===1){
    box('#84bcb3',x,1.18,.405,.79,.41,.045);
    for(const [dx,dz] of [[-.21,.07],[.1,.08],[.22,-.1]])box(teal,x+dx,1.18+dz,.434,.21,.12,.025).rotation.z=.25;
   }
   if(i!==1)book(x-.38,.667,1.08,i===0?teal:'#b96854');
   cue(x,2);
  }
  const pins=[-.25,0,.25].map((dx,i)=>{const p=box(['#da9a6d','#78aa83','#839ec0'][i],5+dx,1.20,.408,.186,.293,.045);retain(p);return p;});
  orb(cream,3,1.77,-.29,.55,.55,.06);
  box(teal,3,1.855,-.25,.038,.177,.04);box(teal,3.085,1.77,-.245,.166,.031,.04);
  leaf(.23,3.17);leaf(5.87,3.16);
  orb('#7a4d3e',.48,1.18,4.57,.51,.49,.42);orb('#f4c69e',.48,1.065,4.65,.39,.42,.34);
  orb(teal,.48,.66,4.60,.58,.54,.46);box('#edce92',.55,.74,4.84,.17,.09,.035);
  for(const dx of [-.085,.085])orb('#394b43',.48+dx,1.097,4.82,.038,.04,.019);
  return (active,plan)=>{
   cues.forEach((o,i)=>{o.visible=i===active;});
   pins.forEach((o,i)=>{o.scale.y=i+1===plan?1.14:.84;o.position.y=i+1===plan?1.24:1.20;});
  };
 }
 if(kind==='hotSpring'){
  const slate='#536464',pebble='#78877d',water='#79b8b6',cypress='#ac7652';
  // Three distinct stations: wooden rinse tub, working demonstration and stone footbath.
  box(cypress,1,.30,.94,1.28,.54,.80);
  roll(oak,1,.66,.97,.73,.33,.59);roll(water,1,.835,.97,.65,.015,.51);
  roll(cypress,.74,.98,1.105,.27,.17,.21);box(oak,.90,1.015,1.11,.25,.054,.057);
  box('#cfb28e',3,.34,.98,1.30,.65,.83);box(cypress,3,.674,.98,1.37,.095,.87);
  for(const [i,x] of [2.60,2.84,3.10,3.34].entries()){
   const tone=i%2===0?'#eaa483':'#83c3c4';
   box('#e9d9bc',x,.903,1.015,.168,.31,.225);box(tone,x,.883,1.128,.122,.21,.06);
  }
  const mixed=box('#75b8b6',3,.41,1.406,.78,.21,.068);retain(mixed);
  box(slate,5,.145,.89,1.66,.28,1.29);
  const pool=box(water,5,.292,.89,1.47,.034,1.09);retain(pool);
  for(const [i,[x,z]] of [[4.22,.48],[4.21,.88],[4.23,1.3],[5.76,.51],[5.76,.87],[5.78,1.26],[4.62,.25],[5.04,.25],[5.43,.25]].entries())
   orb(i%2===0?slate:pebble,x,.34,z,.40,.34,.40).rotation.y=i*.48;
  box(cypress,5,.355,1.54,1.50,.155,.32);
  const waves=[0,1,2].map(i=>roll('#a1d1c3',4.67+i*.28,.316,.88+(i%2)*.25,.40,.012,.33));
  const mist=[0,1,2].map(i=>orb('#edf5ec',4.71+i*.29,.68+(i%2)*.15,.47+(i%2)*.20,.14,.35,.125));
  for(const o of [...waves,...mist])retain(o);
  // Wooden bathhouse sash and a seasonal postcard above the footbath.
  box('#3f666a',5,1.24,-.312,.81,.73,.053);const card=box('#f6d4a6',5,1.24,-.276,.63,.56,.026);retain(card);
  for(let i=0;i<3;i++)box('#f6ebc9',4.77+i*.22,1.25,-.255,.064,.28,.026).rotation.z=.18;
  for(const x of [1,3,5])cue(x,2);
  orb('#615443',.49,1.15,4.54,.49,.49,.43);orb('#e9bb91',.49,1.04,4.64,.40,.41,.37);
  orb('#548783',.49,.64,4.59,.54,.51,.43);box('#dbcfac',.50,.64,4.81,.26,.21,.038);
  for(const u of [-.08,.08])orb('#3d4438',.49+u,1.07,4.82,.04,.042,.019);
  return (active,packed)=>{
   const stage=packed%8,season=Math.floor(packed/8),tints=['#efb3bd','#82c7d8','#e6a67c','#c0dce1'];
   cues.forEach((o,i)=>{o.visible=i===active;});paint(card,tints[season]??'#f6d4a6');
   mixed.visible=stage>=2;paint(pool,stage>=2?'#70b6b5':'#8aa5a1');
   waves.forEach(o=>{o.visible=stage>=2;});mist.forEach(o=>{o.visible=stage>=3;});
  };
 }

 if(kind==='camp'){
  const pines=['#456851','#567c57','#729359'];
  for(const [i,[x,z]] of [[.15,.07],[2.35,-.25],[4.32,-.20],[6.1,.05],[.12,3.20],[6.1,3.25]].entries()){
   roll(oak,x,.25,z,.13,.48,.13);
   for(let y=0;y<3;y++)tip(pines[y],x,.66+y*.28,z,.66-y*.15,.58,.66-y*.15);
   if(i%2===0)orb('#9eac76',x+.30,.19,z+.26,.36,.25,.37);
  }
  const tent:Piece[]=[];
  for(const sign of [-1,1]){
   const roof=box(sign<0?'#ce9054':'#e8b376',1+sign*.29,.88,.86,.87,.10,1.04);
   roof.rotation.z=-sign*.87;tent.push(roof);
   const pole=box(oak,1+sign*.25,.79,1.36,.07,.95,.075);
   pole.rotation.z=-sign*.64;tent.push(pole);
  }
  tent.push(roll('#a6af69',1,.24,1.32,.16,.48,.16));tent.at(-1)!.rotation.z=Math.PI/2;
  box('#c5a776',1,.05,1,1.22,.10,1.08);
  box(oak,3,.295,1,.83,.42,.64);box('#d6b379',3,.56,1,.93,.14,.68);
  roll('#79554a',3,.70,1,.25,.11,.23);
  const flame=orb('#ffe299',3,.92,1,.23,.29,.24);
  roll('#695b42',3,1.115,1,.27,.14,.28);
  const rail='#766248';
  box(rail,5,.24,.76,1.49,.37,.14);
  for(const x of [4.35,5.65])box(rail,x,.45,.76,.09,.90,.14);
  box('#456969',5,.77,.81,1.09,.63,.075);box('#6a9293',5,.78,.865,.96,.50,.08);
  const sights=Array.from({length:5},(_,i)=>orb('#f7dc91',4.67+i*.165,.73+(i%2)*.18,.925,.105,.105,.04));
  for(const x of [1,3,5])cue(x,2);
  orb('#7d5942',.44,1.14,4.59,.49,.48,.44);
  orb('#efba88',.44,1.035,4.67,.42,.40,.37);orb('#b35e4d',.44,.67,4.62,.51,.49,.42);
  box('#e0b475',.44,1.244,4.69,.59,.11,.48);
  for(const dx of [-.076,.076])orb('#523f36',.44+dx,1.06,4.846,.04,.043,.021);
  for(const o of [...tent,flame,...sights])retain(o);
  return (active,packed)=>{
   const stage=packed%8,count=Math.floor(packed/8)%8,season=Math.floor(packed/64);
   tent.forEach(o=>o.visible=stage>=1);
   paint(flame,stage>=2?'#ffe59e':'#7d755a');const glow=stage>=2?1:.73;flame.scale.set(.23*glow,.29*glow,.24*glow);
   sights.forEach((o,i)=>{o.visible=stage>=2&&i<count;paint(o,['#f2a0b1','#ffe3a0','#f1a06f','#c6f4ee'][season]??white);});
   cues.forEach((c,i)=>c.visible=i===active);
  };
 }
 if(kind==='seedShop'){
  const green='#608858',clay='#bd835a';
  for(const [i,x] of [1,3,5].entries()){
   box(green,x,.256,1,1.28,.49,.76);box('#e1c28b',x,.54,1,1.36,.10,.84);
   for(const [j,dx] of [-.38,0,.38].entries()){
    const col=['#df9b6e','#e9c360','#b47990','#9fb978'][i+j%2];
    box(col,x+dx,.755,.93,.257,.33,.091);box(white,x+dx,.753,.984,.17,.14,.023);
    orb(green,x+dx,.756,1.001,.088,.08,.021);
   }
   cue(x,2);
  }
  for(const x of [.24,5.92])for(const z of [.24,3.35])leaf(x,z);
  box(clay,3,1.23,-.354,2.59,.81,.047);box('#f1ddb0',3,1.23,-.307,2.44,.66,.045);
  for(const [i,x] of [2.32,3,3.68].entries()){
   orb(['#dfa07b','#c393a9','#aebf73'][i],x,1.28,-.269,.24,.25,.03);
   box(green,x,1.075,-.265,.34,.039,.028);
  }
  orb('#754f44',.55,1.18,4.59,.46,.49,.42);
  orb('#edba91',.55,1.10,4.69,.41,.39,.34);orb(green,.55,.69,4.64,.53,.50,.42);
  for(const dx of [-.076,.076])orb('#52463b',.55+dx,1.11,4.854,.04,.047,.022);
  box('#e8cda0',.55,.714,4.861,.25,.20,.024);
  return active=>cues.forEach((c,i)=>{c.visible=i===active;});
 }
 if(kind==='weatherLab'){
  const deep='#366580',blue='#74bac9',cream='#efe4b5',accent='#ecb977';
  box(deep,3,1.36,-.375,2.96,.90,.09);box('#b6dce0',3,1.36,-.308,2.79,.73,.055);
  for(const [i,h] of [.12,.28,.20,.40,.25,.46].entries())box(i%2===0?'#5f94aa':'#83ab83',2.0+i*.38,1.04+h/2,-.263,.20,h,.034);
  for(const x of [1,3,5]){
   box(deep,x,.297,1.03,1.18,.57,.75);box(cream,x,.607,1.03,1.24,.10,.80);
   box('#71a7ad',x,.326,1.427,.82,.22,.035);cue(x,2);
  }
  // Sky lamp, clouds, vane, and calibrated clear-blue tube.
  const cloud=[orb('#e3f2e6',.77,1.15,1.01,.40,.32,.28),orb('#edf2e0',1.05,1.222,1.04,.43,.39,.28),orb('#e5f0df',1.26,1.147,1.01,.34,.26,.29)];
  const sun=orb('#f7d579',1.13,1.25,1.05,.37,.37,.34);
  const drops=[0,1,2].map(i=>orb(blue,.79+i*.21,.918,1.06,.052,.13,.054));
  const vane=roll(deep,3,.972,1.02,.055,.66,.055);
  const vaneTop=tip('#d88a53',3,1.30,1.02,.19,.34,.12);vaneTop.rotation.x=Math.PI/2;
  const vaneTail=box(accent,3,1.301,1.02,.058,.065,.57);
  roll(blue,3,.704,1.03,.62,.087,.61);
  for(const [i,xy] of [[0,-.23],[.23,0],[0,.23],[-.23,0]].entries())orb(i===0?'#ba785e':cream,3+xy[0],.764,1.03+xy[1],.085,.029,.082);
  roll(deep,5,.705,1.02,.43,.11,.42);roll('#c9e4dc',5,1.05,1.02,.375,.59,.36);
  const level=box('#62a4ce',4.975,.731,1.196,.191,.10,.038);
  for(let i=0;i<10;i++)box(i%2===0?deep:'#70949b',5.180,.765+i*.052,1.177,i%2===0?.13:.087,.018,.022);
  // A radar console and a shelf give the room a distinct workbench silhouette.
  box('#598291',.47,.29,4.90,.72,.54,.58);box(cream,.47,.59,4.90,.79,.115,.64);
  box(deep,.45,.82,4.84,.60,.40,.11);box('#7ebeac',.45,.84,4.91,.49,.28,.025);
  for(const o of [...cloud,sun,...drops,vane,vaneTail,vaneTop,level])retain(o);
  return (active,packed)=>{
   const weather=packed%4,wind=Math.floor(packed/4)%4,rain=Math.floor(packed/16);
   cloud.forEach(o=>o.visible=weather===1||weather===2||weather===3);sun.visible=weather===0;
   drops.forEach(o=>{o.visible=weather>=2;paint(o,weather===2?blue:'#f5f2e3');o.scale.y=weather===2?.13:.055;});
   vaneTop.rotation.y=-wind*Math.PI/2;vaneTop.position.x=3+Math.sin(wind*Math.PI/2)*.25;vaneTop.position.z=1.02-Math.cos(wind*Math.PI/2)*.25;
   vaneTail.rotation.y=wind*Math.PI/2;
   level.visible=rain>0;level.scale.y=.043*rain;level.position.y=.743+level.scale.y/2;
   cues.forEach((c,i)=>c.visible=i===active);
  };
 }else if(kind==='cinema'){
  const crimson='#a6496a',velvet='#793856',wood='#593d55',screen='#cadad7';
  box(wood,3,1.35,-.363,5.65,.18,.14);
  box('#e8c597',3,1.27,-.284,4.15,2.08,.13);
  const panel=box(screen,3,1.27,-.205,3.83,1.82,.06);retain(panel);
  const ground=box('#628989',3,.749,-.155,3.83,.73,.025);retain(ground);
  const sun=orb('#ffe6a6',3.95,1.65,-.110,.37,.37,.043);retain(sun);
  const prop=box('#f6dfba',2.65,.989,-.099,.50,.29,.039);retain(prop);
  const wave=box('#ceac9a',3.60,.59,-.095,.64,.105,.039);retain(wave);
  for(const x of [.53,.66,.82,.97,5.03,5.18,5.34,5.47])
   box(x===.53||x===5.47?velvet:crimson,x,1.135,-.10,.21,2.21,.28);
  for(const z of [1,2,3,4,5])box(crimson,3,.021,z,.83,.042,1);
  for(const {x,z} of CINEMA_SEATS){
   box(wood,x,.195,z,.71,.37,.77);box(crimson,x,.398,z+.101,.70,.145,.55);
   box(velvet,x,.624,z+.36,.74,.65,.16);
   for(const dx of [-.358,.358])box('#d2a87a',x+dx,.51,z+.08,.08,.088,.57);
  }
  box('#725067',.45,.36,4.82,.77,.66,.67);box('#d5a477',.45,.72,4.82,.85,.12,.73);
  box('#58455c',.46,.892,4.64,.31,.20,.27);box('#ecc396',.46,.997,4.64,.28,.034,.23);
  box('#d6879e',.63,.81,4.99,.22,.036,.13);
  box('#564758',3.59,.37,3.59,.50,.74,.42);box('#756272',3.59,.795,3.59,.54,.29,.38);
  const lens=roll('#d3d6c8',3.59,.805,3.327,.24,.19,.24);lens.rotation.x=Math.PI/2;
  for(const dx of [-.16,.16]){const reel=roll('#dfb680',3.59+dx,1.035,3.59,.28,.062,.28);reel.rotation.x=Math.PI/2;}
  cue(3,3);
  return (active:number,frame:number)=>{
   const show=active>=0&&frame>0, i=Math.max(0,active);
   for(const o of [ground,sun,prop,wave])o.visible=show;
   paint(panel,show?['#96d0c9','#887aab','#d2a693'][i]:screen);
   paint(ground,['#507e99','#6a9769','#6b5576'][i]);
   sun.position.x=4.11-(frame-1)*.41;sun.position.y=1.83-(frame-1)*.15;
   prop.position.x=1.91+frame*.61;prop.position.y=i===0?.84:i===1?1.01+(frame-1)*.17:1.11;
   prop.rotation.z=i===1?Math.PI/4:0;prop.scale.set(i===0?.66:.37,i===0?.18:.36,.039);
   paint(prop,['#995b69','#e7978c','#ffdf82'][i]);
   wave.visible=show&&i===0;wave.position.x=2.15+frame*.59;cues[0].visible=active>=0;
  };
 }else if(kind==='school'){
  box(oak,4,1.19,-.413,3.04,.97,.10);box('#27594c',4,1.19,-.339,2.86,.81,.071);
  box(white,3.55,1.36,-.289,.78,.027,.019);box(white,4.35,1.07,-.289,.83,.025,.019);
  for(let i=0;i<4;i++)box(['#e3bd73','#8eb093','#d58a70','#83a2c3'][i],3.12+.4*i,.90,-.292,.22,.132+.03*i,.031);
  for(const [i,{x,z}] of SCHOOL_STATIONS.entries()){
   const c=['#348672','#b46b47','#5577a4'][i];
   for(const dx of [-.31,.31])box(oak,x+dx,.307,z,.09,.61,.67);
   box('#ba8250',x,.609,z,.93,.14,.82);box(c,x,.690,z,.86,.037,.76);
   book(x-.12,.714,z+.001,['#eaba68','#81af8d','#cd866b'][i]);
   if(i===0){orb('#83a85f',x+.27,.80,z,.22,.22,.22);roll('#708da6',x+.27,.84,z,.15,.22,.15);}
   if(i===1)for(let k=0;k<3;k++)box(['#db9553','#ddbf78','#78a796'][k],x+.28,.72+.058*k,z+.03,.31,.05,.28);
   if(i===2){roll('#a47c56',x+.29,.78,z+.06,.14,.19,.14);box('#d38555',x+.29,.92,z+.06,.037,.20,.043).rotation.z=.19;}
   status.push(orb(gold,x-.34,.782,z+.28,.155,.062,.155));
   cue(x,z+1);
  }
  leaf(.01,-.11);leaf(8,-.11);
 }else if(kind==='gym'){
  const line=(x:number,z:number,w:number,d:number,c=white)=>box(c,x,.012,z,w,.024,d);
  line(4,.14,7.48,.037);line(4,4.95,7.48,.037);line(.28,2.55,.039,4.85);line(7.72,2.55,.039,4.85);line(4,2.55,7.48,.034);
  for(let i=0;i<24;i++){const a=(i+.5)*Math.PI/12;line(4+Math.cos(a)*.79,2.55+Math.sin(a)*.79,.208,.035).rotation.y=-(a+Math.PI/2);}
  for(let i=0;i<7;i++)line(GYM_LINE.x-.48+i*.16,GYM_LINE.z,.125,.13);
  for(const [i,{x,z}] of GYM_CONES.entries()){
   line(x,z,.52,.52,'#aa674b');
   status.push(tip('#e47342',x,.27,z,.40,.50,.40));
   roll(white,x,.240,z,.241,.053,.241);
   for(let k=0;k<=i;k++)line(x+(k-i/2)*.11,z+.37,.067,.106,'#6a5553');
  }
  for(const x of [2.34,5.66]){
   box(oak,x,1.095,-.395,.91,.53,.15);box(paper,x,1.10,-.30,.76,.41,.052);box('#719ba6',x,1.06,-.27,.29,.163,.022);
   for(let i=0;i<15;i++){const a=i*Math.PI*2/15;orb('#d37b43',x+Math.cos(a)*.21,.97,-.06+Math.sin(a)*.21,.104,.041,.087);}
  }
  box('#b47852',.42,.20,-.08,1.04,.25,.43);orb('#d88c50',.22,.452,-.07,.30,.30,.30);orb('#d7ad59',.63,.43,-.072,.26,.26,.26);
 }else if(kind==='library'){
  const {shelf,desk,seat}=LIBRARY_STATIONS;
  const stacks=(x:number,z:number)=>{
   for(const dx of [-.46,.46])box(oak,x+dx,.66,z,.12,1.28,.52);
   for(const [j,y] of [.1,.43,.76,1.10].entries()){
    box(oak,x,y,z,1.01,.10,.55);
    if(j===3)continue;
    for(let i=0;i<5;i++){const id=LIBRARY_BOOK_IDS[(i+j*2)%LIBRARY_BOOK_IDS.length];
     box(LIBRARY_BOOKS[id].color,x-.35+.164*i,y+.178+(i%3)*.014,z+.02,.115,.238+(i%3)*.03,.33).rotation.z=i===3?-.10:0;
     box(paper,x-.35+.164*i,y+.23,z+.194,.060,.019,.029);
    }
   }
  };
  stacks(shelf.x,shelf.z);stacks(.65,-.09);stacks(3.45,-.09);
  box('#6f8d75',desk.x,.319,desk.z,1.04,.626,.84);box('#d9b089',desk.x,.663,desk.z,1.11,.12,.92);book(desk.x,.742,desk.z,'#577d70');
  box('#a27355',seat.x,.28,seat.z,1.10,.54,.79);box('#63988d',seat.x,.488,seat.z+.04,1.00,.12,.68);
  box('#79a496',seat.x,.62,seat.z-.28,1,.40,.21);book(seat.x+.23,.573,seat.z+.105,'#b76f65');
  leaf(6.17,.2);
  for(const p of [shelf,desk,seat])cue(p.x,p.z+1);
 }else if(kind==='space'){
  const brass='#dbb77f',base='#6978aa',blue='#69b9ce';
  for(let i=0;i<30;i++){
   const x=-.08+(i*13%31)*.206,y=.48+(i*11%19)*.06;
   orb(i%3===0?'#fee2a0':'#a4bded',x,y,-.353,i%4===0?.066:.041,i%4===0?.066:.041,.03);
  }
  for(const q of SPACE_STANDS){
   box('#515e8f',q.x,.28,q.z,1.22,.55,.84);box(base,q.x,.61,q.z,1.25,.13,.89);
   box(brass,q.x,.31,q.z+.42,.74,.068,.027);cue(q.x,q.z+1);
  }
  orb('#f0a344',.69,.92,1,.35,.35,.35);
  orb('#ffcc7c',.67,.96,1.09,.25,.25,.22);
  roll(brass,1.28,.801,1,.055,.30,.055);orb(blue,1.29,1.02,1,.49,.48,.49);
  const earthMarker=orb('#fff5d7',1.11,1.05,1.18,.10,.10,.08);retain(earthMarker);
  orb('#a6c283',1.27,1.23,1.065,.21,.065,.14);
  const small=[orb(SPACE_PLANETS[2][3],2.83,.92,1,.36,.36,.36),orb(SPACE_PLANETS[3][3],3.21,.84,1,.24,.24,.24)];
  const giant=[orb(SPACE_PLANETS[4][3],2.76,1,1,.59,.57,.59),orb(SPACE_PLANETS[5][3],3.32,.95,1,.41,.41,.41),roll(brass,3.32,.94,1,.67,.035,.67)];
  giant[2].rotation.z=.30;
  for(const o of [...small,...giant])retain(o);
  const planets=SPACE_PLANETS.map((planet,i)=>{
   const x=4.49+(i%4)*.31;if(i%4===0)box('#99accf',5,.712,1,1.16,.055,.60);
   const d=[.12,.19,.20,.15,.28,.24,.20,.20][i],o=orb(planet[3],x,.76+d/2,1,d,d,d);retain(o);return o;
  });
  return (active:number,progress:number)=>{
   cues.forEach((m,i)=>m.visible=active===i);
   earthMarker.position.set(active===0&&progress===1?1.47:1.11,1.05,1.18);
   const outer=active===1&&progress===1;
   small.forEach(o=>o.visible=!outer);giant.forEach(o=>o.visible=outer);
   planets.forEach((o,i)=>o.visible=(active===2&&progress===1)===(i>=4));
  };
 }else{
  const plan='#526c96', rim='#8eadd1', moon='#f3d297',metal='#8095bc';
  for(const x of [1.20,4.8])for(let i=0;i<6;i++)orb(i%2?moon:'#b5d6fa',x+(i%3-1)*.39,1.12+((i*5)%3-1)*.22,-.361,.048+(i%2)*.015,.056,.031);
  const c=SKY_CONSOLE;
  box('#536f9d',c.x,.315,c.z,1.19,.62,.84);box(metal,c.x,.668,c.z,1.19,.13,.9);
  orb('#8abbcd',c.x-.29,.873,c.z,.30,.30,.30);
  const sample=orb(moon,c.x+.30,.852,c.z,.23,.23,.23),rimMoon=orb('#e8bc79',c.x+.30,.854,c.z,.25,.07,.25);
  for(const x of [1,5]){
   roll(plan,x,.123,2,.80,.24,.80);
   for(const dx of [-.24,.24])box(metal,x+dx,.42,2,.087,.60,.10).rotation.z=dx*.88;
   if(x===5){
    const scope=roll(rim,x,1.01,2,.29,1.09,.29);scope.rotation.x=.88;
    roll('#4b6394',x,1.35,2+.392,.36,.11,.36).rotation.x=.88;
    orb('#9fd7dc',x,1.394,2+.453,.26,.11,.26).rotation.x=.88;
   }else{
    const p=orb('#bd9470',x,.904,2,.54,.54,.54);
    roll('#edd097',x,.91,2,.90,.03,.90).rotation.z=.48;p.rotation.z=.48;
   }
  }
  retain(sample);retain(rimMoon);cue(c.x,c.z+1);
  return (active:number,progress:number)=>{
   cues[0].visible=active>=0;
   const a=2*Math.PI*progress/8;
   sample.position.x=c.x+.34*Math.cos(a);sample.position.z=c.z+.23*Math.sin(a);
   rimMoon.position.x=sample.position.x;rimMoon.position.z=sample.position.z;
  };
 }
 status.forEach(retain);
 return (active:number,progress:number)=>{
  cues.forEach((m,i)=>{m.visible=active===i;});
  status.forEach((m,i)=>paint(m,(kind==='gym'?i<progress:!!(progress&(1<<i)))?'#7aae80':kind==='gym'?'#e47342':gold));
 };
}
