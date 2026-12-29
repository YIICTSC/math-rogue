// Oral histories are local, not the underground inscription/archive quest.
// The researcher and workshop already exist and their real schedules remain
// authoritative. No new map, items, audio, or repeatable production reward.
import {BIOMES,type Biome,type Text} from './content';
import {cityInteriorLayout,interiorDistance,interiorRoute,INTERIOR_ENTRY,isCityVenue,type CityVenue} from './cityVenueModel';
import {outpostAtWorker,outpostStatus,OUTPOSTS} from './roadsideOutposts';
import {addressKey,dayAt,residentsAt,residentRoutine,townAt,type Address} from './world';
import {advance,note,type Adventure} from './state';
import {changeStanding} from './factions';

type Tale={title:Text;opening:Text;evidenceTitle:Text;evidence:Text;archive:Text;practice:Text;archiveEnding:Text;practiceEnding:Text};
export const REGIONAL_STORIES={
 academy:{
  title:['鐘を渡した夜','The night the bell crossed town','かねを わたした よる'],
  opening:['昔、霧で鐘楼の合図が届かない夜があった。灯油小屋の古い真鍮札を読めば、学び手たちがどう家路を照らしたか分かるはず。','One foggy night the bell could not reach the streets. Read the brass tally at the lamp-oil shed to discover how the learners lit the way home.','むかし、きりで かねが とどかない よるが あった。とうゆごやの ふるい ふだを よめば、どう いえじを てらしたか わかるよ。'],
  evidenceTitle:['四つの窓の真鍮札','Brass tally of four windows','よっつの まどの ふだ'],
  evidence:['札に四つの窓と、最後の灯りを消した人の名が刻まれている。一斉に灯りを消さず、次の家の灯りまで待った証だ。','Four windows and the last lamplighter’s name are engraved here. Each household kept its light on until the next was lit.','よっつの まどと、さいごに あかりを けした ひとの なまえ。つぎの いえに あかりが つくまで まった きろくだ。'],
  archive:['灯りをつないだ人の名前を残す','Preserve the lamplighters’ names','あかりを つないだ ひとの なまえを のこす'],
  practice:['今の夜道にも灯りをつなぐ','Carry the light onto today’s roads','いまの よみちにも あかりを つなぐ'],
  archiveEnding:['閲覧棚に全員の名前が並んだ。鐘楼の物語は一人の英雄ではなく、隣人たちのものになった。','Every name is now in the reading room. The bell story belongs to the neighbors, not a single hero.','ほんだなに みんなの なまえが のった。かねの おはなしは となりびと みんなの ものだ。'],
  practiceEnding:['灯油小屋と帰路の家々が灯りの当番を復活させた。番人は旅人用の灯油を二つ届けてくれた。','The households and lamp shed restored the watch. The keeper sent two portions of lamp oil for travelers.','とうゆごやと いえで あかりの とうばんが ふっかつ。たびびとへ とうゆが ふたつ とどいた。'],
 },
 grove:{
  title:['種籠の約束','The promise of the seed basket','たねかごの やくそく'],
  opening:['樹林が乾いた年、最後の種を分けた家々がいた。薬草乾燥所に古い籠の編み目を読み取れると聞いた。','In the dry year, families shared their last seeds. An old basket pattern still survives at the herb-drying shed.','もりが かわいた とし、さいごの たねを わけた いえが あった。やくそうごやに ふるい かごの もようが あるよ。'],
  evidenceTitle:['名のない編み目','The nameless weave','なまえのない あみめ'],
  evidence:['籠には家ごとに違う編み目と、空の区画が一つ。種を持たない新しい家のために空けていた場所だ。','The weave marks each household and leaves one empty square: a place reserved for a new family with no seed.','いえごとに ちがう あみめと、ひとつの あき。たねの ない あたらしい いえの ために あけていた。'],
  archive:['空の区画の由来を記録する','Record why the square was empty','あきの しかくの わけを きろくする'],
  practice:['新しい家への分け合いを継ぐ','Continue sharing with new households','あたらしい いえにも わける'],
  archiveEnding:['学び手は籠の図を記録し、名のない人も町を支えたと語る展示を始めた。','The reader exhibits the basket diagram and tells how even unnamed people sustained the village.','あみめの ずが かざられた。なまえの ない ひとも まちを ささえたと つたえる。'],
  practiceEnding:['乾燥所に共有籠が戻った。育て手と番人が薬草を分け、旅人へ回復薬を二つ託した。','A shared basket returned to the drying shed. Growers and the keeper sent two tonics for travelers.','ごやに みんなの かごが もどった。やくそうを わけ、たびびとへ かいふくやくを ふたつ。'],
 },
 coast:{
  title:['潮の余白','Room for the late boat','しおの よはく'],
  opening:['古い港の配給帳には、まだ帰港していない船にも食事を残した印があるという。海辺の保存食小屋でその印を確かめたい。','An old harbor ration book marks meals saved for boats still at sea. Look for those marks at the shore provisions shed.','みなとの ふるい ちょうめんに、かえっていない ふねの ごはんを のこした しるしが ある。うみべの ごやで みてみよう。'],
  evidenceTitle:['濡れた配給板','Salt-stained ration board','しおの ついた はいきゅうばん'],
  evidence:['板の右端に潮の印と「あと二つ」の記号。満潮で帰れない船には、名を書かず温かい弁当を取り置いていた。','Tide marks and “two more” appear at the edge. Warm meals were set aside anonymously for boats delayed by high tide.','ばんの はしに しおの しるしと「あと ふたつ」。みちしおで かえれない ふねの ために ごはんを のこした。'],
  archive:['配給板の記録を公開する','Share the ration-board story','はいきゅうばんの きろくを こうかいする'],
  practice:['遅い帰港の分を残す習慣を戻す','Restore the late-boat meal tradition','おそい ふねの ごはんを のこす'],
  archiveEnding:['交易所の掲示に板の写しが加わり、誰も知らなかった港の助け合いが語られるようになった。','A copy of the board was posted at the trading post; the harbor’s quiet generosity is now remembered.','こうえきじょに ばんの うつしが でた。みなとの たすけあいが つたわった。'],
  practiceEnding:['保存食小屋に夕方の取り置き籠が戻った。番人が旅支度用の弁当を二つ届けてくれた。','The provisions shed restored its evening reserve basket. The keeper sent two hot meals for your next journey.','ごやに ゆうがたの とりおきかごが もどった。たびへ むけて べんとうが ふたつ とどいた。'],
 },
 alpine:{
  title:['峠の手入れ帳','The pass repair ledger','とうげの ていれちょう'],
  opening:['雪で道が閉じる前、工匠は旅人の壊れた道具を直して避難を助けた。道具修繕所に当時の小さな記録板が残る。','Before snow closed the pass, repairers helped travelers reach shelter by mending their tools. A small record board survives in the kit workshop.','ゆきで みちが しまるまえ、こわれた どうぐを なおして たびびとを たすけた。しゅうぜんごやに きろくばんが ある。'],
  evidenceTitle:['欠けた道具の見本板','Board of missing tools','かけた どうぐの みほんばん'],
  evidence:['見本板に欠けた道具の形が並び、途中で一つだけ違う刻印。戻らなかった道具の持ち主を探した人たちの印だ。','Tool outlines fill the board, with one unusual mark for the people who searched for the owner of a lost kit.','みほんばんに どうぐの かたち。ひとつだけ ちがう しるしは、もちぬしを さがした ひとたちの もの。'],
  archive:['捜索に出た人々の記録を残す','Preserve the searchers’ record','さがした ひとの きろくを のこす'],
  practice:['旅立つ道具の点検帳を復活させる','Revive the departure kit checklist','たびの どうぐの てんけんちょうを もどす'],
  archiveEnding:['修繕所の記録が学び手の展示に加わり、峠で人を待つことの意味が伝えられた。','The workshop record joined the reader’s exhibit, honoring those who waited for travelers on the pass.','しゅうぜんごやの きろくが かざられた。とうげで ひとを まつ いみが つたわった。'],
  practiceEnding:['旅立つ人への点検帳が戻った。工匠は次の探索に使える道具袋を二つ用意してくれた。','The departure checklist returned. The repairer prepared two field kits for your next expedition.','てんけんちょうが もどった。つぎの たんけんに つかう どうぐを ふたつ もらった。'],
 },
 ember:{
  title:['炉守りの交代札','The hearth keeper’s token','ろもりの こうたいふだ'],
  opening:['かつての炉守りは夜の当番を一人に任せなかった。調薬工房に古い交代札が残っているそうだ。','The old hearth keepers never left one person on night duty alone. Their handover token survives at the distillery.','むかしの ろもりは よるの とうばんを ひとりに まかせなかった。ちょうやくごやに ふだが あるそうだ。'],
  evidenceTitle:['二人分の交代札','Token for two keepers','ふたりぶんの こうたいふだ'],
  evidence:['札の両側に別々の家の印があり、中央には休みの印。互いに無理をさせないため、当番を引き継いだ証だ。','Two household marks flank a rest symbol. It records a handover made so neither keeper had to work alone.','ふだの りょうがわに ちがう いえの しるし。まんなかに やすみの しるし。むりを させず こうたいした きろくだ。'],
  archive:['二人ずつ見守った歴史を展示する','Exhibit the history of paired watches','ふたりずつ みまもった れきしを かざる'],
  practice:['今の工房で休みの約束を復活させる','Restore the workshop rest agreement','いまの こうぼうで やすみの やくそくを もどす'],
  archiveEnding:['学び手は交代札を写し、無名の当番たちも工房を守ったことを伝え始めた。','The reader copied the token to honor the unnamed workers who guarded the workshop.','ふだの うつしが のこった。なまえの ない とうばんも こうぼうを まもったと つたえる。'],
  practiceEnding:['工房の休みの約束が掲示された。調薬の番人は旅人用の強い回復薬を二つ届けた。','The workshop posted its rest agreement. The keeper sent two strong tonics for travelers.','やすみの やくそくが かざられた。たびへ むけて つよい かいふくやくが ふたつ。'],
 },
 sky:{
  title:['帰り先の荷札','The tag with a homeward address','かえりさきの にふだ'],
  opening:['空路で荷物が迷った時、昔の運び手は行先だけでなく帰り先も札に書いたという。旅装工房の古い荷札を探そう。','When baggage went astray, old couriers wrote its homeward address as well as its destination. Find the old tag at the packing workshop.','そらの みちで にもつが まよったとき、ゆきさきと かえりさきを ふだに かいた。りょそうごやで さがそう。'],
  evidenceTitle:['両面の荷札','Two-sided baggage tag','りょうめんの にふだ'],
  evidence:['札の片面には空路、もう片面には小さな家と名前。無事に帰れなかった旅人の荷を家族へ戻した記録だ。','One side names a sky route, the other a tiny house and a name. The tag records luggage returned to a traveler’s family.','おもてに そらの みち、うらに ちいさな いえと なまえ。たびびとの にもつを かぞくへ かえした きろくだ。'],
  archive:['家に戻した荷物の物語を残す','Preserve the story of the returned luggage','いえへ かえした にもつの おはなしを のこす'],
  practice:['両面荷札の習慣を旅装工房に戻す','Restore the two-sided tag tradition','りょうめんの にふだを ごやに もどす'],
  archiveEnding:['学び手の展示に荷札の両面が並んだ。空路の歴史は行先だけでなく帰り先も語るようになった。','Both sides are displayed. The sky-route story now remembers the way home as much as the destination.','にふだの おもてと うらが かざられた。そらの おはなしは かえりみちも つたえる。'],
  practiceEnding:['旅装工房が新しい両面札を使い始めた。番人は帰路を備える道具袋を二つ贈った。','The packing workshop began using new two-sided tags. The keeper offered two field kits for your way home.','りょそうごやで あたらしい りょうめんふだが はじまった。かえりみちへの どうぐを ふたつ もらった。'],
 }
} satisfies Record<Biome,Tale>;

