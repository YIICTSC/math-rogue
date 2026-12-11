/**
 * Minimal public index for the debug-only Arduboy player. No ROMs, images, game
 * descriptions, or compiled FX data are included. Source and snapshot hashes:
 * docs/arduboy-debug-catalog.md.
 */
const CART_ROOT='https://www.bloggingadeadhorse.com/cart/';
export const ARDUBOY_CART_BUILDER_URL=CART_ROOT+'CartBuilder.html?file=flashcart-index&list=BigFX';

export type ArduboyCatalogGame=Readonly<{
 id:string;title:string;developer?:string;sourceUrl?:string;websiteUrl?:string;
 hexUrl:string;dataUrl?:string;saveUrl?:string;imageUrl?:string;packageUrl?:string;
 isFx:boolean;
}>;

export function arduboyCatalogAssetUrl(path:string, ext:'.hex'|'.bin'|'.png'|'.zip'):string|undefined{
 if(!path||!path.toLowerCase().endsWith(ext)||!path.split('/').every(p=>/^[A-Za-z0-9_. +()\-]+$/.test(p)&&p!=='.'&&p!=='..'))return undefined;
 const u=new URL(path.split('/').map(encodeURIComponent).join('/'),CART_ROOT);
 return u.origin===new URL(CART_ROOT).origin&&u.pathname.startsWith('/cart/')?u.href:undefined;
}
function projectUrl(value:string,host:string):string|undefined{
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&u.hostname===host&&!u.port&&!u.username&&!u.password?u.href:undefined;
 }catch{return undefined;}
}

