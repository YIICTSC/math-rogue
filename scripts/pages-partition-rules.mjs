// Read-only catalog rules from exact audit 131af2ee9113bdabe7b9cab2bd05dd0cc6db9593; do not use for deployment.
export const candidateGroups = {
  campaignCharacters: ['sprites/high-school/', 'sprites/magic/', 'sfx/magic-event-voices/', 'sfx/high-school-voices/', 'sfx/enemy-voices-vacation/'],
  optionalPresentations: ['sprites/endings/', 'sprites/endless-endings/', 'sprites/lantern-war/', 'sprites/dialogue/', 'sprites/point-exchange/', 'sfx/lantern-war/'],
  modeMedia: ['sprites/rpg/', 'sprites/dungeons', 'sprites/star-tide/', 'sprites/paper-plane/', 'sprites/kocho/', 'sprites/flight-school/', 'sprites/school-adventure/', 'sprites/go-home-dash/', 'sprites/academy-sports/', 'sprites/pixel-rpg/', 'sprites/sports-cutins/', 'models/', 'card-illustrations/', 'sfx/dungeons', 'sfx/paper-plane-voices/', 'sfx/kocho', 'sfx/star-tide/', 'sfx/flight-radio/', 'sfx/sports/'],
};
export const title = new Set(['sprites/high-school/title-background.webp', 'sprites/magic/title-background.webp', 'sprites/learning-rogue-title-background.webp']);
export const browserAudio = /^(web-audio\/)?bgm(?:-new)?\//;
export const trialGroups = {
  speechDecor:['sfx/table-declarations/','sfx/poker-rivals/','sfx/protagonist-voice-audition/','sfx/academy-broadcast/','sfx/traditional-table-voices/','sfx/card-club-voices/','sfx/go-home-dash/'],
  animationAndSpeech:['sfx/technique-cuts/','sprites/ultimate-cutins/'],
  gameSceneArt:['sprites/backgrounds/mini-games/','sprites/mahjong/','sprites/shogi/','sprites/kocho-field/','sprites/after-school-poker/'],
  lateCampaignArt:['sprites/endless-bosses/','sprites/backgrounds/learning-rogue/endless-'],
};
export const keepFromTrial = new Set([
  ...['chess','go','learning-tcg','mahjong','school-trpg','shogi','stone-glow'].map(n=>'sprites/backgrounds/mini-games/badges/'+n+'.png'),
  ...['high-school-caretaker','high-school-warrior','magic-minato','magic-rei'].map(n=>'sprites/after-school-poker/portraits/'+n+'.webp'),
  'sfx/traditional-table-voices/high-school-warrior/table-start.mp3',
]);
export const keepFirstUse = /(^|\/)(icons?|logos?|pwa|menus?|selection|entrance|tutorial)([\/_.-]|$)/i;