export type StoryChoice='archive'|'practice';
export type RegionalStory={place:Address;reader:string;openedAt:number;choice?:StoryChoice;chosenAt?:number;finishedAt?:number};
export type RegionalStoryAction=
 | {type:'regional-story';operation:'start'|'finish';revision:number;resident:string;venue:CityVenue;cell:number}
 | {type:'regional-story';operation:'choose';revision:number;choice:StoryChoice};
export const STORY_REPUTATION=2,STORY_SUPPLIES=2;
export const storyReader=(place:Address)=>residentsAt(place).find(r=>r.role==='reader')!;
const storyHour=(n:number)=>n%24;
export const regionalStory=(s:Adventure)=>s.fieldwork.regionalStories?.[townAt(s.location).biome];
export const storyLocal=(s:Adventure,r:RegionalStory|undefined)=>!!r&&addressKey(r.place)===addressKey(s.location);
export const storyReady=(s:Adventure,r:RegionalStory)=>r.chosenAt!==undefined&&dayAt(s.time)>dayAt(r.chosenAt)&&r.finishedAt===undefined;
export function regionalReaderVenue(s:Adventure):CityVenue|undefined{
 const reader=storyReader(s.location);const index=BIOMES[townAt(s.location).biome].sites.findIndex(site=>site[0]===reader.site[0]);
 return index<0?undefined:`site-${index}`;
}
function localTown(s:Adventure){
 return s.hp>0&&s.fallenAt===null&&!s.delve&&!s.regionExpedition&&!s.journey.expedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.riverTrail&&!s.shelterTrail;
}
function canConsult(s:Adventure,a:Extract<RegionalStoryAction,{operation:'start'|'finish'}>){
 if(!localTown(s)||s.outpostVisit||a.resident!==storyReader(s.location).id||!isCityVenue(a.venue)||a.venue!==regionalReaderVenue(s)||!Number.isInteger(a.cell))return false;
 const layout=cityInteriorLayout(s,a.venue);
 const actor=layout.actors.find(n=>n.staff&&n.resident.id===a.resident);
 return !!actor&&layout.can(a.cell)&&interiorDistance(actor.cell,a.cell)===1&&interiorRoute(layout,INTERIOR_ENTRY,a.cell).length>0;
}
export function regionalStoryAvailable(s:Adventure,operation:'start'|'finish',resident:string,venue:CityVenue,cell:number){
 const r=regionalStory(s);
 return canConsult(s,{type:'regional-story',operation,revision:s.revision,resident,venue,cell})&&(operation==='start'?!r:!!r&&storyLocal(s,r)&&storyReady(s,r));
}
export function canChooseRegionalStory(s:Adventure){
 const r=regionalStory(s),v=s.outpostVisit,q=outpostStatus(s);
 return !!r&&storyLocal(s,r)&&r.choice===undefined&&s.time>=r.openedAt+1&&localTown(s)&&!!v&&addressKey(v.place)===addressKey(s.location)&&v.cell===q.site&&v.room!==undefined&&outpostAtWorker(v.room)&&q.open;
}
export function applyRegionalStory(s:Adventure,a:RegionalStoryAction){
 if(a.revision!==s.revision)return false;
 const biome=townAt(s.location).biome,tale=REGIONAL_STORIES[biome];
 if(a.operation==='start'){
  if(!regionalStoryAvailable(s,'start',a.resident,a.venue,a.cell)||!s.knownTowns[addressKey(s.location)])return false;
  (s.fieldwork.regionalStories??={})[biome]={place:{...s.location},reader:a.resident,openedAt:s.time};
  advance(s,1);note(s,tale.opening,'good');return true;
 }
 if(a.operation==='choose'){
  if(!canChooseRegionalStory(s)||!['archive','practice'].includes(a.choice))return false;
  const r=regionalStory(s)!;r.choice=a.choice;r.chosenAt=s.time;advance(s,1);note(s,a.choice==='archive'?tale.archive:tale.practice,'good');return true;
 }
 if(a.operation!=='finish'||!regionalStoryAvailable(s,'finish',a.resident,a.venue,a.cell))return false;
 const r=regionalStory(s)!;if(r.reader!==a.resident)return false;
 r.finishedAt=s.time;
 if(r.choice==='archive')changeStanding(s,biome,STORY_REPUTATION);
 else s.goods[OUTPOSTS[biome].output]+=STORY_SUPPLIES;
 advance(s,1);note(s,r.choice==='archive'?tale.archiveEnding:tale.practiceEnding,'good');return true;
}
export function validRegionalStories(s:Adventure,validAddress:(p:Address)=>boolean){
 const v=s.fieldwork.regionalStories;if(v===undefined)return true;
 if(!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length)return false;
 const timestamp=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<s.time;
 const readerWorking=(r:RegionalStory,when:number)=>{const routine=residentRoutine(storyReader(r.place),when);return routine.present&&routine.working};
 return Object.entries(v).every(([k,r])=>{
  if(!Object.hasOwn(REGIONAL_STORIES,k)||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(key=>!['place','reader','openedAt','choice','chosenAt','finishedAt'].includes(key))||!r.place||!validAddress(r.place)||townAt(r.place).biome!==k||!s.knownTowns[addressKey(r.place)]||r.reader!==storyReader(r.place).id||!timestamp(r.openedAt)||!readerWorking(r,r.openedAt))return false;
  if(r.choice===undefined)return r.chosenAt===undefined&&r.finishedAt===undefined;
  if(!['archive','practice'].includes(r.choice)||!timestamp(r.chosenAt)||r.chosenAt<=r.openedAt||storyHour(r.chosenAt)<8||storyHour(r.chosenAt)>=18)return false;
  return r.finishedAt===undefined||timestamp(r.finishedAt)&&dayAt(r.finishedAt)>dayAt(r.chosenAt)&&readerWorking(r,r.finishedAt);
 });
}