// Source order: 87 entries in Cart Builder col1, followed by all 29 BigFX
// entries. Same title need not mean same release: HEX paths identify entries.
const INDEX:readonly (readonly [string,string,string,string,string,string,string,string])[]=[
 ["Hopper","Obono","Action/hopper.hex","","","Action/hopper.png","https://github.com/obono/ArduboyWorks","https://community.arduboy.com/t/hopper-a-simple-action-game/4293"],
 ["Lasers","Obono","Arcade/Lasers.hex","","","Arcade/Lasers.png","https://github.com/obono/ArduboyWorks","https://community.arduboy.com/t/lasers-a-simple-ikaruga-like-game/7310s"],
 ["Chri-Bocchi Cat","Obono","Arcade/chribocchi.hex","","","Arcade/chribocchi.png","https://github.com/obono/ArduboyWorks","https://community.arduboy.com/t/chri-bocchi-cat-a-simple-action-game/4571"],
 ["Bangi","Igvina","Action/Bangi.hex","","","Action/Bangi.png","http://moblynx.com/arduboy/Bangi_1.0_arduboy.zip","https://community.arduboy.com/t/bangi-destroy-all-the-balloons/2016"],
 ["Helii","BHSPitMonkey","Action/Helii.hex","","","Action/Helii.png","https://github.com/BHSPitMonkey/Helii-Arduboy","https://community.arduboy.com/t/helii-a-side-scrolling-tunnel-game/2451"],
 ["Choplifter","Press Play On Tape","Action/Choplifter.hex","","","Action/Choplifter.png","https://github.com/Press-Play-On-Tape/Choplifter","https://community.arduboy.com/t/choplifter-v1-1-1/4867"],
 ["The Icarus Device","TropicAnthropic","Arcade/TheIcarusDevice.hex","","","Arcade/TheIcarusDevice.png","","https://community.arduboy.com/t/the-icarus-device/11762"],
 ["Karateka","Press Play On Tape","Action/Karatega.hex","","","Action/Karatega.png","https://github.com/Press-Play-On-Tape/Karateka","https://community.arduboy.com/t/karateka-v0-9/4852"],
 ["Festive Fight","Crait","Misc/FestiveFight.hex","","","Misc/FestiveFight.png","","https://community.arduboy.com/t/festive-fight-a-holiday-fighting-game/4622"],
 ["Kung Fu Escape","Sazazel","Arcade/Kungfuescape.hex","","","Arcade/Kungfuescape.png","https://github.com/MrSazazel/Kung_Fu_Escape","https://community.arduboy.com/t/kung-fu-escape-arcade-game/8373"],
 ["Pocket Fighter","WangRenxin","Arcade/pocketfighter.hex","","","Arcade/pocketfighter.png","https://github.com/pocket-arduino/pocket_fighter","https://community.arduboy.com/t/pocket-fighter-an-ftg/2989"],
 ["Paku Paku - 1D Pac-Man","obono","Action/cglabPakuPaku.hex","","","Action/cglabPakuPaku.png","https://github.com/obono/crisp-game-lib-arduboy","https://community.arduboy.com/t/paku-paku-1d-pac-man/11749"],
 ["Bounce","RetrobitCoder","Arcade/bounce.hex","","","Arcade/bounce.png","https://github.com/RetrobitCoder/Bounce","https://community.arduboy.com/t/bounce-multiplayer-pong-game/1747"],
 ["ArduBoyng","Troubadixx","Arcade/ArduBoyng.hex","","","Arcade/ArduBoyng.png","https://github.com/troubadixx/ArduBOYNG/releases/tag/v0.81","https://community.arduboy.com/t/arduboyng-a-simple-pong-inspired-game-by-an-arduboy-noob/2290"],
 ["To","waday","Action/To.hex","","","Action/To.png","https://github.com/waday/to","https://community.arduboy.com/t/to-action-game/2503"],
 ["Bip Bipbip","JuiceLizard","Arcade/BipBipBip.hex","","","Arcade/BipBipBip.png","https://github.com/JuiceLizard/BIP_BIPBIP","https://community.arduboy.com/t/bip-bipbip-le-jeu-1d/3977"],
 ["Pong","Unknown","Arcade/Pong.hex","","","Arcade/Pong.png","",""],
 ["Almost Pong","jaguile6","Arcade/AlmostPong.hex","","","Arcade/AlmostPong.png","https://github.com/jaguile6/almost-pong","https://community.arduboy.com/t/almost-pong/10344"],
 ["ArduBreakout","SebGoscik","Arcade/ArduBreakout.hex","","","Arcade/ArduBreakout.png","",""],
 ["Breakout-V","boochow","Action/Breakout-v.hex","","","Action/Breakout-v.png","https://github.com/boochow/breakout-v","https://community.arduboy.com/t/breakout-v-vertical-screen-breakout/2081"],
 ["Techno Monkey","RetrobitCoder","Arcade/Technomonkey.hex","","","Arcade/Technomonkey.png","https://github.com/RetrobitCoder/TechnoMonkey","https://community.arduboy.com/t/techno-monkey-zoo-game-jam/3550"],
 ["Quadrastic","dragula96","Action/Quadrastic.hex","","","Action/Quadrastic.png","https://github.com/dragula96/Quadrastic","https://community.arduboy.com/t/quadrastic-secure-the-point-avoid-the-enemies/2941"],
 ["Snake (1)","Unknown","Arcade/SNAKE.hex","","","Arcade/SNAKE.png","",""],
 ["Jumping Jacks","marggines smBIT","Action/JumpingJack.hex","","","Action/JumpingJack.png","https://github.com/marggines/JumpingJack","https://community.arduboy.com/t/jumping-jack/10895"],
 ["Snake (2)","Stu","Arcade/Snake2.hex","","","Arcade/Snake2.png","","https://community.arduboy.com/t/sega-homebrew/4528"],
 ["Snake (3)","WojciechKo","Arcade/snake3.hex","","","Arcade/snake3.png","https://github.com/ArduboyCollection/arduboy/tree/master/snELk",""],
 ["Manic Miner FX","marggines smBIT","Action/ManicMiner.hex","Action/ManicMiner.bin","","Action/ManicMiner.png","https://github.com/marggines/manic_minerFX","https://community.arduboy.com/t/manic-miner-fx-platform-game-from-zx-spectrum/10920"],
 ["Miss Snake","mad4j","Arcade/MissSnake.hex","","","Arcade/MissSnake.png","https://github.com/mad4j/arduboy-misssnake","https://community.arduboy.com/t/miss-snake/9173"],
 ["Lode Runner","Press Play On Tape","Action/LodeRunner.hex","Action/LevelData.bin","","Action/LodeRunner.png","https://github.com/Press-Play-On-Tape/LodeRunner_FX","https://community.arduboy.com/t/lode-runner-fx/10313"],
 ["The Social Distance Gamer","msanatan","Action/thesocialdistancegame.hex","","","Action/thesocialdistancegame.png","https://github.com/msanatan/TheSocialDistanceGame","https://community.arduboy.com/t/the-social-distance-game/8729"],
 ["Unicorn Dash","YossaVonK","Action/unicorn_dash.hex","","","Action/unicorn_dash.png","","https://community.arduboy.com/t/unicorn-dash-a-simple-endless-runner/5121"],
 ["Train Dodge","Crait","Action/Train Dodge.hex","","","Action/Train Dodge.png","http://crait.net/download.php?file=TrainDodge.ino","https://community.arduboy.com/t/train-dodge-single-button-reflex-game/2099"],
 ["Digger","eried","Arcade/Digger.hex","","","Arcade/Digger.png","https://github.com/ArduboyCollection/ArduboyDigger","http://legacy.gamebuino.com/forum/viewtopic.php?f=17&t=3267"],
 ["Crabator","R0d0t","Action/Crabator.hex","","","Action/Crabator.png","","http://legacy.gamebuino.com/forum/viewtopic.php?f=17&t=958"],
 ["Harambe's Revenge","MorganLapis and SerendipityDoDa","Action/Harambes Revenge.hex","","","Action/Harambes Revenge.png","https://github.com/DanielleMorganLapis/Harambe-s-Revenge","https://community.arduboy.com/t/harambes-revenge-zoo-jam/3564"],
 ["MallARD Hunt","pixelplatforms","Action/MallARDHunt.hex","","","Action/MallARDHunt.png","https://github.com/gdmcvittie/MallARDHunt","https://community.arduboy.com/t/mallard-hunt-an-homage/5696"],
 ["Super Soldiers","David Inwood","Action/SuperSoldiers.hex","","","Action/SuperSoldiers.png","https://github.com/DavidInwood/SuperSoldiers.git","https://community.arduboy.com/t/my-first-arduboy-game-super-soldiers/4855"],
 ["Worlds Hardest Game","Sorunome","Action/WorldsHardestGame.hex","","","Action/WorldsHardestGame.png","","http://legacy.gamebuino.com/forum/viewtopic.php?f=13&t=3046"],
 ["Garboyle's Quest","Cedric Martin","Arcade/GarboylesQuest.hex","","","Arcade/GarboylesQuest.png","https://github.com/skaterced/Garboyle-s_Quest","https://community.arduboy.com/t/garboyles-quest/9644"],
 ["Rooftop","SzymonPL188","Action/Rooftops.hex","","","Action/Rooftops.png","https://github.com/SzymonPL188-Dev/Rooftops-Arduboy","https://community.arduboy.com/t/rooftops-arduboy/9649"],
 ["Bomberboy","evgenykzz2","Action/Bomberboy.hex","","","Action/Bomberboy.png","https://github.com/evgenykzz2/Bomberboy","https://community.arduboy.com/t/bomberboy-bomberman-port/9657"],
 ["Blade Runner","NoobGeek","Action/BladeRunner.hex","","","Action/BladeRunner.png","https://github.com/NoobGeek-Ilya/BladeRunner","https://community.arduboy.com/t/blade-runner/9698"],
 ["Nightmare Park","tomsk666","Action/nightmare_park.hex","","","Action/nightmare_park.png","","https://community.arduboy.com/t/nightmare-park-old-80s-game-for-pet/10044"],
 ["Forest Trader","Brian","Action/ForestTrader.hex","","","Action/ForestTrader.png","https://github.com/brian-smith-github/arduboy_forest_trader","https://community.arduboy.com/t/forest-trader-port-of-attiny-arcade-game/9540"],
 ["robotfindskitten","grzykiel","Action/rfk.hex","","","Action/rfk.png","https://github.com/yiannismaxwell/rfk-arduboy","https://community.arduboy.com/t/robotfindskitten-ascii-zen-simulation/10011"],
 ["PixelPortal","jaguile6","Action/PixelPortal.hex","","","Action/PixelPortal.png","https://github.com/jaguile6/PixelPortal","https://community.arduboy.com/t/pixel-portal-game/10343"],
 ["Factor-9","TropicAnthropic","Action/Factor-9.hex","","","Action/Factor-9.png","ttps://github.com/TropicAnthropic/Factor-9/blob/main/Factor_9_5_02.ino","https://community.arduboy.com/t/factor-9/11370"],
 ["The Urinal Game","Bateske","Action/theUrinalGame.hex","","","Action/theUrinalGame.png","https://community.arduboy.com/t/the-urinal-game/11427","https://community.arduboy.com/t/the-urinal-game/11427"],
 ["Maze Runner","Freezingsnail","Action/MazeRunner.hex","","","Action/MazeRunner.png","https://github.com/FreezingSnail/Maze-Rider","https://community.arduboy.com/t/maze-runner-v1"],
 ["Jelliboi","Freezingsnail","Action/Jelliboi.hex","","","Action/Jelliboi.png","https://github.com/FreezingSnail/JelliBoi","https://community.arduboy.com/t/jelliboi-game-jam-3"],
 ["Shroom Knight","Onebit","Action/ShroomKnight.hex","","","Action/ShroomKnight.png","","https://community.arduboy.com/t/shroom-knight/12270"],
 ["Panic! Backup","Treehouse","Action/PanicBackup.hex","","","Action/PanicBackup.png","","https://community.arduboy.com/t/panic-backup/13372"],
 ["Yellow Static","Treehouse","Action/YellowStatic.hex","","","Action/YellowStatic.png","","https://community.arduboy.com/t/yellow-static-a-backrooms-game/13555"],
 ["BattleSquare","Raph_IEG","Action/BattleSquare.hex","","","Action/BattleSquare.png","","https://community.arduboy.com/t/battlesquare/13369"],
 ["Paint Ball","Press Play on Tape","Action/PaintBall.hex","Action/PaintBall-data.bin","Action/PaintBall-save.bin","Action/PaintBall.png","https://github.com/Press-Play-On-Tape/PaintBall","https://community.arduboy.com/t/paint-ball-v1-0/11813/2"],
 ["Ardodius","RetroSketchAlt","Action/Ardodius.hex","","","Action/Ardodius.png","","https://community.arduboy.com/t/ardodius-parodius-for-arduboy/13482"],
 ["ArduGap","GabKremo","Action/ardugap_1.0.hex","","","Action/ardugap_1.0.png","","https://community.arduboy.com/t/ardugap/12701"],
 ["The Last Thylacine","Onebit","Action/TassieTiger.hex","","","Action/TassieTiger.png","","https://community.arduboy.com/t/tasmania-story-the-last-thylacine/11975/1"],
 ["AthleticBoy","Fven","Action/AthleticBoy.hex","","","Action/AthleticBoy.png","https://github.com/FrankVanDeVen/AthleticBoy","https://community.arduboy.com/t/athleticboy/12331"],
 ["Peg-El","MicroByte","Action/Peg-El.hex","","","Action/Peg-El.png","","https://community.arduboy.com/t/peg-el-peggle-inspired-game-for-game-jam-11/13357"],
 ["Ardubang","savvito","Action/Ardubang.hex","","","Action/Ardubang.png","","https://community.arduboy.com/t/ardubang-the-classic-balloon-popping-game-now-in-arduboy/13381"],
 ["Pipe Boy","Glitschen","Action/PipeBoy.hex","","","Action/PipeBoy.png","https://github.com/Glitsch3n/arduboy-game-collection/tree/main/PipeBoy","https://community.arduboy.com/t/pipe-boy-playable-solo-or-with-2-players/12618/1"],
 ["ArduBrick","djpoppy","Action/ArduBrick.hex","","","Action/ArduBrick.png","",""],
 ["Candlelight","Onebit","Action/Candlelight.hex","","","Action/Candlelight.png","","https://community.arduboy.com/t/candlelight-a-platformer/12006"],
 ["Dog Fight","Press Play on Tape","Action/DogFight.hex","","","Action/DogFight.png","https://github.com/Press-Play-On-Tape/DogFight/","https://community.arduboy.com/t/dogfight/13349"],
 ["Starfighter","Onebit","Action/Starfighter.hex","","","Action/Starfighter.png","https://github.com/TropicAnthropic/Starfighter","https://community.arduboy.com/t/starfighter/12425"],
 ["Samurai Banana","mdfewkes","Action/SamuraiBanana.hex","","","Action/SamuraiBanana.png","","https://community.arduboy.com/t/samurai-banana/12718"],
 ["Storm Operator","ceardrath","Action/StormOperator.hex","","","Action/StormOperator.png","","https://community.arduboy.com/t/storm-operator/13390"],
 ["Tunnel Fighter","Onebit","Action/TunnelFighter.hex","","","Action/TunnelFighter.png","","https://community.arduboy.com/t/tunnel-fighter-arcade-shooter/11930"],
 ["Big Wave Dave","Onebit","Action/BigWaveDave.hex","","","Action/BigWaveDave.png","","https://community.arduboy.com/t/big-wave-dave/12185"],
 ["Clouded Reality","sheldonc","Action/Clouded Reality.hex","","","Action/Clouded Reality.png","","https://community.arduboy.com/t/clouded-reality/13411"],
 ["The Fall","Onebit","Action/TheFall.hex","Action/TheFall.bin","","Action/TheFall.png","","https://community.arduboy.com/t/the-fall/12627/3"],
 ["Old Miner","Jason Altekruse","Action/OldMiner.hex","","","Action/OldMiner.png","https://github.com/jaltekruse/Old-Miner/","https://community.arduboy.com/t/old-miner-clone-of-the-flash-game-gold-minder/12014"],
 ["Rhombus","Onebit","Action/RhombusFX.hex","Action/RhombusFX.bin","","Action/RhombusFX.png","https://github.com/TropicAnthropic/RhombusArduboyGame","https://community.arduboy.com/t/rhombus-grayscale-fx/12486"],
 ["Rain Harvest","lingeringcough","Action/RainHarvest.hex","","","Action/RainHarvest.png","","https://community.arduboy.com/t/rain-harvest/13398"],
 ["Operation Resistance","Raph_IEG","Action/Operation_Resistance.hex","","","Action/Operation_Resistance.png","","https://community.arduboy.com/t/operation-resistance/13410"],
 ["Rift","Sublinear","Action/Rift_FX.hex","","","Action/Rift.png","https://github.com/sub1inear/I2C_Raycaster","https://community.arduboy.com/t/rift-60fps-multiplayer-laser-tag/12152"],
 ["Sub Hauler","Freezingsnail","Action/SubhaulerFX.hex","Action/Subhauler_Data.bin","Action/Subhauler_Save.bin","Action/Subhauler.png","https://github.com/FreezingSnail/sub-hauler","https://community.arduboy.com/t/sub-hauler/14000"],
 ["Wind Carrier","jyujyun","Action/WindCarrier.hex","","","Action/WindCarrier.png","","https://community.arduboy.com/t/wind-carrier-game/13404"],
 ["AllYourArdu","Freezingsnail","Action/AllYourArdu.hex","","","Action/AllYourArdu.png","https://github.com/FreezingSnail/AllYourArdu","https://community.arduboy.com/t/allyourardu-meme-jam/11671"],
 ["Galaga-ish","Press Play on Tape","Action/Galaga.hex","","","Action/Galaga.png","https://github.com/Press-Play-On-Tape/Galaga","https://community.arduboy.com/t/galaga-ish/14033"],
 ["DownDraft","tonym128","Action/DownDraft.hex","","","Action/DownDraft.png","https://github.com/tonym128/downdraft","https://community.arduboy.com/t/downdraft/13311"],
 ["Circle Launch","Art","Action/CircleLaunch.hex","","","Action/CircleLaunch.png","","https://community.arduboy.com/t/circle-launch-sideways-puzzle-action/13432"],
 ["Orbital Warden","schraederbr","Action/OrbitalWarden.hex","","","Action/OrbitalWarden.png","https://github.com/schraederbr/Orbital-Warden-for-Arduboy","https://community.arduboy.com/t/orbital-warden-inspired-by-atari-gravitar/12762"],
 ["ArduMania","Electro LIB","Action/ArduMania.hex","","","Action/ArduMania.png","https://www.tinyjoypad.com/arduboy","https://www.tinyjoypad.com"],
 ["Toyokumono","obono","Action/toyokumono_v0.10.hex","","","Action/toyokumono.png","https://github.com/obono/ArduboyWorks","https://community.arduboy.com/t/toyokumono-an-action-game-to-enrich-the-earth/13375"],
 ["Chaos Pendulums World","dmtry78","Action/ChaosPendulumsWorld_1051.hex","","","Action/ChaosPendulumsWorld.png","","https://community.arduboy.com/t/duble-pendulum-dinamichaosgame-arduboy-v1-0/12546/10"],
 ["Prince of Arabia","Press Play On Tape","Action/PrinceOfArabiaFX.hex","Action/PrinceOfArabiaFX-data.bin","Action/PrinceOfArabiaFX-save.bin","Action/PrinceOfArabiaFX.png","https://github.com/Press-Play-On-Tape/PrinceOfArabia","https://community.arduboy.com/t/prince-of-arabia-fx/10926"],
 ["Dazzle Dash","brow1067","Action/DazzleDash.hex","Action/DazzleDash-data.bin","Action/DazzleDash-save.bin","Action/DazzleDash.png","https://github.com/tiberiusbrown/abc/tree/master/examples/platformer","https://community.arduboy.com/t/dazzle-dash-cute-speedrunning-platformer/11772/1"],
 ["Dark and Under II","Garage Collective","RPG/DarkAndUnderII.hex","RPG/DarkAndUnderII-data.bin","RPG/DarkAndUnderII-save.bin","category-screens/ppot/DarkAndUnderII.png","","http://bloggingadeadhorse.com/ppot/arduboy_darkund2.php"],
 ["Wolfenduino 3D FX","jhhoward","Action/Wolfenduino.hex","Action/Wolfenduino.bin","Action/Wolfenduino-save.bin","Action/Wolfenduino.png","https://github.com/jhhoward/WolfenduinoFX","https://community.arduboy.com/t/wolfenduino-3d-fx/11597"],
 ["Euchre","Press Play on Tape","Puzzle/Euchre_Arduboy.hex","Puzzle/Euchre_Arduboy-data.bin","Puzzle/Euchre_Arduboy-save.bin","Puzzle/Euchre_Arduboy.png","https://github.com/Press-Play-On-Tape/Euchre_Arduboy","https://community.arduboy.com/t/euchre-card-game/13072"],
 ["Chakana Challenge","Press Play on Tape","Action/ChakanaChallenge.hex","Action/ChakanaChallenge-data.bin","Action/ChakanaChallenge-save.bin","Action/ChakanaChallenge.png","https://github.com/Press-Play-On-Tape/ChakanaChallenge","https://community.arduboy.com/t/wip-chakana-challenge/12291"],
 ["Small Theft Auto","JoelCoster","Racing/SmallTheftAuto.hex","Racing/SmallTheftAuto-data.bin","Racing/SmallTheftAuto-save.bin","Racing/SmallTheftAuto.png","https://github.com/JoelCoster/SmallTheftAuto","https://community.arduboy.com/t/small-theft-auto-demo-of-a-gta-like-game-on-arduboy-fx/13728"],
 ["ExolonFX","marggines","Arcade/ExolonFX.hex","Arcade/ExolonFX.bin","","Arcade/ExolonFX.png","https://github.com/marggines/ExolonFX","https://community.arduboy.com/t/exolonfx-shooter-platform-game/11308"],
 ["Scoundrel","Press Play on Tape","RPG/Scoundrel.hex","RPG/Scoundrel-data.bin","RPG/Scoundrel-save.bin","RPG/Scoundrel.png","https://github.com/Press-Play-On-Tape/Scoundrel/","https://community.arduboy.com/t/scoundrel/13085"],
 ["Pokedex","Crait","Action/Pokedex-FX.hex","Action/Pokedex.bin","","Action/Pokedex.png","","https://www.crait.net/"],
 ["Undertow","b1tb4ng3r","RPG/Undertow-FX.hex","RPG/Undertow.bin","RPG/Undertow-save.bin","RPG/Undertow.png","https://github.com/bitb4nger/undertow","https://community.arduboy.com/t/undertow-a-woodcut-tactics-game-for-the-arduboy-fx-demo/13776"],
 ["Texas Hold Em","Press Play on Tape","Action/TexasHoldEmFX.hex","Action/TexasHoldEmFX-data.bin","Action/TexasHoldEmFX-save.bin","Action/TexasHoldEmFX.png","","https://community.arduboy.com/t/texas-hold-em-wip/11999"],
 ["Lava And Aqua","Press Play on Tape","Puzzle/LavaAndAqua.hex","Puzzle/LavaAndAqua-data.bin","Puzzle/LavaAndAqua-save.bin","Puzzle/LavaAndAqua.png","https://github.com/Press-Play-On-Tape/LavaAndAqua","https://community.arduboy.com/t/lava-and-aqua/"],
 ["Banana Dash","Press Play on Tape","Action/BananaDash.hex","Action/BananaDash-data.bin","Action/BananaDash-save.bin","Action/BananaDash.png","https://github.com/Press-Play-On-Tape/BananaDash","https://community.arduboy.com/t/banana-dash-v1-4/12657"],
 ["Escape From Earth","jaychugstein","Action/EscapeFromEarth.hex","Action/EscapeFromEarth-fxdata.bin","","Action/EscapeFromEarth.png","https://github.com/jaychugstein/Escape-From-Earth/releases/latest","https://community.arduboy.com/t/escape-from-earth/13924"],
 ["Oh Hell","Press Play on Tape","Multi/OhHellFX.hex","Multi/OhHellFX-data.bin","Multi/OhHellFX-save.bin","Multi/OhHellFX.png","https://github.com/Press-Play-On-Tape/OhHellFX","https://community.arduboy.com/t/a-summer-as-hot-as-hell/12187"],
 ["Bananarama","tonym128","Action/Bananarama.hex","Action/Bananarama-game.bin","Action/Bananarama-save.bin","Action/Bananarama.png","https://github.com/tonym128/bananarama/tree/main","https://community.arduboy.com/t/bananarama-temple-run-homage-game/12672"],
 ["Karateka FX","Press Play on Tape","Action/KaratekaFX.hex","Action/Karateka-data.bin","Action/Karateka-save.bin","Action/Karateka.png","https://github.com/Press-Play-On-Tape/KaratekaFX","https://community.arduboy.com/t/karateka-fx/12775"],
 ["Come On  Down","jaychugstein","Puzzle/ComeOnDown.hex","Puzzle/ComeOnDown-fxdata.bin","Puzzle/ComeOnDown-fxsave.bin","Puzzle/ComeOnDown.png","https://github.com/jaychugstein/Come-On-Down","https://community.arduboy.com/t/come-on-down/13948"],
 ["Boink","Sublinear","Action/Boink.hex","Action/Boink-data.bin","","Action/Boink.png","","https://community.arduboy.com/t/boink-an-addictive-action-game/12131?u=sublinear"],
 ["Cube Pipes","Press Play on Tape","Puzzle/CubePipes_FX.hex","Puzzle/CubePipes_FX-data.bin","Puzzle/CubePipes_FX-save.bin","Puzzle/CubePipes_FX.png","https://github.com/Press-Play-On-Tape/CubePipes","https://community.arduboy.com/t/cube-pipes/13476"],
 ["LaserTank","brow1067","Action/LaserTank-FX.hex","Action/LaserTank-data.bin","Action/LaserTank-save.bin","Action/LaserTank.png","https://github.com/tiberiusbrown/arduboy_lasertank","https://community.arduboy.com/t/lasertank-arduboy-fx-port/12802"],
 ["Buck Off","jaychugstein","Action/BuckOff.hex","Action/BuckOff-fxdata.bin","","Action/BuckOff.png","https://github.com/jaychugstein/Buck-Off/releases/latest","https://community.arduboy.com/t/buck-off/13921"],
 ["Bytes and Knights","Crait","Action/BytesAndKnights.hex","Action/BytesAndKnights.bin","","Action/BytesAndKnights.png","","http://www.crait.net/"],
 ["Ether Echoes","tonym128","Action/Ether_EchoesFX.hex","Action/Ether_EchoesFX-data.bin","","Action/Ether_EchoesFX.png","https://github.com/tonym128/EtherEchos","https://community.arduboy.com/t/ether-echos-2d-fighting-game-fx/13442/1"],
 ["Aus500","Press Play on Tape","Puzzle/Aus500.hex","Puzzle/Aus500-data.bin","Puzzle/Aus500-save.bin","Puzzle/Aus500.png","https://github.com/Press-Play-On-Tape/Aus500","https://community.arduboy.com/t/game-of-ards-australian-500/12823/20"],
 ["Puck the Duck","jaychugstein","Action/PuckTheDuck.hex","Action/PuckTheDuck-fxdata.bin","Action/PuckTheDuck-fxsave.bin","Action/PuckTheDuck.png","https://github.com/jaychugstein/Puck-The-Duck/releases/latest","https://community.arduboy.com/t/puck-the-duck/13920"],
 ["Pokedex","Anonymous","Application/PokedexFX.hex","Application/PokedexFX_data.bin","Application/PokedexFX_save.bin","Application/PokedexFX.png","",""],
 ["Dice Of Kalma","Press Play on Tape","RPG/DiceOfKalma.hex","RPG/DiceOfKalma-data.bin","RPG/DiceOfKalma-save.bin","RPG/Dice.png","https://github.com/Press-Play-On-Tape/DiceOfKalma","https://community.arduboy.com/t/dice-of-kalma/13628"],
];
export const ARDUBOY_CATALOG:readonly ArduboyCatalogGame[]=Object.freeze(INDEX.map(([title,developer,hex,data,save,image,source,website])=>{
 const hexUrl=arduboyCatalogAssetUrl(hex,'.hex');
 if(!hexUrl)throw new Error('Catalog program path is invalid');
 const dataUrl=arduboyCatalogAssetUrl(data,'.bin'),saveUrl=arduboyCatalogAssetUrl(save,'.bin');
 return Object.freeze({
  id:hex,title,developer:developer||undefined,hexUrl,dataUrl,saveUrl,
  sourceUrl:projectUrl(source,'github.com'),websiteUrl:projectUrl(website,'community.arduboy.com'),
  imageUrl:arduboyCatalogAssetUrl(image,'.png'),
  packageUrl:hex==='Action/PrinceOfArabiaFX.hex'?arduboyCatalogAssetUrl('Action/PrinceOfArabiaFX.fx.zip','.zip'):undefined,
  isFx:Boolean(dataUrl||saveUrl),
 });
}));
