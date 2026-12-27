import {LICENSED_POCKET_ENTRIES,type LicensedPocketKey} from './licensedEntries';
import {loc,type Local} from '../originals/model';

export type PocketGenre='action'|'puzzle'|'explore'|'care'|'race'|'sports';
export const POCKET_GENRES={action:loc('アクション','Action','アクション'),
 puzzle:loc('パズル','Puzzle','パズル'),explore:loc('探索','Exploration','たんさく'),
 care:loc('育成','Care','いくせい'),race:loc('レース','Racing','レース'),sports:loc('スポーツ','Sports','スポーツ')} as const satisfies Record<PocketGenre,Local>;

// Keep keys stable. Genre shelves are independent of the retired story chapters.
export const POCKET_ORIGINS={
 'roof/hopper-spire-pilot':{genre:'action',title:'Hopper',author:'OBONO'},
 'gym/pocket-breakout-v':{genre:'action',title:'Breakout-V',author:'boochow'},
 'lab/pocket-hollow-seeker':{genre:'explore',title:'Hollow Seeker',author:'OBONO'},
 'roof/pocket-flappy-ball':{genre:'action',title:'Flappy Ball',author:'Chris Martinez / Scott Allen'},
 'lab/pocket-waterline':{genre:'puzzle',title:'Waternet',author:'Willems Davy'},
 'yard/pocket-pawn-path':{genre:'puzzle',title:'Pawn Path',author:'Fran J. Alvarez'},
 'yard/pocket-cloudgarden':{genre:'care',title:'Toyokumono',author:'OBONO'},
 'roof/pocket-rooftop-rescue':{genre:'action',title:'Rooftop Rescue',author:'Bert van’t Veer'},
 'yard/pocket-maze-rider':{genre:'explore',title:'Maze Rider',author:'FreezingSnail'},
 'lab/pocket-joinery':{genre:'puzzle',title:'Chie Magari Ita',author:'OBONO'},
 'lab/pocket-light-greenhouse':{genre:'puzzle',title:'Laser Maze',author:'Frank van de Ven'},
 'roof/pocket-starcross':{genre:'puzzle',title:'PiCross',author:'Press Play On Tape'},
 'yard/pocket-research-rally':{genre:'race',title:'ArduRacer',author:'Tony Mamacos'},
 'lab/pocket-montana':{genre:'puzzle',title:'Montana',author:'Frank van de Ven'},
 'yard/pocket-pocketchi':{genre:'care',title:'Pocketchi',author:'Fran J. Alvarez'},
 'gym/pocket-ardu-skiing':{genre:'sports',title:'Ardu Skiing',author:'Frank van de Ven'},
 'lab/pocket-logix':{genre:'puzzle',title:'Logix',author:'Filmote'},
 'lab/pocket-knight-move':{genre:'puzzle',title:'Knight Move',author:'OBONO'},
 'gym/pocket-reverse-mermaid-hockey':{genre:'sports',title:'Reverse Mermaid Hockey',author:'TEAM a.r.g.'},
 'lab/pocket-ring-puzzle':{genre:'puzzle',title:'Ring Puzzle',author:'Skuratovich Sergey'},
 'lab/pocket-santa-packer':{genre:'puzzle',title:"Santa's Happy Little Packer",author:'Erwin Ried'},
 'lab/pocket-floor-fall':{genre:'puzzle',title:'Floor Fall',author:'Pharap'},
 'roof/pocket-stellar-impact':{genre:'action',title:'Stellar Impact',author:'Athene Allen'},
 'yard/pocket-incher':{genre:'explore',title:'Incher',author:'Dial (DLeinHellios)'},
 'lab/pocket-go-home-specimen-lab':{genre:'puzzle',title:'Go Home',author:'Frank van de Ven'},
 'lab/pocket-tiles-mosaic':{genre:'puzzle',title:'Tiles',author:'Frank van de Ven'},
 'lab/pocket-star-peg-solitaire':{genre:'puzzle',title:'Peg Solitaire',author:'Frank van de Ven'},
 'yard/pocket-dazzle-glasswind':{genre:'action',title:'Dazzle Dash',author:'Peter Brown'},
 'roof/pocket-jump-boy-2':{genre:'action',title:'Jump Boy 2',author:'t-iwasaki'},
 'yard/pocket-tackle-box':{genre:'care',title:'Tackle Box',author:'Matt Greer'},
 'lab/pocket-undertow-beacon':{genre:'puzzle',title:'Undertow',author:'bitb4nger'},
 'yard/pocket-lagunita-lakeshore':{genre:'care',title:'Lagunita',author:'Renato Grottesi / Guus Sliepen'},
 'yard/pocket-octet-night':{genre:'care',title:'Octet Night',author:'Fran J. Alvarez'},
 'lab/pocket-ardudemon-starvault':{genre:'explore',title:'ArduDemon',author:'Sublinear'},
 'lab/pocket-banana-rocker':{genre:'puzzle',title:'Banana Rocker',author:'Tommy (rockTronica)'},
 'yard/pocket-jelliboi-lantern-tide':{genre:'explore',title:'JelliBoi',author:'FreezingSnail'},
 'yard/pocket-buck-clockwork':{genre:'action',title:'Buck Off',author:'jaychugstein'},
 'yard/pocket-downdraft-shaft':{genre:'action',title:'DownDraft',author:'Tony Mamacos'},
 'lab/pocket-pixelportal-tidal-arches':{genre:'puzzle',title:'PixelPortal',author:'jaguile6'},
 'yard/pocket-trolly-fish-lantern-current':{genre:'action',title:'Trolly Fish',author:'TEAM a.r.g.'},
 'yard/pocket-ardubuggy-lunar-relay':{genre:'race',title:'ArduBuggy',author:'NonoNano'},
 'lab/pocket-microtd-garden-lab':{genre:'puzzle',title:'MicroTD',author:'Miloslav Číž (drummyfish)'},
 'lab/pocket-fantasy-rampage':{genre:'puzzle',title:'Fantasy Rampage',author:'TEAM a.r.g.'},
 'yard/pocket-sirene-tide-lantern':{genre:'action',title:'Sirène',author:'TEAM a.r.g.'},
 'lab/pocket-german-whist-lantern-library':{genre:'puzzle',title:'German Whist',author:'Press Play On Tape'},
 'lab/pocket-escaper-droid-mirror-archive':{genre:'explore',title:'Escaper Droid',author:'TEAM a.r.g.'},
 'lab/pocket-catacomb-archive':{genre:'explore',title:'Catacombs of the Damned',author:'James Howard'},
 'lab/pocket-hashi-star-waterway':{genre:'puzzle',title:'Hashi',author:'Sebastian Nowozin'},
 // Creative title only; the scoped rule-source attribution is linked in the cabinet.
 'lab/pocket-starlamp-beat-lab':{genre:'action',title:'Starlamp Beat',author:'shiyouganai'},
 'lab/pocket-rift-glowlane':{genre:'explore',title:'Rift',author:'sub1inear'},
 'lab/pocket-farkle-classroom-dice':{genre:'puzzle',title:'Farkle',author:'Press Play On Tape'},
 'yard/pocket-poop-panic-puddle-park':{genre:'care',title:'Poop Panic',author:'inajob'},
 'lab/pocket-mystic-balloon-canopy-lab':{genre:'explore',title:'Mystic Balloon',author:'TEAM a.r.g.'},
 'yard/pocket-fast-aurora-circuit':{genre:'race',title:'Fast',author:'Byron Holldorf'},
 'yard/pocket-shadow-breeze-mail':{genre:'action',title:'Shadow Runner',author:'TEAM a.r.g.'},
 'lab/pocket-spark-chime-school':{genre:'puzzle',title:'Spark Chime',author:'poevoid'},
 'lab/pocket-bangi-star-seeds':{genre:'puzzle',title:'Bangi',author:'Ignacio Vina'},
 'lab/pocket-satellite-relay':{genre:'puzzle',title:'Satellite Relay Workshop',author:'Freezing Snail'},
 // New brand; accurate historical author and source appear in the clickable notes.
 'yard/pocket-rain-garden-relay':{genre:'care',title:'Rain Garden Relay',author:'Press Play On Tape'},
 'lab/pocket-little-rook-studio':{genre:'puzzle',title:'Little Rook Chess',author:'Oliver Kraus'},
 'yard/pocket-letterpress-paths':{genre:'action',title:'Turtle Bridge',author:'Press Play On Tape'},
 // The historical source is the specifically pinned CC0 1.02, not the unresolved 1051 build.
 'yard/pocket-clockwork-arc-lab':{genre:'action',title:'Devil Pendulum World 1.02',author:'dima-78'},
 'lab/pocket-klondike-workshop':{genre:'puzzle',title:'Solitaire',author:'Andy O’Neill / akkera102 (Arduboy)'},
 'gym/pocket-moonlight-mini-putt':{genre:'sports',title:'2D Minigolf',author:'David (Bennett) Ballentine'},
 'yard/pocket-snowline-repair-cart':{genre:'explore',title:'MicroTank',author:'Thomas Hartmann'},
 'lab/pocket-library-book-relay':{genre:'puzzle',title:'Forest Trader',author:'Brian Smith'},
 'yard/pocket-windward-ring-flight':{genre:'explore',title:'Escape From Earth',author:'jaychugstein'},
 'yard/pocket-phase-rail-workshop':{genre:'action',title:'Poitto',author:'inajob (@ina_ani)'},
 'lab/pocket-starlight-memory-post':{genre:'puzzle',title:'TnTank',author:'Vincentius Madya'},
 'lab/pocket-sunbeam-sums':{genre:'puzzle',title:'Calculate',author:'Frank van de Ven'},
 'yard/pocket-dawn-gear-courier':{genre:'race',title:'Road Trip',author:'Press Play On Tape'},
 'lab/pocket-prism-seal-bench':{genre:'puzzle',title:'Psi Colo',author:'OBONO'},
 'lab/pocket-canal-colorworks':{genre:'puzzle',title:'Flood Fill',author:'Gary Franz'},
 'lab/pocket-tailwind-handoff-lab':{genre:'puzzle',title:'Arduventure',author:'TEAM a.r.g.'},
 'yard/pocket-acorn-loop-catcher':{genre:'action',title:'Crate Confusion',author:'phoboslab'},
 'lab/pocket-orbit-ledger':{genre:'puzzle',title:'Cribbage',author:'Press Play On Tape'},
 'lab/pocket-frostglass-twin-dock':{genre:'puzzle',title:'Dark Star',author:'Mr.Blinky'},
 'roof/pocket-observatory-lens-match':{genre:'action',title:'Arduboy extension prototype',author:'NoobGeek-Ilia'},
 'yard/pocket-lantern-circuit-courier':{genre:'explore',title:'Star Honor',author:'Wenceslao Villanueva Jr'},
 'lab/pocket-komorebi-shadow-press':{genre:'puzzle',title:'ArduLO',author:'Jon Thysell'},
 'gym/pocket-ribbon-duet':{genre:'sports',title:'StickFighter',author:'Tony Mamacos'},
 'yard/pocket-starlit-parcel-deck':{genre:'action',title:'Back to the Jungle',author:'eried / Innovation Garage'},
 'yard/pocket-quiet-moon-landing':{genre:'explore',title:'Lunar Lander Artemis IV',author:'Karl P. Williams'},
 'gym/pocket-kitten-balloon-relay':{genre:'sports',title:'Chri-Bocchi Cat',author:'OBONO'},
 'lab/pocket-star-number-grid':{genre:'puzzle',title:'Sudoku-NBP',author:'Neil Pierson'},
 'yard/pocket-forkline-rally':{genre:'race',title:'Randocity',author:'pmwasson'},
 'yard/pocket-prism-imprint-hall':{genre:'explore',title:'Lasers',author:'OBONO'},
 'yard/pocket-dusk-aviary-guide':{genre:'care',title:'Lion Tamer',author:'Press Play On Tape (Simon Holmes)'},
 'lab/pocket-sunset-tesserae-box':{genre:'puzzle',title:'SameGame',author:'OBONO'},
 'yard/pocket-livewire-lantern':{genre:'action',title:'Cooties Attack',author:'The Programming Raccoon (graziel666)'},
 'yard/pocket-ebbtide-lock-survey':{genre:'explore',title:'Dark & Under',author:'Garage Collective'},
 'gym/pocket-split-footwork':{genre:'sports',title:'AthleticBoy',author:'Frank van de Ven'},
 'lab/pocket-automaton-postcard-slide':{genre:'puzzle',title:'Slide-XL',author:'Frank van de Ven'},
 'yard/pocket-mist-canopy-lab':{genre:'action',title:'To',author:'waday'},
 'yard/pocket-fold-atlas-circuit':{genre:'explore',title:'Shattered Lands',author:'tuxinator2009'},
 'yard/pocket-sunpatch-nap-nook':{genre:'care',title:'Tower of Pain',author:'Fran J. Alvarez'},
 'lab/pocket-market-trio-conveyor':{genre:'puzzle',title:'Row Farm',author:'Glitsch3n'},
 'yard/pocket-warp-shuttle-sprint':{genre:'action',title:'Phos',author:'DLeinHellios (Dial)'},
 "yard/pocket-mosslight-breath-survey":{genre:"explore",title:"Glove",author:"fuopy"},
 "yard/pocket-sunbeam-crossing-guide":{genre:"care",title:"The Social Distance Game",author:"Marcus Sanatan"},
 "lab/pocket-kana-trail-tickets":{genre:"puzzle",title:"Bananonsense",author:"OBONO"},
 "yard/pocket-windowlight-photo-run":{genre:"action",title:"Evade 2",author:"Modus Create, Inc."},
 "yard/pocket-ridge-rope-partners":{genre:"explore",title:"Hello Commander",author:"Felipe Manga"},
 "gym/pocket-arcane-panel-bowl":{genre:"sports",title:"Puck the Duck",author:"Jay Chugstein"},
 "lab/pocket-arrow-lift-courier":{genre:"puzzle",title:"Puzzle Banana",author:"Mr.Blinky"},
 "yard/pocket-polaris-coil-ferry":{genre:"action",title:"Particles' Segregation",author:"MariEss"},
 "yard/pocket-moonshade-clearance-hall":{genre:"explore",title:"Castle Boy",author:"ZappedCow & Increment"},
 "yard/pocket-starhouse-lift-keeper":{genre:"care",title:"Beam ’Em Up",author:"Ben Combee"},
 "lab/pocket-glaze-stamp-guild":{genre:"puzzle",title:"BEGEMMED",author:"TEAM a.r.g. / JO3RI"},
 "yard/pocket-echo-dial-receiver":{genre:"action",title:"TeenyTank",author:"Jez Swanson"},
 "yard/pocket-saltwind-barter-ports":{genre:"explore",title:"Piracy",author:"Bert van’t Veer"},
 "yard/pocket-specimen-scale-bench":{genre:"care",title:"Balancing Act",author:"Zachariah Falgout"},
 "lab/pocket-sunbeam-marble-works":{genre:"puzzle",title:"Come On Down",author:"jaychugstein"},
 "yard/pocket-chalk-drift-relay":{genre:"race",title:"Motodrome Drifter",author:"gary909"},
 "yard/pocket-compass-turn-observatory":{genre:"explore",title:"Tiny Dungeon",author:"Lorandil"},
 "yard/pocket-star-lantern-escort":{genre:"care",title:"VIRUS LQP-79",author:"TEAM a.r.g."},
 "lab/pocket-thermal-specimen-trail":{genre:"puzzle",title:"Minesweeper",author:"SuperSolik"},
 "yard/pocket-paperwing-formation":{genre:"action",title:"Galaxion",author:"tako2"},
 "yard/pocket-icicle-tray-keeper":{genre:"care",title:"Ravine Despoiler",author:"Ben Combee"},
 "yard/pocket-campus-cart-survey":{genre:"explore",title:"Small Theft Auto",author:"Joël Coster"},
 "lab/pocket-constellation-junction":{genre:"puzzle",title:"Dominoes",author:"Press Play On Tape"},
 "yard/pocket-pulse-rail-observatory":{genre:"action",title:"Paku Paku",author:"OBONO / ABA Games"},
 "lab/pocket-trait-sorting-desk":{genre:"puzzle",title:"Quarto!",author:"OBONO"},
 "yard/pocket-beatstamp-workshop":{genre:"action",title:"DanceRow",author:"Vincentius Madya"},
 "lab/pocket-shadow-window-survey":{genre:"explore",title:"ArduRogue",author:"tiberiusbrown"},
 "yard/pocket-water-stop-hatches":{genre:"care",title:"Space Cab",author:"Vampirics and filmote"},
 "yard/pocket-white-stair-model-room":{genre:"explore",title:"Stairs Sweep",author:"OBONO"},
 "gym/pocket-reflection-club-relay":{genre:"sports",title:"Bounce",author:"Zachariah Falgout (RetrobitCoder)"},
 "yard/pocket-climate-tray-lab":{genre:"puzzle",title:"RAYNE THE ROGUE",author:"shdwwzrd"},
 "lab/pocket-art-supply-lot":{genre:"puzzle",title:"Arduboy Stonk Simulator",author:"Benjamin Martin"},
 "lab/pocket-washi-crease-courier":{genre:"puzzle",title:"LongCat",author:"jaguile6"},
 "lab/pocket-fan-door-conservatory":{genre:"puzzle",title:"Kwirk",author:"Press Play On Tape"},
 "lab/pocket-cloud-height-control":{genre:"action",title:"ArduJudge",author:"ajsaucier"},
 "yard/pocket-greenhouse-switch-carts":{genre:"puzzle",title:"Creapawn",author:"Revlis64"},
 "yard/pocket-skybridge-sort-sprint":{genre:"race",title:"Street Racer",author:"marggines"},
 "lab/pocket-word-specimens":{genre:"puzzle",title:"Term Twirl",author:"Corruptio / Jay Chan"},
 "yard/pocket-komorebi-clinic":{genre:"care",title:"Monpals",author:"Revlis64"},
 "yard/pocket-gear-rescue":{genre:"action",title:"TechnoMonkey",author:"Zachariah Falgout"},
 "yard/pocket-windtunnel-weather-courier":{genre:"action",title:"Helii",author:"Stephen Eisenhauer"},
 "gym/pocket-wall-glow-skating":{genre:"sports",title:"Omega Chase",author:"Karl P. Williams"},
 "lab/pocket-display-shelf":{genre:"puzzle",title:"Mastermind",author:"Frank van de Ven"},
 "lab/pocket-waterlab-pulse-line":{genre:"puzzle",title:"Pipe Boy",author:"Glitsch3n"},
 "lab/pocket-microcheckers-crown-path":{genre:"puzzle",title:"MicroCheckers",author:"Jez Swanson"},
 "yard/pocket-single-ennead-starcard":{genre:"puzzle",title:"Single Ennead",author:"Jay Chan (Corruptio)"},
 "yard/pocket-love-rush-heart-courier":{genre:"action",title:"LoveRush",author:"Stephane Cote (vampirics)"},
 "lab/pocket-cyber-symbol-grid":{genre:"puzzle",title:"Cyberhack",author:"Filmote / Press Play On Tape"},
 "lab/pocket-tres-number-tile-merge":{genre:"puzzle",title:"Tres",author:"Casey Gold (cajogold)"},
 "yard/pocket-obs-pulse-reversal":{genre:"action",title:"OBS (One Button Shooter)",author:"Press Play On Tape"},
 "yard/pocket-bridge-builder-skyway":{genre:"action",title:"LATE: Bridge Builder",author:"Владимир Борисов (core1024)"},
 "yard/pocket-keykat-it-uptime-desk":{genre:"care",title:"keykat-it",author:"pngwen"},
 "lab/pocket-leword-vocabulary":{genre:"puzzle",title:"LeWord",author:"Press Play On Tape"},
 "lab/pocket-tictaccurly-star-lines":{genre:"puzzle",title:"TicTacCurly",author:"Curly (curlyc)"},
 "yard/pocket-bounce-gravity-observatory":{genre:"action",title:"The Bounce: Arduboy Edition",author:"Joshimuz"},
 "lab/pocket-crate-terrace-workshop":{genre:"puzzle",title:"Crates3D (TI83 mechanical reference)",author:"Brian (briansm-github)"},
 "lab/pocket-pipes-starlight-conduit":{genre:"puzzle",title:"Pipes",author:"Simon Holmes (Press Play On Tape)"},
 "gym/pocket-lift-pulse-relay":{genre:"sports",title:"Almost Pong",author:"Thomas Palef / Lessmilk · Arduboy: jaguile6"},
 "lab/pocket-nightlight-inspection":{genre:"puzzle",title:"Lite Out",author:"Kevin/KMK (kmkroski)"},
 "lab/pocket-crystal-drift":{genre:"explore",title:"Tiny Dash",author:"Frank van de Ven"},
 "lab/pocket-prism-ball-lab":{genre:"puzzle",title:"Diamonds",author:"RedBug / kyuranGames"},
 "lab/pocket-newblocks-atelier-rows":{genre:"puzzle",title:"NewBlocksOnTheKid",author:"Kevin Bates"},
 "yard/pocket-seed-train-observatory":{genre:"action",title:"Millipe",author:"Thomas Buckland (Dreamer2345)"},
 "lab/pocket-keyway-archive":{genre:"explore",title:"TheCrawl",author:"Andy Latham"},
 "yard/pocket-dewdrop-colony":{genre:"action",title:"Orbs",author:"Jay Moskowitz (jmosk)"},
 "lab/pocket-microcity-campus-grid":{genre:"puzzle",title:"MicroCity",author:"James Howard (jhhoward)"},
 "yard/pocket-lantern-shelter":{genre:"action",title:"Night Raid",author:"Evan Barger"},
 "lab/pocket-seed-bounce-rescue":{genre:"action",title:"FirePanic",author:"Simon Holmes (Press Play On Tape)"},
 "roof/pocket-jumping-jack-windgate":{genre:"action",title:"Jumping Jack",author:"marggines"},
 "lab/pocket-prism-cargo-path":{genre:"puzzle",title:"LaserTank (Arduboy FX port)",author:"Peter Brown / Jim Kindley"},
 "yard/pocket-sky-harvest":{genre:"action",title:"Pyoro (Arduboy adaptation reference)",author:"Thesola10"},
 "yard/pocket-tri-form-relay":{genre:"action",title:"MannBärSchwein (Arduboy Game Jam 5 rules reference)",author:"PMunch"},
 "yard/pocket-banana-reaper-orchard-bell":{genre:"care",title:"BananaReaper",author:"poevoid"},
 "yard/pocket-radical-gear-workshop":{genre:"race",title:"Radical Racing Rivalry",author:"Catalin G. Manciu (NK0d3R)"},
 "lab/pocket-alignment-twinstone":{genre:"puzzle",title:"Alignment",author:"schneiderik"},
 "lab/pocket-shape-rotation-atelier":{genre:"puzzle",title:"Arduboy Match-The-Shape",author:"darekbx"},
 "lab/pocket-star-sigil-atelier":{genre:"puzzle",title:"Apprentice Wizard",author:"inajob (ina_ani)"},
 "lab/pocket-size-matters-area-studio":{genre:"puzzle",title:"Size Matters",author:"Jay Chugstein (jaychugstein)"},
 "roof/pocket-observatory-balloon":{genre:"action",title:"Balloon Babe",author:"Jay Chugstein"},
 "lab/pocket-panfish-observation-tank":{genre:"care",title:"Pocket Panfish",author:"Jay Chugstein (jaychugstein)"},
 "yard/pocket-elastic-wheel-lab":{genre:"race",title:"Tire Tester",author:"Jay Chugstein (jaychugstein)"},
 "roof/pocket-pin-climb-rotary-anchor":{genre:"action",title:"Pin Climb",author:"OBONO / ABA Games (Kenta Cho)"},
 "lab/pocket-dot-count-mosaic":{genre:"puzzle",title:"Dot Arduboy Edition (rules reference)",author:"Sergei Petrov (SuperSolik) / OuzzGame (concept)"},
 "roof/pocket-swing-cloud-relay":{genre:"action",title:"Ball Tour",author:"OBONO / ABA Games (Kenta Cho)"},
 "yard/pocket-klein-corridor-trail":{genre:"action",title:"Nielk",author:"Greyson Potter (gkpotter)"},
 "lab/pocket-timed-signal-junction":{genre:"puzzle",title:"Mostly Logic (rules reference)",author:"MostlyBuilds"},
 "lab/pocket-knight-caravan-crossing":{genre:"puzzle",title:"Hippodrome (rules reference)",author:"Miguel Riaza Valverde"},
 "lab/pocket-symmetry-ring-workshop":{genre:"puzzle",title:"Attaboy (Arduboy unofficial port, rules reference only)",author:"Ben Schraeder (schraederbr)"},
 "lab/pocket-dividing-pond-lab":{genre:"puzzle",title:"Jezz Ball (rules reference)",author:"Thomas Pietrzak / akkera102"},
 "yard/pocket-five-path-blockade":{genre:"puzzle",title:"PongHauKi (rules reference)",author:"databhor"},
 "lab/pocket-stair-carry-workshop":{genre:"puzzle",title:"Block Dude (rules reference)",author:"Albert Filice"},
 "yard/pocket-wind-sway-tower-lab":{genre:"action",title:"ARDUBLOXX (rules reference)",author:"NoobGeek (NoobGeek-Ilia)"},
 "yard/pocket-bit-signal-survey":{genre:"puzzle",title:"BitWars (rules reference)",author:"Zachariah Falgout (RetrobitCoder)"},
 "lab/pocket-dice-stack-archive":{genre:"puzzle",title:"Dice Solitaire (rules reference)",author:"zerkerX"},
 "yard/pocket-specimen-hoist-workshop":{genre:"action",title:"Old Miner (rules reference)",author:"Jason Altekruse"},
 "yard/pocket-star-assembly-survey":{genre:"action",title:"ArduSTAR (rules reference)",author:"UtMan88"},
 "lab/pocket-soil-link-survey":{genre:"puzzle",title:"Onychophora (rules reference)",author:"Renato Grottesi"},
 "yard/pocket-restoring-floor-courier":{genre:"action",title:"Lode Runner FX (rules reference)",author:"Press Play On Tape"},
 "yard/pocket-foliage-observation-album":{genre:"care",title:"Cryptid Cam (rules reference)",author:"Jay Chugstein"},
 "yard/pocket-trolley-brake-trial":{genre:"race",title:"Minecart Mayhem (rules reference)",author:"Jay Chugstein"},
 "yard/pocket-stack-leap-relay":{genre:"action",title:"Survivor (rules reference)",author:"OBONO / Kenta Cho (ABA Games)"},
 "lab/pocket-hidden-glimmer-survey":{genre:"puzzle",title:"i4Arduboy (rules reference)",author:"Yomogimaru Amamoriya / Planet Marimo"},
 "lab/pocket-quick-buzz-quiz-meet":{genre:"puzzle",title:"FrankenMacCharDeeDen Level 1: MIND (rules reference)",author:"poevoid"},
 "lab/pocket-forked-field-notebook":{genre:"puzzle",title:"Mini Rogue (rules reference)",author:"Filmote / Vampirics · Paolo Di Stefano / Gabriel Gendron"},
 "gym/pocket-air-tag-relay":{genre:"sports",title:"Joustish (rules reference)",author:"wuuff"},
 "yard/pocket-wall-latch-survey":{genre:"action",title:"Garboyle’s Quest (rules reference)",author:"Cédric Martin"},
 "lab/pocket-two-stage-lab-contest":{genre:"puzzle",title:"Tunnel Terror (rules reference)",author:"Tom Millichamp & Jamie Millichamp"},
 "lab/pocket-perimeter-envelope-archive":{genre:"puzzle",title:"Oh Mummy (rules reference)",author:"Matthew Vicaradge · Gem Software / Amsoft"},
 "lab/pocket-instruction-sorting-desk":{genre:"puzzle",title:"AI_Arduboy (rules reference)",author:"Physics-Dude"},
 "yard/pocket-drifting-footbridge-relay":{genre:"action",title:"Why Did the Chicken Cross the Road (rules reference)",author:"TEAM a.r.g. / JO3RI"},
 "lab/pocket-reopening-corridor-survey":{genre:"puzzle",title:"YUM YUM (rules reference)",author:"TEAM a.r.g. / JO3RI"},
 "yard/pocket-misfiled-specimen-recovery":{genre:"explore",title:"Cursed Mansion 1300 (rules reference)",author:"Claudio (ImMrShrike)"},
 "lab/pocket-three-line-marker-court":{genre:"puzzle",title:"All Men's Morris (rules reference)",author:"Jujuyeh"},
 "lab/pocket-falling-twin-cluster-lab":{genre:"puzzle",title:"Blob Attack (rules reference)",author:"TEAM a.r.g. / JO3RI"},
 "lab/pocket-linked-notch-record-race":{genre:"action",title:"BattleNetBoy (rules reference)",author:"SUMA (SUMA-EXE)"},
 "lab/pocket-hidden-shape-match":{genre:"puzzle",title:"PlainRadarWar (abstract rule reference only)",author:"Atsuro Ida (iserlown-y)"},
 'lab/pocket-lantern-bracket-lab':{genre:'puzzle',title:'Reversi',author:'OBONO'},
 'lab/pocket-word-window-archive':{genre:'puzzle',title:'Hangman',author:'serisman'},
 'yard/pocket-cloud-notebook':{genre:'explore',title:'The Curse of AstaroK',author:'Press Play On Tape'},
} as const satisfies Record<LicensedPocketKey,{genre:PocketGenre;title:string;author:string}>;
export const POCKET_GENRE_IDS=Object.keys(POCKET_GENRES) as PocketGenre[];
export const isPocketGenre=(genre:unknown):genre is PocketGenre=>typeof genre==='string'&&Object.hasOwn(POCKET_GENRES,genre);
export const pocketList=(genre?:PocketGenre)=>LICENSED_POCKET_ENTRIES.filter(entry=>!genre||POCKET_ORIGINS[entry.key as LicensedPocketKey].genre===genre);

