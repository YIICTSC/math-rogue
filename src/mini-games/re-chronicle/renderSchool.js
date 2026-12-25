import {createChronicleCompatibilityRenderer,isKnownSoftwareWebGL} from './renderCompatibility.js';
import {ECHO_TRAIL_ROOMS,isEchoRoute} from './echoTrail';
import {buildEchoTrail,drawEchoTrail,echoTrailRamps,echoTrailEnvironment} from './renderEchoTrail';
import {drawFinalEcho} from './renderFinalEcho';
import {buildFinalWalkway,drawFinalWalkway,finalWalkwayRamps,finalWalkwayEnvironment,finalWalkwayRoomIds,drawFinalWalkwayGate} from './renderFinalWalkway';
import {buildLostStarport,drawLostStarport,lostStarportRamps,lostStarportEnvironment,starportRenderIds,lostStarportDoor} from './renderLostStarport';
import {ROOFTOP_MARKET_ROOMS} from './rooftopMarketRooms';
import {buildRooftopMarket,drawRooftopMarket,rooftopMarketRamps,rooftopMarketEnvironment} from './renderRooftopMarket';
import {isDestinationRoute} from './finalDistrictRegistry';
import {drawChronicleMobility} from './renderChronicleMobility';
import {isSpineRoute} from './backstageSpineRegistry';
import { DUSK_ROOMS } from './duskShelfRooms';
import { buildDuskShelves,drawDuskShelves,duskRamps,duskEnvironment } from './renderDuskShelves';
import { CRAFT_ROOMS } from './reverseCraftRooms';
import { buildReverseCraft,drawReverseCraft,reverseCraftRamps,reverseCraftEnvironment } from './renderReverseCraft';
import { THEATRE_ROOMS } from './mirrorTheatreRooms';
import { buildMirrorTheatre,drawMirrorTheatre,theatreRamps,theatreEnvironment } from './renderMirrorTheatre';
import { STARWIND_ROOMS } from './starwindLighthouseRooms';
import { buildStarwindLighthouse,drawStarwindLighthouse,starwindRamps,starwindEnvironment } from './renderStarwindLighthouse';
import { SNOWGLASS_ROOMS } from './snowglassRooms';
import { buildSnowglass,drawSnowglass,snowglassRamps,snowglassEnvironment } from './renderSnowglass';
import { GREENHOUSE_ROOMS } from './cloudGreenhouseRooms';
import { buildCloudGreenhouse,drawCloudGreenhouse,greenhouseRamps,greenhouseEnvironment } from './renderCloudGreenhouse';
// PixelCore renders the environment, enemies, contact shadows and local lights.
import {
  bakeScene, buildPalette, createContext, createRenderer, formBevel, hexToLinear,
  makeStyle, paintSurface, patternOf, rampFrom, registerPalette, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { drawChronicleScore } from './renderChronicleScore';
import { techniquePlateIn } from './chronicleTechniqueJournal';
import { finisherSealIn } from './chronicleFinisherSeals';
import { drawFinisherFx, FINISHER_FX_MS } from './renderFinishers';
import { drawFieldEncounter } from './renderFieldEncounter';
import { heroLayer } from './renderHeroes';
import { REN_MEETING, VIEW_HEIGHT, VIEW_WIDTH } from './simulation';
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
import { drawChronicleTechnique } from './renderTechniques';
import { annexExpansionRoomIds,annexExpansionRamps,annexExpansionEnvironment,buildAnnexExpansion,drawAnnexExpansion } from './renderAnnexExpansion';
import { TIDE_ANNEX_ROOMS } from './tideAnnexRooms';
import { tideAnnexRamps, tideAnnexEnvironment, buildTideAnnex, drawTideAnnex, tideAnnexDoor } from './renderTideAnnex';
import { resonanceRamps, resonanceEnvironment, buildResonance, drawResonance, resonanceDoor } from './renderResonance';
import { belfryRamps, buildEchoBelfry, drawEchoBelfry } from './renderEchoBelfry';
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
  echoTrail:'re-chronicle-paper-trail',school:'re-chronicle-school',basement:'re-chronicle-basement',deep:'re-chronicle-deep',
  library:'re-chronicle-library',elcion:'re-chronicle-elcion',clocktower:'re-chronicle-clocktower',
  temple:'re-chronicle-temple',vault:'re-chronicle-vault',forge:'re-chronicle-forge',frost:'re-chronicle-permafrost',observatory:'re-chronicle-observatory',gravity:'re-chronicle-gravity-gallery',boundary:'re-chronicle-boundary',twin:'re-chronicle-twin-skies',classroom:'re-chronicle-classroom',greenhouse:'re-chronicle-greenhouse',snowglass:'re-chronicle-snowglass',starwind:'re-chronicle-starwind',roofMarket:'re-chronicle-roofMarket',lostStarport:'re-chronicle-lostStarport',finalWalkway:'re-chronicle-finalWalkway',mirrorTheatre:'re-chronicle-mirrorTheatre',reverseCraft:'re-chronicle-reverseCraft',duskShelves:'re-chronicle-duskShelves',annexExpansion:'re-chronicle-annex-expansion',tideAnnex:'re-chronicle-tide-annex',belfry:'re-chronicle-echo-belfry',resonance:'re-chronicle-resonance-annex',
};
const amberLight = hexToLinear(0xffad68);
const leapLight = hexToLinear(0x7ff8c9);
const flashLight = hexToLinear(0xfaebbb);
const sharedRamps=[stone,moss,bronze,ether,skin,coat,hair,trousers,redHair,starCoat,starBoots,sparks,[0x263776,0x396bcb,0x669ae5,0xfff3db,0xe33948,0xff5148,0xffc458]];
const regionRamps={echoTrail:echoTrailRamps,school:[twilight],basement:basementRamps,deep:deepRamps,library:libraryRamps,elcion:elcionRamps,
  clocktower:clocktowerRamps,temple:templeRamps,vault:vaultRamps,forge:forgeRamps,frost:frostRamps,observatory:observatoryRamps,gravity:gravityRamps,boundary:boundaryRamps,twin:twinRamps,classroom:classroomRamps,greenhouse:greenhouseRamps,snowglass:snowglassRamps,starwind:starwindRamps,roofMarket:rooftopMarketRamps,lostStarport:lostStarportRamps,finalWalkway:finalWalkwayRamps,mirrorTheatre:theatreRamps,reverseCraft:reverseCraftRamps,duskShelves:duskRamps,annexExpansion:annexExpansionRamps,tideAnnex:tideAnnexRamps,belfry:belfryRamps,resonance:resonanceRamps};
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
  ...Object.fromEntries(ECHO_TRAIL_ROOMS.map(id=>[id,{build:(w,h)=>buildEchoTrail(id,w,h),environment:{...clocktowerEnv,...echoTrailEnvironment,palette:paletteNames.echoTrail}}])),
  ...Object.fromEntries(GREENHOUSE_ROOMS.map(id=>[id,{build:(w,h)=>buildCloudGreenhouse(id,w,h),environment:{...clocktowerEnv,...greenhouseEnvironment,palette:paletteNames.greenhouse}}])),
  ...Object.fromEntries(SNOWGLASS_ROOMS.map(id=>[id,{build:(w,h)=>buildSnowglass(id,w,h),environment:{...clocktowerEnv,...snowglassEnvironment,palette:paletteNames.snowglass}}])),
  ...Object.fromEntries(STARWIND_ROOMS.map(id=>[id,{build:(w,h)=>buildStarwindLighthouse(id,w,h),environment:{...clocktowerEnv,...starwindEnvironment,palette:paletteNames.starwind}}])),
  ...Object.fromEntries(ROOFTOP_MARKET_ROOMS.map(id=>[id,{build:(w,h)=>buildRooftopMarket(id,w,h),environment:{...clocktowerEnv,...rooftopMarketEnvironment,palette:paletteNames.roofMarket}}])),
  ...Object.fromEntries(starportRenderIds.map(id=>[id,{build:(w,h)=>buildLostStarport(id,w,h),environment:{...clocktowerEnv,...lostStarportEnvironment,palette:paletteNames.lostStarport}}])),
  ...Object.fromEntries(finalWalkwayRoomIds.map(id=>[id,{build:(w,h)=>buildFinalWalkway(id,w,h),environment:{...clocktowerEnv,...finalWalkwayEnvironment,palette:paletteNames.finalWalkway}}])),
  ...Object.fromEntries(THEATRE_ROOMS.map(id=>[id,{build:(w,h)=>buildMirrorTheatre(id,w,h),environment:{...clocktowerEnv,...theatreEnvironment,palette:paletteNames.mirrorTheatre}}])),
  ...Object.fromEntries(CRAFT_ROOMS.map(id=>[id,{build:(w,h)=>buildReverseCraft(id,w,h),environment:{...clocktowerEnv,...reverseCraftEnvironment,palette:paletteNames.reverseCraft}}])),
  ...Object.fromEntries(DUSK_ROOMS.map(id=>[id,{build:(w,h)=>buildDuskShelves(id,w,h),environment:{...clocktowerEnv,...duskEnvironment,palette:paletteNames.duskShelves}}])),
  ...Object.fromEntries(annexExpansionRoomIds.map(id=>[id,{build:(w,h)=>buildAnnexExpansion(id,w,h),
    environment:{...clocktowerEnv,...annexExpansionEnvironment,palette:paletteNames.annexExpansion}}])),
  ...Object.fromEntries(TIDE_ANNEX_ROOMS.map(id=>[id,{build:(w,h)=>buildTideAnnex(id,w,h),
    environment:{...clocktowerEnv,...tideAnnexEnvironment,palette:paletteNames.tideAnnex}}])),
  ...Object.fromEntries(['resonanceWalk','resonanceShaft','resonanceCistern','resonanceGallery'].map(id=>[id,
    {build:(w,h)=>buildResonance(id,w,h),environment:{...clocktowerEnv,...resonanceEnvironment,palette:paletteNames.resonance}}])),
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
  echoBelfry: { build:buildEchoBelfry, environment:{...clocktowerEnv,palette:paletteNames.belfry,
    ambient:{near:[.37,.39,.47],far:[.38,.35,.46]},sun:{dir:[-.45,.88],color:[1,.77,.60],intensity:.68}} },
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
        for(const {x,y,gate,small} of [{...room.save,gate:false},...room.passages.filter(p=>p.link!=='schoolReturn'&&!isDestinationRoute(p.link)).map(p=>({...p.at,gate:true,small:!!p.requires}))]){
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

function drawFinisherSeal(r,{x,y,color},t,motion){
  const cap=y-22;
  const gem=cap-11+(motion?Math.round(Math.sin(t*2.5)*2):0);
  const metal=r.batch.style({z:.436,lit:true});
  metal.rect(x-12,y-4,24,4,0x64534f);
  metal.rect(x-9,cap,18,18,0x31394a);
  metal.rect(x-13,cap,26,3,color,.84);
  metal.rect(x-5,cap+6,10,2,0xadb7cc);
  const lit=r.fx.style({blend:'add',lit:false,z:.589});
  lit.glow(x,gem,22,color,.25);
  lit.tri(x-8,gem,x,gem-12,x+8,gem,color,.88);
  lit.tri(x+8,gem,x,gem+8,x-8,gem,color,.71);
  lit.line(x,gem-8,x-3,gem,1,0xfff6da,.8);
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
    fx.band(star.x,star.y,star.x-f*18,star.y,7,1,star.guestColor??0xffb75e,.77);
    fx.glow(star.x,star.y,18,star.guestColor??0xffc869,.23);
    r.addLight({x:star.x,y:star.y,color:star.guestColor===undefined?flashLight:hexToLinear(star.guestColor),intensity:.72,radius:48,kind:'point'});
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
    if(isEchoRoute(passage.link)||isDestinationRoute(passage.link)||isSpineRoute(passage.link)||passage.requires==='tideAnnexLoop'||!passage.requires||(passage.link==='schoolReturn'&&game.progress.room==='hall'&&!game.progress.classroomMemory))continue;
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

function openSchoolRenderer(canvas, panorama, motion, art, viewWidth, compatibility=false) {
  const ceiling=viewWidth===VIEW_WIDTH?'high':'med';
  const renderer=compatibility
    ?createChronicleCompatibilityRenderer(canvas,{width:viewWidth,height:VIEW_HEIGHT})
    :createRenderer(canvas,{width:viewWidth,height:VIEW_HEIGHT,quality:motion?'med':'low',autoResize:false});
  let heroes;
  const baked=new Map(), mirror=upsideDownCharacterView(renderer);
  try {
    if(motion)renderer.setAutoQuality({floor:'low',ceil:ceiling});
    renderer.preloadPalette(paletteNames.school);
    heroes=heroLayer(canvas,art,viewWidth,VIEW_HEIGHT);
  } catch(error) {
    renderer.dispose();
    throw error;
  }
  let current;
  return {
    get contextLost(){return renderer.contextLost;},
    draw(game,reducedPresentation=!motion){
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
      const greenhouseRoom=GREENHOUSE_ROOMS.includes(current);
      const snowglassRoom=SNOWGLASS_ROOMS.includes(current);
      const starwindRoom=STARWIND_ROOMS.includes(current);
      const marketRegion=ROOFTOP_MARKET_ROOMS.includes(current);
      const starportRegion=starportRenderIds.includes(current);
      const walkwayRegion=finalWalkwayRoomIds.includes(current);
      const mirrorTheatreRoom=THEATRE_ROOMS.includes(current);
      const reverseCraftRoom=CRAFT_ROOMS.includes(current);
      const duskShelvesRoom=DUSK_ROOMS.includes(current);
      const resonanceRoom=current.startsWith('resonance'), tideAnnexRoom=TIDE_ANNEX_ROOMS.includes(current), annexExpansionRoom=annexExpansionRoomIds.includes(current);
      renderer.begin({x:camera,y:Math.round(game.cameraY)},t);
      heroes.begin(camera,Math.round(game.cameraY));
      const r=renderer, fx=r.fx;
      if(underground){
        drawBasement(r,game,viewWidth,motion);
        if(!progress.akariJoined && AKARI_MEETING.x>camera-40 && AKARI_MEETING.x<camera+viewWidth+40){
          heroes.actor(r,{...AKARI_MEETING,face:-1,grounded:true},t,motion,true);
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
      }else if(current==='echoBelfry'){
        drawEchoBelfry(r,game,viewWidth,motion);
      }else if(current==='rememberedClassroom'){
        drawClassroom(r,game,viewWidth,motion);
      }else if(greenhouseRoom){
        drawCloudGreenhouse(r,game,viewWidth,motion);
      }else if(snowglassRoom){
        drawSnowglass(r,game,viewWidth,motion);
      }else if(starwindRoom){
        drawStarwindLighthouse(r,game,viewWidth,motion);
      }else if(marketRegion){
        drawRooftopMarket(r,game,viewWidth,motion);
      }else if(starportRegion){
        drawLostStarport(r,game,viewWidth,motion);
      }else if(walkwayRegion){
        drawFinalWalkway(r,game,viewWidth,motion);
        drawFinalEcho(r,game,viewWidth,motion);
      }else if(mirrorTheatreRoom){
        drawMirrorTheatre(r,game,viewWidth,motion);
      }else if(reverseCraftRoom){
        drawReverseCraft(r,game,viewWidth,motion);
      }else if(duskShelvesRoom){
        drawDuskShelves(r,game,viewWidth,motion);
      }else if(annexExpansionRoom){
        drawAnnexExpansion(r,game,viewWidth,motion);
      }else if(tideAnnexRoom){
        drawTideAnnex(r,game,viewWidth,motion);
      }else if(resonanceRoom){
        drawResonance(r,game,viewWidth,motion);
        if(current==='resonanceWalk'&&!progress.renJoined&&REN_MEETING.x>camera-48&&REN_MEETING.x<camera+viewWidth+48){
          heroes.actor(r,{...REN_MEETING,face:-1,gravity:1,vx:0,grounded:true},t,motion,false,'ren');
        }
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
      // Only draw the old vault's concealed return after the loop opens.
      if(current==='tidalVault'){
        const door=room.passages.find(p=>p.link==='oreWeirReturn');
        if(door&&canUsePassage(progress,door)&&Math.abs(door.at.x-camera-viewWidth/2)<viewWidth/2+50)tideAnnexDoor(r,game,door,motion);
      }
      if(current==='hall'||current==='tidalVault'||current==='observatory'){
        for(const d of room.passages)if(isDestinationRoute(d.link)&&canUsePassage(progress,d)&&Math.abs(d.at.x-camera-viewWidth/2)<viewWidth/2+50){
          if(d.link==='walkwayHome')drawFinalWalkwayGate(r,game,d,motion);else if(d.link==='tidalAstrolabeReturn')lostStarportDoor(r,game,d,motion);else tideAnnexDoor(r,game,d,motion);
        }
      }
      if(current==='library'||current==='clocktower'||current==='boundaryCastle'){
        for(const d of room.passages)if(isSpineRoute(d.link)&&canUsePassage(progress,d)&&Math.abs(d.at.x-camera-viewWidth/2)<viewWidth/2+48)tideAnnexDoor(r,game,d,motion);
      }
      if(current==='frostSpire'||current==='observatory'){
        for(const d of room.passages)if((d.link==='snowPostGate'||d.link==='sightlineWindow')&&canUsePassage(progress,d)&&Math.abs(d.at.x-camera-viewWidth/2)<viewWidth/2+45)tideAnnexDoor(r,game,d,motion);
      }
      if(!resonanceRoom&&!tideAnnexRoom&&!greenhouseRoom&&!snowglassRoom&&!starwindRoom&&!marketRegion&&!starportRegion&&!walkwayRegion&&!mirrorTheatreRoom&&!reverseCraftRoom&&!duskShelvesRoom&&!annexExpansionRoom){
        drawPassages(r,game,room);
        for(const passage of room.passages)if((passage.link==='resonanceGate'||passage.link==='resonanceReturn')&&passage.at.x>camera-50&&passage.at.x<camera+viewWidth+50){
          resonanceDoor(r,game,passage,motion);
        }
      }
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
      if(motion&&current!=='permafrost'&&current!=='frostSpire'&&current!=='observatory'&&current!=='gravityGallery'&&current!=='memoryEnd'&&current!=='rememberedClassroom'&&current!=='echoBelfry'&&!resonanceRoom&&!tideAnnexRoom&&!greenhouseRoom&&!snowglassRoom&&!starwindRoom&&!marketRegion&&!starportRegion&&!walkwayRegion&&!mirrorTheatreRoom&&!reverseCraftRoom&&!duskShelvesRoom&&!annexExpansionRoom){
        fx.style({blend:'add',lit:false,z:.31});
        for(let i=0;i<32;i++){
          const x=(i*249+t*(2+i%5))%room.width,y=55+((i*149-t*(1+i%3))%230+230)%230;
          if(x>camera-4&&x<camera+viewWidth+4)fx.rect(x,y,1+i%2,1,i%3===0||underground?0x90d6cc:0xf9bd91,.16+(Math.sin(t*2+i)+1)*.07);
        }
      }
      drawEchoTrail(r,game,viewWidth,motion);
      drawFieldEncounter(r,game,motion);
      const techniquePlate=techniquePlateIn(game.progress.room);
      if(techniquePlate&&Math.abs(techniquePlate.x-game.player.x)<game.viewWidth+80){
        const {x,y}=techniquePlate,b=r.batch.style({z:.424,lit:true});
        b.rect(x-12,y-22,24,4,0x9a7769);b.rect(x-8,y-18,16,18,0x523747);
        b.rect(x-8,y-30,16,8,0xd9c591);b.rect(x-5,y-28,10,2,0x534763);
      }
      const reward=!game.finisherTraining&&finisherSealIn(game.progress.room,game.progress)?.[1];
      if(reward&&reward.x>camera-45&&reward.x<camera+viewWidth+45)drawFinisherSeal(r,reward,t,motion);
      drawChronicleScore(r,game,motion);
      const actorRenderer=player.gravity<0?mirror(player.y):r;
      if(!game.mobility.folded)heroes.actor(actorRenderer,player,t,motion,progress.hero==='akari',progress.hero);
      drawChronicleMobility(r,game,viewWidth,motion);
      if(player.dash&&progress.phaseDash){
        fx.style({blend:'add',lit:false,z:.357});
        fx.band(player.x-3*player.face,player.y-16*player.gravity,player.x-38*player.face,player.y-13*player.gravity,8,1,0x8fe7ed,.57);
        if(motion)fx.band(player.x-6*player.face,player.y-22*player.gravity,player.x-48*player.face,player.y-18*player.gravity,3,1,0x9fbde5,.49);
      }
      drawProjectiles(r,star,wave,elcion||current==='gravityGallery');
      drawChronicleTechnique(r,game.combat,motion);
      if(star)heroes.bolt(star,progress.hero);
      heroes.technique(game.combat);
      if(game.finisherFx){
        const {hero,fromX,fromY,face,tick:castFrame}=game.finisherFx;
        const elapsedMs=(tick-castFrame)*1000/60;
        if(elapsedMs<=FINISHER_FX_MS)drawFinisherFx(r,{heroId:hero,x:fromX,y:fromY,dir:face,elapsedMs,reducedMotion:reducedPresentation});
      }
      if(burst)drawBurst(r,burst,motion);
      renderer.end();
    },
    captureFrame(view, scale=1){return view==='final'?heroes.capture(renderer,scale):renderer.captureDataURL(view,scale);},
    dispose(){heroes.dispose();renderer.dispose();baked.clear();},
  };
}


/** A failed or lost GPU context must not leave an otherwise playable adventure
 *  on a black screen. Use a fresh 2D canvas: a WebGL canvas cannot change its
 *  context type once allocated. Simulation, input, rooms, voice and saves stay
 *  with the caller. Keep the main canvas for accessibility and layout. */
export function openSchool(canvas,panorama,motion,art,viewWidth=VIEW_WIDTH){
  let school,alternate,mode='webgl2',disposed=false,slowFrames=0,lastFrame=0;
  const previousVisibility=canvas.style.visibility;
  const cleanup=()=>{
    try{school?.dispose();}finally{school=undefined;}
  };
  const compatible=(reason,cause='initialization')=>{
    if(mode==='canvas2d')throw reason;
    console.warn('[RE:CHRONICLE] GPU renderer unavailable; using compatible Canvas 2D view.',reason);
    try{cleanup();}catch(error){console.warn('[RE:CHRONICLE] GPU cleanup failed',error);}
    // If WebGL init reserved resources before failing, release only this
    // game's failed context. Never affect other games or their canvases.
    try{canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();}catch{/* optional */}
    mode='canvas2d';alternate=document.createElement('canvas');
    alternate.className='rc-compatibility';alternate.setAttribute('aria-hidden','true');
    canvas.after(alternate);canvas.style.visibility='hidden';
    try {
      school=openSchoolRenderer(alternate,panorama,motion,art,viewWidth,true);
      canvas.dataset.rcRenderer=mode;canvas.dataset.rcRendererReason=cause;
    }catch(error){
      alternate.remove();alternate=undefined;canvas.style.visibility=previousVisibility;
      throw error;
    }
  };
  let startupCause='initialization';
  try{
    // Ask PixelCore for the actual adapter before compiling shaders or baking
    // the first room. Chrome can offer a CPU WebGL2 adapter that is much worse
    // than the compatible canvas (public startup could stall for 45+ s).
    // Same context options as the renderer; no textures have been created yet.
    const {caps}=createContext(canvas);
    if(isKnownSoftwareWebGL(caps.renderer)){
      startupCause='software';throw Error('CPU WebGL2 rasterizer');
    }
    school=openSchoolRenderer(canvas,panorama,motion,art,viewWidth,false);
    canvas.dataset.rcRenderer=mode;
  }catch(error){compatible(error,startupCause);}
  return {
    draw(game,reducedPresentation=!motion){
      if(disposed)return;
      if(mode==='webgl2'&&school.contextLost)compatible(Error('WebGL context lost'),'context-lost');
      const started=performance.now();
      try{school.draw(game,reducedPresentation);}
      catch(error){
        if(mode!=='webgl2')throw error;
        compatible(error,'draw-error');school.draw(game,reducedPresentation);
      }
      // Software WebGL implementations can technically initialize while
      // requiring seconds for each frame. Sustained extreme slowness, not a
      // single room bake, selects the playable view; normal GPU stays intact.
      if(mode==='webgl2'){
        const slow=performance.now()-started>900||(lastFrame!==0&&started-lastFrame>900);
        lastFrame=started;slowFrames=slow?slowFrames+1:0;
        if(slowFrames>=3){compatible(Error('GPU presentation repeatedly exceeded 900 ms'),'slow');school.draw(game,reducedPresentation);}
      }
    },
    captureFrame(view,scale=1){return school.captureFrame(view,scale);},
    dispose(){
      if(disposed)return;disposed=true;
      try{cleanup();}finally{alternate?.remove();canvas.style.visibility=previousVisibility;delete canvas.dataset.rcRenderer;delete canvas.dataset.rcRendererReason;}
    },
  };
}
