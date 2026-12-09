import {isProtagonistId,type ProtagonistId} from '../three/protagonistCatalog';
import {applyOnlineBuildAction,isOnlineBuildActionType,prepareOnlineBuildWorld} from './createMode2/onlineBuildAuthority';
import {advanceOnlineRoom,applyOnlineRoomEvent,createOnlineRoomLifecycle,inspectOnlineRoom,readOnlineRoomTitle,type OnlineRoomEvent,type OnlineRoomState,type OnlineRoomSummary} from './createMode2/onlineRoomLifecycle';
import type {OnlinePublicationV1} from './createMode2/onlinePublication';
import {DedicatedConnection} from '../services/dedicatedConnection';
import { canReceiveLabSubmissions, codeLabReport, codeLabSubmissionCopies, readControllerCopy, readLabSubmissionCopy,
  restoreCodeLab, restoreControllerPrograms, restoreLabSubmissions, saveControllerPrograms, suspendCodeLabPlayer,
  type CodeLabReport, type LabSubmission, type SavedController } from './codeLab/authority';
import {createHostRoomCode,roomAddress,type OnlineTransport} from '../services/onlineTransport';
import {changedResidentAssets,stripResidentAssets,type ResidentAssets} from './town/residentTransport';
import {applyWorldDelta,WorldDeltaWriter,type DeltaPacket,type SharedWorldState} from './worldDelta';
import type {CreatedResident} from './town/residents';
import { buildCreativeScenarioWorld, fillCreativeStock, hasInfiniteCreativeStock, openCreativeWorld } from './creative';
import { earthChunkAt, inEarthWorld, readEarthProject, type EarthProject } from './earthWorld/atlas';
import {nearKhufuRestore} from './earthWorld/atlasHeritage';
import { attachEarthChunks, EarthChunks } from './earthWorld/atlasRuntime';
import {copyRoadVehiclePresentation,localRoadVehicleCommand,reconcileLocalRoadVehicle,restoreRoadVehicle,routeLocalRoadVehicleAction,stopRoadVehicleDrive,tickRoadVehicleDrive,type RoadVehicleCommand} from './earthWorld/roadVehicle';
import { applyEarthChunks, EarthChunkWriter, type EarthChunkPacket } from './earthWorld/atlasWire';
import type { openBrowserEarth } from './earthWorld/atlasBrowser';
import type { P2PEvent } from "../services/p2pService";
import Peer, { type DataConnection, type PeerOptions } from "peerjs";
import {
  validProfile,
  addPlayer,
  applyAction,
  setSpectator,
  createWorld,
  advanceWorld,
  removePlayer,
  type Action,
  type NativeProfile,
  type World,
} from "./engine";
import {
  normalizeRpgAdventureSetup,
  type RpgAdventureSetup,
} from "./setup";

// Host worlds share equipment and signal state with participants on the same schema.
const RPG_PROTOCOL_VERSION = 29;
const PEER_REJOIN_MS=120_000;
const hex=(bytes:Uint8Array)=>Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
async function peerIdentity(secret:string) {
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));
  return 'rpg-'+hex(new Uint8Array(digest).subarray(0,24));
}
// Avoid BinaryPack's recursive encoding of 16,896 individual terrain cells.
// Retain binary transport so PeerJS can still chunk large room snapshots.
type WireWorld = Omit<World, "tiles"> & { tiles: World["tiles"] | string };
type ServerHello = {name:string}&(
  {create:true;setup:RpgAdventureSetup|null;minutes:number;gameMode:World['gameMode'];earthProject?:EarthProject} |
  {code:string;prepare?:true;resumeToken?:string}
);
function unpackWorld(world: WireWorld): World {
  return {...world,tiles:typeof world.tiles === "string" ? world.tiles.split(",") as World["tiles"] : world.tiles};
}

function isNativeProfile(value: unknown): value is NativeProfile {
  if (!value || typeof value !== "object") return false;
  return validProfile(value as NativeProfile);
}

