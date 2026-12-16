import {courseBuildBox,courseFrame,courseMapCamera,type CourseCinematic} from './courseCinematic';
import {earthMapColor} from './earthWorld/localTerrain';
import {atlasMapColor,earthEditedBlocks} from './earthWorld/atlasRuntime';
import {EARTH_COORDINATE_LIMIT,earthChunkAt} from './earthWorld/atlas';
import { drawBeaconMarkers, drawMachineCarts, drawMachineLayer, drawSurfaceMachines, type MachineLayer } from './machineLayer';
import { drawGlider, drawWatercraft } from './transportDrawing';
import {drawRoadCar} from './earthWorld/roadCarDrawing';
import {roadCarHidesRider} from './earthWorld/roadCarModel';
import { CAVERNS, cacheRecord, cavernCache, cavernEntrance, currentCavern } from './subsurface';
import { packAnimals, ridingAnimal } from './packAnimals';
import { isMachinePart } from './machineryParts';
import { visibleWildlife, WILDLIFE } from './lifestyle/wildlife';
import { drawCreature } from './lifestyle/creatureArt';
import { drawGakuroids, drawLabGameMarkers } from './codeLab/agentSprite';
import type { LabGame } from './codeLab/worldApi';
import { collarColor } from './farm/animalLook';
import { walkingPet } from './farm/companions';
import { animalPose } from './lifestyle/animalMotion';
import { blockAt, playerHeight, terrainHeight, voxelWater } from './voxel';
import { inRealm, REALM_EDGE, REALM_GATE, realmWardenArt } from './realmTerrain';
import {residentAppearance,npcAppearance} from './town/wardrobe';
import {mapPosition,drawLandscapeTile,drawLandscapeVegetation,drawLandscapeBuildings,landscapeGate} from './landscapeMap';
import {legacyRegion,WORLD_SCALE,landscapeEnvironment,landscapeColor,LANDMARKS} from './worldLandscape';
import {furnitureImage} from './homeCatalog';
import {VOXEL_COLORS,type TerrainBlock} from './voxel';
import {storyForSite} from './stories';
import {residentsOf} from './town/residents';
import {residentPosition} from './town/worldResidents';
import {getRoamingNpcEvent} from './roamingNpcs';
import {drawFarms} from './farm/draw';
import {occupiedFarmTile} from './farm/model';
import {CITY_SPRITES} from './city/spriteRects';
import {occupiedCityTile} from './city/model';
import {cityWorkerPortrait, cityWorkers} from './city/works';
import {rpgPreferences} from './preferences';
import {cityBuilding} from './city/catalog';
import {calendar,flowerAt} from './town/model';
import {FLOWERS as FLOWERS_FOR_GARDEN,flowerAtlas} from './town/catalog';
import {heroFrame} from './customHero';
import {assetUrl} from '../utils/assetPaths';
import {natureAt,resourceReady} from './life';
import { BIOMES, biomeSurface } from "./biomes";
import { trans } from "../utils/textUtils";
import type { LanguageMode } from "../types";
import type { VisualThemeId } from "../data/visualThemes";
import { getRpgSiteDisplayName } from "./enemyNames";
import React, { useEffect, useRef } from "react";
import {
  HEIGHT,
  WIDTH,
  type World,
  type Site,
  type Adventurer,
} from "./engine";

const T = 16,
  colors = ["#e6b74d", "#7ed6dd", "#c0a0ec", "#ef8a80", "#8ee0a5", "#e7a4cb"];
