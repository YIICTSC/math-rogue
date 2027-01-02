import {bucketHotbarActions,isHotbarBucket,primaryBucketAction,type HotbarBucket} from './bucketHotbar';
import {labCourseBlockStock} from './codeLab/courseMaterials';
import {courseBuildBox,courseCamera,courseCastSpots,courseFrame,type CourseCinematic} from './courseCinematic';
import {RaceWorldMarkers,type RaceWorldMarker} from './createMode2/RaceWorldMarkers';
import { sandboxAllows } from './sandboxAccess';
import { CreatureModels } from './lifestyle/creatureModels';
import { GakuroidModels } from './codeLab/agentModel';
import {EarthRelief} from './earthWorld/atlasRelief';
import { PhotoSurface, photoSky } from './earthWorld/photoSurface';
import { StreetDetailScene } from './earthWorld/StreetDetailScene';
import { EarthStreetPanel } from './earthWorld/EarthStreetPanel';
import { EarthChunkMeshes, photoGroundHeight } from './earthWorld/atlasMesh';
import { EARTH_CHUNK, earthChunkAt } from './earthWorld/atlas';
import { activeEarthChunks, earthEditedBlocks } from './earthWorld/atlasRuntime';
import { labGameMarkers } from './codeLab/agentSprite';
import type { LabGame } from './codeLab/worldApi';
import { MachineryEffects } from './machineryRendering';
import MachineryInspector, { sandboxItemName, sandboxText } from './MachineryInspector';
import { inspectMachine, machineCarts, machineStorage, poweredGateOpen, type MachineCell } from './machinery';
import { isGatePart, isMachinePart } from './machineryParts';
import { fluidCanScoop, hasCreativeBucketSupply, type FluidAction } from './placedFluids';
import { blueprintPoint, type BlueprintPreview } from './blueprints';
import { multiTouchAction } from '../utils/multiTouchAction';
import FlightVerticalButton from './FlightVerticalButton';
import {ProtagonistModel} from '../three/protagonistModel';
import {rpgProtagonist} from '../three/protagonistCatalog';
import {AdventureNature} from './adventureNature';
import {adventureSurface,adventureAvatar,adventureMasonry,adventureWater} from './adventureStyle';
import {LabPreviewOrbit,bindLabPreviewOrbit,frameLabPreview} from './codeLab/previewCamera';
import {cameraBoom,AdventureQuality} from './adventureCamera';
import CameraControls from './CameraControls';
import {cameraDelta} from './cameraInput';
import {residentAppearance,npcAppearance} from './town/wardrobe';
import LandscapeCompass from './LandscapeCompass';
import {audioService} from '../services/audioService';
import {LandscapeScene} from './landscapeScene';
import {WORLD_SCALE,legacyRegion,landscapeEnvironment,waterProfile,landmarkBlock} from './worldLandscape';
import {VoxelIcon,VoxelWorkshopPanel} from './VoxelWorkshopPanel';
import {createConstructionGeometry,orientVoxel,voxelMaterial} from './voxelRendering';
import { TransportModels } from './transportRendering';
import {EarthNightLighting} from './earthWorld/earthNightLighting';
import {RoadCarModel} from './earthWorld/roadCarRendering';
import {EarthRoadTraffic} from './earthWorld/earthRoadTraffic';
import {roadCarHidesRider,roadCarParkedStand} from './earthWorld/roadCarModel';
import {roadVehiclePose} from './earthWorld/roadVehicle';
import { CAVERNS, cavernCache, cavernEntrance, cavernWater, currentCavern } from './subsurface';
import { isSign } from './buildingPhysics';
import {fullCube} from './voxelCatalog';
import {furnitureImage,furnitureSize,furnishing} from './homeCatalog';
import {plotPosition} from './farm/land';
import { ranchArt, ranchPosition } from './farm/animalLook';
import { creaturePortrait } from './lifestyle/creatureArt';
import {trans} from '../utils/textUtils';
import type {LanguageMode} from '../types';
import {energyOf} from './energy';
import {BLOCKS,voxelWater,naturalVoxelWater,traceVoxel,blockAt,protectedVoxel,terrainHeight,oasisCenters,playerHeight,solid,miningCost,voxelPlaceCost,MIN_DEPTH,worldMinY,worldMaxY,voxelWorldReady,EYE_HEIGHT,VOXEL_COLORS,type TerrainBlock,type Block,type VoxelAction} from './voxel';
import { StorybookModels, type Placement, type StorybookModel } from '../three/storybookModels';
import { configureStorybook } from '../three/storybookStyle';
import {storyForSite} from './stories';
import { residentsOf } from "./town/residents";
import { residentPosition } from "./town/worldResidents";
import React, { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from 'lucide-react';
import * as THREE from "three";
import type { World } from "./engine";
import { WIDTH, HEIGHT } from "./engine";
import { biomeAt, biomeSurface } from "./biomes";
import { natureAt } from "./life";
import { occupiedCityTile } from "./city/model";
import { cityWorkerPortrait, cityWorkers } from './city/works';
import { occupiedFarmTile } from "./farm/model";
import { animalPose } from "./lifestyle/animalMotion";
import { getRoamingNpcEvent } from "./roamingNpcs";
import { landmark } from "./WorldCanvas";
import { flowerAtlas } from "./town/catalog";
import { calendar, flowerAt } from "./town/model";
import { farmImage } from "./farm/Sprite";
import { assetUrl } from "../utils/assetPaths";
import { compassAngle, shortestTurn } from "./worldViewMath";
import { useRpgPreferences } from "./preferences";
import { inRealm, REALMS, realmWardenArt } from './realmTerrain';
import "./world3d.css";
export interface SceneProps {
  languageMode?:LanguageMode;
  onVoxelAction?:(a:VoxelAction)=>void;
  onEnergyRequest?:()=>void;
  hiddenActors?: string[];
  labGame?: LabGame;
  courseCinematic?: CourseCinematic;
  inputBlocked?: boolean;
  raceOverlay?: Readonly<{
    markers:readonly RaceWorldMarker[];
    readProgress:()=>Readonly<{passedCheckpoints:number;finished:boolean}>;
  }>;
  presentation?: "conversation" | "codeLab";
  labDaylight?: boolean;
  world: World;
  selfId: string;
  onTile: (x: number, y: number) => void;
  onPlayer?: (id: string) => void;
  facing: number;
  onFacing: (n: number) => void;
  onUnavailable: () => void;
}
function shownBlockStock(world:World,player:World['players'][string]|undefined,block:Block) {
  return player?(labCourseBlockStock(world,player,block,Date.now())??player.life?.bag[block]??0):0;
}
/** Adventure camera presentation of the authoritative grid; never maintains a second simulation. */
export default function WorldScene3D(props: SceneProps) {
  const [slots,setSlots]=useState<(Block|HotbarBucket)[]>(()=>{try{const a=JSON.parse(localStorage.getItem('rpg-voxel-slots-v1')||'null');if(Array.isArray(a)&&a.length===4&&a.every(b=>BLOCKS.includes(b)||isHotbarBucket(b)))return a;}catch{}return ['wood','stone','dirt','plank'];}),[selectedSlot,setSelectedSlot]=useState(0),[editSlot,setEditSlot]=useState(false),[rotation,setRotation]=useState(0),[pitch,setPitch]=useState(-.18),[target,setTarget]=useState<{block:TerrainBlock;cost:number}|null>(null);
  const [thirdPerson,setThirdPerson]=useState(true);
  const [deviceTarget, setDeviceTarget] = useState<MachineCell|null>(null);
  const [blueprint,setBlueprint]=useState<BlueprintPreview|null>(null);
  const [paletteOpen,setPaletteOpen]=useState(false);
  const paletteId=useId();
  const preview=useRef(blueprint);
  preview.current=blueprint;
  const [mouseLook, setMouseLook] = useState(false);
  const [pointerLockAvailable, setPointerLockAvailable] = useState(false);
  const lockTarget = useRef<HTMLCanvasElement | null>(null);
  const labOrbit=useRef<LabPreviewOrbit|null>(null);
  labOrbit.current??=new LabPreviewOrbit();
  const thirdRef=useRef(thirdPerson);thirdRef.current=thirdPerson;
  const selectedItem=slots[selectedSlot],selectedBucket=isHotbarBucket(selectedItem)?selectedItem:undefined,selected=isHotbarBucket(selectedItem)?undefined:selectedItem,building=!!props.onVoxelAction&&props.presentation!=='conversation';
  useEffect(()=>{try{localStorage.setItem('rpg-voxel-slots-v1',JSON.stringify(slots));}catch{}},[slots]);
  const buildRef=useRef({building,selected,selectedBucket,pitch,rotation,panel:editSlot});buildRef.current={building,selected,selectedBucket,pitch,rotation,panel:editSlot||deviceTarget!==null};
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    prefs = useRpgPreferences(),
    options = useRef(prefs);
  latest.current = props;
  options.current = prefs;
  useEffect(() => {
    const element = host.current!;
    let disposed = false,
      raf = 0,
      renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference:
          prefs.mapQuality === "high" ? "high-performance" : "default",
      });
    } catch {
      props.onUnavailable();
      return;
    }
    const profile=configureStorybook(renderer,prefs.mapQuality);
    // Keep mobile auto detail inexpensive without lowering edge resolution to 1x.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,prefs.mapQuality==='high'?2:profile.pixelRatio));
    renderer.domElement.dataset.antialias='true';
    renderer.domElement.dataset.pixelRatio=String(renderer.getPixelRatio());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = profile.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.dataset.testid = "rpg-world-3d";
    lockTarget.current = renderer.domElement;
    setPointerLockAvailable(
      (!import.meta.env.VITE_APP_PLATFORM || import.meta.env.VITE_APP_PLATFORM === 'web') &&
      typeof renderer.domElement.requestPointerLock === 'function' &&
      window.matchMedia('(any-pointer: fine)').matches,
    );
    renderer.domElement.setAttribute("aria-label", "3D");
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    let raceMarkers:RaceWorldMarkers|undefined;
    scene.background = new THREE.Color("#9acbd6");
    scene.fog = new THREE.FogExp2("#9acbd6", 0.038);
    const camera = new THREE.PerspectiveCamera(72, 1, 0.06, props.world.earthProject ? (profile.low?850:1900) : prefs.mapQuality==="low"?360:600),
      sun = new THREE.DirectionalLight("#fff1cc", 2.1);
    sun.position.set(-8, 18, 9);
    sun.castShadow = profile.shadows;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -18;
    sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    sun.shadow.bias = -0.002;
    const hemisphere=new THREE.HemisphereLight("#d5edff", "#6b7457", 1.65);
    scene.add(sun,hemisphere);
    const voxelGeometry=new THREE.BoxGeometry(1,1,1);
    const voxelGroup=new THREE.Group();scene.add(voxelGroup);
    const renderBlocks:TerrainBlock[]=[...BLOCKS,'bedrock','oasis-water','cave-lava','door-top','piston_head'];
    const windClock={value:0};
    const voxelMaterials=renderBlocks.map(b=>adventureSurface(voxelMaterial(b),['leaves','frostleaves','bush','fruit'].includes(b),windClock));
    for(const material of voxelMaterials)if(material.map){material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());material.map.needsUpdate=true;}
    const construction=createConstructionGeometry(()=>{key="";});
    const lamp=new THREE.PointLight('#ffdfa5',0,12,1.5),oasisLight=new THREE.PointLight('#6cf1d7',0,14,1.5);scene.add(lamp,oasisLight);
    const outlineMaterial=new THREE.MeshBasicMaterial({color:'#ffe292',wireframe:true,depthTest:false});
    const outline=new THREE.Mesh(voxelGeometry,outlineMaterial);outline.scale.setScalar(1.012);outline.visible=false;outline.renderOrder=10;scene.add(outline);
    const ghostMaterial=new THREE.MeshBasicMaterial({color:'#89e0ac',transparent:true,opacity:.36,depthWrite:false});
    const ghost=new THREE.Mesh<THREE.BufferGeometry>(voxelGeometry,ghostMaterial);ghost.visible=false;ghost.renderOrder=9;scene.add(ghost);
    const plannedMaterial=new THREE.MeshBasicMaterial({color:'white',wireframe:true,transparent:true,opacity:.72,depthWrite:false});
    const planned=new THREE.InstancedMesh(voxelGeometry,plannedMaterial,48);
    planned.count=0;planned.frustumCulled=false;planned.renderOrder=8;scene.add(planned);
    const planMatrix=new THREE.Matrix4(),planColor=new THREE.Color();
    const targetShape=new THREE.OctahedronGeometry(.23);
    const targetMaterial=new THREE.MeshBasicMaterial({color:'#fff7ce'});
    const labTargets=new THREE.InstancedMesh(targetShape,targetMaterial,33);
    labTargets.count=0;labTargets.frustumCulled=false;scene.add(labTargets);
    const unitBuildBox=new THREE.BoxGeometry(1,1,1);
    const buildEdges=new THREE.EdgesGeometry(unitBuildBox);
    unitBuildBox.dispose();
    const buildLine=new THREE.LineBasicMaterial({color:'#64f7eb'});
    const buildGuide=new THREE.LineSegments(buildEdges,buildLine);
    buildGuide.visible=false;scene.add(buildGuide);
    let displayedGame:LabGame|undefined;
    let shownBlueprint:BlueprintPreview|null=null,previewRevision=-1;
    const terrain = new THREE.Group(),
      actors = new THREE.Group(),
      remoteActors = new THREE.Group();
    scene.add(terrain, actors, remoteActors);
    let placements:Placement[]=[];
    const models=new StorybookModels(scene,()=>{key='';});
    const machineryEffects=new MachineryEffects(scene,construction.cart);
    const transportModels=new TransportModels(scene, count=>{renderer.domElement.dataset.rpgTransportModels=String(count);});
    const roadCarModel=new RoadCarModel(scene);
    let earthTraffic:EarthRoadTraffic|undefined;
    const earthLighting=props.world.earthProject?new EarthNightLighting(scene,profile.low):undefined;
    let earthLightKey='';
    const creatures=new CreatureModels(scene,profile.low);
    const gakuroids=new GakuroidModels(scene,profile.low);
    const landscape=new LandscapeScene(scene,profile.low?'low':'high',construction,b=>voxelMaterials[renderBlocks.indexOf(b)]);
    const animatedWater=adventureWater();
    const geometries: THREE.BufferGeometry[] = [],
      materials: THREE.Material[] = [],
      textures: THREE.Texture[] = [];
    const geo = <T extends THREE.BufferGeometry>(g: T) => {
      geometries.push(g);
      return g;
    };
    const mat = (color: string, roughness = 0.85, emissive?: string) => {
      const m = new THREE.MeshStandardMaterial({
        color,
        roughness,
        emissive: emissive || "#000000",
        emissiveIntensity: 0.65,
      });
      materials.push(m);
      return adventureSurface(m);
    };
    const skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        tone: { value: new THREE.Color("#9acbd6") },
        dark: { value: 1 },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: props.world.earthProject?.appearance==='photoreal'?photoSky:
        "varying vec3 v;uniform vec3 tone;uniform float dark;void main(){float h=clamp(normalize(v).y*.7+.3,0.,1.);vec3 c=mix(tone+vec3(.12,.10,.07),tone*vec3(.65,.85,1.05),h);vec3 n=normalize(v);float disk=pow(max(0.,dot(n,normalize(vec3(-.4,.65,.45)))),700.);float halo=pow(max(0.,dot(n,normalize(vec3(-.4,.65,.45)))),14.);float star=step(.9985,fract(sin(dot(floor(n*450.),vec3(127.1,311.7,74.7)))*43758.5453))*step(.08,n.y);c=c*dark+vec3(1.,.84,.54)*(disk*.7+halo*.08)*dark+vec3(.75,.85,1.)*star*(1.-smoothstep(.45,.7,dark));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    });
    materials.push(skyMaterial);
    const skyDome = new THREE.Mesh(
      geo(new THREE.SphereGeometry(280, 24, 12)),
      skyMaterial,
    );
    scene.add(skyDome);
    const box = geo(new THREE.BoxGeometry(1, 1, 1)),
      sphere = geo(new THREE.IcosahedronGeometry(1, 1)),
      foliage = geo(new THREE.SphereGeometry(1, 12, 9)),
      cone = geo(new THREE.ConeGeometry(1, 1, 6)),
      trunk = geo(new THREE.CylinderGeometry(0.065, 0.1, 1, 6));
    const cloud = mat("#eff3ed"),
      stone = mat("#777c87"),
      wood = mat("#75513c"),
      leaf = mat("#315c44"),
      snow = mat("#d5e9ed"),
      roof = mat("#8e5145"),
      wall = adventureMasonry(mat("#dbcea8")),
      windowMaterial = mat("#fbe6a0", 0.25, "#edb86b"),
      door = mat("#3a3431"),
      soil = mat("#694830"),
      water = animatedWater.material,
      gold = mat("#d7b667", 0.3, "#816120");
    materials.push(animatedWater.material);
    const textureLoader = new THREE.TextureLoader(),
      textureCache = new Map<string, THREE.Texture>();
    const texture = (src: string) => {
      let t = textureCache.get(src);
      if (!t) {
        t = textureLoader.load(src, (loaded) => {
          for (const map of textures)
            if (map.source === loaded.source) map.needsUpdate = true;
        });
        t.colorSpace = THREE.SRGBColorSpace;
        textures.push(t);
        textureCache.set(src, t);
      }
      return t;
    };
    const floorFurnitureGeometry=geo(new THREE.PlaneGeometry(1,1)),floorFurnitureMaterials=new Map<string,THREE.MeshBasicMaterial>();
    const spriteMaterials = new Map<string, THREE.SpriteMaterial>();
    function billboard(
      parent: THREE.Group,
      src: string,
      x: number,
      y: number,
      z: number,
      size = 1.2,
      player?: string,
      absolute=false,
    ) {
      let m = spriteMaterials.get(src);
      if (!m) {
        m = new THREE.SpriteMaterial({
          map: texture(src),
          transparent: true,
          alphaTest: 0.08,
        });
        materials.push(m);
        spriteMaterials.set(src, m);
      }
      const s = new THREE.Sprite(m);
      if(!absolute)y+=player?playerHeight(latest.current.world,latest.current.world.players[player]):terrainHeight(latest.current.world,Math.floor(x),Math.floor(z));
      s.position.set(x, y, z);
      s.scale.set(size, size, 1);
      s.userData.displaySize = size;
      s.userData.baseY = y;
      if (player) s.userData.player = player;
      parent.add(s);
      return s;
    }
    const atlasMaterials = new Map<string, THREE.SpriteMaterial>();
    const staffGroup=new THREE.Group(),staffActors=new Map<string,THREE.Sprite>();
    scene.add(staffGroup);
    function updateStaff(w:World,x:number,z:number){
      const radius=profile.low?12:19;
      const workers=cityWorkers(w,{minX:x-radius,maxX:x+radius,minY:z-radius,maxY:z+radius});
      const present=new Set<string>();
      for(const worker of workers){
        present.add(worker.id);
        const size=worker.guardian?2.4:1.45;
        const elevation=terrainHeight(w,Math.floor(worker.x),Math.floor(worker.z));
        let actor=staffActors.get(worker.id);
        if(!actor){
          actor=billboard(staffGroup,assetUrl(cityWorkerPortrait(worker.id,worker.guardian)),worker.x,elevation+size/2,worker.z,size);
          staffActors.set(worker.id,actor);
        }
        actor.position.set(worker.x,elevation+size/2,worker.z);
        const dimensions=actor.material.map?.image as {width?:number;height?:number}|undefined;
        if(dimensions?.width&&dimensions.height)actor.scale.set(Math.min(size,dimensions.width/dimensions.height*size),size,1);
      }
      for(const [id,actor] of staffActors)if(!present.has(id)){actor.removeFromParent();staffActors.delete(id);}
    }
    function atlasBillboard(
      src: string,
      index: number,
      columns: number,
      rows: number,
      x: number,
      z: number,
      size: number,
    ) {
      const key = `${src}:${index}`;
      let material = atlasMaterials.get(key);
      if (!material) {
        const map = texture(assetUrl(src)).clone();
        map.repeat.set(1 / columns, 1 / rows);
        map.offset.set(
          (index % columns) / columns,
          1 - (Math.floor(index / columns) + 1) / rows,
        );
        map.magFilter = THREE.NearestFilter;
        textures.push(map);
        material = new THREE.SpriteMaterial({
          map,
          transparent: true,
          alphaTest: 0.08,
        });
        materials.push(material);
        atlasMaterials.set(key, material);
      }
      const sprite = new THREE.Sprite(material);
      sprite.position.set(x + 0.5, terrainHeight(latest.current.world,x,z)+size / 2, z + 0.5);
      sprite.scale.set(size, size, 1);
      sprite.userData.tile = { x, y: z };
      terrain.add(sprite);
    }
    const siteImages = new Map<string, string>();
    function siteBillboard(s: World["sites"][number], parent = terrain) {
      const portrait =
        s.subsurface?creaturePortrait(s.subsurface==='ruins'?'crystal-slime':'stone-golem'):
        s.kind === "npc"
          ? getRoamingNpcEvent(s.npcEventId)?.portrait
          : s.kind==="story"&&s.storyRole==="npc"?storyForSite(s)?.portrait:undefined;
      let src = portrait
        ? (s.subsurface?assetUrl(portrait):assetUrl(npcAppearance(latest.current.world,portrait)))
        : siteImages.get(s.id + ":" + s.cleared);
      if (!src) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext("2d")!;
        ctx.translate(24, 30);
        landmark(ctx, { ...s, x: 0, y: 0 }, 0);
        const pixels = ctx.getImageData(0, 0, 64, 64).data;
        let left = 64,
          top = 64,
          right = 0,
          bottom = 0;
        for (let y = 0; y < 64; y++)
          for (let x = 0; x < 64; x++)
            if (pixels[(y * 64 + x) * 4 + 3]) {
              left = Math.min(left, x);
              top = Math.min(top, y);
              right = Math.max(right, x);
              bottom = Math.max(bottom, y);
            }
        const cropped = document.createElement("canvas");
        cropped.width = right - left + 3;
        cropped.height = bottom - top + 3;
        cropped
          .getContext("2d")!
          .drawImage(
            canvas,
            left,
            top,
            right - left + 1,
            bottom - top + 1,
            1,
            1,
            right - left + 1,
            bottom - top + 1,
          );
        src = cropped.toDataURL();
        siteImages.set(s.id + ":" + s.cleared, src);
      }
      const size =
        s.kind === "npc" || s.kind === "story" || s.kind === "guardian"
          ? 1.5
          : s.kind === "treasure"
            ? 0.8
            : 1.1;
      const sprite = billboard(
        parent,
        src,
        s.x + 0.5,
        size / 2+(s.subsurface?CAVERNS[s.subsurface].floor:0),
        s.y + 0.5,
        size,undefined,!!s.subsurface,
      );
      sprite.userData.tile = { x: s.x, y: s.y };
    }
    function mesh(
      parent: THREE.Group,
      g: THREE.BufferGeometry,
      m: THREE.Material,
      x: number,
      y: number,
      z: number,
      sx = 1,
      sy = sx,
      sz = sx,
    ) {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      parent.add(o);
      return o;
    }
    const buildingColliders:THREE.Box3[]=[];
    function house(
      parent: THREE.Group,
      x: number,
      z: number,
      tall = 1,
      tile?: { x: number; y: number },
    ) {
      const first=parent.children.length;
      const height=3.2*tall,depth=tall>1?4:3,width=tall>1?5:3;
      mesh(parent,box,wall,x-width/2+.15,height/2,z,.3,height,depth);
      mesh(parent,box,wall,x+width/2-.15,height/2,z,.3,height,depth);
      mesh(parent,box,wall,x,height/2,z-depth/2,width,height,.3);
      // The entry tile lies in a 1.4m opening beneath a 2.4m lintel.
      for(const side of [-1,1])mesh(parent,box,wall,x+side*(width+1.4)/4,height/2,z+.35,(width-1.4)/2,height,.3);
      mesh(parent,box,wall,x,(height+2.4)/2,z+.35,1.4,height-2.4,.3);
      const cap=mesh(parent,cone,roof,x,height+.55,z,width*.75,1.25,depth*.75);cap.rotation.y=Math.PI/4;
      for(const side of [-1,1])mesh(parent,box,windowMaterial,x+side*(width/2+.01),1.8,z-.4,.03,.9,.8);
      // Warm timber frame, projecting eaves, planters and a chimney; doorway remains open.
      for(const side of [-1,1]){
        mesh(parent,box,wood,x+side*(width/2-.12),height/2,z+.53,.16,height,.18);
        mesh(parent,box,wood,x+side*1.06,1.35,z+.54,.7,.12,.18);
        mesh(parent,box,wood,x+side*1.06,.9,z+.64,.68,.18,.45);
        mesh(parent,foliage,leaf,x+side*1.06,1.06,z+.64,.32,.13,.2);
      }
      mesh(parent,box,wood,x,height-.1,z+.52,width+.2,.18,.2);
      mesh(parent,box,stone,x-.8,height+.7,z-.6,.45,1.7,.45);
      mesh(parent,box,wall,x-.8,height+1.58,z-.6,.57,.14,.57);
      mesh(parent,box,wood,x+.8,2.8,z+.75,.6,.45,.08);
      mesh(parent,box,gold,x+.8,2.8,z+.8,.32,.08,.03);
      if(tall>1){
        for(const y of [3.5,5.5])for(const side of [-1,1]){mesh(parent,box,wood,x+side*1.55,y,z+.53,.9,1.3,.16);mesh(parent,box,windowMaterial,x+side*1.55,y,z+.63,.62,.95,.08);}
        for(const side of [-1,1]){
          mesh(parent,box,stone,x+side*(width/2-.4),height*.65,z-.8,.8,height*1.3,.8);
          mesh(parent,cone,roof,x+side*(width/2-.4),height*1.3+.55,z-.8,.75,1.3,.75);
          for(const offset of [-.28,.28])mesh(parent,box,wall,x+side*(width/2-.4)+offset,height*1.27,z-.4,.2,.4,.25);
        }
      }
      for(const child of parent.children.slice(first)){if(tile)child.userData.tile=tile;if(child instanceof THREE.Mesh){child.updateMatrixWorld(true);buildingColliders.push(new THREE.Box3().setFromObject(child));}}
    }

    function tree(x: number, z: number, biome: string) {
      const season=calendar(latest.current.world).season;
      const model:StorybookModel=biome==='snow'?'snowpine':biome==='desert'?'cactus':biome==='ruins'?'arch':season===2?'autumn':biome==='forest'?'pine':'oak';
      placements.push({model,x,z,scale:biome==='ruins'?.7:1,yaw:(x*17+z*13)%6});
      if(models.ready)return;
      mesh(terrain, trunk, wood, x, 0.6, z, 1, 1.2, 1);
      if (biome === "snow") {
        for (let i = 0; i < 3; i++)
          mesh(
            terrain,
            cone,
            i === 1 ? leaf : snow,
            x,
            1 + i * 0.4,
            z,
            0.7 - i * 0.12,
            0.9,
            0.7 - i * 0.12,
          );
      } else if (biome === "ruins") {
        mesh(terrain, box, stone, x, 0.9, z, 0.5, 1.8, 0.5);
        mesh(terrain, box, stone, x, 1.8, z, 0.7, 0.15, 0.7);
      } else if (biome === "desert") {
        mesh(terrain, box, leaf, x, 0.8, z, 0.18, 1.6, 0.2);
        mesh(terrain, box, leaf, x + 0.23, 0.8, z, 0.5, 0.15, 0.15);
      } else {
        mesh(terrain, foliage, leaf, x, 1.55, z, 0.72, 0.9, 0.72);
        mesh(terrain, foliage, leaf, x - 0.3, 1.3, z + 0.1, 0.52, 0.6, 0.52);
        mesh(terrain, foliage, leaf, x + 0.32, 1.65, z + 0.1, 0.46, 0.53, 0.45);
        mesh(terrain, foliage, leaf, x + 0.1, 1.25, z - 0.25, 0.5, 0.65, 0.46);
      }
    }
    let lastWorld: World | undefined,
      lastRevision = -1,
      lastTime = -1,
      resourceStamp = "",
      farmStamp = "";
    const avatar=adventureAvatar();scene.add(avatar.root);
    const protagonist=new ProtagonistModel();scene.add(protagonist.root);
    const nature=new AdventureNature(scene,profile.low);
    const previousActor=new THREE.Vector3();let strideUntil=0,actorReady=false;
    let boomLength=0,orbitZoom=1;
    const adaptive=new AdventureQuality();const baseRatio=renderer.getPixelRatio();
    let groundMaterial: THREE.Material | undefined;
    const batches: THREE.InstancedMesh[] = [];
    let key = "",
      actorKey = "",
      yaw = compassAngle(props.facing),
      viewPitch = buildRef.current.pitch,
      last = 0;
    const p = props.world.players[props.selfId];
    camera.position.set(p?.position3D?.x??(p?.x || 0) + 0.5, (p?playerHeight(props.world,p):0)+EYE_HEIGHT, p?.position3D?.z??(p?.y || 0) + 0.5);
    const photo=props.world.earthProject?.appearance==='photoreal'?new PhotoSurface(props.world.earthProject):undefined;
    const street=photo&&props.world.earthProject?new StreetDetailScene(props.world.earthProject,profile.low):undefined;
    if(street)scene.add(street.group);
    const atlas = props.world.earthProject ? new EarthChunkMeshes(scene, profile.low,photo) : undefined;
    const relief = props.world.earthProject ? new EarthRelief(props.world.earthProject,profile.low,photo) : undefined;
    if(relief)scene.add(relief.group);
    function rebuild(w: World, x: number, y: number) {
      landscape.setDetailRegion(x,y,profile.low ? 12 : 19);
      batches.splice(0).forEach((b) => b.dispose());
      terrain.clear();placements=[];buildingColliders.length=0;voxelGroup.children.forEach(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();});voxelGroup.clear();
      const blocks=renderBlocks.map(()=>[] as {x:number;y:number;z:number}[]),cache=new Map<string,TerrainBlock|null>();
      const vr=profile.low?12:19;
      const editedTops=new Map<string,number>();for(const [k,b]of Object.entries(w.voxels?.edits||{})){if(!b)continue;const [ex,ey,ez]=k.split(',').map(Number),col=ex+','+ez;editedTops.set(col,Math.max(editedTops.get(col)||0,ey));}
      for (const key of Object.keys(w.voxels?.machinery?.heads ?? {})) {
        const [hx,hy,hz]=key.split(',').map(Number), column=`${hx},${hz}`;
        editedTops.set(column,Math.max(editedTops.get(column)??MIN_DEPTH,hy));
      }
      const get=(bx:number,by:number,bz:number)=>{const k=`${bx},${by},${bz}`;if(!cache.has(k))cache.set(k,blockAt(w,bx,by,bz));return cache.get(k)!;};
      const origin=w.earthProject?new THREE.Vector3(Math.floor(x/EARTH_CHUNK)*EARTH_CHUNK,0,Math.floor(y/EARTH_CHUNK)*EARTH_CHUNK):undefined;
      if(w.earthProject){
        const from=earthChunkAt(x-vr,y-vr),to=earthChunkAt(x+vr,y+vr);
        const add=(x:number,y:number,z:number)=>{const block=get(x,y,z);if(block)blocks[renderBlocks.indexOf(block)]?.push({x,y,z});};
        for(let cz=from.cz;cz<=to.cz;cz++)for(let cx=from.cx;cx<=to.cx;cx++){
          for(const change of earthEditedBlocks(w,cx,cz)){
            if(!change.block)continue;
            add(change.x,change.y,change.z);
            if(change.block==='door')add(change.x,change.y+1,change.z);
          }
        }
        for(const key of Object.keys(w.voxels?.machinery?.heads??{})){
          const [ex,ey,ez]=key.split(',').map(Number);
          if(Math.abs(ex-x)<=vr&&Math.abs(ez-y)<=vr)add(ex,ey,ez);
        }
      }else for(let vz=Math.max(1,y-vr);vz<=Math.min(HEIGHT-2,y+vr);vz++)for(let vx=Math.max(1,x-vr);vx<=Math.min(WIDTH-2,x+vr);vx++)for(let vy=MIN_DEPTH;vy<=Math.max(terrainHeight(w,vx,vz)+4,editedTops.get(vx+','+vz)||0);vy++){
        if(w.dimensionId&&!inRealm(vx,vz))continue;
        const b=get(vx,vy,vz);if(!b)continue;
        if(!w.dimensionId&&landmarkBlock(vx,vy,vz)&&!Object.hasOwn(w.voxels?.edits||{},`${vx},${vy},${vz}`))continue;
        if(fullCube(b)&&[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].every(([dx,dy,dz])=>{const neighbor=get(vx+dx,vy+dy,vz+dz);return !!neighbor&&fullCube(neighbor);}))continue;
        blocks[renderBlocks.indexOf(b)].push({x:vx,y:vy,z:vz});
      }
      blocks.forEach((positions,i)=>{if(!positions.length)return;const block=renderBlocks[i],m=new THREE.InstancedMesh(construction.get(block),voxelMaterials[i],positions.length),matrix=new THREE.Matrix4();positions.forEach((v,j)=>{orientVoxel(w,block,v.x,v.y,v.z,matrix);if(block==='door'||block==='door-top'){const y=block==='door-top'?v.y-1:v.y;const alongX=solid(get(v.x-1,y,v.z))||solid(get(v.x+1,y,v.z));matrix.scale(new THREE.Vector3(alongX?1:.16,1,alongX?.16:1));}if(origin)matrix.elements[12]-=origin.x,matrix.elements[14]-=origin.z;m.setMatrixAt(j,matrix);});if(origin)m.position.copy(origin);m.userData.voxels=positions;m.userData.block=block;m.castShadow=true;m.receiveShadow=true;voxelGroup.add(m);});
      if(w.earthProject){models.set([]);return;}
      groundMaterial?.dispose();
      const radius = profile.low ? 12 : 19,
        cells: { x: number; y: number; tile: string }[] = [];
      for (
        let ty = Math.max(0, y - radius);
        ty <= Math.min(HEIGHT - 1, y + radius);
        ty++
      )
        for (
          let tx = Math.max(0, x - radius);
          tx <= Math.min(WIDTH - 1, x + radius);
          tx++
        )
          if(!w.dimensionId||inRealm(tx,ty))cells.push({ x: tx, y: ty, tile: w.tiles[ty * WIDTH + tx] });
      const ground = new THREE.InstancedMesh(
        box,
        adventureSurface(new THREE.MeshStandardMaterial({ roughness: .92 })),
        cells.length,
      );
      groundMaterial = ground.material as THREE.Material;
      ground.receiveShadow = true;
      terrain.add(ground);
      const dummy = new THREE.Object3D(),
        color = new THREE.Color();
      cells.forEach(({ x: tx, y: ty, tile }, i) => {
        dummy.position.set(
          tx + 0.5,
          tile === "water" ? (voxelWater(w,tx,ty)?.surface||0)-(voxelWater(w,tx,ty)?.depth||1)+.025 : solid(blockAt(w,tx,terrainHeight(w,tx,ty)-1,ty))?terrainHeight(w,tx,ty)-.044:-100,
          ty + 0.5,
        );
        dummy.scale.set(1, 0.1, 1);
        dummy.updateMatrix();
        ground.setMatrixAt(i, dummy.matrix);
        color.set(
          w.dimensionId ? VOXEL_COLORS[blockAt(w,tx,terrainHeight(w,tx,ty)-1,ty)??REALMS[w.dimensionId].ground]
          : w.city?.roads.includes(ty * WIDTH + tx)
            ? "#c6b18a"
            : tile === "water"
              ? "#287a92"
              : tile === "road"
                ? "#c6b18a"
                : tile === "stone"
                  ? "#8d8c91"
                  : biomeSurface(tx, ty).color,
        );
        if(w.terrainStyle===1){const height=terrainHeight(w,tx,ty);if(height>=34)color.set('#e3edf0');else if(height>=22)color.lerp(new THREE.Color('#99a48f'),.75);}
        color.multiplyScalar(1.04);
        ground.setColorAt(i, color);
        if (
          occupiedCityTile(w, ty * WIDTH + tx) ||
          occupiedFarmTile(w, ty * WIDTH + tx)
        )
          return;
        const b = biomeAt(tx, ty).id,
          node = w.dimensionId ? null : natureAt(w, ty * WIDTH + tx),
          removed =
            (w.life.nodes[ty * WIDTH + tx]?.regrowAt || 0) > w.life.time;
        const pool=naturalVoxelWater(w,tx,ty);
        if (tile === "water" || pool) {
          mesh(terrain, box, water, tx + 0.5, (pool?.surface||0)-0.015, ty + 0.5, 1, 0.025, 1);
          if(pool?.kind==='waterfall'){
            const dx=Math.sign(pool.flowX),dz=Math.sign(pool.flowZ),next=naturalVoxelWater(w,tx+dx,ty+dz);
            if(next&&next.surface<pool.surface)mesh(terrain,box,water,tx+.5+dx*.5,(pool.surface+next.surface)/2-.015,ty+.5+dz*.5,dx?.04:1,pool.surface-next.surface,dz?.04:1);
          }
        } else if (tile === "forest" && !removed && (!natureAt(w,ty*WIDTH+tx) || protectedVoxel(w,tx,ty))) {
          if (node?.rock) {
            placements.push({model:'rock',x:tx+.5,z:ty+.5,scale:.8,tile:{x:tx,y:ty}});if(models.ready)return;
            mesh(
              terrain,
              sphere,
              b === "snow" ? snow : stone,
              tx + 0.5,
              0.35,
              ty + 0.5,
              0.45,
              0.48,
              0.45,
            );
          } else tree(tx + 0.5, ty + 0.5, b);
        } else if (node && !removed && tile === "grass") {
          if(node.material!=='reed')placements.push({model:node.rock?'rock':node.material==='frostwood'?'snowpine':node.material==='herb'?'flowers':'oak',x:tx+.5,z:ty+.5,scale:node.rock?.6:node.material==='herb'?1:.8,tile:{x:tx,y:ty}});
          if(!models.ready||node.material==='reed')atlasBillboard(
            "sprites/rpg/frontier-atlas.webp",
            node.sprite,
            6,
            4,
            tx,
            ty,
            node.rock ? 0.65 : 0.8,
          );
        }
        const flower = flowerAt(w, ty * WIDTH + tx);
        if (flower)
          atlasBillboard(
            flowerAtlas(flower.season),
            flower.index,
            4,
            3,
            tx,
            ty,
            0.45,
          );
      });
      const near = (o: { x: number; y: number }) =>
        Math.abs(o.x - x) < radius && Math.abs(o.y - y) < radius;
      for(let i=0;i<cells.length;i+=53){const c=cells[i];if(c.tile==='grass'&&!occupiedFarmTile(w,c.y*WIDTH+c.x)&&!occupiedCityTile(w,c.y*WIDTH+c.x))placements.push({model:'flowers',x:c.x+.3,z:c.y+.3,scale:.7});}
      for (const s of w.sites.filter(
        (s) =>
          near(s) &&
          !(s.subsurface&&s.cleared) &&
          (s.kind !== "fragment" ||
            w.activities.secretsFound.includes(s.id) ||
            Math.abs(s.x - x) + Math.abs(s.y - y) <= 4),
      )) {
        if (["town", "boss", "dungeon"].includes(s.kind)) {
          if(s.kind==='boss'){house(terrain,s.x+.5,s.y-.4,2.5,s);}
          else house(terrain, s.x + 0.5, s.y - 0.4, 1, s);
          placements.push({model:'lantern',x:s.x-.1,z:s.y+1.1,scale:.65});
          if (s.kind === "dungeon" || s.kind === "guardian") {
            for (const d of [-0.8, 0.8])
              mesh(
                terrain,
                box,
                stone,
                s.x + 0.5 + d,
                1,
                s.y + 0.5,
                0.25,
                2,
                0.3,
              );
            mesh(terrain, box, stone, s.x + 0.5, 2, s.y + 0.5, 1.9, 0.25, 0.4);
          }
        } else {
          if (s.kind !== "npc") siteBillboard(s);
        }
      }
      for (const cave of w.caverns ?? []) {
        if (!near({x:cave.x,y:cave.z+3})) continue;
        const entry=cavernEntrance(cave),cache=cavernCache(cave);
        const ground=terrainHeight(w,entry.x,entry.z);
        for (const side of [-1,1]) mesh(terrain,box,stone,entry.x+.5+side*.6,ground+.60,entry.z+.5,.31,1.2,.43);
        mesh(terrain,box,stone,entry.x+.5,ground+1.28,entry.z+.5,1.55,.24,.5);
        mesh(terrain,box,gold,entry.x+.5,ground+1.29,entry.z+.77,.32,.15,.08);
        mesh(terrain,box,stone,cache.x+.5,cache.y+.13,cache.z+.5,.9,.26,.85);
        mesh(terrain,box,gold,cache.x+.5,cache.y+.43,cache.z+.5,.58,.35,.49);
        if (cave.id==='mirrorlake') for(let dz=-2;dz<=2;dz++)for (const dx of [-4,-3,-2,2,3,4]) {
          const pool=cavernWater(w,cave.x+dx,cave.z+dz,cache.y);
          if(pool)mesh(terrain,box,water,cave.x+dx+.5,pool.surface-.045,cave.z+dz+.5,1,.06,1);
        }
      }
      for (const h of w.life.houses.filter(near))
        house(terrain, h.x + 0.5, h.y + 0.5, 1, h);
      for (const lot of w.city?.lots || [])
        if (near(lot)) {
          const tx = lot.x + 0.5,
            tz = lot.y + 0.5;
          if (["park", "farm", "sports", "festival"].includes(lot.kind)) {
            mesh(terrain, box, leaf, tx, 0.02, tz, 0.85, 0.08, 0.85);
            if (lot.kind === "park") tree(tx, tz, "meadow");
            else
              for (let i = 0; i < 3; i++)
                mesh(
                  terrain,
                  cone,
                  gold,
                  tx - 0.3 + i * 0.3,
                  0.35,
                  tz,
                  0.08,
                  0.65,
                  0.08,
                );
          } else if (["wind", "solar", "water", "sewage"].includes(lot.kind)) {
            mesh(terrain, box, stone, tx, 0.5, tz, 0.35, 1, 0.35);
            mesh(terrain, box, water, tx, 1.1, tz, 0.95, 0.08, 0.5);
            if (lot.kind === "wind") {
              placements.push({model:"windmill",x:tx,z:tz,scale:.65});
              if(models.ready)continue;
              mesh(terrain, box, wall, tx, 1.4, tz, 0.06, 1.4, 0.08);
              mesh(terrain, box, wall, tx, 1.4, tz, 1.4, 0.06, 0.08);
            }
          } else
            house(
              terrain,
              tx,
              tz,
              lot.kind === "apartments" ? 2 : lot.kind === "hall" ? 1.5 : 1,
            );
        }
      for (const project of w.city?.living?.projects || [])
        if (project.complete && w.city) {
          const i = [
              "garden",
              "market",
              "fountain",
              "festival",
              "petpark",
              "library",
            ].indexOf(project.id),
            tx = w.city.origin.x + 2 + i,
            tz = w.city.origin.y + 2;
          if (Math.abs(tx - x) < radius && Math.abs(tz - y) < radius) {
            mesh(terrain, box, stone, tx, 0.06, tz, 0.8, 0.12, 0.8);
            if (project.id === "fountain") {
              mesh(terrain, cone, water, tx, 0.4, tz, 0.35, 0.6, 0.35);
              mesh(terrain, sphere, water, tx, 0.9, tz, 0.12, 0.3, 0.12);
            } else mesh(terrain, cone, gold, tx, 0.5, tz, 0.25, 0.8, 0.25);
          }
        }
      for(const farm of Object.values(w.farm?.people||{}))for(const plot of farm.plots){
        const xy=plotPosition(farm,plot);if(!xy||!near(xy))continue;const h=terrainHeight(w,xy.x,xy.y);
        mesh(terrain,box,soil,xy.x+.5,h+.01,xy.y+.5,1,.04,1);
        if(plot.crop)billboard(terrain,assetUrl(farmImage('crop',plot.crop)),xy.x+.5,.35,xy.y+.5,plot.growth>1?.7:.4);
      }
      for(const room of w.voxelRooms||[]){
        for(const f of room.furniture){const size=furnitureSize(f);if(!near({x:f.x,y:f.y}))continue;if(furnishing(f.item)?.floor){let material=floorFurnitureMaterials.get(f.item);if(!material){material=new THREE.MeshBasicMaterial({map:texture(assetUrl(furnitureImage(f.item))),transparent:true,alphaTest:.08,side:THREE.DoubleSide});floorFurnitureMaterials.set(f.item,material);materials.push(material);}const rug=new THREE.Mesh(floorFurnitureGeometry,material);rug.rotation.x=-Math.PI/2;rug.position.set(f.x+size.width/2,room.floor+.03,f.y+size.height/2);rug.scale.set(size.width,size.height,1);terrain.add(rug);}else billboard(terrain,assetUrl(furnitureImage(f.item)),f.x+size.width/2,room.floor+.55,f.y+size.height/2,Math.max(size.width,size.height)*.85,undefined,true);}
        for(const [owner,farm] of Object.entries(w.farm?.people||{}))for(const pet of farm.pets)if(pet.homeId===room.id){const pos=pet.roomPos||room.cells[0];const sprite=billboard(terrain,assetUrl(farmImage('pet',pet.kind)),pos.x+.5,room.floor+.35,('y' in pos?pos.y:pos.z)+.5,.7,undefined,true);sprite.userData.creatureId=owner+':'+pet.id;}
      }
      for(const c of oasisCenters(w))if(Math.abs(c.x-x)<radius&&Math.abs(c.z-y)<radius){for(const [dx,dz] of [[4,0],[-4,0],[0,4],[0,-4]])if(!protectedVoxel(w,c.x+dx,c.z+dz))placements.push({model:'mushrooms',x:c.x+dx+.5,z:c.z+dz+.5,y:c.depth-1,scale:.55});}
      models.set(placements.map(v=>({...v,y:v.y!==undefined&&v.y<0?v.y:(v.y||0)+terrainHeight(w,Math.floor(v.x),Math.floor(v.z))})));
      const groups = new Map<string, THREE.Mesh[]>();
      for (const o of [...terrain.children])
        if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) {
          const k = o.geometry.uuid + (o.material as THREE.Material).uuid;
          const list = groups.get(k) || [];
          list.push(o);
          groups.set(k, list);
        }
      for (const list of groups.values()) {
        const batch = new THREE.InstancedMesh(
          list[0].geometry,
          list[0].material,
          list.length,
        );
        list.forEach((o, i) => {
          o.updateMatrix();
          batch.setMatrixAt(i, o.matrix);
          terrain.remove(o);
        });
        batch.userData.tiles = list.map((o) => o.userData.tile);
        batch.castShadow = list[0].material !== water;
        batch.receiveShadow = true;
        batch.computeBoundingSphere();
        batches.push(batch);
        terrain.add(batch);
      }
    }
    function updateActors(w: World) {
      const radius = profile.low ? 12 : 19;
      actors.clear();
      for (const site of w.sites)
        if (
          site.kind === "npc" &&
          !latest.current.hiddenActors?.includes(site.id) &&
          Math.abs(site.x - w.players[latest.current.selfId].x) < radius &&
          Math.abs(site.y - w.players[latest.current.selfId].y) < radius
        )
        {
          siteBillboard(site,actors);
        }
      const self=w.players[latest.current.selfId];
      for(const site of w.sites){
        if(!site.dimension||site.dimensionIndex!==0||site.cleared||Math.hypot(site.x-self.x,site.y-self.y)>radius)continue;
        const size=site.dimension==='sky'?3.7:3.2;
        billboard(actors,assetUrl(realmWardenArt(site.dimension)),site.x+.5,terrainHeight(w,site.x,site.y)+size*.52,site.y+.5,size);
      }
      for (const r of residentsOf(w)) {
        const pos = residentPosition(w, r.id);
        if (pos.siteId || latest.current.hiddenActors?.includes(r.id)) continue;
        if(Math.hypot(pos.x-(w.players[latest.current.selfId].position3D?.x??w.players[latest.current.selfId].x),pos.y-(w.players[latest.current.selfId].position3D?.z??w.players[latest.current.selfId].y))>radius)continue;
        const custom = w.town?.customResidents?.find((v) => v.id === r.id);
        billboard(
          actors,
          assetUrl(custom?.hero?.frames.idle[0] || residentAppearance(w,r.id,r.portrait)),
          pos.x + 0.5,
          0.75,
          pos.y + 0.5,
          1.5,
        );
      }
      for (const [id, f] of Object.entries(w.farm?.people || {})) {
        if (f.x !== undefined && f.y !== undefined) {
          for (const [i, a] of f.animals.entries()) {
            const position=ranchPosition(w,f,a,i);
            if (!position) continue;
            const size=position.size*.035;
            const sprite = billboard(
              actors,
              assetUrl(creaturePortrait(ranchArt(w,a))),
              position.x,
              size/2,
              position.z,
              size,
            );
            sprite.userData.animal = a;
            sprite.userData.creatureId = id + ':' + a.id;
            sprite.userData.owner = id;
            sprite.userData.collection = "animals";
            sprite.userData.base = sprite.position.y;
            sprite.userData.size = size;
          }
        }
      }
    }

    // Each remote player keeps a rig across network snapshots. The NPC sprite group
    // can rebuild independently without restarting GLB loads or walking animations.
    const remoteAvatars = new Map<string, {
      model: ProtagonistModel; fallback?: THREE.Sprite; image?: string;
      target: THREE.Vector3; strideUntil: number;
    }>();
    const warmup=(model:ProtagonistModel,elapsed:number|undefined)=>{
      (model as ProtagonistModel&{setCourseWarmup?:(seconds:number|undefined)=>void}).setCourseWarmup?.(elapsed);
    };
    function updateRemoteAvatars(w: World, self: World['players'][string], time: number, dt: number, smooth: number,
      cast:ReturnType<typeof courseCastSpots>|undefined, warmupElapsed:number|undefined, castEye:THREE.Vector3|undefined) {
      const reduced = options.current.reducedMotion;
      const present = new Set<string>();
      const models: string[] = [];
      let fallbackCount = 0;
      const selfX = self.position3D?.x ?? self.x + .5, selfZ = self.position3D?.z ?? self.y + .5;
      for (const peer of Object.values(w.players)) {
        if (peer.id === self.id || peer.spectator || peer.life?.indoors || roadCarHidesRider(w, peer.id)) continue;
        present.add(peer.id);
        const x = peer.position3D?.x ?? peer.x + .5, z = peer.position3D?.z ?? peer.y + .5;
        const y = peer.creativeFlight||peer.position3D?.vy?playerHeight(w,peer):photoGroundHeight(w,x,z,playerHeight(w,peer));
        let entry = remoteAvatars.get(peer.id);
        if (!entry) {
          const model = new ProtagonistModel();
          model.root.position.set(x, y, z);
          remoteActors.add(model.root);
          entry = {model, target: new THREE.Vector3(x, y, z), strideUntil: 0};
          remoteAvatars.set(peer.id, entry);
        }
        const {model, target} = entry;
        const dx = x - target.x, dz = z - target.z, distance = Math.hypot(dx, dz);
        // Snap on teleport, but bridge normal position packets and keep the last heading while idle.
        if (distance > 3 || Math.abs(y - target.y) > 3) {
          model.root.position.set(x, y, z);
          entry.strideUntil = 0;
        } else if (distance > .008) {
          entry.strideUntil = time + 180;
          model.root.rotation.y = Math.atan2(dx, dz);
        }
        target.set(x, y, z);
        model.root.position.lerp(target, smooth);
        const id = rpgProtagonist(peer.profile, !!peer.hero);
        model.setStandingHeight(w.earthProject?.scale==='real'?WORLD_SCALE.playerHeight:undefined);
        model.set(id);
        const spot=cast?.get(peer.id);
        if(spot){
          model.root.position.set(spot.x,spot.y,spot.z);
          if(castEye)model.root.rotation.y=Math.atan2(castEye.x-spot.x,castEye.z-spot.z);
        }
        warmup(model,spot?warmupElapsed:undefined);
        const visible = !!spot||Math.hypot(x - selfX, z - selfZ) > .5;
        model.root.visible = visible && model.ready;
        if (model.root.visible && id) {
          models.push(id);
          model.update(dt, reduced ? 'Idle' : peer.position3D?.vy ? 'Jump' : time < entry.strideUntil ? 'Walk' : 'Idle', reduced);
        }
        if (visible && !model.ready) {
          const image = peer.hero?.frames?.idle?.[0] || peer.hero?.portrait || peer.profile?.image || 'sprites/high-school/characters/0.webp';
          if (!entry.fallback || entry.image !== image) {
            entry.fallback?.removeFromParent();
            entry.fallback = billboard(remoteActors, assetUrl(image), x, y, z, WORLD_SCALE.playerHeight, peer.id, true);
            entry.image = image;
          }
          const feet = model.root.position;
          entry.fallback.position.set(feet.x, feet.y + WORLD_SCALE.playerHeight / 2, feet.z);
          entry.fallback.userData.baseY = entry.fallback.position.y;
          entry.fallback.visible = true;
          fallbackCount++;
        } else if (entry.fallback) entry.fallback.visible = false;
      }
      for (const [id, entry] of remoteAvatars) if (!present.has(id)) {
        entry.fallback?.removeFromParent();
        entry.model.root.removeFromParent();
        entry.model.dispose();
        remoteAvatars.delete(id);
      }
      renderer.domElement.dataset.remoteProtagonists = models.sort().join(',');
      renderer.domElement.dataset.remotePlayerSprites = String(fallbackCount);
    }
    const distantBuildings=new THREE.Group();scene.add(distantBuildings);
    for(const site of props.world.sites.filter(s=>s.kind==='town'||s.kind==='boss')){
      const group=new THREE.Group(),h=site.kind==='boss'?8:3.2;group.userData.site=site;
      mesh(group,box,site.kind==='boss'?stone:wall,site.x+.5,h/2,site.y-.4,3,h,3);
      mesh(group,cone,roof,site.x+.5,h+.6,site.y-.4,2.2,1.3,2.2);
      if(site.kind==='boss')for(const dx of [-1.15,1.15]){mesh(group,box,stone,site.x+.5+dx,h*.65,site.y-1.2,.8,h*1.3,.8);mesh(group,cone,roof,site.x+.5+dx,h*1.3+.55,site.y-1.2,.75,1.3,.75);}
      distantBuildings.add(group);
    }
    const resize = () => {
      const r = element.getBoundingClientRect();
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height));
      camera.aspect = r.width / Math.max(1, r.height);
      camera.updateProjectionMatrix();
    };
    const wheelZoom=(e:WheelEvent)=>{if(!thirdRef.current||buildRef.current.panel)return;e.preventDefault();orbitZoom=Math.max(.65,Math.min(1.6,orbitZoom*Math.exp(-e.deltaY*.001)));};
    const trialCamera=props.presentation==='codeLab'?labOrbit.current!:undefined;
    const removeTrialCamera=trialCamera?bindLabPreviewOrbit(renderer.domElement,trialCamera):undefined;
    let trialKey='',trialView:ReturnType<typeof frameLabPreview>|undefined;
    if(!trialCamera)renderer.domElement.addEventListener('wheel',wheelZoom,{passive:false});
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    const ray = new THREE.Raycaster(),
      pointer = new THREE.Vector2(),
      plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      hit = new THREE.Vector3();
    function buildRay(w:World) {
      ray.setFromCamera(new THREE.Vector2(0,0),camera);
      if(!thirdRef.current)return ray.ray;
      const a=w.players[latest.current.selfId],eye=new THREE.Vector3(a.position3D?.x??a.x+.5,playerHeight(w,a)+EYE_HEIGHT,a.position3D?.z??a.y+.5);
      const visible=traceVoxel(w,ray.ray.origin,ray.ray.direction,12);
      const point=visible?ray.ray.at(visible.distance+.01,new THREE.Vector3()):ray.ray.at(12,new THREE.Vector3());
      return new THREE.Ray(eye,point.sub(eye).normalize());
    }
    function buildHit(w:World){
      const aim=buildRay(w);
      return traceVoxel(w,aim.origin,aim.direction);
    }
    function performFluid(command: FluidAction['command']) {
      const current = latest.current, w = current.world;
      if (buildRef.current.panel || current.inputBlocked) return;
      const me=w.players[current.selfId],bucket=buildRef.current.selectedBucket;
      if(!me||!bucket||!me.life?.bag[bucket]||!bucketHotbarActions(bucket,hasCreativeBucketSupply(w,me,Date.now())).includes(command))return;
      const aim = buildRay(w), hit = traceVoxel(w,aim.origin,aim.direction);
      if (command !== 'scoop') {
        if (hit) current.onVoxelAction?.({type:'voxel-fluid',command,x:hit.x+hit.normal.x,y:hit.y+hit.normal.y,z:hit.z+hit.normal.z});
        return;
      }
      for (let distance=.12; distance<=(hit?.distance ?? 4.5)+.02; distance+=.12) {
        const point = aim.at(distance, new THREE.Vector3());
        const cell = { x: Math.floor(point.x), y: Math.floor(point.y), z: Math.floor(point.z) };
        if (fluidCanScoop(w, cell, current.selfId)) {
          current.onVoxelAction?.({type:'voxel-fluid',command,...cell});
          return;
        }
      }
    }
    function performBuild(kind:'voxel-break'|'voxel-place'='voxel-break') {
      const tool=buildRef.current.selectedBucket,w=latest.current.world,player=w.players[latest.current.selfId];
      if(kind==='voxel-place'&&tool){
        if(player)performFluid(primaryBucketAction(tool,hasCreativeBucketSupply(w,player,Date.now())));
        return 'bucket';
      }
      if(buildRef.current.panel)return;
      const current=latest.current.world.players[latest.current.selfId];
      if(!current)return;
      if(energyOf(current.life)<(kind==='voxel-place'?voxelPlaceCost(latest.current.world,current):.02)){latest.current.onEnergyRequest?.();return 'energy';}
      ray.setFromCamera(new THREE.Vector2(0,0),camera);
      const h=buildHit(latest.current.world);
      if(h){if(kind==='voxel-break'&&Number.isFinite(miningCost(h.block,current,latest.current.world))&&energyOf(current.life)<miningCost(h.block,current,latest.current.world)){latest.current.onEnergyRequest?.();return 'energy';}latest.current.onVoxelAction?.({type:kind,x:h.x+(kind==='voxel-place'?h.normal.x:0),y:h.y+(kind==='voxel-place'?h.normal.y:0),z:h.z+(kind==='voxel-place'?h.normal.z:0),block:buildRef.current.selected,rotation:buildRef.current.rotation});}

    }
    const vertical=(e:KeyboardEvent)=>{if(latest.current.world.players[latest.current.selfId]?.creativeFlight||e.code==='Space'&&latest.current.world.creative&&latest.current.presentation===undefined)return;if(e.code==='Space'&&!e.repeat&&!buildRef.current.panel&&!document.activeElement?.closest('input,textarea,[role=dialog]')){e.preventDefault();latest.current.onVoxelAction?.({type:'voxel-jump'});}if(e.code==='KeyC'&&(e.shiftKey||latest.current.world.gameMode!=='COOP')&&!e.defaultPrevented&&!e.repeat&&!buildRef.current.panel&&!document.activeElement?.closest('input,textarea,[role=dialog]'))latest.current.onVoxelAction?.({type:'voxel-dive'});};
    window.addEventListener('keydown',vertical);
    const physicsTimer=window.setInterval(()=>{const a=latest.current.world.players[latest.current.selfId];if(buildRef.current.building&&a?.position3D?.vy)latest.current.onVoxelAction?.({type:'voxel-move',dx:0,dy:0});},80);
    const openDevice = () => {
      const current = latest.current, w = current.world;
      const ridden = machineCarts(w).find(cart=>cart.rider===current.selfId);
      if (ridden) { setDeviceTarget({x:ridden.x,y:ridden.y,z:ridden.z}); return; }
      const target = buildHit(w);
      if (target && (isMachinePart(target.block) || machineStorage(target.block) || isSign(target.block) || inspectMachine(w,target.x,target.y,target.z).cart)) {
        setDeviceTarget({ x: target.x, y: target.y, z: target.z });
      }
    };
    const command=(e:Event)=>{
      const detail=(e as CustomEvent).detail;
      if (detail==='inspect') openDevice();
      else if (detail==='scoop' || detail==='water' || detail==='lava') performFluid(detail);
      else if (detail==='voxel-break' || detail==='voxel-place') performBuild(detail);
    };
    const inspectKey = (e:KeyboardEvent) => {
      if (e.code !== 'KeyF' || e.repeat || !buildRef.current.building ||
        latest.current.inputBlocked || buildRef.current.panel || document.activeElement?.closest('input,textarea,select,[role=dialog]')) return;
      e.preventDefault();
      openDevice();
    };
    window.addEventListener('keydown',inspectKey);
    element.addEventListener('voxel-command',command);
    const controllerLook=(event:Event)=>{
      if(buildRef.current.panel)return;
      const {x,y,dt,reset}=(event as CustomEvent<{x:number;y:number;dt:number;reset:boolean}>).detail;
      const delta=cameraDelta(x,y,options.current,dt);
      if(x)latest.current.onFacing(latest.current.facing+delta.yaw);
      if(y||reset)setPitch(p=>reset?-.18:Math.max(-1.45,Math.min(1.45,p+delta.pitch)));
    };
    if(!trialCamera)window.addEventListener('learning-rogue:rpg-controller-look',controllerLook);
    let down: { id:number; x: number; y: number } | null = null;
    const canvas = renderer.domElement;
    const locked = () => document.pointerLockElement === canvas;
    const lookBlocked = () => buildRef.current.panel || latest.current.presentation==='conversation' ||
      latest.current.presentation!=='codeLab' && (latest.current.inputBlocked || !!document.querySelector('[role=dialog]'));
    const lookBy = (dx: number, dy: number) => {
      if (!dx && !dy) return;
      const delta = cameraDelta(dx, dy, options.current);
      if (dx) {
        const facing = ((latest.current.facing + delta.yaw) % 4 + 4) % 4;
        latest.current = { ...latest.current, facing };
        latest.current.onFacing(facing);
      }
      if (dy) setPitch(p => Math.max(-1.45, Math.min(1.45, p + delta.pitch)));
    };
    let mouseBuild: {mask:number;timer:number} | undefined;
    const stopMouseBuild = () => {
      if(mouseBuild)window.clearTimeout(mouseBuild.timer);
      mouseBuild=undefined;
    };
    const canRepeatMouseBuild = () => locked()&&!document.hidden&&!lookBlocked()&&buildRef.current.building;
    // Mouse events (not only pointerdown/up) report secondary-button chords.
    // Never alternate break/place when both buttons overlap.
    const mouseBuildDown = (e: MouseEvent) => {
      if(!canRepeatMouseBuild())return;
      const mask=e.button===0?1:e.button===2?2:0;
      if(!mask||e.buttons!==mask){stopMouseBuild();return;}
      e.preventDefault();
      if(mouseBuild)return;
      const kind=e.button===0?'voxel-break':'voxel-place';
      if(performBuild(kind)||!canRepeatMouseBuild())return;
      const held={mask,timer:0};
      mouseBuild=held;
      const repeat=()=>{
        if(mouseBuild!==held)return;
        if(!canRepeatMouseBuild()||kind==='voxel-place'&&!!buildRef.current.selectedBucket||performBuild(kind)==='energy'){stopMouseBuild();return;}
        // The same authoritative voxel action has a 220 ms edit cooldown.
        held.timer=window.setTimeout(repeat,260);
      };
      held.timer=window.setTimeout(repeat,330);
    };
    const lockChanged = () => {
      down = null;
      stopMouseBuild();
      setMouseLook(locked());
    };
    const unlock = () => {
      stopMouseBuild();
      if (locked()) document.exitPointerLock();
    };
    const lockedLook = (e: MouseEvent) => {
      if (!locked()) return;
      // Locked mousemove can report zero without a release; mouseup owns release.
      if(mouseBuild&&e.buttons!==0&&e.buttons!==mouseBuild.mask)stopMouseBuild();
      if (lookBlocked()) { unlock(); return; }
      lookBy(e.movementX, e.movementY);
    };
    const exitWithEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') unlock(); };
    const suppressLockedMenu = (e: MouseEvent) => { if (locked()) e.preventDefault(); };
    document.addEventListener('pointerlockchange', lockChanged);
    document.addEventListener('mousemove', lockedLook);
    window.addEventListener('keydown', exitWithEscape);
    canvas.addEventListener('contextmenu', suppressLockedMenu);
    if(!trialCamera){
      canvas.addEventListener('mousedown',mouseBuildDown);
      window.addEventListener('mouseup',stopMouseBuild,true);
    }
    let ambience:ReturnType<typeof audioService.createRpgAmbience>=null;
    const enableAmbience=()=>{ambience??=audioService.createRpgAmbience();};
    element.addEventListener('pointerdown',enableAmbience);
    const start = (e: PointerEvent) => {
      if (locked()) {
        if (lookBlocked()) { unlock(); return; }
        if (e.pointerType!=='mouse'&&buildRef.current.building&&(e.button===0||e.button===2)) {
          e.preventDefault();
          performBuild(e.button===0?'voxel-break':'voxel-place');
        }
        return;
      }
      if(down||e.button!==0||options.current.lookControl==='stick'||lookBlocked())return;
      renderer.domElement.setPointerCapture(e.pointerId);
      down = { id:e.pointerId,x: e.clientX, y: e.clientY };
    };
    const moveLook = (e: PointerEvent) => {
      if (!down||down.id!==e.pointerId) return;
      if(options.current.lookControl==='stick'||lookBlocked()){down=null;return;}
      const dx=e.clientX-down.x, dy=e.clientY-down.y;
      down={id:e.pointerId,x:e.clientX,y:e.clientY};
      lookBy(dx,dy);
    };
    const end = (e:PointerEvent) => {
      if(down?.id===e.pointerId)down=null;
      if(e.pointerType==='mouse'&&e.type!=='pointerup')stopMouseBuild();
    };
    const cancelLook=()=>{down=null;unlock();};
    window.addEventListener("blur",cancelLook);
    document.addEventListener("visibilitychange",cancelLook);
    const lost = (e: Event) => {
      e.preventDefault();
      stopMouseBuild();
      latest.current.onUnavailable();
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    if(!trialCamera)renderer.domElement.addEventListener("pointerdown", start);
    if(!trialCamera)renderer.domElement.addEventListener("pointerup", end);
    if(!trialCamera)renderer.domElement.addEventListener("pointermove", moveLook);
    if(!trialCamera)renderer.domElement.addEventListener("pointercancel", end);
    if(!trialCamera)renderer.domElement.addEventListener("lostpointercapture", end);
    let lastTarget="";
    const originalCamera=new THREE.Vector3();
    let wasOpening=false;
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const cinematicClearance=(w:World,p:THREE.Vector3)=>{
      // Probe the actual surface below the camera, including the four near-plane corners.
      let floor=-Infinity;
      for(const [x,z] of [[0,0],[.5,.5],[.5,-.5],[-.5,.5],[-.5,-.5]]){
        const xx=p.x+x,zz=p.z+z;
        floor=Math.max(floor,terrainHeight(w,Math.floor(xx),Math.floor(zz)),voxelWater(w,xx,zz,p.y)?.surface??-Infinity);
      }
      for(const box of buildingColliders)if(p.x>box.min.x-.5&&p.x<box.max.x+.5&&p.z>box.min.z-.5&&p.z<box.max.z+.5)floor=Math.max(floor,box.max.y);
      let height=Math.max(p.y,floor+1.3);
      // A player-built overhang may not be part of the natural height map.
      for(let lift=0;lift<16;lift++,height++){
        if(![[0,0],[.42,.42],[.42,-.42],[-.42,.42],[-.42,-.42]].some(([x,z])=>
          solid(blockAt(w,Math.floor(p.x+x),Math.floor(height),Math.floor(p.z+z)))||
          solid(blockAt(w,Math.floor(p.x+x),Math.floor(height-.35),Math.floor(p.z+z)))))break;
      }
      return height;
    };
    const draw = (time: number) => {
      if (disposed) return;
      if (locked() && lookBlocked()) unlock();
      if(mouseBuild&&!canRepeatMouseBuild())stopMouseBuild();
      if (
        latest.current.presentation === "conversation" &&
        time - last < 1000 / 15
      ) {
        raf = requestAnimationFrame(draw);
        return;
      }
      renderer.domElement.dataset.facing = String(latest.current.facing);renderer.domElement.dataset.voxelBlocks=String(voxelGroup.children.reduce((n,o)=>n+(o instanceof THREE.InstancedMesh?o.count:0),0));
      const w: World = latest.current.world,
        a = w.players[latest.current.selfId];
      const labAgent=a?.codeLabAgent?.realm===w.dimensionId?a?.codeLabAgent:undefined;
      renderer.domElement.dataset.labWork=labAgent?.workGesture?.kind??'';
      renderer.domElement.dataset.labWorkMaterial=labAgent?.workGesture?.block??'';
      const newBlueprint=preview.current;
      if(shownBlueprint!==newBlueprint || newBlueprint && previewRevision!==w.voxels?.revision){
        shownBlueprint=newBlueprint;
        previewRevision=w.voxels?.revision??0;
        planned.count=0;
        for(const cell of newBlueprint?.pattern.cells??[]){
          const {x,y,z}=blueprintPoint(newBlueprint!.origin,cell);
          planMatrix.makeScale(.98,.98,.98).setPosition(x+.5,y+.5,z+.5);
          planned.setMatrixAt(planned.count,planMatrix);
          planned.setColorAt(planned.count++,planColor.set(blockAt(w,x,y,z)||protectedVoxel(w,x,z)?'#ff8a7a':'#84fff2'));
        }
        planned.instanceMatrix.needsUpdate=true;
        if(planned.instanceColor)planned.instanceColor.needsUpdate=true;
      }
      const dt = Math.min(0.1, (time - last) / 1000 || 0.016);
      if(displayedGame!==latest.current.labGame){
        displayedGame=latest.current.labGame;
        labTargets.count=0;
        for(const point of labGameMarkers(displayedGame)){
          labTargets.setMatrixAt(labTargets.count,planMatrix.makeTranslation(point.x+.5,point.y+.56,point.z+.5));
          labTargets.setColorAt(labTargets.count++,planColor.set(point.kind==='goal'?'#a2ffe2':point.kind==='npc'?'#d2a6ff':'#ffc554'));
        }
        labTargets.instanceMatrix.needsUpdate=true;
        if(labTargets.instanceColor)labTargets.instanceColor.needsUpdate=true;
      }
      const intro=latest.current.courseCinematic;
      const opening=courseFrame(intro,Date.now());
      const fixed=options.current.reducedMotion||reducedMotion.matches;
      const castShot=opening?.shot==='cast'&&!fixed;
      if(wasOpening)camera.position.copy(originalCamera);
      wasOpening=!!opening;
      if(opening){
        renderer.domElement.dataset.courseShot=opening.shot;
        renderer.domElement.dataset.courseCameraMotion=fixed?'fixed':'cinematic';
      }else{
        delete renderer.domElement.dataset.courseShot;
        delete renderer.domElement.dataset.courseCameraMotion;
      }
      const area=courseBuildBox(latest.current.labGame)??(opening?courseBuildBox(intro?.course):undefined);
      buildGuide.visible=!!area&&!latest.current.labGame?.outcome;
      if(area){
        buildGuide.position.set(area.center.x,area.center.y+.018,area.center.z);
        buildGuide.scale.set(area.max.x-area.min.x,area.max.y-area.min.y,area.max.z-area.min.z);
      }
      if(buildGuide.visible)renderer.domElement.dataset.courseBuildingGuide='visible';
      else delete renderer.domElement.dataset.courseBuildingGuide;
      let cinematicFov:number|undefined;
      let headlightPose:ReturnType<typeof roadVehiclePose>|undefined;
      if (a) {
        const roadNow=Date.now();
        const roadRider=w.roadVehicle?.riderId===a.id?roadVehiclePose(w.roadVehicle,roadNow,options.current.reducedMotion):undefined;
        const focusPoint=new THREE.Vector3(a.position3D?.x??a.x,a.position3D?.y??0,a.position3D?.z??a.y);
        const asPoint=(p:typeof a)=>({x:p.position3D?.x??p.x+.5,y:playerHeight(w,p),z:p.position3D?.z??p.y+.5});
        const selfPoint=asPoint(a);
        const party=intro&&opening?Object.values(w.players).filter(p=>p.id!==a.id&&!p.spectator&&!p.life?.indoors&&
          !roadCarHidesRider(w,p.id)&&Object.hasOwn(intro.course.players,p.id)).map(p=>({id:p.id,point:asPoint(p)})):[];
        const cast=castShot?courseCastSpots([{id:a.id,point:selfPoint},...party.filter(({point})=>Math.hypot(point.x-selfPoint.x,point.z-selfPoint.z)<18)]):undefined;
        const cinematic=opening&&intro?courseCamera(opening,intro,selfPoint,cast?Array.from(cast.values()).slice(1):party.map(p=>p.point),camera.aspect,fixed):undefined;
        const sceneFocus=cinematic?cinematic.aim:focusPoint;
        if(atlas){
          atlas.update(w,sceneFocus.x,sceneFocus.z);
          renderer.domElement.dataset.earthMeshes=String(atlas.stats.meshes);
          renderer.domElement.dataset.earthFaces=String(atlas.stats.faces);
          renderer.domElement.dataset.earthExactBuildingCells=String(atlas.stats.exactBuildings);
        }
        if(w.city?.works||staffActors.size)updateStaff(w,focusPoint.x,focusPoint.z);
        machineryEffects.update(w,focusPoint,dt,options.current.reducedMotion);
        transportModels.update(w,focusPoint,time/1000,dt,options.current.reducedMotion,thirdRef.current?undefined:a.id);
        const carDrawn=roadCarModel.update(w,focusPoint,roadNow,options.current.reducedMotion,
          (thirdRef.current&&latest.current.presentation!=='conversation')||cinematic?undefined:a.id);
        renderer.domElement.dataset.earthRoadCar=String(carDrawn);
        if(w.earthProject){
          earthTraffic??=new EarthRoadTraffic(scene);
          const traffic=earthTraffic.update(w,{x:focusPoint.x,y:playerHeight(w,a),z:focusPoint.z},dt,profile.low);
          renderer.domElement.dataset.earthTraffic=String(traffic.count);
          renderer.domElement.dataset.earthTrafficTypes=traffic.types;
          renderer.domElement.dataset.earthTrafficSide=traffic.side??'';
        }else if(earthTraffic){
          earthTraffic.dispose();earthTraffic=undefined;
          delete renderer.domElement.dataset.earthTraffic;
          delete renderer.domElement.dataset.earthTrafficTypes;
          delete renderer.domElement.dataset.earthTrafficSide;
        }
        if(carDrawn)headlightPose=roadRider;
        if(carDrawn&&w.roadVehicle?.kind==='buggy'){
          renderer.domElement.dataset.earthBuggyDriver=roadCarModel.driverStatus;
          renderer.domElement.dataset.earthBuggyProtagonist=roadCarModel.driverProtagonist??'';
        }else{
          delete renderer.domElement.dataset.earthBuggyDriver;
          delete renderer.domElement.dataset.earthBuggyProtagonist;
        }
        if(earthLighting){
          const focusY=playerHeight(w,a);
          const lightKey=[w.earthProject?.id,activeEarthChunks(w)?.revision,w.voxels?.revision,
            Math.floor(focusPoint.x/6),Math.floor(focusY/4),Math.floor(focusPoint.z/6)].join(':');
          if(lightKey!==earthLightKey){earthLightKey=lightKey;earthLighting.refresh(w,{x:focusPoint.x,y:focusY,z:focusPoint.z});}
        }
        creatures.update(w,focusPoint,time/1000,dt,options.current.reducedMotion);
        renderer.domElement.dataset.creatureModels=String(creatures.count);
        gakuroids.update(w,focusPoint,dt,options.current.reducedMotion);
        renderer.domElement.dataset.gakuroids=String(gakuroids.count);
        renderer.domElement.dataset.gakuroidAction=gakuroids.pose(a.id)??'';
        if (
          w !== lastWorld ||
          w.revision !== lastRevision ||
          w.life.time !== lastTime
        ) {
          lastWorld = w;
          lastRevision = w.revision;
          lastTime = w.life.time;
          resourceStamp = Object.entries(w.life.nodes)
            .filter(
              ([tile, n]) =>
                n.regrowAt > w.life.time &&
                Math.abs((Number(tile) % WIDTH) - a.x) < 24 &&
                Math.abs(Math.floor(Number(tile) / WIDTH) - a.y) < 24,
            )
            .map(([tile, n]) => tile + ":" + n.regrowAt)
            .join("|");
          farmStamp = Object.values(w.farm?.people || {})
            .map(
              (f) =>
                `${f.x}:${f.y}:${f.plots.map((p) => p.crop + ":" + p.growth).join(",")}`,
            )
            .join("|");
        }
        const nextKey = w.earthProject?[activeEarthChunks(w)?.revision,w.voxels?.revision,Math.floor(sceneFocus.x/8),Math.floor(sceneFocus.z/8)].join(':')
          : `${w.voxelRooms?.map(r=>r.revision).join(',')||''}:${w.voxels?.revision||0}:${Math.floor(sceneFocus.x / 4)}:${Math.floor(sceneFocus.z / 4)}:${w.city?.revision || 0}:${w.life.houses.length}:${resourceStamp}:${farmStamp}:${Math.floor(w.life.time / (Object.values(w.farm?.people||{}).some(f=>f.pets.some(p=>w.voxelRooms?.some(r=>r.id===p.homeId)))?2:8))}`;
        if (nextKey !== key) {
          key = nextKey;
          rebuild(w, Math.floor(sceneFocus.x), Math.floor(sceneFocus.z));
        }
        // Device motion changes its nearby instance without rebuilding the terrain mesh.
        for (const mesh of voxelGroup.children) {
          if (!(mesh instanceof THREE.InstancedMesh) || !isGatePart(mesh.userData.block)) continue;
          const matrix = new THREE.Matrix4();
          const positions = mesh.userData.voxels as MachineCell[];
          const flags = (mesh.userData.opened ??= new Array<boolean>(positions.length));
          positions.forEach(({x,y,z},index)=>{
            const opened = poweredGateOpen(w,x,y,z);
            if (flags[index] === opened) return;
            flags[index] = opened;
            orientVoxel(w,mesh.userData.block,x,y,z,matrix);
            if(w.earthProject){matrix.elements[12]-=mesh.position.x;matrix.elements[14]-=mesh.position.z;}
            mesh.setMatrixAt(index,matrix);
            mesh.instanceMatrix.needsUpdate = true;
          });
        }
        const nextActors =
          (latest.current.hiddenActors || []).join("|") +
          `:${a.x}:${a.y}:` +
          Object.values(w.farm?.people || {})
            .map(
              (f) =>
                `${f.x}:${f.y}:${f.animals.length}:${f.activePet}:${f.pets.map((p) => p.awayUntil).join(",")}`,
            )
            .join("|") +
          String(w.town?.customResidents?.length || 0) + Object.values(w.town?.people||{}).map(p=>`${p.id}:${p.wearing||""}`).join("|") +
          Object.entries(w.town?.walkers || {})
            .map(([id, p]) => `${id}:${p.x}:${p.y}`)
            .join("|") +
          w.sites
            .filter((s) => s.kind === "npc"||s.dimension)
            .map((s) => `${s.id}:${s.x}:${s.y}:${Number(s.cleared)}`)
            .join("|");
        if (nextActors !== actorKey) {
          actorKey = nextActors;
          updateActors(w);
        }
        const smooth = options.current.reducedMotion ? 1 : 1 - Math.exp(-dt * 12);

        const third=thirdRef.current&&latest.current.presentation!=='conversation';
        const feetX=a.position3D?.x??a.x+.5,feetZ=a.position3D?.z??a.y+.5;
        const visualFeet=a.creativeFlight||a.position3D?.vy?playerHeight(w,a):photoGroundHeight(w,feetX,feetZ,playerHeight(w,a));
        const focus=new THREE.Vector3(roadRider?.x??feetX,(roadRider?.y??visualFeet)+EYE_HEIGHT+(third?.45:0),roadRider?.z??feetZ);
        yaw += shortestTurn(yaw, compassAngle(latest.current.facing)) * smooth;
        viewPitch+=(buildRef.current.pitch-viewPitch)*smooth;
        const direction=new THREE.Vector3(Math.sin(yaw)*Math.cos(viewPitch),Math.sin(viewPitch),-Math.cos(yaw)*Math.cos(viewPitch));
        const desired=third?5.2/(options.current.zoom*orbitZoom):0;
        const boom=direction.clone().negate();
        const allowed=third?cameraBoom(w,focus,boom,desired,buildingColliders):0;
        // Retract immediately; recover gently when the obstruction clears.
        boomLength=allowed<boomLength?allowed:boomLength+(allowed-boomLength)*smooth;
        const destination=focus.clone().addScaledVector(boom,boomLength);
        if(camera.position.distanceTo(destination)>12)camera.position.copy(destination);
        else camera.position.lerp(destination,smooth);
        // Sweep the smoothed location too: lateral orbit must not cut a wall corner.
        const swept=camera.position.clone().sub(focus),length=swept.length();
        if(length>.001){swept.divideScalar(length);camera.position.copy(focus).addScaledVector(swept,cameraBoom(w,focus,swept,length,buildingColliders));}
        camera.lookAt(camera.position.clone().add(direction));
        if(trialCamera){
          // The preview orbits the player, even while a program moves the Gakuroid.
          const subject={x:focus.x,y:playerHeight(w,a),z:focus.z};
          const nextTrialKey=[subject.x,subject.y,subject.z,trialCamera.key,key].join(':');
          if(nextTrialKey!==trialKey||!trialView){
            trialKey=nextTrialKey;
            trialView=frameLabPreview(w,subject,trialCamera,buildingColliders);
          }
          const {position,aim}=trialView;
          camera.position.set(position.x,position.y,position.z);
          camera.lookAt(aim.x,aim.y,aim.z);
          renderer.domElement.dataset.labCamera=trialCamera.key;
          renderer.domElement.dataset.labCameraDistance=camera.position.distanceTo(new THREE.Vector3(aim.x,aim.y,aim.z)).toFixed(2);
          renderer.domElement.dataset.labCameraTarget='player';
        }
        if(cinematic){
          originalCamera.copy(camera.position);
          const aim=new THREE.Vector3(cinematic.aim.x,cinematic.aim.y,cinematic.aim.z);
          const eye=new THREE.Vector3(cinematic.position.x,cinematic.position.y,cinematic.position.z);
          eye.y=cinematicClearance(w,eye);
          const offset=eye.clone().sub(aim),length=offset.length();
          if(length>1&&(opening?.shot==='cast'||opening?.shot==='ready')){
            // Keep close shots in front of intervening terrain; if the subject is
            // itself near a collider, lift the eye rather than clip into it.
            const clear=cameraBoom(w,aim,offset.divideScalar(length),length,buildingColliders);
            if(clear>2&&clear<length){eye.copy(aim).addScaledVector(offset,clear);eye.y=cinematicClearance(w,eye);}
            else if(clear<=2)eye.y=Math.max(eye.y,aim.y+3);
          }
          camera.position.copy(eye);camera.lookAt(aim);cinematicFov=cinematic.fov;
          renderer.domElement.dataset.courseCameraAim=[aim.x,aim.y,aim.z].map(n=>n.toFixed(2)).join(',');
        }else delete renderer.domElement.dataset.courseCameraAim;
        updateRemoteAvatars(w,a,time,dt,smooth,cast,castShot?opening?.elapsed:undefined,cast?camera.position:undefined);
        const stepX=focus.x-previousActor.x,stepZ=focus.z-previousActor.z;
        const distance=Math.hypot(stepX,stepZ);
        const relocate=!actorReady||distance>3;
        if(relocate)strideUntil=0;
        else if(distance>.008)strideUntil=time+180;
        const moving=time<strideUntil;
        const gesture=a.voxelGesture?.realm===w.dimensionId?a.voxelGesture:undefined;
        const age=gesture?Date.now()-gesture.at:0;
        const work=gesture&&age>=-250&&age<(gesture.kind==='mine'?580:500)?gesture:undefined;
        const facing=work?Math.atan2(work.x+.5-focus.x,work.z+.5-focus.z)
          :distance>.008&&!relocate?Math.atan2(stepX,stepZ)
          :moving?avatar.root.rotation.y:Math.atan2(direction.x,direction.z);
        avatar.root.rotation.y+=shortestTurn(avatar.root.rotation.y,facing)*(relocate?1:smooth);
        const standing=roadCarParkedStand(w,a.id,selfPoint);
        const feet=new THREE.Vector3(standing?.x??focus.x,standing?.y??visualFeet,standing?.z??focus.z);
        if(relocate||standing)avatar.root.position.copy(feet);
        else avatar.root.position.lerp(feet,smooth);
        actorReady=true;
        avatar.root.visible=(third||!!cinematic)&&camera.position.distanceTo(focus)>1.6&&!a.life?.indoors&&!roadCarHidesRider(w,a.id);
        const reduced=options.current.reducedMotion,airborne=!!a.position3D?.vy;
        const motion=reduced?'Idle':work?.kind==='mine'?'Mine':work?.kind==='build'?'Build':airborne?'Jump':moving?'Walk':'Idle';
        avatar.update(time/1000,moving?1:0,airborne,reduced,work?{kind:work.kind,progress:Math.max(0,age)/(work.kind==='mine'?580:500)}:undefined);
        protagonist.setStandingHeight(w.earthProject?.scale==='real'?WORLD_SCALE.playerHeight:undefined);
        protagonist.set(rpgProtagonist(a.profile,!!a.hero));protagonist.root.position.copy(avatar.root.position);protagonist.root.rotation.copy(avatar.root.rotation);
        if(cast)protagonist.root.rotation.y=Math.atan2(camera.position.x-feet.x,camera.position.z-feet.z);
        warmup(protagonist,castShot?opening?.elapsed:undefined);
        protagonist.update(dt,motion,reduced,work?.at);
        protagonist.root.visible=avatar.root.visible&&protagonist.ready;if(protagonist.ready)avatar.root.visible=false;
        renderer.domElement.dataset.protagonist=protagonist.root.userData.protagonist||'';renderer.domElement.dataset.protagonistReady=String(protagonist.ready);
        renderer.domElement.dataset.protagonistAction=motion;
        if(w.earthProject)renderer.domElement.dataset.earthScale=w.earthProject.scale??'standard';else delete renderer.domElement.dataset.earthScale;
        previousActor.copy(focus);
        renderer.domElement.dataset.cameraMode=third?'third-person':'first-person';
        renderer.domElement.dataset.cameraDistance=String(camera.position.distanceTo(focus));
        const b = a.position3D&&!legacyRegion(a.position3D.x,a.position3D.z)?landscapeEnvironment(w.seed,a.position3D.x,a.position3D.z).biome:biomeAt(a.x,a.y).id;
        const sky =
          b === "ruins"
            ? "#a4a3bd"
            : b === "snow"
              ? "#c9e0ed"
              : b === "desert"
                ? "#e8ccb0"
                : "#9acbd6";
        scene.background = new THREE.Color(sky);
        (scene.fog as THREE.FogExp2).color.set(sky);
      }
      // Sprites face the camera automatically; preserve the source proportions after loading.
      for (const group of [terrain, actors, remoteActors])
        for (const object of group.children) {
          if (!(object instanceof THREE.Sprite) || !object.userData.displaySize)
            continue;
          if(object.userData.creatureId)object.visible=!creatures.has(object.userData.creatureId);
          const image = object.material.map?.image as
            | { width?: number; height?: number }
            | undefined;
          if (!image?.width || !image?.height) continue;
          const size = object.userData.displaySize,
            ratio = image.width / image.height;
          const height = Math.min(size, (size * 1.25) / ratio);
          object.scale.set(height * ratio, height, 1);
          if (!object.userData.animal)
            object.position.y = object.userData.baseY - size / 2 + height / 2;
        }
      for (const actor of actors.children)
        if (actor.userData.animal) {
          const animal =
            w.farm?.people[actor.userData.owner]?.[
              actor.userData.collection as "animals" | "pets"
            ].find((a) => a.id === actor.userData.animal.id) ||
            actor.userData.animal;
          const pose = animalPose(animal, w.life.time),
            size = actor.userData.size;
          actor.position.y =
            actor.userData.base +
            (!options.current.reducedMotion && pose === "hop"
              ? Math.max(0, Math.sin(time / 180)) * 0.13
              : 0);
          actor.scale.y *= pose === "sleep" ? 0.88 : 1;
        }
      sun.position.set(camera.position.x - 8, camera.position.y+18, camera.position.z + 9);
      sun.target.position.set(camera.position.x, camera.position.y-1.62, camera.position.z);
      sun.target.updateMatrixWorld();
      skyDome.position.copy(camera.position);
      relief?.update(activeEarthChunks(w)?.sampleRelief,avatar.root.position.x,avatar.root.position.z,atlas?.coverage);
      if(relief)renderer.domElement.dataset.earthRelief=String(relief.group.children.length);
      const realm=w.dimensionId, phase = realm ? realm==='geode'||realm==='echo'?3:realm==='embers'?2:1 : latest.current.labDaylight?1:calendar(w).phase;
      const exterior=!legacyRegion(camera.position.x,camera.position.z),pool=voxelWater(w,camera.position.x,camera.position.z,camera.position.y),underwater=!!pool&&camera.position.y<pool.surface&&camera.position.y>=pool.surface-pool.depth;
      (scene.fog as THREE.FogExp2).density=underwater?.11:w.earthProject ? profile.low?.0024:.00085 : camera.position.y>170?.0035:profile.low?.003:.0018;
      if(underwater){scene.background=new THREE.Color('#28748b');(scene.fog as THREE.FogExp2).color.set('#28748b');}
      renderer.domElement.dataset.actorSprites=String(actors.children.filter(o=>o instanceof THREE.Sprite).length);
      landscape.group.visible=!realm&&!w.earthProject;
      nature.group.visible=!realm&&!w.earthProject;
      if(!realm&&!w.earthProject){
        landscape.update(w,avatar.root.position,time/1000,phase===3,options.current.reducedMotion,creatures.count);
        nature.update(w,avatar.root.position,time/1000,options.current.reducedMotion,phase===3);
      }
      const detailRadius=profile.low?12:19;
      for(const g of distantBuildings.children){const s=g.userData.site,dx=Math.abs(s.x-avatar.root.position.x),dz=Math.abs(s.y-avatar.root.position.z);g.visible=(dx>=detailRadius||dz>=detailRadius)&&Math.hypot(dx,dz)<170;}
      ambience?.update(camera.position.y,underwater||!!pool,landscape.group.userData.stats?.weather==='rain');
      renderer.domElement.dataset.dimension=w.earthProject?'earth':realm??'surface';
      renderer.domElement.dataset.landscape=JSON.stringify(landscape.group.userData.stats??{});renderer.domElement.dataset.underwater=String(underwater);
      const underground=!underwater&&camera.position.y<terrainHeight(w,Math.floor(camera.position.x),Math.floor(camera.position.z))-.5;
      lamp.position.copy(camera.position);lamp.intensity=underground?3:0;
      if(earthLighting){
        const lights=earthLighting.update(w,phase===3,underground,underwater,headlightPose);
        renderer.domElement.dataset.earthHeadlights=lights.headlight?'on':'off';
        renderer.domElement.dataset.earthLocalLights=String(lights.lamps);
      }
      const cave=currentCavern(w,a);
      const oases=oasisCenters(w);
      const nearest=cave?{x:cave.x+.5,z:cave.z+.5,depth:CAVERNS[cave.id].floor}:oases.length?
        oases.reduce((a,b)=>Math.hypot(b.x-camera.position.x,b.z-camera.position.z)<Math.hypot(a.x-camera.position.x,a.z-camera.position.z)?b:a):undefined;
      if(nearest){oasisLight.color.set(cave?CAVERNS[cave.id].color:'#6cf1d7');oasisLight.position.set(nearest.x,nearest.depth+1.8,nearest.z);}
      oasisLight.intensity=underground&&nearest?(cave?3.7:2.5):0;
      if(!underwater){const haze=(scene.fog as THREE.FogExp2).color;haze.lerp(new THREE.Color(phase===3?'#354863':phase===2?'#dca88d':skyMaterial.uniforms.tone.value),phase===3?.7:phase===2?.35:0);}
      const brightness = underground?.1:phase === 3 ? 0.48 : phase === 2 ? 0.8 : 1;
      if(photo&&w.earthProject){
        const loaded=photo.update(avatar.root.position.x,avatar.root.position.z,!!activeEarthChunks(w)?.offline||!navigator.onLine,brightness);
        renderer.domElement.dataset.earthPhotoTiles=String(loaded);
        if(street){const detail=street.update(w,avatar.root.position.x,avatar.root.position.z,camera,time);renderer.domElement.dataset.earthStreetDetails=String(detail.count);renderer.domElement.dataset.earthStreetMapped=String(detail.mapped);renderer.domElement.dataset.earthStreetNames=detail.names;}
        if(!underwater&&!underground){
          const fog=scene.fog as THREE.FogExp2;
          fog.color.set(phase===3?'#364964':phase===2?'#edbb98':'#c8dce5');
          fog.density=profile.low?.0048:.0031;
        }
      }
      skyMaterial.uniforms.dark.value = brightness;
      skyMaterial.uniforms.tone.value.copy((scene.fog as THREE.FogExp2).color);
      if(realm&&!underwater){
        const color=REALMS[realm].sky;
        (scene.fog as THREE.FogExp2).color.set(color);
        (scene.fog as THREE.FogExp2).density=realm==='sky'?.021:.045;
        skyMaterial.uniforms.tone.value.set(color);
      }
      sun.intensity = underground?.08:phase === 3 ? .35 : phase===2?1.6:photo?2.3:2.1;
      sun.color.set(phase===3?"#a7bce8":phase===2?"#ffc58e":"#fff0cc");
      hemisphere.intensity=underground?.18:phase===3?.55:photo?1.0:1.65;
      camera.fov = cinematicFov??(trialCamera?65:72 / options.current.zoom);
      camera.updateProjectionMatrix();
      models.update(Math.min(.1,(time-last)/1000||.016),options.current.reducedMotion);animatedWater.update(options.current.reducedMotion?0:time/1000);
      renderer.domElement.dataset.workshopModels=String(construction.readyShapes);renderer.domElement.dataset.eyeHeight=String(EYE_HEIGHT);renderer.domElement.dataset.pitch=String(buildRef.current.pitch);renderer.domElement.dataset.facing=String(latest.current.facing);renderer.domElement.dataset.cameraY=String(camera.position.y);renderer.domElement.dataset.artStyle=photo?'earth-photoreal':'storybook-fantasy';renderer.domElement.dataset.blenderModels=String(models.ready?models.group.userData.models:0);renderer.domElement.dataset.blenderAnimations=String(models.group.userData.animations||0);
      outline.visible=false;ghost.visible=false;
      if(buildRef.current.building){ray.setFromCamera(new THREE.Vector2(0,0),camera);const h=buildHit(w);let t:{block:TerrainBlock;cost:number}|null=null;
        if(h){outline.position.set(h.x+.5,h.y+.5,h.z+.5);outline.visible=true;t={block:h.block,cost:miningCost(h.block,w.players[latest.current.selfId],w)};
          if(!buildRef.current.panel&&buildRef.current.selected){const x=h.x+h.normal.x,y=h.y+h.normal.y,z=h.z+h.normal.z,chosen=buildRef.current.selected;ghost.geometry=construction.get(chosen);ghost.position.set(x+.5,y+.5,z+.5);ghost.rotation.y=(isMachinePart(chosen)?-1:1)*buildRef.current.rotation*Math.PI/2;ghost.visible=true;const valid=!blockAt(w,x,y,z)&&!protectedVoxel(w,x,z)&&sandboxAllows(w,latest.current.selfId,{x,y,z},'build')&&voxelWorldReady(w,x,z)&&y>worldMinY(w)&&y<=worldMaxY(w)&&shownBlockStock(w,w.players[latest.current.selfId],chosen)>0&&!Object.values(w.players).some(q=>Math.floor(q.position3D?.x??q.x+.5)===x&&Math.floor(q.position3D?.z??q.y+.5)===z&&y>=playerHeight(w,q)&&y<playerHeight(w,q)+2);ghostMaterial.color.set(valid?'#89e0ac':'#ed9079');}}
        const k=t?t.block+':'+t.cost:'';if(k!==lastTarget){lastTarget=k;setTarget(t);}}

      windClock.value=options.current.reducedMotion?0:time/1000;
      if(adaptive.sample((time-last)/1000,options.current.mapQuality==='auto')){
        renderer.setPixelRatio(baseRatio*adaptive.level);renderer.shadowMap.enabled=profile.shadows&&adaptive.level>.7;resize();
      }
      renderer.domElement.dataset.renderStats=JSON.stringify({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,pixelRatio:renderer.getPixelRatio(),qualityScale:adaptive.level});
      last = time;
      const race=latest.current.raceOverlay;
      if(race){
        raceMarkers??=new RaceWorldMarkers(scene);
        raceMarkers.setCourse(race.markers);
        const {passedCheckpoints,finished}=race.readProgress();
        raceMarkers.setProgress(passedCheckpoints,finished);
        renderer.domElement.dataset.raceMarkers=String(race.markers.length);
        renderer.domElement.dataset.racePassed=String(passedCheckpoints);
      }else if(raceMarkers){
        raceMarkers.dispose();raceMarkers=undefined;
        delete renderer.domElement.dataset.raceMarkers;delete renderer.domElement.dataset.racePassed;
      }
      renderer.render(scene, camera);
      if(w.earthProject)renderer.domElement.dataset.earthFrames=String(renderer.info.render.frame);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      disposed = true;window.removeEventListener('learning-rogue:rpg-controller-look',controllerLook);window.removeEventListener('keydown',vertical);clearInterval(physicsTimer);
      unlock();removeTrialCamera?.();
      window.removeEventListener('keydown', inspectKey);
      raceMarkers?.dispose();
      machineryEffects.dispose();
      transportModels.dispose();
      roadCarModel.dispose();earthTraffic?.dispose();earthLighting?.dispose();
      creatures.dispose();
      gakuroids.dispose();
      labTargets.dispose();targetMaterial.dispose();targetShape.dispose();buildEdges.dispose();buildLine.dispose();
      lockTarget.current = null;
      document.removeEventListener('pointerlockchange', lockChanged);
      document.removeEventListener('mousemove', lockedLook);
      window.removeEventListener('keydown', exitWithEscape);
      canvas.removeEventListener('contextmenu', suppressLockedMenu);
      canvas.removeEventListener('mousedown',mouseBuildDown);
      window.removeEventListener('mouseup',stopMouseBuild,true);
      stopMouseBuild();
      element.removeEventListener('pointerdown',enableAmbience);ambience?.dispose();
      cancelAnimationFrame(raf);
      observer.disconnect();renderer.domElement.removeEventListener('wheel',wheelZoom);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      renderer.domElement.removeEventListener("pointerdown", start);
      renderer.domElement.removeEventListener("pointerup", end);
      renderer.domElement.removeEventListener("pointermove", moveLook);
      renderer.domElement.removeEventListener("pointercancel", end);
      renderer.domElement.removeEventListener("lostpointercapture", end);
      window.removeEventListener("blur",cancelLook);
      document.removeEventListener("visibilitychange",cancelLook);
      element.removeEventListener("voxel-command",command);voxelGroup.children.forEach(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();});planned.dispose();plannedMaterial.dispose();voxelGeometry.dispose();construction.dispose();voxelMaterials.forEach(m=>{m.map?.dispose();m.dispose();});outlineMaterial.dispose();ghostMaterial.dispose();
      atlas?.dispose();relief?.dispose();photo?.dispose();street?.dispose();protagonist.dispose();
      remoteAvatars.forEach(entry=>entry.model.dispose());remoteActors.clear();remoteAvatars.clear();
      landscape.dispose();models.dispose();avatar.dispose();nature.dispose();
      batches.forEach((b) => b.dispose());
      groundMaterial?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [prefs.mapQuality]);
  const text=(s:string)=>trans(s,props.languageMode||"JAPANESE");
  const command=(type:string)=>host.current?.dispatchEvent(new CustomEvent('voxel-command',{detail:type}));
  const toggleMouseLook = () => {
    const canvas = lockTarget.current;
    if (!canvas || props.inputBlocked || editSlot || deviceTarget || document.querySelector('[role=dialog]')) return;
    if (document.pointerLockElement === canvas) { document.exitPointerLock(); return; }
    // Framed hosts and browser privacy settings may deny capture. Drag remains available.
    try { void Promise.resolve(canvas.requestPointerLock()).catch(() => setMouseLook(false)); }
    catch { setMouseLook(false); }
  };
  const me=props.world.players[props.selfId];
  const ridden=machineCarts(props.world).find(cart=>cart.rider===props.selfId);
  const showDevice=ridden||deviceTarget;
  const L=(ja:string,en:string,hi:string)=>sandboxText(props.languageMode,ja,en,hi);
  const labPreview=props.presentation==='codeLab';
  const feet=me?playerHeight(props.world,me):0;
  const water=me&&voxelWater(props.world,me.position3D?.x??me.x+.5,me.position3D?.z??me.y+.5,feet);
  const canDescend=!!me?.creativeFlight||!!water&&feet<water.surface;
  const buildTap=(action:()=>void)=>multiTouchAction(action,'pan-y');
  const blockIcon=(block:Block|HotbarBucket)=><VoxelIcon block={block}/>;
  const slotStock=(item:Block|HotbarBucket)=>isHotbarBucket(item)?me?.life?.bag[item]??0:shownBlockStock(props.world,me,item);
  const fluidLabel=(action:FluidAction['command'])=>action==='scoop'?L('くむ','Fill bucket','くむ'):
    action==='water'?L('水を置く','Place water','みずをおく'):L('溶岩を置く','Place lava','ようがんをおく');
  const fluidActions=bucketHotbarActions(selectedBucket,!!me&&hasCreativeBucketSupply(props.world,me,Date.now()));
  return <div className="rpg-world-3d" ref={host}>
  {props.world.earthProject?.appearance==='photoreal'&&<small className="earth-photo-credit">
    {L('フォトリアル','Photoreal','フォトリアル')} · © OpenStreetMap contributors · {L('地理院タイル（加工）','GSI Japan (adapted)','ちりいんタイル（かこう）')}
  </small>}
  {props.world.earthProject?.appearance==='photoreal'&&me&&<EarthStreetPanel key={props.world.earthProject.id} project={props.world.earthProject} world={props.world} position={{x:me.position3D?.x??me.x+.5,z:me.position3D?.z??me.y+.5}} L={L} blocked={props.inputBlocked} offline={!!activeEarthChunks(props.world)?.offline||!navigator.onLine}/>}
  <div className={building?'rpg-world-controls':undefined}>
  {labPreview&&<div className="code-lab-camera-controls" aria-label={L('試運転のカメラ','Preview camera','ためす せかいの カメラ')}>
    <span aria-hidden="true">3P</span>
    <button type="button" data-lab-camera-zoom="in" aria-label={L('近づく','Zoom in','ちかづく')} onClick={()=>labOrbit.current?.zoom(.8)}>＋</button>
    <button type="button" data-lab-camera-zoom="out" aria-label={L('離れる','Zoom out','はなれる')} onClick={()=>labOrbit.current?.zoom(1.25)}>−</button>
    <button type="button" data-lab-camera-reset onClick={()=>labOrbit.current?.reset()}>{L('視点を戻す','Reset view','してんを もどす')}</button>
  </div>}
  {props.presentation!=='conversation'&&!labPreview&&<CameraControls
    languageMode={props.languageMode} building={building} disabled={editSlot||!!deviceTarget||(!labPreview&&props.inputBlocked)}
    thirdPerson={thirdPerson} mouseLook={mouseLook} onMouseLook={pointerLockAvailable&&!labPreview?toggleMouseLook:undefined}
    onView={()=>setThirdPerson(v=>!v)} onReset={()=>setPitch(0)} onLook={(x,y,dt)=>{
      if(buildRef.current.panel||(!labPreview&&document.querySelector('[role=dialog]')))return;
      const delta=cameraDelta(x,y,options.current,dt);
      latest.current.onFacing(latest.current.facing+delta.yaw);
      setPitch(p=>Math.max(-1.45,Math.min(1.45,p+delta.pitch)));
    }}/ >}{building&&<div className="rpg-voxel-dock" data-palette-open={paletteOpen} onPointerDown={e=>e.stopPropagation()}>
    <div className="rpg-voxel-palette" id={paletteId}>
    <header><span>⚡ {(me?.life?.energy??6).toFixed(2)}/6 · Y {feet.toFixed(1)}</span><button aria-label={text('スロット設定')} aria-expanded={editSlot} {...buildTap(()=>setEditSlot(!editSlot))}>⚙</button></header>
    <div className="rpg-voxel-slots">{slots.map((b,i)=><button key={i} aria-label={`${text('スロット')} ${i+1}: ${sandboxItemName(b,props.languageMode)}`} aria-pressed={selectedSlot===i} {...buildTap(()=>setSelectedSlot(i))}>{blockIcon(b)}<small>{sandboxItemName(b,props.languageMode)}</small><b>{slotStock(b)===Infinity?'∞':slotStock(b)}</b></button>)}</div>
    <div className="rpg-workshop-actions"><button {...buildTap(()=>setEditSlot(true))}>{text("建築工房")}</button><button {...buildTap(()=>command('inspect'))}>{L('調べる','Inspect','しらべる')} <kbd>F</kbd></button><button aria-label={text("建材を回転")} {...buildTap(()=>setRotation(r=>(r+1)%4))}>↻ {rotation*90}°</button></div>
    {blueprint&&!props.inputBlocked&&<div className="rpg-workshop-actions rpg-blueprint-tools">
      <button onClick={()=>props.onVoxelAction?.({type:'voxel-blueprint',command:'place',...blueprint.origin,pattern:blueprint.pattern})}>{L('まとめて建築','Build blueprint','まとめてけんちく')}</button>
      <button onClick={()=>setBlueprint(null)}>{L('仮表示を閉じる','Close preview','かりひょうじをとじる')}</button>
    </div>}
    <small className="rpg-voxel-target">{target?(target.block==='bedrock'||target.block==='oasis-water'||target.block==='door-top'?text(target.block==='bedrock'?'岩盤':target.block==='oasis-water'?'地下の水':'ドア'):sandboxItemName(target.block,props.languageMode)):text('照準をブロックに合わせる')} · ⚡ {target?(Number.isFinite(target.cost)?target.cost.toFixed(2):'—'):(me?voxelPlaceCost(props.world,me):.1).toFixed(2)}</small>
    </div>
    <div className="rpg-voxel-actions" data-can-descend={canDescend}>
      <button className="rpg-voxel-palette-button" aria-controls={paletteId} aria-expanded={paletteOpen}
        aria-label={L('素材・建築ツール','Materials and tools','そざい・けんちくツール')}
        title={sandboxItemName(selectedItem,props.languageMode)} {...buildTap(()=>setPaletteOpen(open=>!open))}>
        {paletteOpen?<ChevronDown aria-hidden="true" size={20}/>:blockIcon(selectedItem)}
      </button>
      {me?.creativeFlight?<><FlightVerticalButton label={L('上昇','Ascend','じょうしょう')} disabled={props.inputBlocked||editSlot||!!showDevice} onStep={()=>props.onVoxelAction?.({type:'voxel-jump'})}>↑</FlightVerticalButton>
      <FlightVerticalButton className="rpg-voxel-dive" label={L('下降','Descend','かこう')} disabled={props.inputBlocked||editSlot||!!showDevice} onStep={()=>props.onVoxelAction?.({type:'voxel-dive'})}>↓</FlightVerticalButton></>:<><button aria-label={L('ジャンプ・浮上','Jump / Swim up','ジャンプ・うきあがる')} {...buildTap(()=>props.onVoxelAction?.({type:'voxel-jump'}))}>↑</button>
      <button className="rpg-voxel-dive" aria-label={L('潜る','Dive','もぐる')} {...buildTap(()=>props.onVoxelAction?.({type:'voxel-dive'}))}>↓</button></>}
      <button disabled={energyOf(me?.life)>=.1&&!!target&&!Number.isFinite(target.cost)} {...buildTap(()=>command('voxel-break'))}>⛏ {text('壊す')}</button>
      {!selectedBucket&&<button disabled={!selected||me&&energyOf(me.life)>=voxelPlaceCost(props.world,me)&&shownBlockStock(props.world,me,selected)<1} {...buildTap(()=>command('voxel-place'))}>＋ {text('置く')}</button>}
    </div>
    {selectedBucket&&<div className="rpg-voxel-bucket-actions" data-count={fluidActions.length}>
      {fluidActions.map(action=><button key={action} data-bucket-action={action}
        disabled={!me?.life?.bag[selectedBucket]||props.inputBlocked} {...buildTap(()=>command(action))}>{fluidLabel(action)}</button>)}
    </div>}
  </div>}
  </div>{building&&me&&me.position3D?.oxygen!==undefined&&me.position3D.oxygen<20&&<div className="rpg-oxygen-meter" aria-label="Oxygen">🫧 <meter min={0} max={20} value={me.position3D.oxygen}/><span>{Math.ceil(me.position3D.oxygen)} s</span></div>}{building&&me&&<LandscapeCompass x={me.position3D?.x??me.x} z={me.position3D?.z??me.y} languageMode={props.languageMode}/ >}{building&&editSlot&&<VoxelWorkshopPanel world={props.world} selfId={props.selfId} languageMode={props.languageMode||"JAPANESE"} send={a=>props.onVoxelAction?.(a)} onChoose={block=>setSlots(slots=>slots.map((b,i)=>i===selectedSlot?block:b))} onChooseBucket={bucket=>setSlots(slots=>slots.map((b,i)=>i===selectedSlot?bucket:b))} onBlueprintPreview={preview=>{setBlueprint(preview);if(preview)setPaletteOpen(true);}} onClose={()=>setEditSlot(false)}/>}{building&&showDevice&&!editSlot&&!props.inputBlocked&&<div className="rpg-3d-device-panel" onPointerDown={e=>e.stopPropagation()}>
      {!ridden&&<button onClick={()=>setDeviceTarget(null)} aria-label={L('閉じる','Close','とじる')}>×</button>}
      <MachineryInspector world={props.world} selfId={props.selfId} position={{x:showDevice.x,y:showDevice.y,z:showDevice.z}} languageMode={props.languageMode} send={action=>{
        props.onVoxelAction?.(action);
        if(action.type==='voxel-device'&&action.command==='cart-ride')setDeviceTarget(null);
      }}/>
    </div>}{building&&<span className="rpg-voxel-crosshair">＋</span>}</div>;
}
