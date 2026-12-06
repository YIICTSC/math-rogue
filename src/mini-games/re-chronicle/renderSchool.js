// PixelCore renders the playfield, including geometry, normals, lighting and actors.
import {
  bakeScene, buildPalette, createBiped, createRenderer, formBevel, hexToLinear,
  loopBlink, makeStyle, paintSurface, patternOf, rampFrom, registerPalette, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { VIEW_HEIGHT, VIEW_WIDTH } from './simulation';
import { AKARI_MEETING, CANOPY_SEED, LIBRARY_ARCHIVE, PHASE_MEMORY, ROOMS, TIDE_MEMORY, WALL_KICK_MEMORY, canUsePassage } from './world';
import { basementRamps, buildBasement, drawBasement } from './renderBasement';
import { deepRamps, buildDeepWorld, drawDeepWorld } from './renderDeepWorld';
import { libraryRamps, buildLibrary, drawClimbWalls, drawLibrary } from './renderLibrary';
import { elcionRamps, buildElcion, drawElcion, drawClockworkLantern } from './renderElcion';
import { clocktowerRamps, buildClocktower, drawClocktower } from './renderClocktower';
import { templeRamps, buildTemple, drawTemple, drawReefEel } from './renderTemple';
import { vaultRamps, buildTidalVault, drawTidalVault } from './renderTidalVault';
import { forgeRamps, buildForge, drawForge, drawFurnaceWarden, drawKilnRoller } from './renderForge';
import { frostRamps, buildPermafrost, drawPermafrost } from './renderPermafrost';
import { observatoryRamps, buildObservatory, drawObservatory } from './renderObservatory';
import { gravityRamps, buildGravityGallery, drawGravityGallery, drawBalanceDial, upsideDownCharacterView } from './renderGravity';
import { boundaryRamps, buildBoundaryCastle, drawBoundaryCastle } from './renderBoundary';
import { twinRamps, buildTwinGate, drawTwinGate, drawMemoryEnd } from './renderTwinGate';
import { classroomRamps, classroomEnvironment, buildClassroom, drawClassroom } from './renderClassroom';

const stone = [0x171827, 0x29283c, 0x3e3c55, 0x585570, 0x77738c];
const moss = [0x142829, 0x29493e, 0x416352, 0x628266, 0x8aa577];
const bronze = [0x2a2030, 0x513745, 0x80504c, 0xbc7755, 0xf0b17b];
const ether = [0x15313e, 0x255c68, 0x4d9997, 0x91ded1, 0xe7feeb];
const skin = rampFrom([0x2d1b26, 0x704357, 0xb67369, 0xe9aa83, 0xffdbac], 7);
const coat = rampFrom([0x101220, 0x232a49, 0x3f5477, 0x668da4, 0xa3bfc5], 7);
const hair = rampFrom([0x120e1c, 0x232036, 0x3f3851, 0x68536b], 5);
const trousers = rampFrom([0x111422, 0x202638, 0x373b54, 0x5a627b], 6);
const redHair = rampFrom([0x301329,0x662339,0xa7373f,0xdf5c4b,0xff9363],6);
const starCoat = rampFrom([0x31182a,0x6f2437,0xa9333c,0xe3574b,0xf1ae76],7);
const starBoots = rampFrom([0x35182b,0x59243a,0x95373f,0xd16a54,0xf6d19b],6);
const sparks = [0xffc77a, 0xffeeac, 0xb9fef1, 0x84dbcc, 0xc2a6eb];
const twilight=[0x1b182d,0x2a2443,0x383254,0x473451,0x4f436b,0x60476a,0x62577f,0x76577f,0x847299,0x9d7095,0xb982a0,0xc58b91,0xe49890,0xffb095,0x4a6170];
const paletteNames={
  school:'re-chronicle-school',basement:'re-chronicle-basement',deep:'re-chronicle-deep',
  library:'re-chronicle-library',elcion:'re-chronicle-elcion',clocktower:'re-chronicle-clocktower',
  temple:'re-chronicle-temple',vault:'re-chronicle-vault',forge:'re-chronicle-forge',frost:'re-chronicle-permafrost',observatory:'re-chronicle-observatory',gravity:'re-chronicle-gravity-gallery',boundary:'re-chronicle-boundary',twin:'re-chronicle-twin-skies',classroom:'re-chronicle-classroom',
};
const amberLight = hexToLinear(0xffad68);
const leapLight = hexToLinear(0x7ff8c9);
const flashLight = hexToLinear(0xfaebbb);
const sharedRamps=[stone,moss,bronze,ether,skin,coat,hair,trousers,redHair,starCoat,starBoots,sparks];
const regionRamps={school:[twilight],basement:basementRamps,deep:deepRamps,library:libraryRamps,elcion:elcionRamps,
  clocktower:clocktowerRamps,temple:templeRamps,vault:vaultRamps,forge:forgeRamps,frost:frostRamps,observatory:observatoryRamps,gravity:gravityRamps,boundary:boundaryRamps,twin:twinRamps,classroom:classroomRamps};
for(const [region,ramps] of Object.entries(regionRamps)){
  registerPalette(paletteNames[region],buildPalette({ramps:[...sharedRamps,...ramps]}));
}

const layers = [
  { name: 'horizon', z: .86, parallax: .22, occ: 0 },
  { name: 'structure', z: .68, parallax: .7, occ: 0 },
  { name: 'fixtures', z: .54, parallax: 1, occ: 0 },
  { name: 'walk', z: .46, parallax: 1, occ: 210 },
  { name: 'front', z: .27, parallax: 1.13, occ: 0 },
];
const actorStyle = makeStyle({ z: .36, occ: 35, emis: 0, shade: 'bevel' });
const eyeStyle = makeStyle({ z: .345, occ: 0, emis: 110, shade: 'flat' });
const crystalStyle = makeStyle({ z: .40, occ: 0, emis: 96, shade: 'flat' });
const mineral = patternOf('grain', { seed: 85, scale: 8, contrast: 1 });
const env = {
  palette: paletteNames.school,
  ambient: { near: [.28, .27, .40], far: [.38, .29, .40] },
  fog: { near: [.055, .05, .091], far: [.12, .085, .16], start: .60, strength: .20 },
  sun: { dir: [-.48, .86], color: [1, .66, .54], intensity: .72 },
  bloom: { threshold: .83, intensity: .53, radius: 7, halo: .10 },
};
const schoolEnv={...env,sky:{top:[.045,.035,.085],bottom:[.18,.10,.15]}};
const basementEnv={
  ...env, palette:paletteNames.basement, sky:{top:[.009,.018,.030],bottom:[.040,.11,.13]},
  ambient:{near:[.20,.27,.35],far:[.21,.25,.35]},
  sun:{dir:[-.43,.92],color:[.44,.62,.87],intensity:.31},
  fog:{near:[.025,.047,.071],far:[.047,.084,.12],start:.55,strength:.24},
  bloom:{threshold:.78,intensity:.55,radius:6,halo:.08},
};
const cavernEnv={...basementEnv,palette:paletteNames.deep,ambient:{near:[.27,.32,.47],far:[.24,.28,.43]},
  fog:{near:[.025,.042,.087],far:[.052,.074,.135],start:.55,strength:.24}};
const treeEnv={...schoolEnv,palette:paletteNames.deep,ambient:{near:[.34,.30,.43],far:[.44,.36,.61]},
  sun:{dir:[.42,.92],color:[1,.74,.52],intensity:.78}};
const libraryEnv={...schoolEnv,palette:paletteNames.library,ambient:{near:[.27,.25,.40],far:[.31,.27,.48]},
  sun:{dir:[.5,.86],color:[1,.71,.53],intensity:.57},
  fog:{near:[.05,.034,.073],far:[.11,.065,.19],start:.60,strength:.22}};
const elcionEnv={...schoolEnv,palette:paletteNames.elcion,ambient:{near:[.35,.34,.46],far:[.43,.36,.53]},
  sun:{dir:[.68,.76],color:[1,.76,.62],intensity:.72},
  fog:{near:[.061,.043,.073],far:[.16,.094,.136],start:.60,strength:.21}};
const clocktowerEnv={...schoolEnv,palette:paletteNames.clocktower,ambient:{near:[.27,.30,.44],far:[.32,.28,.46]},
  sun:{dir:[.48,.86],color:[1,.67,.48],intensity:.69},
  fog:{near:[.045,.04,.08],far:[.105,.074,.146],start:.64,strength:.23}};
const templeEnv={...basementEnv,palette:paletteNames.temple,ambient:{near:[.23,.40,.52],far:[.26,.36,.53]},
  sun:{dir:[-.31,.95],color:[.48,.92,1],intensity:.44},
  fog:{near:[.025,.075,.117],far:[.042,.095,.176],start:.58,strength:.25}};
const vaultEnv={...templeEnv,palette:paletteNames.vault,ambient:{near:[.30,.37,.49],far:[.25,.31,.46]},
  sun:{dir:[-.38,.91],color:[.71,.91,1],intensity:.48},
  fog:{near:[.028,.055,.095],far:[.058,.081,.13],start:.58,strength:.19}};
const forgeEnv={...schoolEnv,palette:paletteNames.forge,ambient:{near:[.34,.27,.42],far:[.43,.23,.36]},
  sun:{dir:[-.47,.88],color:[1,.63,.49],intensity:.59},
  fog:{near:[.07,.043,.097],far:[.14,.052,.106],start:.60,strength:.24}};
const kilnEnv={...forgeEnv,ambient:{near:[.27,.30,.40],far:[.38,.24,.39]}};
const frostEnv={...schoolEnv,palette:paletteNames.frost,ambient:{near:[.31,.41,.55],far:[.27,.34,.46]},
  sun:{dir:[-.61,.79],color:[.63,.85,1],intensity:.64},
  fog:{near:[.037,.065,.12],far:[.058,.12,.19],start:.63,strength:.26}};
const observatoryEnv={...frostEnv,palette:paletteNames.observatory,
  ambient:{near:[.34,.35,.52],far:[.27,.32,.49]},
  sun:{dir:[-.42,.87],color:[.65,.79,1],intensity:.54},
  fog:{near:[.040,.052,.10],far:[.068,.09,.17],start:.62,strength:.23}};
const gravityEnv={...observatoryEnv,palette:paletteNames.gravity,
  ambient:{near:[.33,.31,.45],far:[.29,.29,.44]},
  sun:{dir:[-.43,.9],color:[.78,.84,1],intensity:.52},
  fog:{near:[.045,.051,.091],far:[.087,.076,.128],start:.63,strength:.21}};
const boundaryEnv={...schoolEnv,palette:paletteNames.boundary,ambient:{near:[.34,.30,.49],far:[.41,.33,.48]},
  sun:{dir:[-.54,.82],color:[1,.70,.59],intensity:.71},
  fog:{near:[.065,.046,.09],far:[.151,.093,.15],start:.60,strength:.29}};
const twinEnv={...boundaryEnv,palette:paletteNames.twin,ambient:{near:[.34,.31,.46],far:[.42,.32,.46]},
  sun:{dir:[-.39,.92],color:[.89,.72,.73],intensity:.53}};
const memoryEndEnv={...twinEnv,ambient:{near:[.26,.29,.46],far:[.23,.26,.44]},
  sun:{dir:[.38,.92],color:[.66,.73,1],intensity:.46},
  fog:{near:[.029,.058,.093],far:[.077,.084,.162],start:.59,strength:.22}};
const dedicatedScenes={
  basement: { build:buildBasement, environment:basementEnv },
  cavern: { build:(w,h)=>buildDeepWorld('cavern',w,h), environment:cavernEnv },
  tree: { build:(w,h)=>buildDeepWorld('tree',w,h), environment:treeEnv },
  library: { build:buildLibrary, environment:libraryEnv },
  elcion: { build:buildElcion, environment:elcionEnv },
  clocktower: { build:buildClocktower, environment:clocktowerEnv },
  temple: { build:buildTemple, environment:templeEnv },
  tidalVault: { build:buildTidalVault, environment:vaultEnv },
  furnace: { build:(w,h)=>buildForge('furnace',w,h), environment:forgeEnv },
  kiln: { build:(w,h)=>buildForge('kiln',w,h), environment:kilnEnv },
  furnaceWarden: { build:(w,h)=>buildForge('furnaceWarden',w,h), environment:forgeEnv },
  permafrost: { build:buildPermafrost, environment:frostEnv },
  frostSpire: { build:(w,h)=>buildPermafrost(w,h,'frostSpire'), environment:frostEnv },
  observatory: { build:buildObservatory, environment:observatoryEnv },
  gravityGallery: { build:buildGravityGallery, environment:gravityEnv },
  boundaryCastle: { build:buildBoundaryCastle, environment:boundaryEnv },
  twinGate: { build:buildTwinGate, environment:twinEnv },
  memoryEnd: { build:(w,h)=>buildTwinGate(w,h,'memoryEnd'), environment:memoryEndEnv },
  rememberedClassroom: { build:buildClassroom, environment:{...classroomEnvironment,palette:paletteNames.classroom} },
};
const arch = (x, y, w, h) => {
  const shoulder=Math.min(20,Math.floor(w/3));
  return [[x,y+h],[x,y+24],[x+5,y+8],[x+shoulder,y],
    [x+w-shoulder,y],[x+w-5,y+8],[x+w,y+24],[x+w,y+h]];
};
const pseudo = (i, j) => ((Math.imul(i + 1043, 46271) ^ Math.imul(j + 89, 97873)) >>> 0) % 991 / 991;

function buildSchool(id, panorama, viewWidth) {
  const room = ROOMS[id];
  const hall = id === 'hall';
  return bakeScene({
    seed: hall ? 628 : 435, view: [viewWidth, VIEW_HEIGHT], size: [room.width+94, VIEW_HEIGHT],
    layers,
    stages: [
      { name: 'twilight', paint({ layers: L }) {
        const far = L.horizon.brush({ occ: 0, z: .91 });
        if (panorama) {
          for (let y=0;y<panorama.height;y++) {
            for (let x=0;x<panorama.width;x++) {
              const i=(y*panorama.width+x)*4;
              far.put(x,y,(panorama.data[i]<<16)|(panorama.data[i+1]<<8)|panorama.data[i+2]);
            }
          }
          return;
        }
        const colours = [0x2c2b52, 0x423357, 0x604163, 0x79516c, 0xa36976, 0xcb8b82, 0xd89988, 0xa9717c];
        for (let y=0;y<330;y++) far.rect(0,y,far.w,1,colours[Math.min(7, Math.floor(y/32))]);
        for (let i=0;i<46;i++){
          const x=i*25, y=25+pseudo(i,3)*144, w=24+pseudo(i,2)*118;
          far.rect(x,y,w,2,i%3===0?0xce9087:0x7d5675);
          far.rect(x+8,y+2,w*.56,2,0x92627b);
        }
        for (let i=0;i<54;i++){
          const x=i*23, y=211-pseudo(i,4)*52;
          far.rect(x,y,22,122,i%4===1?0x413b62:0x372f56);
          far.tri(x-4,y,x+11,y-14,x+25,y,i%4===1?0x413b62:0x372f56);
          if(i%3===0)far.rect(x+7,y+15,2,4,0xb57a80);
        }
      }},
      { name: hall ? 'school windows' : 'observatory grounds', paint({ layers: L }) {
        const wall=L.structure.brush({ occ: 0, z: .69 });
        if(hall){
          wall.rect(0,0,wall.w,48,0x252437);
          wall.rect(0,42,wall.w,6,0x4d3d51);
          wall.rect(0,224,wall.w,113,0x353047);
          for(let x=-7;x<wall.w;x+=158){
            wall.brush({z:.69}).poly(arch(x,43,148,196),0x251e32);
            wall.brush({z:.68}).poly(arch(x+5,48,138,180),0x8d6477);
            // Clear glass shows the sky plate, with interrupted mullions on top.
            for(let dy=0;dy<167;dy++){
              const edge=dy<8?20-Math.floor(dy*15/8):Math.max(0,5-Math.floor((dy-8)*5/16));
              for(let dx=edge;dx<128-edge;dx++)wall.erase(x+10+dx,53+dy);
            }
            wall.brush({z:.67}).rect(x+72,52,5,170,0x30273a);
            wall.rect(x+10,111,128,5,0x37293e);
            wall.rect(x+10,168,128,5,0x37293e);
            wall.rect(x+11,174,2,38,0xd89881);
            wall.line(x+74,117,x+48,142,0xe6a581);
            wall.line(x+48,142,x+53,153,0x926379);
            wall.rect(x+6,219,138,8,0x7b5463);
            wall.rect(x+2,227,146,5,0x4d3a53);
          }
          for(let y=246;y<316;y+=15){
            wall.rect(0,y,wall.w,1,0x56435a);
            for(let x=(y%2)*14;x<wall.w;x+=35)wall.rect(x,y,1,13,0x28243d);
          }
        } else {
          for(let i=0;i<36;i++){
            const x=i*39,y=193+pseudo(i,4)*43;
            const color=i%2===1?0x334452:0x414d60;
            wall.poly([[x-27,285],[x+6,y-36],[x+31,y-10],[x+54,285]],color);
            wall.disc(x+11,y-22,13,color);
            wall.disc(x+21,y-8,18,color);
          }
          for(const x of [61,403,810,1050]){
            wall.rect(x,129,63,162,0x39384c);
            wall.poly([[x-5,131],[x+24,84],[x+40,84],[x+70,131]],0x493b55);
            wall.rect(x+12,144,10,25,0x886674);
            wall.rect(x+39,144,10,25,0x98666e);
            wall.rect(x+4,215,55,4,0x574658);
          }
          wall.rect(0,273,wall.w,53,0x403a4b);
          for(let x=0;x<wall.w;x+=28)wall.rect(x,273,15,5,0x777072);
        }
      }},
      { name: 'weathered masonry and shelter', paint({ layers: L }) {
        const props=L.fixtures.brush({z:.54,occ:0});
        for(let x=hall?147:39;x<props.w;x+=hall?158:204){
          const y=hall?4:202, h=room.floor-y;
          const col=shapeRect(x,y,hall?15:9,h);
          paintSurface(props,col,formBevel(col,{width:3}),{ramp:hall?stone:moss,pattern:mineral},{z:.55});
          props.rect(x-4,y,24,6,0x706075);
          for(let j=y+19;j<room.floor;j+=22)props.line(x,j,x+13,j+2,0x484256);
          if(hall){
            props.rect(x-4,228,24,5,0x79617a);
            props.rect(x-2,233,20,7,0x3e374d);
            for(let j=0;j<5;j++){
              const offset=Math.round(pseudo(x,j)*21)-10;
              props.line(x+6,242+j*9,x+offset,258+j*8,0x44544b,2);
              props.disc(x+offset,250+j*8,3,0x607258);
            }
          }
        }
        for(let x=32;x<props.w;x+=96){
          if(hall){
            props.rect(x,269,52,5,0x79566a);
            props.rect(x+3,274,4,22,0x403347);
            props.rect(x+43,274,4,22,0x403347);
            props.rect(x+11,265,17,4,0x535975);
            props.rect(x+25,263,11,2,0x9c7585);
            props.rect(x+36,260,14,7,0x504359);
          }else{
            props.rect(x,278,34,18,0x484450);
            props.rect(x,277,34,3,0x736478);
            for(let j=0;j<8;j++)props.line(x+4+j*4,278,x+j*4,269-pseudo(x,j)*15,0x61806b);
          }
        }
        for(const {x,y,gate,small} of [{...room.save,gate:false},...room.passages.filter(p=>p.link!=='schoolReturn').map(p=>({...p.at,gate:true,small:!!p.requires}))]){
          const w=small?41:gate?62:44,h=small?55:gate?88:56;
          props.poly(arch(x-w/2,y-h,w,h),gate?0x62546d:0x5b545d);
          props.poly(arch(x-w/2+5,y-h+7,w-10,h-7),0x252738);
          props.poly(arch(x-w/2+9,y-h+10,w-18,h-10),gate?0x384458:0x294a48);
          props.rect(x-w/2-2,y-8,w+4,6,0x746478);
          props.rect(x-4,y-h+20,8,2,gate?0xc48874:0x6f9c87);
        }
      }},
      { name: 'walkable stone and wood', paint({ layers: L }) {
        const floor=L.walk;
        for(const [x,y,w,h] of [[0,room.floor,room.width,60],...room.platforms]){
          const surface=shapeRect(x,y,w,h);
          paintSurface(floor,surface,formBevel(surface,{width:4}),{ramp:hall?stone:moss,occ:200,pattern:mineral},{z:.46});
          floor.brush({z:.445,occ:185}).rect(x,y,w,1,hall?0xa58292:0x8daa83);
          floor.rect(x,y+2,w,2,hall?0x5d536b:0x597c61);
          for(let j=x+11;j<x+w-6;j+=22)floor.line(j,y+4,j+(j%3-1)*3,y+Math.min(h-2,11),hall?0x343047:0x2e493d);
          if(h>20){
            for(let j=x+3;j<x+w-3;j+=6){
              const y2=y+7+Math.floor(pseudo(j,5)*45), len=1+4*pseudo(j,6);
              floor.rect(j,y2,len,1,hall?0x655269:0x53685b);
            }
          }
        }
      }},
      { name: 'foreground', paint({ layers: L }) {
        const front=L.front.brush({z:.27,occ:0});
        for(let i=0;i<24;i++){
          const x=i*61+Math.round(pseudo(i,7)*20),y=320+Math.round(pseudo(i,8)*37);
          front.poly([[x-9,360],[x,y+5],[x+12,y],[x+24,360]],hall?0x211f32:0x202d37);
          front.line(x+10,y+1,x+16,y+7,hall?0x6b5268:0x587263);
          if(!hall || i%4===0){
            for(let j=0;j<5;j++)front.line(x+j*4,346,x-6+j*8,y-9-pseudo(i,j)*18,0x354e49,2);
          }
        }
      }},
    ],
  });
}

function diamond(batch,x,y,w,h,colour){
  batch.tri(x-w,y,x,y-h,x+w,y,colour);
  batch.tri(x-w,y,x,y+h,x+w,y,colour);
}
function crystal(r,x,y,t,active){
  const batch=r.batch.style(crystalStyle);
  y+=Math.round(Math.sin(t*2.4)*3);
  const colors=active?ether:bronze;
  diamond(batch,x,y,8,12,colors[2]);
  batch.tri(x-8,y,x,y-12,x+1,y+5,colors[3]);
  batch.tri(x,y-12,x+8,y,x+1,y+5,colors[1]);
  batch.line(x-3,y+4,x,y-8,1,colors[4]);
  if(active){
    r.fx.glow(x,y,20,0x69d6b3,.24);
    r.addLight({x,y,color:leapLight,intensity:1.1,radius:63,kind:'point'});
  }
}

function drawBurst(r, burst, motion){
  const {x,y,kind,age}=burst;
  const large=kind==='shatter', color=kind==='bubble'?0x9beac7:(kind==='phase'||kind==='gravity')?0x94e4f2:kind==='hurt'?0xed8189:kind==='kick'?0xfcd490:kind==='guard'?0x94d3ed:kind==='star'?0xffda7c:kind==='swap'?0xc8b1f2:large?0x89c8c6:0xffddab;
  const alpha=Math.max(0,1-age/(large?31:19));
  if(!alpha)return;
  const fx=r.fx.style({blend:'add',lit:false,z:.31});
  fx.glow(x,y,large?44:19,color,alpha*.54);
  if(motion){
    fx.ring(x,y,7+age*(large?2.1:1.0),large?2:1,color,alpha*.65,large?.7:.92);
    for(let i=0;i<(large?21:9);i++){
      const angle=i*2.39, velocity=1+pseudo(i,5)*(large?3.5:1.8);
      const px=x+Math.cos(angle)*age*velocity, py=y+Math.sin(angle)*age*velocity+age*age*.043;
      fx.line(px,py,px-Math.cos(angle)*velocity*3,py-Math.sin(angle)*velocity*2,large?2:1,color,alpha);
    }
  }
  fx.star(x,y,3+alpha*(large?22:8),color,alpha,2);
}

function drawGuardian(r, enemy, t){
  const x=Math.round(enemy.x), y=enemy.y, f=enemy.face;
  const stretch=enemy.phase==='lunge'?7:0;
  const pose=enemy.phase==='rest'?7:Math.round(Math.sin(t*4)*2);
  const b=r.batch.style(actorStyle);
  const c=enemy.hit>2?0xffd7a0:0x5c4868;
  r.fx.ellipse(x,y-1,31,5,0x100b1b,.45);
  b.line(x-13,y-27,x-26-stretch*f,y-7,6,0x30263d);
  b.line(x+13,y-27,x+24+stretch*f,y-7,6,0x30263d);
  b.tri(x-30-stretch*f,y-5,x-19,y-11,x-15,y-3,0x806179);
  b.tri(x+31+stretch*f,y-5,x+18,y-11,x+13,y-3,0x806179);
  const top=y-37+pose;
  b.tri(x-24,top+3,x,top-16,x+21,top+3,c);
  b.tri(x-21,top+1,x+21,top+1,x+3,top+28,c);
  b.tri(x-18,top+1,x-4,top-12,x+1,top+18,0x8b6982);
  b.line(x+f*9,top-10,x+f*30,top+5,6,0x986d74);
  b.tri(x+f*23,top-11,x+f*(39+stretch),top+8,x+f*18,top+11,c);
  const firing=enemy.phase==='charge' || enemy.phase==='lunge';
  diamond(b.style(eyeStyle),x+f*8,top+2,5,7,firing?0xffbe80:0x8074af);
  if(firing){
    r.fx.glow(x+f*12,top+2,24,0xff784b,.46);
    r.addLight({x,y:top,color:amberLight,intensity:1.4,radius:74,kind:'point'});
    if(enemy.phase==='charge')r.fx.band(x+f*10,top+5,x+f*85,y-5,3,12,0xfeaa75,.20+Math.sin(t*25)*.08);
  }
  for(let i=0;i<enemy.hp;i++)b.style(eyeStyle).rect(x-15+i*8,top-25,5,2,0xffbf85);
}

const swordHands=[12,20,3,15], restHands=[NaN,NaN,NaN,NaN];
function drawActor(r, hero, p, t, motion){
  const x=Math.round(p.x), y=Math.round(p.y), f=p.face;
  const running=p.grounded && Math.abs(p.vx)>.35;
  const attacking=p.attack>1;
  hero.pose.legs=running||p.swimming?'walk':p.grounded?'stand':'kneel';
  hero.pose.turn=f;
  hero.pose.stride=(t*(p.swimming?1.69:p.dash?4:2.85))%1;
  hero.pose.breath=Math.sin(t*3)*.7;
  hero.pose.lean=attacking?.16:p.swimming?.31:p.dash?.24:running?.11:0;
  hero.pose.blink=loopBlink(t,4,3,2);
  hero.pose.hands.set(attacking?swordHands:restHands);
  hero.build();
  const b=r.batch.style(actorStyle);
  const wind=running||p.dash?14:8;
  const trail=Math.round(Math.sin(t*8)*2);
  b.tri(x-f*2,y-25,x-f*(wind+5),y-21+trail,x-f*3,y-19,0x9d4356);
  b.line(x-f*3,y-23,x-f*wind,y-22+trail,1,0xdd6470);
  if(p.hurt<13 || !motion || p.hurt%3!==0)hero.draw(r,x,y,.351);
  b.style(eyeStyle).line(x,y-23,x-f*5,y-24,2,p.hurt?0xefa498:0xd85867);
  if(attacking){
    const phase=1-p.attack/21;
    const angle=-2+phase*3.9;
    const tipX=x+f*(14+Math.cos(angle)*26), tipY=y-18+Math.sin(angle)*29;
    b.line(x+f*7,y-18,tipX,tipY,3,0x89cab9);
    b.line(x+f*9,y-19,tipX,tipY-1,1,0xe6f9d4);
    if(p.attack<=16 && p.attack>=7){
      const fx=r.fx, alpha=Math.sin((p.attack-6)/11*Math.PI);
      fx.band(x+f*15, y-36, tipX, tipY, 3, 12, 0x84e7c6, alpha*.62);
      fx.band(x+f*20, y-39, tipX, tipY-3, 1, 5, 0xe9ffd5, alpha*.88);
      fx.star(tipX,tipY,3,0xfaf7d5,alpha,1);
      r.addLight({x:tipX,y:tipY,color:flashLight,intensity:alpha*.8,radius:52,kind:'point'});
    }
  }
  if(p.dash && motion){
    r.fx.band(x,y-14,x-f*34,y-18,11,1,0x787bce,.45);
    r.fx.band(x,y-23,x-f*24,y-26,4,1,0x9fe1cb,.52);
  }
}

function drawAkari(r, hero, p, t, motion, waiting=false){
  const x=Math.round(p.x), y=Math.round(p.y), f=p.face;
  const running=!waiting && p.grounded && Math.abs(p.vx)>.35;
  const casting=!waiting && p.attack>0;
  const reach=casting?(p.attack>21?3:16):9;
  const bob=motion?Math.round(Math.sin(t*7.5)*2):0;
  hero.pose.legs=running||p.swimming?'walk':p.grounded?'stand':'kneel';
  hero.pose.turn=f;
  hero.pose.stride=(t*(p.swimming?1.5:p.dash?4.25:2.75))%1;
  hero.pose.breath=Math.sin(t*3)*.7;
  hero.pose.lean=p.swimming?.27:running?.085:casting?.10:0;
  hero.pose.blink=loopBlink(t,4,3,2);
  hero.pose.hands[0]=reach;
  hero.pose.hands[1]=casting?21:16;
  const b=r.batch.style(actorStyle);
  const trail=running||p.dash?13:8;
  // The side ponytail follows the change in momentum one pose behind her head.
  b.line(x-f*5,y-31,x-f*(trail+3),y-25+bob,5,0x762338);
  b.line(x-f*7,y-32,x-f*(trail+4),y-28+bob,3,0xd6584c);
  b.tri(x-f*(trail+4),y-31+bob,x-f*(trail+9),y-19+bob,x-f*(trail-2),y-21,0xa7373f);
  b.tri(x-f*2,y-26,x-f*(trail+4),y-13+bob,x+f*2,y-17,0x922e42);
  b.line(x-f*1,y-24,x-f*(trail+1),y-15+bob,1,0xfcbe76);
  hero.build();
  if(waiting||p.hurt<13||!motion||p.hurt%3!==0)hero.draw(r,x,y,.35);
  b.style(eyeStyle).rect(x-f*4,y-31,3,2,0xffd16e);
  b.rect(x-f*3,y-32,1,4,0xfff0a2);
  b.rect(x-f*2,y-16,4,2,0xeab273);
  const tipX=x+(reach+7)*f, tipY=y-(casting?26:25);
  b.style(actorStyle).line(x+(reach-4)*f,y-7,tipX,tipY,2,0xbc7755);
  b.style(crystalStyle).line(x+(reach-1)*f,y-12,tipX,tipY,1,0xffce78);
  const charging=casting && p.attack>21;
  const fx=r.fx.style({blend:'add',lit:false,z:.32});
  fx.star(tipX,tipY,charging?7:4,0xffe5a6,charging?.97:.72,1);
  if(charging)fx.ring(tipX,tipY,7+(p.attack-21)*1.2,1,0xffcb76,.65,.8);
}

function drawRootGuardian(r, enemy, t){
  const {x,y,phase,face,hit,hp,timer}=enemy, top=y-31;
  const b=r.batch.style(actorStyle), waking=phase==='charge';
  const bark=hit>2?0xffd7a0:0x744859;
  b.tri(x-30,y,x-8,top,x+9,top-8,bark);
  b.tri(x+8,top-8,x+28,y,x-24,y,0x4d3447);
  b.line(x-4,top-1,x-18,y-16,4,bark);
  b.line(x+7,top+2,x+19,y-10,3,0x96735a);
  b.line(x-1,top-4,x+face*16,top-13,7,0x633d4c);
  b.tri(x+face*12,top-13,x+face*23,top-23,x+face*24,top-12,bark);
  b.tri(x-10,top+9,x-26,top+12,x-25,top+5,0x6c464d);
  diamond(b.style(eyeStyle),x+face*8,top+4,6,8,waking?0xfcc887:0x8de5c4);
  const fx=r.fx.style({blend:'add',lit:false,z:.36});
  if(waking){
    const charge=1-timer/35;
    fx.band(x+face*15,y-5,x+face*(44+charge*110),y-5,5,3,0xfc986b,.32);
    fx.ring(x+face*8,top+4,12+7*charge,1,0xffad68,.38+Math.sin(t*22)*.12,.85);
  }
  for(let i=0;i<hp;i++)b.rect(x-8+i*7,top-24,4,2,0xf8b984);
}

function drawProjectiles(r, star, wave, beam){
  const fx=r.fx.style({blend:'add',lit:false,z:.34});
  if(star){
    const f=Math.sign(star.vx);
    fx.band(star.x,star.y,star.x-f*18,star.y,7,1,0xffb75e,.77);
    fx.star(star.x,star.y,7,0xffffcb,1,2);
    fx.glow(star.x,star.y,18,0xffc869,.23);
    r.addLight({x:star.x,y:star.y,color:flashLight,intensity:.72,radius:48,kind:'point'});
  }
  if(wave){
    const f=Math.sign(wave.vx);
    if(beam){
      fx.band(wave.x,wave.y,wave.x-f*21,wave.y,5,1,0xfa9a65,.76);
      fx.line(wave.x-f*12,wave.y,wave.x+f*3,wave.y,2,0xffe39f,.95);
    }else{
      fx.band(wave.x,wave.y,wave.x-f*19,wave.y,14,2,0xfb846e,.61);
      fx.line(wave.x-f*5,wave.y+5,wave.x+f*4,wave.y-5,2,0xffd49e,.85);
    }
  }
}

function drawPassages(r, game, room){
  const fx=r.fx.style({blend:'add',lit:false,z:.49});
  for(const passage of room.passages){
    if(!passage.requires||(passage.link==='schoolReturn'&&game.progress.room==='hall'&&!game.progress.classroomMemory))continue;
    const {x,y}=passage.at;
    const open=canUsePassage(game.progress,passage);
    if(passage.link==='schoolReturn'&&game.progress.room==='hall'){
      const frame=r.batch.style(actorStyle);
      frame.rect(x-17,y-55,34,55,stone[0]);
      frame.line(x-17,y,x-17,y-55,4,bronze[3]);frame.line(x+17,y,x+17,y-55,4,bronze[3]);
      frame.line(x-17,y-55,x+17,y-55,4,bronze[4]);
    }
    fx.star(x,y-37,4,open?0xacf5d8:0xd88970,open?.75:.40,1);
    if(open)fx.glow(x,y-31,27,0x73cfd3,.31);
  }
}

export function openSchool(canvas, panorama, motion, viewWidth=VIEW_WIDTH) {
  const ceiling=viewWidth===VIEW_WIDTH?'high':'med';
  const renderer=createRenderer(canvas,{width:viewWidth,height:VIEW_HEIGHT,quality:motion?'med':'low',autoResize:false});
  if(motion)renderer.setAutoQuality({floor:'low',ceil:ceiling});
  renderer.preloadPalette(paletteNames.school);
  const baked=new Map(), mirror=upsideDownCharacterView(renderer);
  const ronin=createBiped({H:34,skin,top:coat,legs:trousers,hair,outline:0x101022,belt:true,hem:.35,hairLen:.16,name:'ronin'});
  const akari=createBiped({H:33,head:.31,build:.86,skin,top:starCoat,legs:starBoots,hair:redHair,
    over:[0x614045,0xb3806c,0xeccfa4,0xffe8bd],overSpan:.23,outline:0x231422,belt:true,hem:.36,name:'akari'});
  let current;
  return {
    draw(game){
      if(renderer.contextLost)return;
      const {progress, player, guardian, tick, burst, star, wave}=game;
      const underground=progress.room==='basement', library=progress.room==='library', elcion=progress.room==='elcion';
      const deep=progress.room==='cavern'||progress.room==='tree', clocktower=progress.room==='clocktower', temple=progress.room==='temple';
      if(progress.room!==current){
        current=progress.room;
        const config=dedicatedScenes[current];
        const scene=baked.get(current) ?? (config ? config.build(viewWidth,VIEW_HEIGHT) : buildSchool(current,panorama,viewWidth));
        // Keep only the current room and the most recent room for immediate backtracking.
        baked.delete(current);
        baked.set(current,scene);
        if(baked.size>2)baked.delete(baked.keys().next().value);
        renderer.setEnvironment(config?.environment ?? schoolEnv);
        renderer.setLayers(scene.layers);
      }
      const room=ROOMS[current], t=tick/60, hall=current==='hall', camera=Math.round(game.camera);
      renderer.begin({x:camera,y:Math.round(game.cameraY)},t);
      const r=renderer, fx=r.fx;
      if(underground){
        drawBasement(r,game,viewWidth,motion);
        if(!progress.akariJoined && AKARI_MEETING.x>camera-40 && AKARI_MEETING.x<camera+viewWidth+40){
          drawAkari(r,akari,{...AKARI_MEETING,face:-1,grounded:true},t,motion,true);
        }
      }else if(library){
        drawLibrary(r,game,viewWidth,VIEW_HEIGHT,motion);
        const memory=!progress.wallKick?WALL_KICK_MEMORY:!progress.archiveMemory?LIBRARY_ARCHIVE:null;
        if(memory)crystal(r,memory.x,memory.y-24,t,true);
      }else if(elcion){
        drawElcion(r,game,viewWidth,motion);
      }else if(clocktower){
        drawClocktower(r,game,viewWidth,VIEW_HEIGHT,motion);
        if(!progress.phaseDash)crystal(r,PHASE_MEMORY.x,PHASE_MEMORY.y-24,t,true);
      }else if(temple){
        drawTemple(r,game,viewWidth,VIEW_HEIGHT,motion);
        if(!progress.tideBreath)crystal(r,TIDE_MEMORY.x,TIDE_MEMORY.y-17,t,true);
      }else if(current==='tidalVault'){
        drawTidalVault(r,game,viewWidth,VIEW_HEIGHT,motion);
      }else if(current==='furnace'||current==='kiln'){
        drawForge(r,game,viewWidth,motion);
      }else if(current==='furnaceWarden'){
        drawFurnaceWarden(r,game,viewWidth,motion);
      }else if(current==='twinGate'){
        drawTwinGate(r,game,viewWidth,motion);
      }else if(current==='memoryEnd'){
        drawMemoryEnd(r,game,viewWidth,motion);
      }else if(current==='rememberedClassroom'){
        drawClassroom(r,game,viewWidth,motion);
      }else if(current==='boundaryCastle'){
        drawBoundaryCastle(r,game,viewWidth,motion);
      }else if(current==='gravityGallery'){
        drawGravityGallery(r,game,viewWidth,motion);
      }else if(current==='observatory'){
        drawObservatory(r,game,viewWidth,motion);
      }else if(current==='permafrost'||current==='frostSpire'){
        drawPermafrost(r,game,viewWidth,motion);
      }else if(deep){
        drawDeepWorld(r,game,viewWidth,motion);
      }else{
        fx.style({blend:'add',lit:false,z:.50});
        for(let i=0;i<5;i++){
          const x=126+i*158+Math.floor(camera/158)*158;
          const y=154+(i%3)*11;
          r.addLight({x,y:y+67,color:amberLight,intensity:hall?.75:.5,radius:115,kind:'point'});
          if(hall)fx.band(x+6,y-39,x-110,294,14,65,0xe8a681,.09);
          if(hall)fx.band(x+10,y-31,x-95,296,4,28,0xffbe94,.07);
        }
      }
      if(!elcion)drawClimbWalls(r,current,progress.wallKick);
      if(current==='tree'&&!progress.canopySeed)crystal(r,CANOPY_SEED.x,CANOPY_SEED.y-17,t,progress.wallKick);
      drawPassages(r,game,room);
      const resting=room.save;
      crystal(r,resting.x,resting.y-26,t,true);
      const memory=room.memory;
      if(memory){
        const remaining=hall?!progress.recovered:current==='tree'?!progress.treeMemory:!progress.leap;
        if(remaining)crystal(r,memory.x,memory.y-18,t,hall?progress.leap:current==='tree'||progress.cleared);
      }
      if(guardian && guardian.x>camera-84 && guardian.x<camera+viewWidth+84){
        if(guardian.kind==='dial')drawBalanceDial(r,guardian,tick,motion);
        else if(guardian.kind==='kiln')drawKilnRoller(r,guardian,tick,motion);
        else if(guardian.kind==='reef')drawReefEel(r,guardian,tick,motion);
        else if(guardian.kind==='lantern')drawClockworkLantern(r,guardian,tick,motion);
        else if(guardian.kind==='root')drawRootGuardian(r,guardian,t);
        else drawGuardian(r,guardian,t);
      }
      if(motion&&current!=='permafrost'&&current!=='frostSpire'&&current!=='observatory'&&current!=='gravityGallery'&&current!=='memoryEnd'&&current!=='rememberedClassroom'){
        fx.style({blend:'add',lit:false,z:.31});
        for(let i=0;i<32;i++){
          const x=(i*249+t*(2+i%5))%room.width,y=55+((i*149-t*(1+i%3))%230+230)%230;
          if(x>camera-4&&x<camera+viewWidth+4)fx.rect(x,y,1+i%2,1,i%3===0||underground?0x90d6cc:0xf9bd91,.16+(Math.sin(t*2+i)+1)*.07);
        }
      }
      const actorRenderer=player.gravity<0?mirror(player.y):r;
      if(progress.hero==='akari')drawAkari(actorRenderer,akari,player,t,motion);
      else drawActor(actorRenderer,ronin,player,t,motion);
      if(player.dash&&progress.phaseDash){
        fx.style({blend:'add',lit:false,z:.357});
        fx.band(player.x-3*player.face,player.y-16*player.gravity,player.x-38*player.face,player.y-13*player.gravity,8,1,0x8fe7ed,.57);
        if(motion)fx.band(player.x-6*player.face,player.y-22*player.gravity,player.x-48*player.face,player.y-18*player.gravity,3,1,0x9fbde5,.49);
      }
      drawProjectiles(r,star,wave,elcion||current==='gravityGallery');
      if(burst)drawBurst(r,burst,motion);
      renderer.end();
    },
    captureFrame(view, scale=1){return renderer.captureDataURL(view,scale);},
    dispose(){renderer.dispose();baked.clear();},
  };
}
