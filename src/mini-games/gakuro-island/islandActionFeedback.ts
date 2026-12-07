export type IslandActionCue='wood'|'stone'|'pick'|'dig'|'net'|'cast'|'bite'|'fish'|'dive'|'sea'|'sow'|'water'|'harvest';
export type IslandReward={id:number;name:string;count:number;cue:IslandActionCue};
export const islandRewardIcon:Record<IslandActionCue,string>={
 wood:'🪵',stone:'🪨',pick:'🌿',dig:'🦴',net:'🦋',cast:'🎣',bite:'💧',
 fish:'🐟',dive:'🫧',sea:'🐚',sow:'🌱',water:'💧',harvest:'🌾',
};
