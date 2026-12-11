import { nativeProfile } from '../../src/rpg/bridge';
import type { CreativeScenarioV1, ScenarioRules } from '../../src/rpg/creativeScenario';
import { addPlayer, createWorld, type Action } from '../../src/rpg/engine';
import { RpgRoom } from '../../src/rpg/network';
import { blockAt, bodyClear, floorAt, protectedVoxel, terrainHeight, voxelWater } from '../../src/rpg/voxel';
import { makeWorldSave, readWorldSave, writeWorldSave } from '../../src/rpg/worldSave';
import type { Player } from '../../src/types';

const setup = { visualTheme: 'elementary', mode: 'ADDITION', answerMode: 'CHOICE', difficultyLevel: 1 } as const;
let room: RpgRoom | undefined;
const statuses: string[] = [];

function newRoom() {
  room?.close(false);
  statuses.length = 0;
  return room = new RpgRoom(() => {}, text => statuses.push(text));
}

function active() {
  if (!room?.world) throw new Error('No active RPG room');
  return { room, world: room.world };
}

async function seedSave() {
  const w = createWorld(523, setup, 0, 100_000);
  addPlayer(w, 'fixture-offline-owner', 'オフライン専用名');
  w.creative = true;
  w.started = true;
  const player = { id:'WARRIOR', currentHp:40, maxHp:75, gold:777, deck:[], relics:[] } as unknown as Player;
  const owner = w.players['fixture-offline-owner'];
  owner.profile = nativeProfile(player);
  owner.life.bag = { wood: 153, stone: 93 };
  w.voxels = { edits:{}, rotations:{}, revision:0, terrainVersion:2 };
  // Pick nearby dry, buildable tiles deterministically, without editing the public world.
  for (let z = 12; z < 60; z++) for (let x = 12; x < 60; x++) {
    const dryFloor = (px: number, pz: number) => {
      if (protectedVoxel(w, px, pz)) return null;
      const y = floorAt(w, px, pz, terrainHeight(w, px, pz) + 2);
      const water = y !== null ? voxelWater(w, px, pz, y) : null;
      return y !== null && Number.isInteger(y) && (!water || water.surface <= y)
        && bodyClear(w, px, pz, y) && !blockAt(w, px, y, pz) ? y : null;
    };
    const y = dryFloor(x,z);
    if (y === null || dryFloor(x+1,z) !== y || dryFloor(x-1,z) !== y) continue;
    const mine = { x:x+1, y, z };
    const build = { x:x-1, y, z };
    const mineKey = Object.values(mine).join(',');
    w.voxels.edits[mineKey] = 'stone';
    w.voxels.rotations![mineKey] = 1;
    const start = { x:x+.5, y, z:z+.5 };
    owner.position3D = start;
    const save = makeWorldSave(w, owner.id, player, 180_000);
    await writeWorldSave(save);
    return { start, mine, build, mineKey, buildKey:Object.values(build).join(',') };
  }
  throw new Error('Could not find dry fixture tiles');
}

async function createScenario(rules: ScenarioRules) {
  const original = await readWorldSave('creative');
  if (!original) throw new Error('Seed offline save before hosting');
  const { world, selfId } = original;
  const start = world.players[selfId].position3D;
  if (!start) throw new Error('Fixture saved with no start');
  const edits: CreativeScenarioV1['world']['edits'] = Object.entries(world.voxels?.edits ?? {}).map(([key, block]) => {
    const [x,y,z] = key.split(',').map(Number);
    // The fixture offline save contains exactly one catalog block. Real UI export
    // should independently test serialization, unsupported blocks and world selection.
    if (block !== 'stone') throw new Error('Unexpected fixture save block');
    return {x,y,z,block,rotation:1};
  });
  const manifest: CreativeScenarioV1 = { version:1, world:{ seed:world.seed,start,edits }, rules };
  await newRoom().createCreativeScenario(manifest,'ホスト',setup);
  return active().room.code;
}

function inspect() {
  const {room:r,world:w} = active();
  return {
    code:r.code, selfId:r.selfId, isHost:r.host, started:w.started, creative:!!w.creative,
    rules:w.creativeScenario?.rules ?? null, start:w.creativeScenario?.start ?? null,
    revision:w.revision, edits:w.voxels?.edits ?? {}, rotations:w.voxels?.rotations ?? {},
    players:Object.fromEntries(Object.values(w.players).map(p => [p.name, {
      x:p.position3D?.x ?? p.x+.5, y:p.position3D?.y ?? 0, z:p.position3D?.z ?? p.y+.5,
      bag:p.life.bag, flight:!!p.creativeFlight, answers:p.correctAnswers, gold:p.gold,
    }])),
  };
}

const qa = {
  seedSave, createScenario, inspect,
  async createLegacy(creative: boolean) {
    await newRoom().create('ホスト',setup,0,'COOP',creative);
    return active().room.code;
  },
  async join(code:string,name:string) { await newRoom().join(code,name); },
  send(action:Action) { active().room.send(action); },
  confirmAdmission() {
    const player = { id:'WARRIOR',currentHp:40,maxHp:75,gold:7,deck:[],relics:[] } as unknown as Player;
    active().room.send({type:'native-profile',profile:JSON.parse(JSON.stringify(nativeProfile(player)))});
  },
  source: async () => JSON.stringify(await readWorldSave('creative')),
  receivedPrivateSource() {
    const value = JSON.stringify(active().world);
    return value.includes('fixture-offline-owner') || value.includes('オフライン専用名');
  },
  statuses: () => [...statuses],
  close() { room?.close(false); room = undefined; },
};

Object.assign(window,{customRoomQa:qa});
