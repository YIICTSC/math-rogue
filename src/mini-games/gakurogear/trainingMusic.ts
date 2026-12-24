// Local score routing for GAKURO VR training; no game simulation or online rules.
export type VrMusicScreen='title'|'avatar'|'lesson'|'lobby'|'training'|'royale'|'quiz'|'clear'|'fail';
export const VR_TRAINING_ACE_CUES={
 '01-title':'仮想訓練への入口',
 '02-lobby':'装備・ロビー',
 '03-stealth':'架空ステルス訓練',
 '04-advanced':'高難度訓練',
 '05-survival':'サバイバル',
 '06-study':'学習',
 '07-success':'成功',
 '08-retry':'再挑戦',
} as const;
export type VrTrainingCue=keyof typeof VR_TRAINING_ACE_CUES;
export function vrTrainingAsset(cue:VrTrainingCue){return `bgm-new/vr-training/ace/${cue}.mp3` as const;}
export function vrTrainingCue(screen:VrMusicScreen,mission=1):VrTrainingCue {
 switch(screen){
  case 'title':return '01-title';
  case 'avatar':case 'lobby':return '02-lobby';
  // The existing 100-stage menu explicitly labels stages 61–100 as HARD/EXPERT.
  case 'training':return mission>=61?'04-advanced':'03-stealth';
  case 'royale':return '05-survival';
  case 'lesson':case 'quiz':return '06-study';
  case 'clear':return '07-success';
  case 'fail':return '08-retry';
 }
}
// The title component's OLD routes stay as before. These are only NEW cue
// refinements for its real setup, invite and party-game screen branches.
export function vrTitleCue(entry:string,editing:boolean,invited:boolean,world?:{mode:string;phase:string;hasWinner:boolean}|null):VrTrainingCue|undefined {
 if(editing)return '02-lobby';
 if(entry==='lesson')return '06-study';
 if(world?.mode==='bomb'&&world.phase!=='lobby')return world.phase==='result'?(world.hasWinner?'07-success':'08-retry'):'05-survival';
 if(invited||['setup','soloSetup','join','online','soloBattle'].includes(entry))return '02-lobby';
 return undefined;
}
