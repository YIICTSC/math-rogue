/** Independent story; position and atomic save are enforced at the call site. */
export type MarshQuestState={route:'bell'|'light';phase:'started'|'proof'|'done'};
export type MarshQuestSite='tower'|'pier'|'ford';
export type MarshQuestAction='bell'|'light'|'investigate'|'finish';
export const MARSH_QUEST_SITES={tower:{x:0,z:-12},pier:{x:-38,z:-23},ford:{x:-11,z:-44.91}} as const;
export const MARSH_QUEST_REWARD=12;
export function normalizeMarshQuest(raw:unknown):MarshQuestState|undefined {
 if(!raw||typeof raw!=='object')return;
 const {route,phase}=raw as Record<string,unknown>;
 if((route==='bell'||route==='light')&&(phase==='started'||phase==='proof'||phase==='done'))return {route,phase};
}
export function marshQuestTarget(state:MarshQuestState|undefined):MarshQuestSite|null {
 if(!state)return 'tower';
 if(state.phase==='done')return null;
 if(state.route==='bell')return state.phase==='started'?'pier':'tower';
 return state.phase==='started'?'ford':'pier';
}
export function actMarshQuest(state:MarshQuestState|undefined,site:MarshQuestSite,action:MarshQuestAction):{state:MarshQuestState;reward:number}|null {
 if(marshQuestTarget(state)!==site)return null;
 if(!state)return action==='bell'||action==='light'?{state:{route:action,phase:'started'},reward:0}:null;
 if(state.phase==='started'&&action==='investigate')return {state:{...state,phase:'proof'},reward:0};
 if(state.phase==='proof'&&action==='finish')return {state:{...state,phase:'done'},reward:MARSH_QUEST_REWARD};
 return null;
}
type Words=readonly [string,string,string];
export const marshQuestWords=(copy:Words,lang:string)=>copy[lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0];
export const marshQuestCopy={
 title:['潮を知らせる灯と鐘','A Light and Bell for the Tide','しおを しらせる ひと かね'],
 sites:{tower:['潮鐘の塔','Tidebell Tower','しおがねの とう'],pier:['月葦の桟橋','Moonreed Pier','つきあしの さんばし'],ford:['浅瀬の北岸','North bank of the ford','あさせの きたぎし']},
 offer:[
  '潮を告げる鐘の鳴り子が外れ、桟橋まで流された。鐘を直すか、音が届きにくい場所にも見える合図灯を使うか。どちらか一つを選ぼう。',
  'The bell clapper broke loose and washed up by the pier. Restore the bell, or set a signal light where the bell is hard to hear. Choose one.',
  'しおを しらせる かねの ならしぼうが さんばしまで ながれたよ。かねを なおすか、ひかりで しらせるか、ひとつ えらぼう。',
 ],
 choices:{bell:['塔の鐘を直す','Restore the bell','とうの かねを なおす'],light:['桟橋に合図灯をともす','Light the pier signal','さんばしの あいずの ひを ともす']},
 objective:{
  bell:{
   started:['月葦の桟橋で、流れ着いた鐘の鳴り子を探そう。','Look for the washed-up clapper at Moonreed Pier.','つきあしの さんばしで、ながれついた ならしぼうを さがそう。'],
   proof:['鳴り子を潮鐘の塔へ持ち帰ろう。','Bring the clapper back to Tidebell Tower.','ならしぼうを しおがねの とうへ もちかえろう。'],
   done:['潮鐘が鳴り、湿原に潮の変わり目を知らせる音が戻った。','The tidebell rings again, carrying news of the turning tide across the marsh.','しおがねが なり、しおの かわりめを しらせる おとが もどったよ。'],
  },
  light:{
   started:['葦灯の浅瀬の北岸で、昔の灯りの合図を確かめよう。','Check the old lamp signals on the north bank of Reedlight Ford.','あしあかりの あさせの きたぎしで、むかしの ひかりの あいずを しらべよう。'],
   proof:['月葦の桟橋で、覚えた合図どおりに灯りをともそう。','Use the signal you learned to light the lamp at Moonreed Pier.','つきあしの さんばしで、おぼえた あいずの とおりに ひを ともそう。'],
   done:['桟橋の灯りが潮の変わり目を告げる。遠くからも、葦の向こうに合図が見える。','The pier’s lamp signals the turning tide, its light visible beyond the reeds.','さんばしの ひかりが しおの かわりめを しらせる。あしの むこうからも みえるよ。'],
  },
 },
 action:{bell:{started:['鳴り子を拾う','Recover the clapper','ならしぼうを ひろう'],proof:['鳴り子を取り付ける','Refit the clapper','ならしぼうを とりつける']},light:{started:['合図を確かめる','Read the signals','あいずを たしかめる'],proof:['合図灯をともす','Light the signal','あいずの ひを ともす']}},
 close:['閉じる','Close','とじる'],
 saveFailed:['保存できなかったため、依頼は進んでいません。','Could not save. Your quest has not advanced.','ほぞん できなかったため、おねがいは すすんで いません。'],
 reward:['報酬：12コイン','Reward: 12 coins','ごほうび：12コイン'],
} as const;
