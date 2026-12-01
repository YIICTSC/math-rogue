import { addPlayer, createWorld, type Adventurer, type World } from '../engine';
import { fillCreativeStock } from '../creative';
import type { RpgAdventureSetup } from '../setup';
import type { EarthProject } from './atlas';
import { activeEarthChunks } from './atlasRuntime';
import { findEarthStart } from './atlasStream';

/** Preserve RPG simulation and inventory. The legacy tile array is compatibility state only. */
export function createEarthWorld(project: EarthProject, setup?: RpgAdventureSetup, now = Date.now()) {
  const world = createWorld(crypto.getRandomValues(new Uint32Array(1))[0], setup, 0, now, 'COOP');
  world.earthProject = project;
  if(project.mode!=='adventure')world.creative=true;
  world.terrainStyle = undefined;
  world.terrainPeaks = [];
  world.caverns = [];
  world.sites = [];
  world.life.houses = [];
  world.life.nodes = {};
  world.tiles.fill('grass');
  world.activities.event.finished = true;
  world.voxels = {edits: {}, revision: 0, terrainVersion: 2};
  world.logs = [project.name];
  return world;
}

export function putEarthPlayerAtSpawn(world: World, player: Adventurer) {
  const chunks = activeEarthChunks(world);
  const spawn = chunks && findEarthStart(chunks);
  if (!spawn) return false;
  player.x = Math.floor(spawn.x);
  player.y = Math.floor(spawn.z);
  player.position3D = spawn;
  if (world.creative) fillCreativeStock(player);
  return true;
}

export function addEarthPlayer(world: World, id: string, name: string) {
  if (!world.earthProject || !addPlayer(world, id, name)) return false;
  if (putEarthPlayerAtSpawn(world, world.players[id])) return true;
  delete world.players[id];
  return false;
}

/** Reopen a saved host's project under the ID assigned by PeerJS for the new room. */
export function restoreEarthHost(world: World, previousId: string, nextId: string) {
  const player = world.players[previousId];
  if (!player || !world.earthProject) throw new Error('Missing Earth host');
  world.players = {[nextId]: {...player, id: nextId}};
  world.hostId = nextId;
  delete world.roadVehicle; // Local solo vehicle must never be published to peers.
  for (const [key, owner] of Object.entries(world.voxels?.placedBy ?? {})) {
    if (owner === previousId) world.voxels!.placedBy![key] = nextId;
  }
  for (const cart of Object.values(world.voxels?.machinery?.carts ?? {})) {
    if (cart.owner === previousId) cart.owner = nextId;
    delete cart.rider;
    cart.moving = false;
  }
  for (const fluid of Object.values(world.voxels?.fluids?.sources ?? {})) {
    if (fluid.owner === previousId) fluid.owner = nextId;
  }
  for (const zone of world.sandbox?.zones ?? []) {
    if (zone.owner === previousId) zone.owner = nextId;
  }
  delete world.players[nextId].life?.indoors;
  world.revision++;
}
