import type {IslandPoint} from './engine';
import {type LodgeGuestId} from './islandLodgeGuests';
import {islandVisitorIds,type IslandVisitorId,type IslandVisitorVisualPose} from './islandVisitorVisual';

export type IslandVisitorSighting=Readonly<{pose:IslandVisitorVisualPose;key:string;shownAt:number}>;
export function islandVisitorTalkTarget(sighting:IslandVisitorSighting|null,player:Readonly<IslandPoint>|undefined,
 key:string|null,now:number,blocked:boolean):IslandVisitorId|null{
 if(blocked||!sighting||!player||!key||sighting.key!==key||!Number.isFinite(now)||
    !Number.isFinite(sighting.shownAt)||now<sighting.shownAt||now-sighting.shownAt>160||
    !islandVisitorIds.includes(sighting.pose.id))return null;
 const dx=player.x-sighting.pose.position.x,dz=player.z-sighting.pose.position.z;
 const cellDistance=Math.abs(Math.round(player.x)-Math.round(sighting.pose.position.x))+
  Math.abs(Math.round(player.z)-Math.round(sighting.pose.position.z));
 return cellDistance<=1&&Math.hypot(dx,dz)<=1.55?sighting.pose.id:null;
}

export const ISLAND_VISITOR_CHATS={
 haru:['宿では、あかりの近くで波の音を聞きながら本を読むのが好き。今日は、島を少し歩いてみるよ。','At the inn, I like reading by a light and listening to the waves. Today I’m taking a short walk around the island.','やどでは、あかりの そばで なみの おとを ききながら ほんを よむのが すき。きょうは しまを すこし あるくよ。'],
 komore:['みどりのそばで休むと、森の散歩を思い出すんだ。この島にも、すてきな木陰がありそうだね。','Resting among green leaves reminds me of my walks in the forest. This island looks like it has lovely shady spots too.','みどりの そばで やすむと、もりの さんぽを おもいだすよ。この しまにも、すてきな こかげが ありそうだね。'],
 minamo:['島で見つけた色を絵はがきに描くんだ。宿のランプのそばで、海の青を描いてみたいな。','I draw the colors I find on the island on postcards. I’d like to paint the sea’s blue by the inn’s lamp.','しまで みつけた いろを えはがきに かくんだ。やどの ランプの そばで、うみの あおを かいてみたいな。'],
} as const satisfies Record<LodgeGuestId,readonly [string,string,string]>;