/** A single room owner validates commands and broadcasts authoritative state. */
import {sessionResult} from '../services/sessionResults';
import {SessionEnd, sendFinalResult} from '../services/sessionResultDisplay';
export class RpgRoom {
  private atlas?: Awaited<ReturnType<typeof openBrowserEarth>>;
  private receivedAtlas?: EarthChunks;
  private atlasTimer?: ReturnType<typeof setTimeout>;
  private atlasStamp = '';
  private atlasPositions = new Map<string, {x:number;z:number}>();
  private atlasWarps = new Set<string>();
  private lastAtlasWarp = new Map<string, number>();
  private sessionEnd = new SessionEnd('rpg', () => this.close(false));
  transport:OnlineTransport='host';
  private labReport?: CodeLabReport;
  private labListener?: (report:CodeLabReport|undefined)=>void;
  watchCodeLab(listener:(report:CodeLabReport|undefined)=>void) {
    this.labListener=listener;
    listener(this.labReport);
    return ()=>{if(this.labListener===listener)this.labListener=undefined;};
  }
  private publishCodeLab(report:CodeLabReport|undefined) {
    if(this.labReport===report)return;
    this.labReport=report;
    this.labListener?.(report);
  }
  private receiveCodeLab(packet:{type?:string;report?:CodeLabReport}) {
    if(packet.type!=='code-lab-report')return false;
    this.publishCodeLab(packet.report);
    return true;
  }
  private labControllerCopies=new Map<string,{record:SavedController;authority?:string}>();
  private labSubmissionCopies=new Map<string,LabSubmission>();
  private receiveLabCopy(packet:{type?:string;controller?:unknown;submission?:unknown}) {
    if(packet.type!=='code-lab-copy')return false;
    const world=this.world;
    if(!world)return true;
    if(packet.controller){
      const record=readControllerCopy(world,this.selfId,packet.controller);
      if(record){
        for(const [id,old] of this.labControllerCopies)if(!readControllerCopy(world,this.selfId,old.record))this.labControllerCopies.delete(id);
        if(this.labControllerCopies.has(record.id)||this.labControllerCopies.size<4)
          this.labControllerCopies.set(record.id,{record,authority:world.hostId});
      }
    }
    if(packet.submission&&world.codeLabClass?.substitute===this.selfId){
      const record=readLabSubmissionCopy(world,packet.submission);
      if(record&&(this.labSubmissionCopies.has(record.id)||this.labSubmissionCopies.size<40))
        this.labSubmissionCopies.set(record.id,record);
    }
    return true;
  }
  private setPeerLabScope(previous:World|null,world:World) {
    if(previous?.seed!==world.seed)this.labControllerCopies.clear();
    if(world.codeLabClass?.substitute!==this.selfId||previous?.codeLabClass?.assignment?.id!==world.codeLabClass?.assignment?.id)
      this.labSubmissionCopies.clear();
  }
  onDungeonEvent: ((event: P2PEvent, from: string) => void) | null = null;
  private receiveDungeon(raw: unknown): boolean {
    const packet = raw as { type?: string; event?: P2PEvent; from?: string };
    if (packet?.type !== 'dungeon-event') return false;
    if (packet.event && typeof packet.from === 'string') this.onDungeonEvent?.(packet.event,packet.from);
    return true;
  }
  private relayDungeon(from: string, event: P2PEvent, target?: string): boolean {
    const dungeon = this.world?.activities.dungeons.find(d => d.status === 'active' && d.members.includes(from));
    if (!dungeon || !event || typeof event.type !== 'string' || !event.type.startsWith('COOP_')) return false;
    const guestEvents = ['COOP_SELF_STATE','COOP_PLAYER_SNAPSHOT','COOP_STATE_SYNC_REQUEST','COOP_REWARD_SYNC_REQUEST','COOP_QUIZ_RESULT','COOP_BATTLE_SELECT_ENEMY','COOP_BATTLE_PLAY_CARD','COOP_BATTLE_USE_POTION','COOP_BATTLE_TURN_START','COOP_BATTLE_SELECTION_STATE','COOP_BATTLE_MODAL_RESOLVE','COOP_BATTLE_CODEX_SELECT','COOP_END_TURN','COOP_NODE_SELECT','COOP_REWARD_SELECT','COOP_REWARD_SKIP','COOP_TREASURE_OPEN','COOP_TREASURE_CLAIM','COOP_EVENT_OPTION','COOP_EVENT_CONTINUE','COOP_REST_ACTION','COOP_SHOP_ACTION','COOP_SUPPORT_USE'];
    if (from !== dungeon.leader && !guestEvents.includes(event.type)) return false;
    const recipients = from === dungeon.leader ? dungeon.members.filter(id=>id!==from && (!target || target===id)) : [dungeon.leader];
    for (const id of recipients) {
      if (id === this.selfId) this.onDungeonEvent?.(event,from);
      else {
        const conn=this.connections.get(id);
        if(conn&&this.admittedPeers.has(conn))conn.send({type:'dungeon-event',event,from});
      }
    }
    return true;
  }
  sendDungeonEvent(event: P2PEvent, target?: string): boolean {
    if (this.closed||this.publishedBuild||this.guestBuild) return false;
    if(this.serverConnection)return this.serverSend({type:'dungeon-event',event,target});
    if (this.host) return this.relayDungeon(this.selfId,event,target);
    const conn=this.connections.get('host');
    if (!conn?.open) return false;
    conn.send({type:'dungeon-event',event,target});return true;
  }
  peer: Peer | null = null;
  connections = new Map<string, DataConnection>();
  private readonly admittedPeers = new WeakSet<DataConnection>();
  world: World | null = null;
  selfId = "local";
  code = "";
  host = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastRevision = -1;
  private closed = false;
  private hostingCandidate:Peer|null=null;
  private reconnecting=false;
  private peerReservations=new Map<string,{player:World['players'][string];expires:number}>();
  private peerSecret='';
  private serverSocket: WebSocket | null = null;
  private serverConnection:DedicatedConnection|null=null;
  private resumeToken?:string;
  private serverSend(packet: unknown) {
    if(this.serverConnection)return this.serverConnection.send(packet);
    if(this.serverSocket?.readyState!==WebSocket.OPEN)return false;
    this.serverSocket.send(JSON.stringify(packet));return true;
  }
  private serverUrl() {return import.meta.env.VITE_ONLINE_SERVER_URL as string | undefined;}
  private async connectServer(packet:ServerHello,onSetup?:(setup:RpgAdventureSetup)=>void,reconnecting=false){
    this.status(reconnecting?'部屋に再接続しています。':'サーバーを起動しています。初回は最大3分お待ちください。');
    const connection=new DedicatedConnection(d=>{
      if(this.sessionEnd.receive(d))return true;
      if(d.type==='connected'){this.selfId=d.id;this.code=d.code;this.host=d.host;}
      if(d.type==='error'){this.status(d.message);return false;}
      if(this.receiveDungeon(d))return false;
      if(d.type==='lobby'){const setup=normalizeRpgAdventureSetup(d.setup);if(!setup)throw new Error('冒険設定を受け取れませんでした。');onSetup?.(setup);this.status('');return true;}
      if(d.type==='init'&&d.world){
        if('create' in packet&&packet.earthProject&&d.world.earthProject?.id!==packet.earthProject.id)throw new Error('このサーバーは地球ワールド2.0に対応していません。');
        this.resumeToken=typeof d.resumeToken==='string'?d.resumeToken:undefined;
        this.world=unpackWorld(d.world);this.publishCodeLab(undefined);this.emit();this.status('');return true;
      }
      if(this.receiveResidentAssets(d)||this.receiveHeroAssets(d)||this.receiveCodeLab(d)||this.receiveAtlas(d))return false;
      this.receiveSharedWorld(d,()=>this.serverSend({type:'state-resync'}));return false;
    },()=>{
      if(this.closed)return;
      const token=this.resumeToken;
      if(token&&this.code){
        void this.connectServer({name:packet.name,code:this.code,resumeToken:token},undefined,true).catch(()=>{
          if(this.closed)return;
          this.world=null;this.resumeToken=undefined;this.status('通信が切断されました。部屋に入り直してください。');
        });
      }else{this.world=null;this.status('通信が切断されました。部屋に入り直してください。');}
    });
    this.serverConnection=connection;await connection.open('online',{...packet,machineryProtocol:1,sandboxDeltas:1,earthAtlas:2},reconnecting?20_000:180_000);
  }
  private residentAssets=new Map<string,ResidentAssets>();
  private receiveResidentAssets(packet:{type?:string;residents?:ResidentAssets[]}){if(packet.type!=='resident-assets'||!Array.isArray(packet.residents))return false;for(const r of packet.residents){this.residentAssets.set(r.id,r);const target=this.world?.town?.customResidents?.find(x=>x.id===r.id);if(target)Object.assign(target,r);}this.emit();return true;}
  private heroAssets = new Map<string,World['players'][string]['hero']>();
  private receiveHeroAssets(packet: {type?:string;heroes?:Record<string,World['players'][string]['hero']|null>}){if(packet.type!=='heroes'||!packet.heroes)return false;for(const [id,hero]of Object.entries(packet.heroes)){this.heroAssets.set(id,hero||undefined);if(this.world?.players[id])this.world.players[id].hero=hero||undefined;}this.emit();return true;}
  private restoreHeroAssets(state:Omit<World,'tiles'>){for(const r of state.town?.customResidents||[]){const old=this.world?.town?.customResidents?.find(x=>x.id===r.id),assets=this.residentAssets.get(r.id)||old;if(assets){r.portrait=assets.portrait;r.hero=assets.hero;}}for(const [id,p]of Object.entries(state.players)){if('hero' in p)this.heroAssets.set(id,p.hero);else p.hero=this.heroAssets.has(id)?this.heroAssets.get(id):this.world?.players[id]?.hero;}for(const id of this.heroAssets.keys())if(!state.players[id])this.heroAssets.delete(id);}
  private receiveSharedWorld(raw:unknown,resync:()=>void){
    const current=this.world;
    if(!current||!raw||typeof raw!=='object')return;
    const packet=raw as DeltaPacket|{type:'state';state:SharedWorldState};
    if(packet.type!=='state'&&packet.type!=='state-delta')return;
    const state=packet.type==='state-delta'?applyWorldDelta(current,packet):packet.state;
    if(!state){resync();return;}
    if(state.revision<current.revision)return;
    this.restoreHeroAssets(state);
    this.world={...state,tiles:current.tiles};
    this.setPeerLabScope(current,this.world);
    this.emit();
  }
  private commands = new Map<string, { time: number; count: number }>();
  constructor(
    private update: (world: World) => void,
    private notifyStatus: (message: string) => void,
  ) {}
  private status(message: string) {
    if (!this.closed) this.notifyStatus(message);
  }
  private receiveAtlas(raw:unknown){
    const packet=raw as EarthChunkPacket;
    if(packet?.type!=='earth-atlas-chunks')return false;
    const world=this.world,project=world?.earthProject&&readEarthProject(world.earthProject),player=world?.players[this.selfId];
    if(!world||!project||!player?.position3D)return true;
    if(this.receivedAtlas?.project.id!==project.id)this.receivedAtlas=new EarthChunks(project);
    if(applyEarthChunks(this.receivedAtlas,player.position3D,packet)){
      attachEarthChunks(world,this.receivedAtlas);
      this.emit();
    }
    return true;
  }
  private async openAtlas(project: EarthProject, offline?:boolean, features?:unknown,localKhufu=false) {
    const {openBrowserEarth}=await import('./earthWorld/atlasBrowser');
    const atlas=await openBrowserEarth(project,()=>{
      if(this.closed||this.atlasTimer)return;
      this.atlasTimer=setTimeout(()=>{this.atlasTimer=undefined;this.emit();},75);
    },{offline,features,localKhufu});
    if(this.closed){atlas.close();throw new Error('Earth room has closed');}
    this.atlas?.close();
    this.atlas=atlas;
    this.atlasStamp='';
    this.atlasPositions.clear();
    return atlas.stream;
  }
  private centerAtlas(){
    if(!this.atlas||!this.world)return;
    const centers=Object.values(this.world.players).filter(p=>!p.spectator&&p.position3D);
    const stamp=centers.map(p=>{const {cx,cz}=earthChunkAt(p.position3D!.x,p.position3D!.z);return `${p.id}:${cx},${cz}`;}).join('|');
    if(stamp===this.atlasStamp)return;
    this.atlasStamp=stamp;
    const targets=centers.map(p=>{
      const {x,z}=p.position3D!,before=this.atlasPositions.get(p.id);
      this.atlasPositions.set(p.id,{x,z});
      return {x,z,dx:before?Math.sign(x-before.x):0,dz:before?Math.sign(z-before.z):0,radius:p.id===this.selfId?7:3};
    });
    for(const id of this.atlasPositions.keys())if(!centers.some(p=>p.id===id))this.atlasPositions.delete(id);
    this.atlas.stream.center(targets);
  }
  async practiceAtlas(name:string,project:EarthProject,setup?:RpgAdventureSetup,offline?:boolean,features?:unknown,build?:import('./earthWorld/atlas').EarthDraft['build']){
    const {createEarthWorld,addEarthPlayer}=await import('./earthWorld/atlasWorld');
    this.host=true;
    const stream=await this.openAtlas(project,offline,features,true);
    await stream.prepareStart();
    if(this.closed)throw new Error('Earth room has closed');
    const world=createEarthWorld(project,setup);
    attachEarthChunks(world,stream.chunks);
    if(!addEarthPlayer(world,this.selfId,name))throw new Error('No playable land in the start area');
    if(build?.length){
      const {installAtlasBuild,atlasImportPlan}=await import('./earthWorld/importedBuild');
      const plan=atlasImportPlan(project,build);
      await stream.preloadArea(plan.minCX,plan.minCZ,plan.maxCX,plan.maxCZ);
      if(this.closed)throw new Error('Earth room has closed');
      await installAtlasBuild(world,this.selfId,build);
    }
    if(this.closed)throw new Error('Earth room has closed');
    this.world=world;
    world.hostId=this.selfId;
    applyAction(world,this.selfId,{type:'rpg-start'});
    this.centerAtlas();
    this.beginLocalTicks();
    this.emit();
  }
  private beginLocalTicks(){
    this.timer=setInterval(()=>{
      const world=this.world;
      if(!world)return;
      this.centerAtlas();
      advanceWorld(world);
      if(this.isLocalRoadVehicleWorld())reconcileLocalRoadVehicle(world,world.players[this.selfId]);
      this.publishCodeLab(codeLabReport(world,this.selfId));
      if(world.revision!==this.lastRevision){this.lastRevision=world.revision;this.emit();}
    },250);
  }
  async goToEarth(x:number,z:number,actor=this.selfId){
    const world=this.world,project=world?.earthProject;
    if(!world||!project||!world.creative||!world.started||world.ended||world.roadVehicle?.riderId===actor||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||
      !inEarthWorld(project,x,z)||!world.players[actor]||world.players[actor].spectator||
      this.atlasWarps.has(actor)||Date.now()-(this.lastAtlasWarp.get(actor)??0)<4000)return false;
    const action={type:'voxel-earth-warp',x,z} as const;
    if(this.serverConnection)return this.serverSend({type:'action',action});
    if(!this.host){this.connections.get('host')?.send({type:'action',action});return true;}
    if(!this.atlas)return false;
    this.atlasWarps.add(actor);
    this.lastAtlasWarp.set(actor,Date.now());
    try{
      await this.atlas.stream.preload(x,z,1);
      if(this.closed||this.world!==world)return false;
      const ok=applyAction(world,actor,action);
      if(ok){this.centerAtlas();this.emit();}
      return ok;
    }finally{this.atlasWarps.delete(actor);}
  }
  retryEarthTerrain(){
    this.atlas?.dataset.retry();
    this.atlas?.stream.retry();
  }
  practice(name: string, setup?: RpgAdventureSetup, timeLimitMinutes = 30, gameMode: World["gameMode"] = "COOP", creative=false, codeLabPractice=false) {
    this.host = true;
    this.world = createWorld(
      crypto.getRandomValues(new Uint32Array(1))[0],
      setup,
      creative?0:timeLimitMinutes,
      Date.now(),
      creative?'COOP':gameMode,
    );
    addPlayer(this.world, this.selfId, name);
    if(creative){
      this.world.localSaveId=crypto.getRandomValues(new Uint32Array(4)).join('-');
      if(codeLabPractice)this.world.codeLabPractice=true;
      openCreativeWorld(this.world,this.world.players[this.selfId]);
      applyAction(this.world,this.selfId,{type:'rpg-start'});
    }
    this.beginLocalTicks();
    this.emit();
  }
  private pendingEarthGrounding?:()=>void;
  resume(world:World,selfId:string,options:{offline?:boolean;features?:unknown}={}) {
    if(!world.players[selfId]||world.ended)throw new Error('保存データを読み込めませんでした。');
    this.pendingEarthGrounding=undefined;
    this.host=true;this.selfId=selfId;this.world=structuredClone(world);
    const raw=this.world.roadVehicle;delete this.world.roadVehicle;
    if(this.isLocalRoadVehicleWorld()&&raw){const restored=restoreRoadVehicle(this.world,this.world.players[selfId],raw,Date.now());if(restored)this.world.roadVehicle=restored;}
    restoreCodeLab(this.world);
    restoreControllerPrograms(this.world,selfId,saveControllerPrograms(world,selfId));
    if(this.world.earthProject) {
      const current=this.world,project=current.earthProject!;
      const atResume=current.players[selfId];
      const savedPosition=atResume.position3D&&{...atResume.position3D},savedMoves=atResume.moveCount;
      void this.openAtlas(project,options.offline,options.features,true).then(async stream=>{
        if(this.closed||this.world!==current)return;
        attachEarthChunks(current,stream.chunks);
        if(savedPosition&&project.designVersion===1){
          const {restoreBridgeGrounding,restoreKhufuGrounding}=await import('./earthWorld/atlasWorld');
          if(this.closed||this.world!==current)return;
          const {x,y,z}=savedPosition;
          const nearKhufu=nearKhufuRestore(project,x,z);
          this.pendingEarthGrounding=()=>{
            const player=current.players[selfId],now=player?.position3D;
            if(this.world!==current||!now||now.x!==x||now.y!==y||now.z!==z||player.moveCount!==savedMoves){
              this.pendingEarthGrounding=undefined;return;
            }
            const result=nearKhufu?restoreKhufuGrounding(current,player):restoreBridgeGrounding(current,player);
            if(result!=='waiting')this.pendingEarthGrounding=undefined;
          };
        }
        this.centerAtlas();
        this.emit();
      }).catch(()=>this.status('地形を読み込めませんでした。'));
    }
    this.beginLocalTicks();
    this.emit();
  }
  private emit() {
    if(!this.world||this.closed)return;
    this.pendingEarthGrounding?.();
    const snapshot=structuredClone(this.world);
    if(this.isLocalRoadVehicleWorld())copyRoadVehiclePresentation(this.world.roadVehicle,snapshot.roadVehicle);
    const terrain=this.atlas?.stream.chunks??this.receivedAtlas;
    if(terrain&&snapshot.earthProject?.id===terrain.project.id){
      attachEarthChunks(this.world,terrain);
      attachEarthChunks(snapshot,terrain);
    }
    this.update(snapshot);
  }
  private async open(id?: string,waitMs=15_000,silent=false): Promise<Peer> {
    const env = import.meta.env;
    const options: PeerOptions = env.VITE_RPG_PEER_HOST
      ? {
          host: env.VITE_RPG_PEER_HOST,
          port: Number(env.VITE_RPG_PEER_PORT || 443),
          path: env.VITE_RPG_PEER_PATH || "/",
          secure: env.VITE_RPG_PEER_SECURE !== "false",
        }
      : {};
    const ice=env.VITE_RPG_ICE_SERVERS||env.VITE_KART_ICE_SERVERS;if(ice){const iceServers=JSON.parse(ice);if(!Array.isArray(iceServers))throw new Error('ICE server configuration is invalid.');options.config={iceServers};}
    const peer = id ? new Peer(id, options) : new Peer(options);
    if(silent)this.hostingCandidate=peer;
    else this.peer=peer;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(
        () =>
          reject(
            new Error(
              "接続がタイムアウトしました。ネットワークを確認してください。",
            ),
          ),
        waitMs,
      );
      peer.once("open", () => {
        clearTimeout(timeout);
        resolve();
      });
      peer.once("error", (err) => {
        clearTimeout(timeout);
        reject(new Error(`接続できませんでした（${err.type}）。`));
      });
    }).catch(error=>{peer.destroy();throw error;}).finally(()=>{
      if(this.hostingCandidate===peer)this.hostingCandidate=null;
    });
    if (this.closed) {
      peer.destroy();
      throw new Error("接続を終了しました。");
    }
    peer.on('error',err=>{
      if(!this.reconnecting)this.status(`通信エラー（${err.type}）。部屋に入り直してください。`);
    });
    peer.on("disconnected", () =>
      this.status(
        "接続サービスから切断されました。新しい参加者を受け入れられません。",
      ),
    );
    return peer;
  }
  async create(name: string, setup?: RpgAdventureSetup, timeLimitMinutes = 30, gameMode: World["gameMode"] = "COOP", creative=false) {
    if(creative){this.transport='host';timeLimitMinutes=0;gameMode='COOP';}
    if(this.transport==='server'){await this.connectServer({create:true,name,setup:normalizeRpgAdventureSetup(setup)||normalizeRpgAdventureSetup({}),minutes:timeLimitMinutes,gameMode});return;}
    this.host = true;
    this.code = createHostRoomCode();
    const peer = await this.open(`learning-rogue-rpg-${this.code}`);
    this.selfId = peer.id;
    this.world = createWorld(
      crypto.getRandomValues(new Uint32Array(1))[0],
      setup,
      timeLimitMinutes,
      Date.now(),
      gameMode,
    );
    this.world.started = false;
    addPlayer(this.world, this.selfId, name);
    this.world.hostId=this.selfId;
    if(creative)openCreativeWorld(this.world,this.world.players[this.selfId]);
    this.listenAsPeerHost(peer);
  }

  /** Published building-only projects use explicit Peer room authority. */
  async createPublishedBuildRoom(input:{scenario:unknown;publication:unknown},name:string,setup?:RpgAdventureSetup){
    if(this.closed||this.world||this.peer||this.publishedBuildOpening)throw new Error('公開用の建築ワールドを開けませんでした。');
    const prepared=prepareOnlineBuildWorld(input.scenario,input.publication,setup);
    if(!prepared)throw new Error('公開用の建築ワールドを開けませんでした。');
    this.publishedBuildOpening=true;
    const {world,publication}=prepared;
    try{
      this.transport='host';this.host=true;this.code=createHostRoomCode();
      const peer=await this.open('learning-rogue-rpg-'+this.code);
      this.selfId=peer.id;world.hostId=this.selfId;
      const lifecycle=createOnlineRoomLifecycle(publication.seating,this.selfId,40,Date.now(),publication.title);
      if(this.closed||!lifecycle||!addPlayer(world,this.selfId,name))throw new Error('開始地点を確保できませんでした。');
      this.world=world;
      this.publishedBuild={policy:publication.actionPolicy,lifecycle};
      this.listenAsPeerHost(peer);
    }catch(error){this.close(false);throw error;}
    finally{this.publishedBuildOpening=false;}
  }

  private publishedBuildOpening=false;
  private publishedBuild?:{policy:OnlinePublicationV1['actionPolicy'];lifecycle:OnlineRoomState};
  private guestBuild?:{summary:OnlineRoomSummary;ready:boolean};
  private changePublishedBuildProtagonist(id:string,value:unknown) {
    const world=this.world, player=world?.players[id];
    if(!this.publishedBuild||!world||world.ended||!player||player.spectator||
      (value!==null&&!isProtagonistId(value)))return false;
    const next=isProtagonistId(value)?value:undefined;
    if(player.publishedBuildProtagonist===next)return false;
    player.publishedBuildProtagonist=next;
    world.revision++;
    this.emit();
    return true;
  }
  setPublishedBuildProtagonist(value:ProtagonistId|null) {
    if(this.closed)return;
    if(this.publishedBuild){this.changePublishedBuildProtagonist(this.selfId,value);return;}
    const conn=this.connections.get('host');
    if(this.guestBuild&&this.world?.players[this.selfId]&&conn?.open)
      conn.send({type:'published-build-protagonist',protagonist:value});
  }
  get publishedBuildStatus():OnlineRoomSummary|undefined{
    return this.publishedBuild?inspectOnlineRoom(this.publishedBuild.lifecycle,Date.now()):this.guestBuild?.summary;
  }
  get publishedBuildTitle():string|undefined{
    return this.publishedBuild?.lifecycle.title??readOnlineRoomTitle(this.guestBuild?.summary.title);
  }
  get publishedBuildReady(){
    return this.publishedBuild?.lifecycle.occupants.find(s=>s.id===this.selfId)?.ready??this.guestBuild?.ready??false;
  }
  private editPublishedBuild(event:OnlineRoomEvent){
    const room=this.publishedBuild;
    if(!room)return undefined;
    const result=applyOnlineRoomEvent(room.lifecycle,event,Math.max(Date.now(),room.lifecycle.checkedAt));
    room.lifecycle=result.state;
    return result;
  }
  private pushPublishedBuildStatus(){
    const room=this.publishedBuild;
    if(!room)return;
    const summary=inspectOnlineRoom(room.lifecycle);
    for(const conn of this.connections.values()){
      if(!conn.open||!this.admittedPeers.has(conn))continue;
      const seat=room.lifecycle.occupants.find(s=>s.connected&&s.id===conn.peer);
      if(seat)conn.send({type:'published-build-status',summary,ready:seat.ready});
    }
    this.emit();
  }
  private setSeatReady(id:string,ready:boolean){
    if(this.publishedBuild?.lifecycle.occupants.find(s=>s.id===id)?.ready===ready)return true;
    if(!this.editPublishedBuild({type:'ready',id,ready})?.ok)return false;
    this.pushPublishedBuildStatus();return true;
  }
  setPublishedBuildReady(ready:boolean){
    if(this.closed||typeof ready!=='boolean'||this.publishedBuildStatus?.phase!=='lobby'||!this.world?.players[this.selfId])return false;
    if(this.publishedBuild)return this.setSeatReady(this.selfId,ready);
    const conn=this.connections.get('host');
    if(!this.guestBuild||!conn?.open)return false;
    conn.send({type:'published-build-ready',ready});return true;
  }
  private publishedBuildAction(id:string,action:Action){
    const room=this.publishedBuild,world=this.world;
    if(!room||!world)return false;
    if(action.type==='rpg-start'){
      if(world.started||world.ended||id!==this.selfId)return false;
      const before=room.lifecycle;
      const started=this.editPublishedBuild({type:'start',id});
      if(!started?.ok||!applyAction(world,id,action)){
        if(started?.ok)room.lifecycle=before;
        return false;
      }
      this.pushPublishedBuildStatus();return true;
    }
    const seat=room.lifecycle.occupants.find(s=>s.connected&&s.role==='player'&&s.id===id);
    return room.lifecycle.phase==='playing'&&!!seat&&applyOnlineBuildAction(world,room.policy,id,action);
  }

  /** Peer-hosted only; the manifest stays local, and only the fresh room syncs. */
  async createCreativeScenario(input:unknown,name:string,setup?:RpgAdventureSetup){
    const world=buildCreativeScenarioWorld(input,normalizeRpgAdventureSetup(setup)||normalizeRpgAdventureSetup({})||undefined);
    this.transport='host';this.host=true;this.code=createHostRoomCode();
    const peer=await this.open('learning-rogue-rpg-'+this.code);
    this.selfId=peer.id;world.hostId=this.selfId;
    if(!addPlayer(world,this.selfId,name)){this.close(false);throw new Error('開始地点を確保できませんでした。');}
    this.world=world;this.listenAsPeerHost(peer);
  }

  /** Experimental fixed-area Earth room, peer host only. No Render change. */
  async createEarth(name:string,terrain:NonNullable<World['earthTerrain']>,setup?:RpgAdventureSetup){
    const {installLocalTerrain}=await import('./earthWorld/localWorld');
    const world=createWorld(crypto.getRandomValues(new Uint32Array(1))[0],normalizeRpgAdventureSetup(setup)||normalizeRpgAdventureSetup({})||undefined,0,Date.now(),'COOP');
    installLocalTerrain(world,terrain);world.started=false;
    this.transport='host';this.host=true;this.code=createHostRoomCode();const peer=await this.open('learning-rogue-rpg-'+this.code);this.selfId=peer.id;this.world=world;world.hostId=this.selfId;
    if(!addPlayer(world,this.selfId,name))throw Error('Could not initialize Earth host');try{const {restoreSharedBuild}=await import('./earthWorld/sharedBuild');await restoreSharedBuild(world,this.selfId);}catch(error){this.close(false);throw error;}this.listenAsPeerHost(peer);
  }

  async createAtlasOnServer(name:string,project:EarthProject,setup?:RpgAdventureSetup){
    this.transport='server';
    await this.connectServer({create:true,name,setup:normalizeRpgAdventureSetup(setup)||normalizeRpgAdventureSetup({}),minutes:0,gameMode:'COOP',earthProject:project});
  }

  async createAtlas(name:string,project:EarthProject,setup?:RpgAdventureSetup,features?:unknown,saved?:World,previousId?:string,build?:import('./earthWorld/atlas').EarthDraft['build']){
    const {createEarthWorld,addEarthPlayer,restoreEarthHost}=await import('./earthWorld/atlasWorld');
    const stream=await this.openAtlas(project,false,features);
    const location=previousId&&saved?.players[previousId]?.position3D;
    if (location) await stream.preload(location.x,location.z,1);
    else await stream.prepareStart();
    if(build?.length){
      const {atlasImportPlan}=await import('./earthWorld/importedBuild');
      const plan=atlasImportPlan(project,build);
      await stream.preloadArea(plan.minCX,plan.minCZ,plan.maxCX,plan.maxCZ);
    }
    if(this.closed)throw new Error('Earth room has closed');
    const world=saved??createEarthWorld(project,normalizeRpgAdventureSetup(setup)||normalizeRpgAdventureSetup({})||undefined);
    attachEarthChunks(world,stream.chunks);
    this.transport='host';
    this.host=true;
    this.code=createHostRoomCode();
    const peer=await this.open('learning-rogue-rpg-'+this.code);
    this.selfId=peer.id;
    this.world=world;
    if(saved&&previousId) {
      const programs=saveControllerPrograms(world,previousId);
      restoreEarthHost(world,previousId,this.selfId);
      restoreCodeLab(world);
      restoreControllerPrograms(world,this.selfId,programs);
    } else {
      world.hostId=this.selfId;
      if(!addEarthPlayer(world,this.selfId,name))throw new Error('No playable land in the start area');
      if(build?.length){
        const {installAtlasBuild}=await import('./earthWorld/importedBuild');
        await installAtlasBuild(world,this.selfId,build);
      }
    }
    if(this.closed)throw new Error('Earth room has closed');
    world.started=false;
    this.centerAtlas();
    this.listenAsPeerHost(peer);
  }

  private listenAsPeerHost(peer:Peer) {
    const sent=new Map<string,number>();
    const atlasWriters=new Map<string,EarthChunkWriter>();
    const announcedAtlasCenters=new Map<string,string>();
    const deltas=new WorldDeltaWriter();
    const denyBuildJoin=(conn:DataConnection)=>{
      const summary=this.publishedBuildStatus;
      if(!summary||summary.admission!=='none')return false;
      conn.send({type:'error',message:summary.status==='full'?'部屋が満員です。':'この建築ワールドは新しく参加できません。'});
      setTimeout(()=>conn.close(),300);
      return true;
    };
    const admitPlayer=(id:string,name:string)=>{
      const world=this.world;
      if(!world)return false;
      const room=this.publishedBuild,old=room?.lifecycle;
      const seat=room?this.editPublishedBuild({type:'join',id}):undefined;
      if(room&&(!seat?.ok||seat.outcome==='resumed')){if(seat?.ok&&old)room.lifecycle=old;return false;}
      if(!addPlayer(world,id,name)){if(room&&old)room.lifecycle=old;return false;}
      if(seat?.ok&&seat.outcome==='joined-spectator')world.players[id].spectator=true;
      if(world.earthProject){
        const host=world.players[this.selfId],guest=world.players[id];
        if(!host?.position3D){removePlayer(world,id);return false;}
        guest.position3D={...host.position3D,vy:undefined,surface2D:true,layered2D:true};
        guest.x=host.x;guest.y=host.y;
      }
      if(!world.creativeScenario&&hasInfiniteCreativeStock(world))fillCreativeStock(world.players[id]);
      return true;
    };
    const atlasCenter=(id:string)=>{
      if(!this.world?.earthProject)return undefined;
      const point=this.world.players[id]?.position3D;
      if(!point)return undefined;
      const {cx,cz}=earthChunkAt(point.x,point.z);
      return `${cx},${cz}`;
    };
    const sendAtlas=(conn:DataConnection)=>{
      if(!this.world?.started)return;
      const terrain=this.atlas?.stream.chunks,position=this.world?.players[conn.peer]?.position3D;
      if(!terrain||!position||conn.dataChannel.bufferedAmount>65536)return;
      let writer=atlasWriters.get(conn.peer);
      if(!writer){writer=new EarthChunkWriter();atlasWriters.set(conn.peer,writer);}
      const packet=writer.build(terrain,position);
      if(packet)conn.send(packet);
    };
    const init=(conn:DataConnection)=>{
      const world=this.world;
      if(!world)return;
      const build=this.publishedBuild;
      conn.send({type:'init',world:{...world,tiles:world.tiles.join(',')},...(build?{publishedBuild:inspectOnlineRoom(build.lifecycle),ready:build.lifecycle.occupants.find(s=>s.id===conn.peer)?.ready??false}:{})});
      sent.set(conn.peer,world.revision);
      const center=atlasCenter(conn.peer);
      if(center)announcedAtlasCenters.set(conn.peer,center);
    };
    peer.on("connection", (conn) => {
      // Bound even unauthenticated/pending channels.
      const previous=this.connections.get(conn.peer);
      if(previous?.open&&this.admittedPeers.has(previous)){
        conn.on('open',()=>conn.close());
        return;
      }
      if (!previous&&this.connections.size >= 39) {
        conn.on("open", () => {
          conn.send({ type: "error", message: "部屋は満員です（最大40人）。" });
          setTimeout(() => conn.close(), 300);
        });
        return;
      }
      if(previous){
        this.pendingInviteNames.delete(conn.peer);
        previous.close();
      }
      this.connections.set(conn.peer, conn);
      let admitted=false, left=false, checkingIdentity=false;
      let handshake = setTimeout(() => {
        if (!admitted) conn.close();
      }, 10000);
      const admit=()=>{
        clearTimeout(handshake);
        admitted=true;
        this.admittedPeers.add(conn);
        init(conn);
        if(this.publishedBuild)this.pushPublishedBuildStatus();else this.emit();
      };
      conn.on("data", async (raw: unknown) => {
        if (!raw || typeof raw !== "object" || !this.world || this.closed || left) return;
        if(this.publishedBuild&&(!conn.open||this.connections.get(conn.peer)!==conn))return;
        const dungeonPacket = raw as {type?: string;event?: P2PEvent;target?: string};
        if (dungeonPacket.type === 'dungeon-event') {
          if (!this.publishedBuild&&admitted&&dungeonPacket.event) this.relayDungeon(conn.peer,dungeonPacket.event,dungeonPacket.target);
          return;
        }
        const data = raw as {
          type?: string;
          name?: string;
          action?: Action;
          version?: number;
          earthWorld?:number;
          earthAtlas?:number;
          creativeScenario?:number;
          createBuild?:number;
          ready?:unknown;
          protagonist?:unknown;
          admission?: string;
          profile?: unknown;
          credential?:unknown;
          seed?:number;
        };
        if(data.type==='hello'||data.type==='resume'){
          if(admitted||checkingIdentity)return;
          if(data.version!==RPG_PROTOCOL_VERSION||this.world.earthTerrain&&data.earthWorld!==1||this.world.earthProject&&data.earthAtlas!==2||this.world.creativeScenario&&data.creativeScenario!==1||this.publishedBuild&&data.createBuild!==1){
            conn.send({type:'error',message:'同じバージョンのRPGオンラインで参加してください。'});
            return;
          }
          checkingIdentity=true;
          const matches=typeof data.credential==='string'&&/^[0-9a-f]{64}$/.test(data.credential)&&
            await peerIdentity(data.credential).then(id=>id===conn.peer,()=>false);
          checkingIdentity=false;
          if(this.closed||left||!this.world||this.connections.get(conn.peer)!==conn||!conn.open)return;
          if(!matches){conn.send({type:'error',message:'参加者の情報を確認できませんでした。'});conn.close();return;}
        }
        if(data.type==='resume'&&!admitted){
          const saved=this.peerReservations.get(conn.peer);
          if(data.seed!==this.world.seed||this.world.ended||(!this.world.players[conn.peer]&&(!saved||saved.expires<Date.now()||Object.keys(this.world.players).length>=40))){
            conn.send({type:'error',message:'参加者の状態を復元できませんでした。'});
            return;
          }
          if(this.publishedBuild&&!this.world.players[conn.peer]){
            const seat=this.editPublishedBuild({type:'join',id:conn.peer});
            if(!seat?.ok||seat.outcome!=='resumed'){
              conn.send({type:'error',message:'参加者の状態を復元できませんでした。'});
              return;
            }
          }
          if(!this.world.players[conn.peer]&&saved){
            this.world.players[conn.peer]=saved.player;
            this.world.revision++;
          }
          this.peerReservations.delete(conn.peer);
          this.pendingInviteNames.delete(conn.peer);
          admit();
          return;
        }
        if(data.type==='leave'&&admitted){
          left=true;
          this.admittedPeers.delete(conn);
          this.peerReservations.delete(conn.peer);
          this.editPublishedBuild({type:'leave',id:conn.peer});
          removePlayer(this.world,conn.peer);
          if(this.publishedBuild){conn.send({type:'published-build-left'});this.pushPublishedBuildStatus();}
          else this.emit();
          return;
        }
        if(data.type==='published-build-ready'||data.type==='published-build-protagonist'){
          if(this.publishedBuild&&admitted){
            const now=Date.now(),rate=this.commands.get(conn.peer);
            if(!rate||now-rate.time>1000)this.commands.set(conn.peer,{time:now,count:1});
            else if(++rate.count>24)return;
            if(data.type==='published-build-protagonist')this.changePublishedBuildProtagonist(conn.peer,data.protagonist);
            else if(typeof data.ready==='boolean')this.setSeatReady(conn.peer,data.ready);
          }
          return;
        }
        if (
          data.type === "hello" &&
          typeof data.name === "string" &&
          !this.world.players[conn.peer] &&
          !this.pendingInviteNames.has(conn.peer)
        ) {
          clearTimeout(handshake);
          if (this.world.ended) {
            conn.send({ type: "error", message: "冒険は終了しています。" });
            setTimeout(() => conn.close(), 300);
            return;
          }
          if(denyBuildJoin(conn))return;
          const name = data.name.trim().slice(0, 16) || "冒険者";
          if (data.admission === "prepare") {
            const setup=this.publishedBuild?normalizeRpgAdventureSetup({}):this.world.setup;
            if (!setup) {
              conn.send({
                type: "error",
                message: "ホストの冒険設定を受け取れませんでした。",
              });
              return;
            }
            this.pendingInviteNames.set(conn.peer, name);
            handshake = setTimeout(() => {
              if (!admitted) conn.close();
            }, 5 * 60 * 1000);
            conn.send({
              type: "lobby",
              setup,
              ...(this.publishedBuild?{publishedBuild:inspectOnlineRoom(this.publishedBuild.lifecycle)}:{}),
            });
            return;
          }
          if (!admitPlayer(conn.peer, data.name)) {
            conn.send({ type: "error", message: "部屋が満員です。" });
            return;
          }
          admit();
        } else if (
          data.type === "enter" &&
          this.pendingInviteNames.has(conn.peer) &&
          (this.publishedBuild ? data.profile===undefined : isNativeProfile(data.profile))
        ) {
          clearTimeout(handshake);
          if (this.world.ended) {
            this.pendingInviteNames.delete(conn.peer);
            conn.send({ type: "error", message: "冒険は終了しています。" });
            setTimeout(() => conn.close(), 300);
            return;
          }
          const name = this.pendingInviteNames.get(conn.peer)!;
          if(denyBuildJoin(conn))return;
          if (!admitPlayer(conn.peer, name)) {
            conn.send({ type: "error", message: "部屋が満員です。" });
            return;
          }
          this.pendingInviteNames.delete(conn.peer);
          const participant = this.world.players[conn.peer];
          if(!this.publishedBuild&&isNativeProfile(data.profile)){
            participant.profile = data.profile;
            participant.hp = data.profile.hp;
            participant.maxHp = data.profile.maxHp;
            participant.gold = data.profile.gold;
          }
          admit();
        } else if(data.type==='state-resync'&&admitted&&this.world.players[conn.peer]) {
          sent.delete(conn.peer);
          atlasWriters.delete(conn.peer);
          announcedAtlasCenters.delete(conn.peer);
        } else if (
          data.type === "action" &&
          data.action &&
          admitted &&
          this.world.players[conn.peer]
        ) {
          const now = Date.now(),
            rate = this.commands.get(conn.peer);
          if (!rate || now - rate.time > 1000)
            this.commands.set(conn.peer, { time: now, count: 1 });
          else if (++rate.count > 24) return;
          if(this.publishedBuild){if(this.publishedBuildAction(conn.peer,data.action))this.emit();return;}
          if(data.action.type==='code-lab'&&data.action.command==='submit'&&!canReceiveLabSubmissions(this.world))return;
          if(data.action.type==='voxel-earth-warp'&&this.world.earthProject){void this.goToEarth(data.action.x,data.action.z,conn.peer).catch(()=>{});return;}
          if (applyAction(this.world, conn.peer, data.action)) this.emit();
        }
      });
      const drop = () => {
        clearTimeout(handshake);
        if(this.connections.get(conn.peer)!==conn)return;
        this.admittedPeers.delete(conn);
        this.pendingInviteNames.delete(conn.peer);
        this.connections.delete(conn.peer);
        sent.delete(conn.peer);
        atlasWriters.delete(conn.peer);
        announcedAtlasCenters.delete(conn.peer);
        this.commands.delete(conn.peer);
        if (this.world&&admitted&&!left&&!this.closed) {
          const player=this.world.players[conn.peer];
          if(player&&(this.world.started||this.publishedBuild)&&!this.world.ended){
            const now=Date.now();
            suspendCodeLabPlayer(this.world,conn.peer,now);
            const resume=structuredClone(player);
            delete resume.duelId;delete resume.dungeonId;resume.team=null;
            this.peerReservations.set(conn.peer,{player:resume,expires:now+PEER_REJOIN_MS});
          }
          this.editPublishedBuild({type:'disconnect',id:conn.peer});
          removePlayer(this.world, conn.peer);
          if(this.publishedBuild)this.pushPublishedBuildStatus();else this.emit();
        }
      };
      conn.on("close", drop);
      conn.on("error", drop);
    });
    const residentCache=new Map<string,CreatedResident>();
    const heroCache=new Map<string,World['players'][string]['hero']>();
    const labSent=new WeakMap<DataConnection,CodeLabReport>();
    const labCopiesSent=new WeakMap<DataConnection,WeakSet<SavedController|LabSubmission>>();
    const sendLabCopies=(world:World)=>{
      for(const conn of this.connections.values()){
        if(!this.admittedPeers.has(conn)||!conn.open||!world.players[conn.peer]||conn.dataChannel.bufferedAmount>131072||sent.get(conn.peer)!==world.revision)continue;
        let sentCopies=labCopiesSent.get(conn);
        if(!sentCopies){sentCopies=new WeakSet();labCopiesSent.set(conn,sentCopies);}
        const controller=saveControllerPrograms(world,conn.peer).find(item=>!sentCopies.has(item));
        const submission=Array.from(codeLabSubmissionCopies(world,conn.peer)??[]).find(item=>!sentCopies.has(item));
        if(controller){conn.send({type:'code-lab-copy',controller});sentCopies.add(controller);}
        if(submission){conn.send({type:'code-lab-copy',submission});sentCopies.add(submission);}
      }
    };
    this.timer = setInterval(() => {
      if (!this.world) return;
      this.centerAtlas();
      for(const [id,entry] of this.peerReservations)if(entry.expires<Date.now())this.peerReservations.delete(id);
      if(this.publishedBuild){
        const before=this.publishedBuild.lifecycle;
        const next=advanceOnlineRoom(before,Date.now());
        this.publishedBuild.lifecycle=next;
        if(next.occupants.length!==before.occupants.length)this.pushPublishedBuildStatus();
      }
      advanceWorld(this.world);
      this.publishCodeLab(codeLabReport(this.world,this.selfId));
      for(const conn of this.connections.values()){
        if(!this.admittedPeers.has(conn)||!conn.open||!this.world.players[conn.peer]||conn.dataChannel.bufferedAmount>131072)continue;
        const report=codeLabReport(this.world,conn.peer);
        if(labSent.get(conn)!==report){
          conn.send(report?{type:'code-lab-report',report}:{type:'code-lab-report'});
          if(report)labSent.set(conn,report);
          else labSent.delete(conn);
        }
      }
      const revision=this.world.revision;
      if(revision===this.lastRevision&&[...this.connections.values()].every(conn=>!this.admittedPeers.has(conn)||
        !conn.open||!this.world?.players[conn.peer]||sent.get(conn.peer)===revision)){
        for(const conn of this.connections.values())if(this.admittedPeers.has(conn)&&conn.open)sendAtlas(conn);
        sendLabCopies(this.world);
        return;
      }
      this.lastRevision = this.world.revision;
      this.emit();
      const { tiles, ...rest } = this.world;
      const heroes:Record<string,World['players'][string]['hero']|null>={};
      for(const p of Object.values(this.world.players))if(heroCache.get(p.id)!==p.hero){heroes[p.id]=p.hero||null;heroCache.set(p.id,p.hero);}
      for(const id of heroCache.keys())if(!this.world.players[id])heroCache.delete(id);
      const residents=changedResidentAssets(this.world,residentCache);
      const state=stripResidentAssets({...rest,players:Object.fromEntries(Object.entries(rest.players).map(([id,p])=>{const {hero,...player}=p;return [id,player];}))});
      const delta=deltas.capture(state);
      for(const conn of this.connections.values()){
        if(!this.admittedPeers.has(conn)||!conn.open||!this.world.players[conn.peer])continue;
        if(residents.length)conn.send({type:'resident-assets',residents});
        if(Object.keys(heroes).length)conn.send({type:'heroes',heroes});
        if(conn.dataChannel.bufferedAmount>131072)continue;
        const center=atlasCenter(conn.peer);
        const alreadyAnnounced=!!center&&announcedAtlasCenters.get(conn.peer)===center;
        // Give the already announced neighborhood bandwidth before the next large party snapshot.
        if(alreadyAnnounced)sendAtlas(conn);
        if(sent.get(conn.peer)!==revision){
          conn.send(delta&&sent.get(conn.peer)===delta.base?delta:{type:'state',state});
          sent.set(conn.peer,revision);
          if(center)announcedAtlasCenters.set(conn.peer,center);
        }
        if(!alreadyAnnounced)sendAtlas(conn);
      }
      sendLabCopies(this.world);
    }, 250);
    this.emit();
  }
  async join(code: string, name: string) {
    const address=roomAddress(code,this.transport);this.transport=address.transport;this.code=address.code;
    if (!/^[A-Z0-9]{6}$/.test(this.code))
      throw new Error("6桁の数字の招待コードを入力してください。");
    if(this.transport==='server'){await this.connectServer({code:this.code,name});return;}
    await this.connectPeerGuest(name);
  }

  private pendingInviteNames = new Map<string, string>();
  async prepareInviteJoin(
    code: string,
    name: string,
    onSetup: (setup: RpgAdventureSetup) => void,
  ) {
    const address=roomAddress(code,this.transport);this.transport=address.transport;this.code=address.code;
    if (!/^[A-Z0-9]{6}$/.test(this.code))
      throw new Error("6桁の数字の招待コードを入力してください。");
    if(this.transport==='server'){await this.connectServer({code:this.code,name,prepare:true},onSetup);return;}
    await this.connectPeerGuest(name,onSetup);
  }

  private async connectPeerGuest(name:string,onSetup?:(setup:RpgAdventureSetup)=>void,resume=false) {
    if(!resume)this.peerSecret=hex(crypto.getRandomValues(new Uint8Array(32)));
    const peer=resume?this.peer:await this.open(await peerIdentity(this.peerSecret));
    if(!peer||peer.destroyed||peer.disconnected||this.closed)throw new Error('接続サービスから切断されました。');
    if(!resume)this.selfId=peer.id;
    const target='learning-rogue-rpg-'+this.code;
    const conn=peer.connect(target,{reliable:true});
    if(!conn)throw new Error('部屋への接続に失敗しました。');
    this.connections.set('host',conn);
    await new Promise<void>((resolve,reject)=>{
      let settled=false,active=false;
      const finish=(error?:Error)=>{
        clearTimeout(timer);
        if(settled)return;
        settled=true;
        if(error)reject(error);else resolve();
      };
      const timer=setTimeout(()=>{
        finish(new Error('部屋が見つからないか、接続できません。ホストとコードを確認してください。'));
        conn.close();
      },resume?2300:15_000);
      const lost=()=>{
        if(this.connections.get('host')!==conn)return;
        this.connections.delete('host');
        finish(new Error('ホストとの接続が途切れました。'));
        if(this.closed||this.host)return;
        if(active&&this.world&&!this.world.ended)void this.recoverPeerHost();
        else if(!resume)this.status('ホストとの接続が途切れました。');
      };
      conn.on('open',()=>conn.send(resume
        ? {type:'resume',version:RPG_PROTOCOL_VERSION,earthWorld:1,earthAtlas:2,creativeScenario:1,createBuild:1,seed:this.world?.seed,credential:this.peerSecret}
        : {type:'hello',version:RPG_PROTOCOL_VERSION,earthWorld:1,earthAtlas:2,creativeScenario:1,createBuild:1,name:name.slice(0,16),credential:this.peerSecret,...(onSetup?{admission:'prepare'}:{})}));
      conn.on('data',(raw:unknown)=>{
        if(!raw||typeof raw!=='object'||this.connections.get('host')!==conn)return;
        if(this.sessionEnd.receive(raw)||this.receiveDungeon(raw))return;
        const data=raw as {type:string;world?:WireWorld;setup?:unknown;message?:string;publishedBuild?:OnlineRoomSummary;summary?:OnlineRoomSummary;ready?:boolean};
        if(data.type==='error'){
          const error=new Error(data.message??'通信エラー');
          finish(error);
          if(!resume)this.status(error.message);
          conn.close();
          return;
        }
        if(data.type==='lobby'&&onSetup){
          const setup=normalizeRpgAdventureSetup(data.setup);
          if(!setup){finish(new Error('ホストの冒険設定を読み込めませんでした。'));return;}
          if(data.publishedBuild)this.guestBuild={summary:data.publishedBuild,ready:false};
          onSetup(setup);finish();return;
        }
        if(data.type==='init'){
          if(!data.world?.nativeMode||!data.world.players[this.selfId]||resume&&data.world.seed!==this.world?.seed){
            finish(new Error('冒険の状態を復元できませんでした。'));conn.close();return;
          }
          const current=this.world;
          this.world=unpackWorld(data.world);
          this.guestBuild=data.publishedBuild?{summary:data.publishedBuild,ready:data.ready===true}:undefined;
          this.setPeerLabScope(current,this.world);
          this.publishCodeLab(undefined);
          active=true;
          this.emit();
          if(resume)this.status('');
          finish();
          return;
        }
        if(!active)return;
        if(data.type==='published-build-status'){
          if(this.guestBuild&&data.summary){this.guestBuild={summary:data.summary,ready:data.ready===true};this.emit();}
          return;
        }
        if(this.receiveResidentAssets(data)||this.receiveHeroAssets(data)||this.receiveCodeLab(data)||this.receiveLabCopy(data)||this.receiveAtlas(data))return;
        this.receiveSharedWorld(data,()=>conn.send({type:'state-resync'}));
      });
      conn.on('close',lost);
      conn.on('error',lost);
    });
  }

  private async recoverPeerHost() {
    if(this.closed||this.host||this.reconnecting||!this.world)return;
    const snapshot=this.world, former=snapshot.hostId??'learning-rogue-rpg-'+this.code;
    const candidates=Object.values(snapshot.players).filter(player=>player.id!==former&&!player.spectator)
      .map(player=>player.id).sort();
    const substitute=snapshot.codeLabClass?.substitute;
    const priority=substitute&&candidates.includes(substitute)?substitute:undefined;
    // Custom rules stay with the original authority; a guest may reconnect but
    // cannot take over the room from an independently modified replica.
    const rank=snapshot.creativeScenario||this.guestBuild?-1:candidates.indexOf(this.selfId), started=Date.now();
    this.reconnecting=true;
    this.status('接続を復旧しています。');
    try {
      while(!this.closed&&Date.now()-started<35_000){
        const earliest=priority===this.selfId?1100:1100+rank*180+(priority?3000:0);
        if(rank>=0&&Date.now()-started>=earliest){
          // The signaling service grants the public room ID to just one live peer.
          const replacement=await this.open('learning-rogue-rpg-'+this.code,2400,true).catch(()=>null);
          if(replacement&&!this.closed){
            const previous=this.peer;
            this.peer=replacement;
            this.host=true;
            removePlayer(snapshot,former);
            snapshot.hostId=this.selfId;
            snapshot.revision++;
            this.world=snapshot;
            if(snapshot.earthProject){
              const local=this.receivedAtlas;
              const stream=await this.openAtlas(snapshot.earthProject).catch(()=>undefined);
              if(stream&&local)for(const chunk of local.values())stream.chunks.put(chunk);
              if(stream){attachEarthChunks(snapshot,stream.chunks);this.centerAtlas();}
            }
            restoreCodeLab(snapshot);
            restoreControllerPrograms(snapshot,this.selfId,[...this.labControllerCopies.values()].map(copy=>copy.record));
            restoreLabSubmissions(snapshot,this.selfId,this.labSubmissionCopies.values());
            this.labSubmissionCopies.clear();
            this.publishCodeLab(undefined);
            previous?.destroy();
            this.listenAsPeerHost(replacement);
            this.status('');
            return;
          }
          replacement?.destroy();
        }
        try {
          if(this.peer?.disconnected&&!this.peer.destroyed){
            await new Promise<void>(resolve=>{
              const old=this.peer!;
              const ready=()=>{clearTimeout(timeout);old.off('open',ready);resolve();};
              const timeout=setTimeout(ready,650);
              old.on('open',ready);old.reconnect();
            });
          }
          await this.connectPeerGuest('',undefined,true);
          return;
        } catch {
          if(!this.closed)await new Promise(resolve=>setTimeout(resolve,320));
        }
      }
      if(!this.closed)this.status('部屋に再接続できませんでした。招待から入り直してください。');
    } finally {this.reconnecting=false;}
  }
  enterWorld(profile: NativeProfile) {
    if (this.closed) return;
    if(this.serverConnection){this.serverSend({type:'enter',profile});return;}
    this.connections.get("host")?.send(this.guestBuild?{type:"enter"}:{type:"enter",profile});
  }
  setSpectator(enabled: boolean) {
    if (this.closed || !this.host || !this.world || this.world.started || this.publishedBuild) return;
    if (this.serverConnection) { this.serverSend({ type: 'spectator', enabled }); return; }
    if (setSpectator(this.world, this.selfId, enabled)) this.emit();
  }
  isLocalRoadVehicleWorld(){return !this.closed&&this.host&&!this.code&&!this.peer&&!this.serverConnection&&!!this.world?.earthProject&&this.world.creative===true&&Object.keys(this.world.players).length===1;}
  roadVehicleCommand(command:RoadVehicleCommand,now=Date.now()){
    const w=this.world,p=w?.players[this.selfId];
    if(!w||!p||!this.isLocalRoadVehicleWorld())return false;
    if(!localRoadVehicleCommand(w,p,command,now))return false;
    this.centerAtlas();this.emit();return true;
  }
  tickRoadVehicleDrive(throttle:number,steer:number,brake:boolean,now=Date.now()){
    const w=this.world,p=w?.players[this.selfId];
    if(!w||!p||!this.isLocalRoadVehicleWorld())return false;
    const tileX=p.x,tileZ=p.y;
    if(!tickRoadVehicleDrive(w,p,throttle,steer,brake,now))return false;
    if(tileX!==p.x||tileZ!==p.y)this.centerAtlas();
    this.emit();return true;
  }
  stopRoadVehicleDrive(){stopRoadVehicleDrive(this.world?.roadVehicle);}
  send(action: Action) {
    if (this.closed) return;
    if(this.serverConnection){this.serverSend({type:'action',action});return;}
    if(this.guestBuild&&(!this.world||!isOnlineBuildActionType(action.type)))return;
    if(this.host&&this.publishedBuild){
      const changed=this.publishedBuildAction(this.selfId,action);
      if(action.type==='rpg-start'){
        if(!changed)this.status('必要な人数がそろい、全員が準備できたら開始できます。');
      }else if(changed)this.emit();
      return;
    }
    if(action.type==='code-lab'&&this.world){
      if(action.command==='submit'&&!canReceiveLabSubmissions(this.world))return;
      if(action.command==='controller-start'||action.command==='controller-export'){
        const saved=this.labControllerCopies.get(action.id);
        if(saved&&saved.authority!==this.world.hostId)action={...action,recovery:saved.record};
      }
    }
    if (this.host && this.world) {
      const revision=this.world.revision;
      const p=this.world.players[this.selfId];
      if(!p||!this.isLocalRoadVehicleWorld()||!routeLocalRoadVehicleAction(this.world,p,action,Date.now()))applyAction(this.world, this.selfId, action);
      this.publishCodeLab(codeLabReport(this.world,this.selfId));
      if(this.world.revision!==revision)this.emit();
    } else this.connections.get("host")?.send({ type: "action", action });
  }
  close(results = true) {
    if (this.closed) return;
    if (results && !this.publishedBuild && this.host && this.code && this.sessionEnd.end(this.world ? sessionResult('rpg', this.world) : null, this.serverConnection,
      packet => sendFinalResult([...this.connections.values()].filter(conn=>this.admittedPeers.has(conn)), packet, true))) return;
    const publishedGuest=!!this.guestBuild;
    this.closed = true;
    this.publishedBuild=undefined;this.guestBuild=undefined;
    clearTimeout(this.atlasTimer);
    this.atlas?.close();
    this.receivedAtlas=undefined;
    const host=this.connections.get('host');
    const deferPeerClose=publishedGuest&&!this.host&&!!host?.open;
    if(deferPeerClose&&host){
      // Let the authority release the seat before tearing down the only channel
      // that carries the explicit leave. A lost packet still has a short bound.
      const peer=this.peer;
      const release=()=>{
        clearTimeout(deadline);
        host.off('data',ack);host.off('close',release);
        host.close();peer?.destroy();
      };
      const ack=(raw:unknown)=>{
        if(raw&&typeof raw==='object'&&(raw as {type?:unknown}).type==='published-build-left')release();
      };
      const deadline=setTimeout(release,500);
      host.on('data',ack);host.on('close',release);
      host.send({type:'leave'});
    }else if(!this.host&&host?.open)host.send({type:'leave'});
    this.hostingCandidate?.destroy();this.hostingCandidate=null;
    this.serverConnection?.close();
    this.serverSocket?.close();this.serverSocket=null;
    if (this.timer) clearInterval(this.timer);
    this.connections.forEach((c)=>{if(!deferPeerClose||c!==host)c.close();});
    this.connections.clear();
    this.pendingInviteNames.clear();
    this.peerReservations.clear();
    if(!deferPeerClose)this.peer?.destroy();
    this.world = null;
    this.heroAssets.clear();this.residentAssets.clear();
    this.labControllerCopies.clear();this.labSubmissionCopies.clear();
    this.peerSecret='';
  }
}