const atlas = typeof Image !== 'undefined' ? new Image() : null; if(atlas)atlas.src = assetUrl('sprites/rpg/frontier-atlas.webp');
const craftAtlas = typeof Image !== 'undefined' ? new Image() : null; if(craftAtlas)craftAtlas.src=assetUrl('sprites/rpg/craft-items.webp');
function prop(c:CanvasRenderingContext2D,index:number,x:number,y:number,size=27,source=atlas,columns=6,rows=4){if(source?.complete&&source.naturalWidth)c.drawImage(source,index%columns*source.naturalWidth/columns,Math.floor(index/columns)*source.naturalHeight/rows,source.naturalWidth/columns,source.naturalHeight/rows,x+8-size/2,y+17-size,size,size);}
const cityAtlas=typeof Image!=='undefined'?new Image():null;if(cityAtlas)cityAtlas.src=assetUrl('sprites/rpg/city/buildings.webp');
const flowerAtlases=Array.from({length:4},(_,i)=>{if(typeof Image==='undefined')return null;const image=new Image();image.src=assetUrl(flowerAtlas(i));return image;});
const characterImages = new Map<string, HTMLImageElement>();
function rect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function tree(c: CanvasRenderingContext2D, x: number, y: number) {
  rect(c, x + 2, y + 13, 14, 4, "#375b40");
  rect(c, x + 7, y + 8, 4, 10, "#584a36");
  rect(c, x + 7, y + 12, 1, 5, "#9d8050");
  rect(c, x + 4, y - 4, 8, 3, "#315b3c");
  rect(c, x + 1, y - 1, 14, 4, "#315b3c");
  rect(c, x - 1, y + 3, 18, 6, "#234c3a");
  rect(c, x + 1, y + 9, 14, 4, "#1b4036");
  rect(c, x + 3, y + 12, 10, 2, "#183930");
  rect(c, x + 4, y - 3, 7, 3, "#739454");
  rect(c, x + 1, y + 1, 9, 3, "#5b8048");
  rect(c, x + 6, y + 2, 8, 4, "#416c41");
  rect(c, x + 1, y + 6, 5, 3, "#456f43");
  rect(c, x + 9, y + 7, 5, 3, "#30583c");
  rect(c, x + 3, y + 2, 2, 1, "#89a45e");
  rect(c, x + 8, y - 2, 2, 1, "#9cb773");
}
function building(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  boss = false,
) {
  rect(c, x - 15, y - 14, 32, 29, boss ? "#828391" : "#d8c394");
  rect(c, x - 18, y - 17, 38, 7, boss ? "#45475f" : "#aa6452");
  rect(c, x - 13, y - 24, 28, 7, boss ? "#565b75" : "#bc7860");
  rect(c, x - 8, y - 29, 18, 5, boss ? "#8c91a1" : "#d6996c");
  rect(c, x - 12, y - 7, 7, 7, "#304a54");
  rect(c, x + 7, y - 7, 7, 7, "#304a54");
  rect(c, x - 2, y + 3, 7, 12, "#4e4140");
  rect(c, x - 12, y - 7, 5, 2, "#e6c96f");
  rect(c, x + 7, y - 7, 5, 2, "#e6c96f");
  rect(c, x - 16, y + 14, 34, 3, "#585443");
  // Roof shingles, timber framing, window panes and stone doorstep.
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5 - row; col++)
      rect(
        c,
        x - 15 + row * 3 + col * 6,
        y - 14 - row * 5,
        4,
        1,
        boss ? "#777d94" : "#dda075",
      );
  }
  rect(c, x - 14, y - 9, 2, 22, "#897352");
  rect(c, x + 14, y - 9, 2, 22, "#897352");
  rect(c, x - 14, y + 1, 29, 2, "#a18c61");
  rect(c, x - 10, y - 7, 1, 7, "#c9b880");
  rect(c, x + 9, y - 7, 1, 7, "#c9b880");
  rect(c, x - 4, y + 14, 12, 2, "#baae87");
  rect(c, x - 5, y + 16, 14, 2, "#8f9276");
  if (!boss) {
    rect(c, x + 9, y - 30, 4, 12, "#86735e");
    rect(c, x + 8, y - 31, 6, 2, "#b7aa83");
    rect(c, x - 15, y + 8, 10, 5, "#58764b");
    for (let i = 0; i < 3; i++)
      rect(c, x - 14 + i * 3, y + 7 + (i % 2), 2, 2, "#eac795");
    rect(c, x + 20, y + 2, 2, 15, "#897249");
    rect(c, x + 17, y + 2, 9, 7, "#3b6962");
    rect(c, x + 20, y + 3, 2, 4, "#e1d399");
  }
  if (boss) {
    rect(c, x - 5, y - 21, 12, 10, "#d6cfaf");
    rect(c, x, y - 20, 2, 6, "#44495a");
    rect(c, x, y - 15, 5, 2, "#44495a");
    rect(c, x - 18, y - 32, 5, 16, "#686f87");
    rect(c, x + 15, y - 32, 5, 16, "#686f87");
  }
}
function person(
  c: CanvasRenderingContext2D,
  p: Adventurer,
  time: number,
  raised = 0,
) {
  const pos=mapPosition(p);
  const x = (pos.x-.5) * T,
    y = (pos.z-.5) * T - raised,
    coat = colors[p.color],
    bob = Math.sin(time / 350 + p.color) > 0.8 ? 1 : 0;
  if(!raised)rect(c, x + 3, y + 13, 11, 3, "#203b35");
  const action=p.life?.work?(p.life.work.kind==='fish'?'skill':'attack'):p.hp/p.maxHp<=.25?'low-hp':p.memory?.autoTalk&&time%10000<2200?'idle-special':'idle';
  const source = p.hero?heroFrame(p.hero,action,time):p.profile?.image;
  if (source && !characterImages.has(source)) {
    const image = new Image();
    image.src = source;
    characterImages.set(source, image);
  }
  const sprite = source ? characterImages.get(source) : undefined;
  if (sprite?.complete && sprite.naturalWidth > 0) {
    const scale = Math.min(24 / sprite.naturalWidth, 28 / sprite.naturalHeight);
    const width = sprite.naturalWidth * scale,
      height = sprite.naturalHeight * scale;
    c.drawImage(
      sprite,
      x + 8 - width / 2,
      y + 15 - height + bob,
      width,
      height,
    );
  } else {
    rect(c, x + 5, y + 11, 3, 4, "#303345");
    rect(c, x + 10, y + 11, 3, 4, "#303345");
    rect(c, x + 4, y + 5 + bob, 10, 7, coat);
    rect(c, x + 5, y + bob, 8, 6, "#f1cc97");
    rect(c, x + 4, y - 2 + bob, 10, 4, "#624431");
    rect(c, x + 11, y + 2 + bob, 1, 2, "#2f343a");
    rect(c, x + 3, y + 7 + bob, 2, 4, "#f1cc97");
  }
  if (p.team) {
    c.strokeStyle = coat;
    c.strokeRect(x + 1, y + 12, 15, 5);
  }
  drawGlider(c,p,x+8,y-6);
}
function landmarkPortrait(c:CanvasRenderingContext2D,path:string,x:number,y:number){let image=characterImages.get(path);if(!image){image=new Image();image.src=assetUrl(path);characterImages.set(path,image);}if(!image.complete||!image.naturalWidth)return false;const height=28,width=Math.min(24,height*image.naturalWidth/image.naturalHeight);c.drawImage(image,x-width/2,y+10-height,width,height);return true;}
export function landmark(c: CanvasRenderingContext2D, s: Site, time: number, world?:World) {
  const x = s.x * T + 8,
    y = s.y * T + 8;
  if (s.kind === 'story') {
    if(s.storyRole==='npc'){const path=storyForSite(s)?.portrait;if(path&&landmarkPortrait(c,path,x,y))return;}
    rect(c,x-5,y-10,10,15,s.storyRole==='npc'?'#e6c47a':'#bdaddc');
    rect(c,x-3,y-17,6,6,'#ffefbb');
    c.font='bold 15px sans-serif';c.fillStyle='#fff4bc';c.textAlign='center';c.fillText(s.storyRole==='npc'?'!':'?',x,y-22);
  } else if (s.kind === "dungeon" || s.kind === "secret") {
    rect(c,x-10,y-12,21,25,s.kind === "dungeon" ? "#777080" : "#b49a62");
    rect(c,x-5,y-7,11,20,"#16242b");
    rect(c,x-12,y+12,25,3,"#ccbe88");
  } else if (s.kind === "fragment" || s.kind === "seal") {
    rect(c,x-5,y-7,11,15,s.kind === "fragment" ? "#e8dba9" : "#a889cb");
    rect(c,x-2,y-3,5,7,"#786990");
  } else if (s.kind === "town" || s.kind === "boss")
    building(c, x, y, s.kind === "boss");
  else if (s.kind === "rest") {
    rect(c, x - 7, y + 2, 15, 4, "#684939");
    rect(c, x - 4, y - 5, 9, 9, "#e9a54d");
    rect(c, x - 1, y - 8 + (Math.floor(time / 300) % 2) * 2, 3, 10, "#ffe1a0");
  } else if (s.kind === "treasure") {
    rect(c, x - 6, y - 4, 13, 10, "#88613c");
    rect(c, x - 6, y - 5, 13, 3, "#e3b967");
    rect(c, x - 1, y - 1, 3, 4, "#fae1a0");
  } else if (s.kind === "npc") {
    const original=getRoamingNpcEvent(s.npcEventId)?.portrait;const path=original&&world?npcAppearance(world,original):original;
    if(path){let image=characterImages.get(path);if(!image){image=new Image();image.src=assetUrl(path);characterImages.set(path,image);}if(image.complete&&image.naturalWidth){const height=28,width=Math.min(24,height*image.naturalWidth/image.naturalHeight);c.drawImage(image,x-width/2,y+10-height,width,height);return;}}
    const coats = ["#ad6d46", "#547b67", "#587e9c", "#a58b4e", "#886b9d", "#6d8790"];
    const coat = coats[(s.npcEventId?.split("").reduce((n,ch)=>n+ch.charCodeAt(0),0)||0)%coats.length];
    rect(c,x-6,y+5,13,3,"#324c40");
    rect(c,x-4,y-2,9,8,coat);
    rect(c,x-3,y-9,7,7,"#eac69a");
    rect(c,x-4,y-10,9,3,"#453b38");
    rect(c,x-2,y+5,2,5,"#413a3b");
    rect(c,x+2,y+5,2,5,"#413a3b");
    rect(c,x+5,y-1,3,4,"#f1d67d");
    c.fillStyle = "#fff0b5";
    c.font = "bold 11px sans-serif";
    c.textAlign = "center";
    c.fillText("!",x,y-13);
  } else if (s.kind === "event") {
    rect(c, x - 4, y - 9, 9, 16, "#929d87");
    rect(c, x - 2, y - 6, 5, 2, "#d8dfb0");
    rect(c, x - 2, y - 2, 5, 2, "#d8dfb0");
    c.fillStyle = "#ffedaa";
    c.font = "bold 12px monospace";
    c.textAlign = "center";
    c.fillText("?", x, y - 12);
  } else {
    const guard = s.kind === "guardian";
    rect(c, x - 7, y + 3, 15, 4, "#264940");
    rect(
      c,
      x - 6,
      y - 3,
      13,
      8,
      s.cleared ? "#627361" : guard ? "#947bba" : "#83b393",
    );
    rect(
      c,
      x - 3,
      y - 7,
      8,
      7,
      s.cleared ? "#627361" : guard ? "#b3a0d1" : "#a3cfaa",
    );
    rect(c, x - 3, y - 2, 2, 2, "#28383c");
    rect(c, x + 3, y - 2, 2, 2, "#28383c");
    if (guard && !s.cleared) rect(c, x - 4, y - 11, 9, 3, "#ecd185");
  }
}
export default function WorldCanvas({
  world,
  selfId,
  onTile,
  onPlayer,
  overview = false,
  machineLayer,
  labGame,
  courseCinematic,
  labDaylight=false,
  languageMode = "JAPANESE",
  visualTheme = world.setup?.visualTheme || "elementary",
}: {
  world: World;
  selfId: string;
  onTile: (x: number, y: number) => void;
  onPlayer?: (id: string) => void;
  overview?: boolean;
  machineLayer?: MachineLayer;
  labGame?: LabGame;
  courseCinematic?:CourseCinematic;
  labDaylight?: boolean;
  languageMode?: LanguageMode;
  visualTheme?: VisualThemeId;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    introRef=useRef(courseCinematic),
    camera = useRef({ x: 0, y: 0, scale: 1 }),
    latest = useRef(world), layerRef = useRef(machineLayer), gameRef=useRef(labGame),daylightRef=useRef(labDaylight);
  introRef.current=courseCinematic;
  daylightRef.current=labDaylight;
  gameRef.current=labGame;
  latest.current = world;
  layerRef.current = machineLayer;
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    // Full-bleed maps are taller than the old inset map. Keep the phone zoom
    // tied to the viewport, so expanding the canvas reveals more terrain.
    const phoneLandscape = window.matchMedia("(orientation: landscape) and (max-height: 600px) and (max-width: 1100px)");
    let frame = 0;
    const paint = (time: number) => {
      const prefs=rpgPreferences();
      const w: World = latest.current,
        p = w.players[selfId];
      if (!p) return;
      const sw = canvas.clientWidth,
        sh = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(sw));
      canvas.height = Math.max(1, Math.round(sh));
      const pos=mapPosition(p),expanded=!!p.position3D&&!legacyRegion(pos.x,pos.z);
      const realm=w.dimensionId;
      const earth=w.earthProject;
      canvas.dataset.dimension=earth?'earth':realm??'surface';
      const earthOverview=192;
      const width=earth?earthOverview:realm?REALM_EDGE.right-REALM_EDGE.left+1:expanded?1280:WIDTH;
      const height=earth?earthOverview:realm?REALM_EDGE.back-REALM_EDGE.front+1:expanded?1280:HEIGHT;
      const originX=earth?Math.floor(pos.x-earthOverview/2):realm?REALM_EDGE.left:expanded?-512:0;
      const originZ=earth?Math.floor(pos.z-earthOverview/2):realm?REALM_EDGE.front:expanded?-512:0;
      const opening=!overview&&courseFrame(introRef.current,Date.now());
      const fixed=prefs.reducedMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cinematic=opening&&introRef.current?courseMapCamera(opening,introRef.current,{x:pos.x,y:0,z:pos.z},
        Object.values(w.players).filter(peer=>peer.id!==selfId&&Object.hasOwn(introRef.current!.course.players,peer.id))
          .map(peer=>{const q=mapPosition(peer);return {x:q.x,y:0,z:q.z};}),sw,sh,fixed):undefined;
      if(opening)canvas.dataset.courseShot=opening.shot;else delete canvas.dataset.courseShot;
      const scale = cinematic?cinematic.zoom:overview
        ? Math.min(sw / (width * T), sh / (height * T))
        : phoneLandscape.matches || sw < 600 || sh < 350
          ? 2*prefs.zoom
          : 3*prefs.zoom;
      const cx=overview?originX*T+(width*T-sw/scale)/2:(cinematic?.aim.x??pos.x)*T-sw/scale/2;
      const cy=overview?originZ*T+(height*T-sh/scale)/2:(cinematic?.aim.z??pos.z)*T-sh/scale/2;
      camera.current = { x: cx, y: cy, scale };
      c.imageSmoothingEnabled = false;
      c.fillStyle = "#101f24";
      c.fillRect(0, 0, sw, sh);
      c.save();
      c.scale(scale, scale);
      c.translate(-cx, -cy);
      const edge=earth?(earth.size?earth.size/2:EARTH_COORDINATE_LIMIT):WORLD_SCALE.max;
      const start=earth?-edge:WORLD_SCALE.min;
      const minX = Math.max(start, Math.floor(cx / T) - 2), maxX = Math.min(edge, Math.ceil((cx + sw / scale) / T) + 2);
      const minY = Math.max(start, Math.floor(cy / T) - 3), maxY = Math.min(edge, Math.ceil((cy + sh / scale) / T) + 2);
      const viewBounds = { minX, maxX, minY, maxY };
      const layer = layerRef.current;
      if (layer && !overview) {
        drawMachineLayer(c, w, T, viewBounds, layer);
        drawMachineCarts(c, w, T, viewBounds, layer.height);
        drawWatercraft(c,w,T,viewBounds,time,layer.height);
        drawRoadCar(c,w,T,viewBounds,layer.height);
        if(realm&&Math.abs(terrainHeight(w,REALM_GATE.x,REALM_GATE.z)-layer.height)<=1)drawCavernMark(c,REALM_GATE.x,REALM_GATE.z,'#9aebee','↥');
        const cavern=currentCavern(w,p);
        if (cavern && Math.abs(layer.height-CAVERNS[cavern.id].floor)<=1) {
          const cache=cavernCache(cavern), entry=cavernEntrance(cavern);
          drawCavernMark(c,entry.x,entry.z,CAVERNS[cavern.id].color,'↑');
          if (!p.voxelDiscoveries?.includes(cacheRecord(cavern.id))) drawCavernMark(c,cache.x,cache.z,'#f8db9c','◆');
          for (const site of w.sites.filter(site=>site.subsurface===cavern.id && !site.cleared)) drawCavernMark(c,site.x,site.y,'#e48898','!');
          for (const guest of Object.values(w.players)) if (guest.id!==p.id&&currentCavern(w,guest)?.id===cavern.id) person(c,guest,prefs.reducedMotion?0:time);
          person(c,p,prefs.reducedMotion?0:time);
        }
        const onLayer = Math.abs(playerHeight(w, p) - layer.height) < .65;
        c.strokeStyle = onLayer ? '#ffdf89' : '#79bbc0';
        c.lineWidth = 1.2; c.setLineDash(onLayer ? [] : [2, 2]);
        c.beginPath(); c.arc(pos.x*T, pos.z*T, T*.36, 0, 2*Math.PI); c.stroke();
        c.restore();
        frame = requestAnimationFrame(paint);
        return;
      }
      const season=calendar(w);
      const stride=overview&&earth?4:overview&&expanded?16:1;
      for (let y = minY; y < maxY; y+=stride)
        for (let x = minX; x < maxX; x+=stride) {
          if(earth){rect(c,x*T,y*T,T*stride,T*stride,atlasMapColor(w,x,y));continue;}
          if(realm){
            if(!inRealm(x,y))continue;
            const height=terrainHeight(w,x,y),tile=blockAt(w,x,height-1,y),pool=voxelWater(w,x,y,height);
            const lava=blockAt(w,x,height,y)==='cave-lava';
            const color=pool?'#397c91':lava?'#d65b38':tile?VOXEL_COLORS[tile]:'#322639';
            rect(c,x*T,y*T,T,T,color);
            rect(c,x*T,y*T,T,1,'#ffffff2a'); rect(c,x*T,y*T+T-1,T,1,'#12162552');
            if(pool||lava)rect(c,x*T+((Math.floor(time/400)+x+2*y)%9),y*T+6,6,1,pool?'#9adddf':'#ffc564');
            continue;
          }
          if(w.earthTerrain&&legacyRegion(x,y)){rect(c,x*T,y*T,T,T,earthMapColor(w.earthTerrain,x,y));continue;}
          if(!legacyRegion(x,y)){if(stride>1){const e=landscapeEnvironment(w.seed,x,y);c.fillStyle=e.water?'#377f95':landscapeColor(w.seed,x,y);c.fillRect(x*T,y*T,T*stride,T*stride);}else drawLandscapeTile(c,w,x,y,T,time);continue;}
          const biome = biomeSurface(x,y);
          const tile = w.tiles[y * WIDTH + x],
            hash = (x * 173 + y * 31 + w.seed) % 19,
            px = x * T,
            py = y * T;
          rect(
            c,
            px,
            py,
            T,
            T,
            tile === "water"
              ? "#376d79"
              : tile === "road"
                ? "#ae9c6c"
                : tile === "stone"
                  ? "#727c79"
                  : hash < 8
                    ? biome.shade
                    : biome.color,
          );
          if((tile==='grass'||tile==='forest')){c.fillStyle=['#adc89922','#72b77b16','#dcab5744','#d5e5e755'][season.season];c.fillRect(px,py,T,T);}
          if (tile === "water") {
            rect(
              c,
              px + ((Math.floor(time / 650) + x) % 3) * 3,
              py + 5,
              7,
              1,
              "#669f9e",
            );
            rect(c, px + 3, py + 12, 5, 1, "#4b8790");
          } else if (tile === "road") {
            rect(c, px + (hash % 10), py + (hash % 11), 3, 1, "#8e825d");
            rect(c, px + 1, py + 14, 3, 1, "#c8b881");
          } else {
            rect(c, px + (hash % 12), py + 3, 1, 3, "#4b704b");
            if (hash === 4) {
              rect(c, px + 8, py + 8, 2, 2, "#e6cd9a");
              rect(c, px + 10, py + 11, 2, 2, "#b4bfc9");
            }
          }
        }
      if(!earth&&!realm&&!overview)for(let z=minY;z<maxY;z++)for(let x=minX;x<maxX;x++)drawLandscapeVegetation(c,w,x,z,T);
      if(!earth&&!realm&&!w.earthTerrain)drawLandscapeBuildings(c,w,p,T,{minX,maxX,minY,maxY},s=>trans(s,languageMode));
      if(realm)drawCavernMark(c,REALM_GATE.x,REALM_GATE.z,'#9aebee','↥');
      if(w.city){const roads=new Set(w.city.roads);for(const tile of w.city.roads){const x=tile%WIDTH,y=Math.floor(tile/WIDTH);if(x<minX||x>=maxX||y<minY||y>=maxY)continue;rect(c,x*T,y*T,T,T,'#bbbaa1');rect(c,x*T+3,y*T+3,10,10,'#596166');for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0]])if(roads.has((y+dy)*WIDTH+x+dx)||w.tiles[(y+dy)*WIDTH+x+dx]==='road')rect(c,x*T+(dx<0?0:dx>0?8:3),y*T+(dy<0?0:dy>0?8:3),dx?8:10,dy?8:10,'#596166');rect(c,x*T+7,y*T+7,2,2,'#decfa0');}}
      for(let y=Math.max(0,minY);!overview&&y<Math.min(HEIGHT,maxY);y++)for(let x=Math.max(0,minX);x<Math.min(WIDTH,maxX);x++){
        if(earth||realm||!legacyRegion(x,y))continue;const tile=y*WIDTH+x;if(occupiedCityTile(w,tile)||occupiedFarmTile(w,tile))continue;const node=natureAt(w,tile);if(!node){if(w.tiles[tile]==='forest'&&!landscapeGate(x,y))tree(c,x*T,y*T);continue;}
        if(!resourceReady(w,tile)){rect(c,x*T+5,y*T+10,7,4,node.rock?'#89968b':'#8a6946');continue;}
        const effect=Object.values(w.players).find(q=>q.life?.effect?.tile===tile&&w.life.now-q.life.effect.at<350)?.life?.effect;
        const shake=effect?Math.sin((w.life.now-effect.at)/25)*2:0;
        if(atlas?.complete&&atlas.naturalWidth)prop(c,node.sprite,x*T+shake,y*T,node.rock?23:28);else tree(c,x*T,y*T);
      }
      for(let y=Math.max(0,minY);!overview&&y<Math.min(HEIGHT,maxY);y++)for(let x=Math.max(0,minX);x<Math.min(WIDTH,maxX);x++){if(!legacyRegion(x,y))continue;const f=flowerAt(w,y*WIDTH+x);if(f)prop(c,f.index,x*T,y*T,18,flowerAtlases[f.season],4,3);}
      for(const plot of w.town?.garden||[]){const h=w.life.houses.find(h=>h.owner===plot.owner);if(!h)continue;const f=FLOWERS_FOR_GARDEN.find(f=>f.id===plot.flower);if(!f)continue;const x=h.x-2+plot.slot%3,y=h.y+2+Math.floor(plot.slot/3);rect(c,x*T+2,y*T+9,12,6,'#796744');prop(c,f.index,x*T,y*T,w.town!.day-plot.plantedDay>=2?19:11,flowerAtlases[f.season],4,3);}
      const built=new Map<string,{x:number;z:number;height:number;block:string}>();
      const record=(x:number,y:number,z:number,block:TerrainBlock|null)=>{
        if(!block||isMachinePart(block))return;
        const k=`${x},${z}`,old=built.get(k);if(!old||old.height<y)built.set(k,{x,z,height:y,block});
      };
      if(earth){
        const begin=earthChunkAt(minX,minY),end=earthChunkAt(maxX,maxY);
        for(let cz=begin.cz;cz<=end.cz;cz++)for(let cx=begin.cx;cx<=end.cx;cx++)
          for(const cell of earthEditedBlocks(w,cx,cz))record(cell.x,cell.y,cell.z,cell.block);
      }else for(const [key,block] of Object.entries(w.voxels?.edits||{})){const [x,y,z]=key.split(',').map(Number);record(x,y,z,block);}
      for(const b of built.values()){if(!earth&&!legacyRegion(b.x,b.z)||b.x<minX||b.x>=maxX||b.z<minY||b.z>=maxY)continue;rect(c,b.x*T+1,b.z*T-3,14,18,VOXEL_COLORS[b.block as TerrainBlock]);rect(c,b.x*T+2,b.z*T-2,12,4,'#ffffff44');rect(c,b.x*T+2,b.z*T+12,12,2,'#00000044');}
      if (!overview) {
        drawSurfaceMachines(c, w, T, viewBounds);
        drawMachineCarts(c, w, T, viewBounds);
        drawWatercraft(c,w,T,viewBounds,prefs.reducedMotion?0:time);
      }
      for(const room of w.voxelRooms??[]){
        for(const f of room.furniture){
          const path=assetUrl(furnitureImage(f.item));
          let img=characterImages.get(path);
          if(!img){img=new Image();img.src=path;characterImages.set(path,img);}
          if(img.complete&&img.naturalWidth)c.drawImage(img,f.x*T,f.y*T-12,24,24);
        }
        for(const [id,farm] of Object.entries(w.farm?.people??{})){
          const owner=w.players[id],outside=owner&&!owner.life?.indoors&&!owner.spectator;
          for(const pet of farm.pets){
            if(pet.homeId!==room.id||!pet.roomPos||outside&&farm.activePet===pet.id||pet.awayUntil>w.life.time)continue;
            drawCreature(c,pet.kind,(pet.roomPos.x+.5)*T,(pet.roomPos.y+.9)*T,22,animalPose(pet,w.life.time),'front',prefs.reducedMotion?0:time);
          }
        }
      }
      drawFarms(c,w,time,!prefs.reducedMotion,{minX,maxX,minY,maxY});
      if(!overview)drawGakuroids(c,w,T,{minX,maxX,minY,maxY},layerRef.current?.height??playerHeight(w,p),prefs.reducedMotion,time);
      if(!overview){
        const area=courseBuildBox(gameRef.current)??(opening?courseBuildBox(introRef.current?.course):undefined);
        if(area&&!gameRef.current?.outcome){
          const x=area.min.x*T,z=area.min.z*T,width=(area.max.x-area.min.x)*T,depth=(area.max.z-area.min.z)*T;
          c.save();c.fillStyle='#12d7c12e';c.fillRect(x,z,width,depth);
          c.strokeStyle='#183833';c.lineWidth=3;c.strokeRect(x,z,width,depth);
          c.strokeStyle='#76ffec';c.lineWidth=1.5;c.setLineDash([5,3]);c.strokeRect(x,z,width,depth);c.restore();
          canvas.dataset.courseBuildingGuide='visible';
        }else delete canvas.dataset.courseBuildingGuide;
        drawLabGameMarkers(c,gameRef.current,T,layerRef.current?.height??playerHeight(w,p));
      }
      if (!overview) {
        const viewer=mapPosition(p);
        const feet=playerHeight(w,p);
        for (const animal of visibleWildlife(w,viewer.x,viewer.z,18,feet)) {
          if (animal.x<minX || animal.x>=maxX || animal.z<minY || animal.z>=maxY) continue;
          const art=WILDLIFE[animal.kind].art;
          const size=art==='aquatic'?12:art==='flying'?15:['horse','deer','bear'].includes(animal.kind)?26:20;
          const lift=art==='flying' && !prefs.reducedMotion ? 5+Math.sin(time/250)*2 : 0;
          c.save();
          if (art==='aquatic') c.globalAlpha=.62;
          drawCreature(c,animal.kind,animal.x*T,animal.z*T+5-lift,size,animal.moment.pose,animal.facing,prefs.reducedMotion?0:time);
          c.restore();
        }
      }
      for(const h of w.life?.houses||[]){if(h.biome==='snow'||h.biome==='desert')prop(c,h.biome==='snow'?19:20,h.x*T,h.y*T,48);else prop(c,7,h.x*T,h.y*T,48,craftAtlas,4,3);rect(c,h.x*T+5,h.y*T+13,6,3,'#f5d28d');}
      for(const lot of w.city?.lots||[]){if(lot.x<minX||lot.x>=maxX||lot.y<minY||lot.y>=maxY)continue;const b=cityBuilding(lot.kind);if(b&&cityAtlas?.complete&&cityAtlas.naturalWidth){const r=CITY_SPRITES[b.index],size=24,ratio=r[2]/r[3];c.drawImage(cityAtlas,r[0],r[1],r[2],r[3],lot.x*T+8-size*ratio/2,lot.y*T+16-size,size*ratio,size);}if(lot.damage)rect(c,lot.x*T+4,lot.y*T,8,8,'#e66d43');}
      if(!overview)for(const worker of cityWorkers(w,viewBounds)){
        const path=assetUrl(cityWorkerPortrait(worker.id,worker.guardian));
        let image=characterImages.get(path);
        if(!image){image=new Image();image.src=path;characterImages.set(path,image);}
        if(image.complete&&image.naturalWidth){
          const size=worker.guardian?32:22,width=Math.min(size,size*image.naturalWidth/image.naturalHeight);
          c.drawImage(image,worker.x*T-width/2,worker.z*T+5-size,width,size);
        }
      }
      for(const resident of residentsOf(w)){const pos=residentPosition(w,resident.id);if(pos.siteId)continue;if(pos.x<minX||pos.x>=maxX||pos.y<minY||pos.y>=maxY)continue;const custom=w.town?.customResidents?.find(r=>r.id===resident.id),path=custom?.hero?.frames.idle[(prefs.reducedMotion?0:Math.floor(time/240))%Math.max(1,custom.hero.frames.idle.length)]||residentAppearance(w,resident.id,resident.portrait);let image=characterImages.get(path);if(!image){image=new Image();image.src=assetUrl(path);characterImages.set(path,image);}if(image.complete&&image.naturalWidth){const height=28,width=Math.min(24,height*image.naturalWidth/image.naturalHeight);c.drawImage(image,pos.x*T+8-width/2,pos.y*T+16-height,width,height);}if(prefs.labels&&Math.abs(pos.x-p.x)+Math.abs(pos.y-p.y)<=4){c.fillStyle='#fff0c1';c.font='bold 9px sans-serif';c.textAlign='center';c.fillText(resident.name[languageMode==='ENGLISH'?'en':languageMode==='HIRAGANA'?'hi':'ja'],pos.x*T+8,pos.y*T-15);}}

      for(const q of Object.values(w.players)){
        const work=q.life?.work,effect=q.life?.effect;
        if(work?.kind==='fish'){const x=work.tile%WIDTH*T+8,y=Math.floor(work.tile/WIDTH)*T+8;c.strokeStyle='#ddd3ad';c.lineWidth=.5;c.beginPath();c.moveTo(q.x*T+8,q.y*T+4);c.lineTo(x,y);c.stroke();rect(c,x-1,y+Math.sin(time/130)*1.5,3,3,w.life.now>=work.target?'#ffcf62':'#ec826f');}
        if(effect&&w.life.now-effect.at<600){const x=effect.tile%WIDTH*T+8,y=Math.floor(effect.tile/WIDTH)*T+6,age=(w.life.now-effect.at)/600;for(let i=0;i<6;i++)rect(c,x+Math.cos(i)*age*14,y+Math.sin(i)*age*12,2,2,effect.perfect?'#ffdf7b':'#ddd7bb');}
      }
      for (const cave of w.caverns ?? []) {
        const entry=cavernEntrance(cave);
        if (entry.x>=minX&&entry.x<maxX&&entry.z>=minY&&entry.z<maxY) drawCavernMark(c,entry.x,entry.z,CAVERNS[cave.id].color,'↓');
      }
      const visibleSites = w.sites.filter(s => !s.subsurface && (s.kind !== "fragment" || w.activities.secretsFound.includes(s.id) || Math.abs(s.x-p.x)+Math.abs(s.y-p.y)<=4));
      for(const s of visibleSites){
        if(s.dimension&&s.dimensionIndex===0&&!s.cleared&&!overview){
          const path=assetUrl(realmWardenArt(s.dimension));
          let image=characterImages.get(path);
          if(!image){image=new Image();image.src=path;characterImages.set(path,image);}
          if(image.complete&&image.naturalWidth){c.drawImage(image,s.x*T-14,s.y*T-28,44,44);continue;}
        }
        landmark(c,s,time,w);
      }
      drawBeaconMarkers(c,w,T,viewBounds,overview);
      if(!overview)for(const [owner,farm] of Object.entries(w.farm?.people??{})){
        const adventurer=w.players[owner];
        if(!adventurer||adventurer.x<minX-1||adventurer.x>=maxX+1||adventurer.y<minY-1||adventurer.y>=maxY+1)continue;
        const companion=walkingPet(w,adventurer,farm);
        if(!companion)continue;
        const {pet,x,z,facing,walk}=companion;
        const pose=pet.moment&&pet.moment.until>w.life.time?pet.moment.pose:walk?'walk':animalPose(pet,w.life.time);
        drawCreature(c,pet.kind,x*T,z*T+5,20,pose,facing,prefs.reducedMotion?0:time);
        if(pet.collar)rect(c,x*T-2,z*T-6,4,2,collarColor[pet.collar]);
      }
      for(const animal of packAnimals(w))if(!overview&&animal.x>=minX&&animal.x<maxX&&animal.z>=minY&&animal.z<maxY){
        const direction=['back','right','front','left'] as const;
        const facing=direction[(Math.round(animal.dir*2/Math.PI)%4+4)%4];
        const rider=animal.rider?w.players[animal.rider]:undefined;
        const walking=rider&&w.life.now-rider.lastMove<900;
        drawCreature(c,animal.kind,animal.x*T,animal.z*T+8,28,walking?'walk':'greet',facing,prefs.reducedMotion?0:time);
      }
      drawRoadCar(c,w,T,viewBounds,undefined,overview);
      Object.values(w.players).filter(p => !p.spectator && !p.life?.indoors && !currentCavern(w,p) && !roadCarHidesRider(w,p.id))
        .sort((a, b) => mapPosition(a).z - mapPosition(b).z)
        .forEach((q) => person(c, q, prefs.reducedMotion?0:time, ridingAnimal(w,q.id)?11:0));
      c.restore();
      if(!realm&&!overview&&!prefs.reducedMotion){c.save();const weather=season.weather;c.globalAlpha=.55;for(let i=0;i<20;i++){const x=(i*89+time/(season.season===3?55:30))%sw,y=(i*61+time/(weather===2?8:75))%sh;if(weather===2){c.strokeStyle='#afd5e3';c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+10);c.stroke();}else if(season.season===3&&weather===4){c.fillStyle='#f3f8ed';c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();}else if(season.season===0&&weather===1){c.fillStyle='#edb9c5';c.fillRect(x,y,3,2);}else if(season.season===2&&weather===1){c.fillStyle='#d4aa59';c.fillRect(x,y,3,2);}}if(season.phase===3&&!daylightRef.current){c.globalAlpha=.1;c.fillStyle='#152140';c.fillRect(0,0,sw,sh);}c.restore();}
      if(overview&&expanded){c.font='bold 12px sans-serif';c.textAlign='center';for(const l of LANDMARKS){const x=(l.x*T-cx)*scale,y=(l.z*T-cy)*scale;const text=trans(l.label,languageMode),width=c.measureText(text).width+12;c.fillStyle='#142b35';c.fillRect(x-width/2,y-14,width,20);c.fillStyle='#ffdf8c';c.fillText(text,x,y);}}
      if (overview&&!expanded&&!realm&&prefs.labels) {
        c.font='bold 13px sans-serif'; c.textAlign='center';
        for(const biome of BIOMES) {
          const bx=(biome.x*T-cx)*scale,by=((biome.y-12)*T-cy)*scale;
          c.fillStyle='#10202bd9';c.fillRect(bx-65,by-14,130,22);
          c.fillStyle='#fff4d6';c.fillText(trans(biome.name,languageMode),bx,by+2);
        }
      }
      if (!overview && prefs.labels) {
        c.textAlign = "center";
        c.font = "bold 12px sans-serif";
        for(const [key,label] of Object.entries(w.voxels?.details?.signs ?? {})) {
          const [x,y,z]=key.split(',').map(Number);
          if(Math.abs(x-pos.x)+Math.abs(z-pos.z)>6||Math.abs(y-playerHeight(w,p))>3)continue;
          const tx=((x+.5)*T-cx)*scale,tz=((z+.45)*T-cy)*scale;
          const width=Math.min(sw-16,c.measureText(label).width+16);
          c.fillStyle='#112526ef';c.fillRect(tx-width/2,tz-35,width,19);
          c.fillStyle='#ffe4ac';c.fillText(label,tx,tz-21,width-8);
        }
      for(const h of (prefs.labels?w.life?.houses:[])||[]){const x=(h.x*T+8-cx)*scale,y=(h.y*T-34-cy)*scale;if(x<0||x>sw||y<0||y>sh)continue;c.fillStyle='#10272bdd';c.fillRect(x-55,y-13,110,21);c.fillStyle='#ffdc94';c.fillText('⌂ '+h.ownerName,x,y+2);}
        for(const r of w.town?.customResidents||[]){if(w.town?.bonds.some(b=>b.people.includes(r.id)&&(b.houseId||b.visitHouse?.day===w.town?.day)))continue;const x=(r.x*T+8-cx)*scale,y=(r.y*T+25-cy)*scale;if(x<0||x>sw||y<0||y>sh)continue;const width=c.measureText(r.name).width+12;c.fillStyle='#112526d9';c.fillRect(x-width/2,y-12,width,18);c.fillStyle='#e5dcba';c.fillText(r.name,x,y);}
        visibleSites.forEach((s) => {
          const x = (s.x * T + 8 - cx) * scale,
            y = (s.y * T - 33 - cy) * scale;
          if (x < 0 || x > sw || y < 0 || y > sh) return;
          c.fillStyle = "#112526dc";
          const label = trans(getRpgSiteDisplayName(s, visualTheme), languageMode);
          const tw = c.measureText(label).width;
          c.fillRect(x - tw / 2 - 7, y - 12, tw + 14, 20);
          c.fillStyle = s.cleared
            ? "#9db6a1"
            : s.kind === "boss"
              ? "#f1c6a6"
              : "#eee6c5";
          c.fillText(label, x, y + 2);
        });
        Object.values(w.players).filter(q => !q.spectator && !q.life?.indoors && !currentCavern(w,q)).forEach((q) => {
          const qp=mapPosition(q);
          const x = (qp.x * T - cx) * scale,
            y = (qp.z * T + 17 - cy) * scale;
          c.fillStyle = "#112526d9";
          c.fillRect(x - 35, y - 12, 70, 18);
          c.fillStyle = q.id === selfId ? "#ffe3a5" : "#fff";
          c.fillText(q.name, x, y);
        });
      }
      frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [selfId, overview, languageMode, visualTheme]);
  return (
    <canvas
      ref={ref}
      className="rpg-canvas"
      data-machine-layer={machineLayer?.height}
      tabIndex={machineLayer ? 0 : undefined}
      onKeyDown={event => {
        if (!machineLayer) return;
        const step = { ArrowUp: [0,-1], ArrowRight: [1,0], ArrowDown: [0,1], ArrowLeft: [-1,0] }[event.key];
        if (!step) return;
        event.preventDefault();
        event.stopPropagation();
        machineLayer.onNudge(step[0], step[1]);
      }}
      aria-label={trans(
        "探索マップ。矢印キーまたはWASDで移動し、Eキーで調べます。",
        languageMode,
      )}
      onClick={(e) => {
        if(courseFrame(introRef.current,Date.now()))return;
        const r = e.currentTarget.getBoundingClientRect(),
          v = camera.current;
        const tx = Math.floor((e.clientX-r.left)/v.scale/16+v.x/16);
        const ty = Math.floor((e.clientY-r.top)/v.scale/16+v.y/16);
        if (machineLayer) { machineLayer.onSelect(tx, ty); return; }
        const target = Object.values((latest.current as World).players).find(p => p.id !== selfId && p.x === tx && p.y === ty);
        if (target && onPlayer) onPlayer(target.id);
        onTile(
          Math.floor((e.clientX - r.left) / v.scale / 16 + v.x / 16),
          Math.floor((e.clientY - r.top) / v.scale / 16 + v.y / 16),
        );
      }}
    />
  );
}

function drawCavernMark(c:CanvasRenderingContext2D,x:number,z:number,color:string,symbol:string) {
  c.save();
  const cx=(x+.5)*T,cz=(z+.5)*T;
  c.fillStyle='#18272c';c.fillRect(cx-5,cz-5,10,10);
  c.strokeStyle=color;c.lineWidth=1.1;c.strokeRect(cx-5,cz-5,10,10);
  c.fillStyle=color;c.textAlign='center';c.font='bold 9px sans-serif';
  c.fillText(symbol,cx,cz+3);
  c.restore();
}