function seedFor(seed:number,cycle:number){
 let n=(seed^Math.imul(cycle+1,0x9e3779b9))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d)>>>0;
 n=Math.imul(n^(n>>>15),0x846ca68b)>>>0;
 return (n^(n>>>16))>>>0;
}
function order(size:number,seed:number,cycle:number){
 const result=Array.from({length:size},(_,i)=>i);
 let x=seedFor(seed,cycle)||1;
 for(let i=result.length-1;i>0;i--){
  x^=x<<13;x^=x>>>17;x^=x<<5;
  const j=(x>>>0)%(i+1);
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}
/** Contiguous seed bands grant every Mix cabinet one opening, in shuffled order within each band. */
export function pocketOpeningIndex(size:number,seed:number,cycle:number){
 if(size<2)return 0;
 const unsigned=seed>>>0;
 const band=Math.floor(unsigned/size),slot=unsigned%size;
 return order(size,(band^0x51d7348d)>>>0,cycle)[slot];
}
function mixOrder(size:number,seed:number,cycle:number){
 const result=order(size,seed,cycle);
 const opening=result.indexOf(pocketOpeningIndex(size,seed,cycle));
 if(opening>0)[result[0],result[opening]]=[result[opening],result[0]];
 return result;
}
/** Deal full passes through the eligible originals. No same title on a pass boundary unless that genre has only one title. */
export function pocketRound(seed:number,number:number,genre?:PocketGenre){
 const list=pocketList(genre);
 const position=number-1,pass=Math.floor(position/list.length),slot=position%list.length;
 // Genre shelves retain their existing seeded order; only the Mix opening is stratified.
 const shuffled=genre?order:mixOrder;
 const permutation=shuffled(list.length,seed,pass);
 if(list.length>1&&pass>0){
  // Swap the first two only. The previous pass's last index is stable when >=3.
  // A two-title genre alternates, so use the first pass's ordering indefinitely.
  if(list.length===2)return list[order(2,seed,0)[slot]];
  const previous=shuffled(list.length,seed,pass-1);
  if(permutation[0]===previous[previous.length-1])[permutation[0],permutation[1]]=[permutation[1],permutation[0]];
 }
 return list[permutation[slot]];
}
