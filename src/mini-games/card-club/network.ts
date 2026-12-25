import { PeerTableRoom, type TableProfile } from '../shared/PeerTableRoom';
import { ClubSession, type ClubPacket } from './session';
import type { LadderOptions } from './ladderOptions';
import type { Action } from './model';
import type { GameId } from './catalog';
import { CARD_CLUB_ROOM_CAPACITY } from './lobbyGames';
import {practiceId,validPracticeState,type PracticeSnapshot} from './practiceSave';

export class CardClubRoom extends PeerTableRoom<ClubPacket, Action, ClubSession> {
  practiceCheckpointId:string|null=null;
  constructor(update: (packet: ClubPacket) => void, status: (message: string) => void) {
    super(
      {
        namespace: 'learning-card-club',
        protocol: 6,
        seats: CARD_CLUB_ROOM_CAPACITY,
        revision: (packet) => (packet?.phase === 'game' ? packet.view.revision : -1),
        live: (packet) => packet?.phase === 'game' && packet.view.phase !== 'result',
      },
      update,
      status,
    );
  }
  protected makeSession(emit: (id: string, packet: ClubPacket) => void) {
    return new ClubSession(this.selfId, this.code, emit);
  }
  configure(game: GameId, count: number, options?: Partial<LadderOptions>) {
    if (this.host) this.session?.configure(game, count, options);
  }
  start(opponent?: TableProfile) {
    if (this.host&&this.session?.start(crypto.getRandomValues(new Uint32Array(1))[0],this.code?undefined:opponent)&&!this.code&&!opponent) this.practiceCheckpointId=practiceId();
  }
  snapshotPractice():PracticeSnapshot|undefined {
    const state=this.session?.state,id=this.practiceCheckpointId;
    if(!this.host||this.code||!id||!state||state.phase==='result'||!validPracticeState(state))return;
    return {version:1,id,savedAt:Date.now(),state:JSON.parse(JSON.stringify(state))};
  }
  resumePractice(snapshot:PracticeSnapshot):boolean {
    if(this.code||this.session||!validPracticeState(snapshot.state))return false;
    const {name,hero}=snapshot.state.players[0];this.practice({name,hero});
    this.practiceCheckpointId=snapshot.id;
    return (this.session as ClubSession|null)?.restorePractice(snapshot.state)??false;
  }
  rematch() {
    if (this.host) this.session?.rematch();
    this.practiceCheckpointId=null;
  }
  finish() {
    if (this.host) this.session?.finish();
  }
}
