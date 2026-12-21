import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/mini-games/after-school-rush/engine'; export * from './src/mini-games/after-school-rush/pocket/genreCatalog'; export * from './src/mini-games/after-school-rush/pocket/licensedEntries';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const registered=E.LICENSED_POCKET_ENTRIES.map(row=>row.key);
assert.equal(registered.length,105);
assert.equal(new Set(registered).size,registered.length,'no duplicate native cabinet entries');
const waveStoreDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
try{
 const mem=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)??null}});
 const wave=Object.fromEntries(registered.filter(key=>key!=='roof/hopper-spire-pilot').map((key,i)=>[key,{best:i}]));
 E.saveWavePocket(wave);
 assert.deepEqual(E.readWavePocket(),wave,'each native-wave archive discovery and score survives the common persistence allowlist');
}finally{
 if(waveStoreDescriptor)Object.defineProperty(globalThis,'localStorage',waveStoreDescriptor);
 else delete globalThis.localStorage;
}
const moonlanding=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-quiet-moon-landing');
assert(moonlanding);assert.equal(moonlanding.game.id,'pocket-quiet-moon-landing');assert.equal(moonlanding.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[moonlanding.key],{genre:'explore',title:'Lunar Lander Artemis IV',author:'Karl P. Williams'});
const kittenballoon=E.pocketList('sports').find(entry=>entry.key==='gym/pocket-kitten-balloon-relay');
assert(kittenballoon);assert.equal(kittenballoon.game.id,'pocket-kitten-balloon-relay');assert.equal(kittenballoon.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[kittenballoon.key],{genre:'sports',title:'Chri-Bocchi Cat',author:'OBONO'});
const starnumber=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-star-number-grid');
assert(starnumber);assert.equal(starnumber.game.id,'pocket-star-number-grid');assert.equal(starnumber.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[starnumber.key],{genre:'puzzle',title:'Sudoku-NBP',author:'Neil Pierson'});
const forkline=E.pocketList('race').find(entry=>entry.key==='yard/pocket-forkline-rally');
assert(forkline);assert.equal(forkline.game.id,'pocket-forkline-rally');assert.equal(forkline.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[forkline.key],{genre:'race',title:'Randocity',author:'pmwasson'});
const imprinthall=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-prism-imprint-hall');
assert(imprinthall);assert.equal(imprinthall.game.id,'pocket-prism-imprint-hall');assert.equal(imprinthall.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[imprinthall.key],{genre:'explore',title:'Lasers',author:'OBONO'});
const duskaviary=E.pocketList('care').find(entry=>entry.key==='yard/pocket-dusk-aviary-guide');
assert(duskaviary);assert.equal(duskaviary.game.id,'pocket-dusk-aviary-guide');assert.equal(duskaviary.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[duskaviary.key],{genre:'care',title:'Lion Tamer',author:'Press Play On Tape (Simon Holmes)'});
const tesserae=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-sunset-tesserae-box');
assert(tesserae);assert.equal(tesserae.game.id,'pocket-sunset-tesserae-box');assert.equal(tesserae.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[tesserae.key],{genre:'puzzle',title:'SameGame',author:'OBONO'});
const livewire=E.pocketList('action').find(entry=>entry.key==='yard/pocket-livewire-lantern');
assert(livewire);assert.equal(livewire.game.id,'pocket-livewire-lantern');assert.equal(livewire.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[livewire.key],{genre:'action',title:'Cooties Attack',author:'The Programming Raccoon (graziel666)'});
const ebbtide=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-ebbtide-lock-survey');
assert(ebbtide);assert.equal(ebbtide.game.id,'pocket-ebbtide-lock-survey');assert.equal(ebbtide.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[ebbtide.key],{genre:'explore',title:'Dark & Under',author:'Garage Collective'});
const footwork=E.pocketList('sports').find(entry=>entry.key==='gym/pocket-split-footwork');
assert(footwork);assert.equal(footwork.game.id,'pocket-split-footwork');assert.equal(footwork.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[footwork.key],{genre:'sports',title:'AthleticBoy',author:'Frank van de Ven'});
const postcard=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-automaton-postcard-slide');
assert(postcard);assert.equal(postcard.game.id,'pocket-automaton-postcard-slide');assert.equal(postcard.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[postcard.key],{genre:'puzzle',title:'Slide-XL',author:'Frank van de Ven'});
const mistcanopy=E.pocketList('action').find(entry=>entry.key==='yard/pocket-mist-canopy-lab');
assert(mistcanopy);assert.equal(mistcanopy.game.id,'pocket-mist-canopy-lab');assert.equal(mistcanopy.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[mistcanopy.key],{genre:'action',title:'To',author:'waday'});
const foldatlas=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-fold-atlas-circuit');
assert(foldatlas);assert.equal(foldatlas.game.id,'pocket-fold-atlas-circuit');assert.equal(foldatlas.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[foldatlas.key],{genre:'explore',title:'Shattered Lands',author:'tuxinator2009'});
const sunpatch=E.pocketList('care').find(entry=>entry.key==='yard/pocket-sunpatch-nap-nook');
assert(sunpatch);assert.equal(sunpatch.game.id,'pocket-sunpatch-nap-nook');assert.equal(sunpatch.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[sunpatch.key],{genre:'care',title:'Tower of Pain',author:'Fran J. Alvarez'});
const markettrio=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-market-trio-conveyor');
assert(markettrio);assert.equal(markettrio.game.id,'pocket-market-trio-conveyor');assert.equal(markettrio.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[markettrio.key],{genre:'puzzle',title:'Row Farm',author:'Glitsch3n'});
const warpshuttle=E.pocketList('action').find(entry=>entry.key==='yard/pocket-warp-shuttle-sprint');
assert(warpshuttle);assert.equal(warpshuttle.game.id,'pocket-warp-shuttle-sprint');assert.equal(warpshuttle.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[warpshuttle.key],{genre:'action',title:'Phos',author:'DLeinHellios (Dial)'});
const mosslight=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-mosslight-breath-survey');
assert(mosslight);assert.equal(mosslight.game.id,'pocket-mosslight-breath-survey');assert.equal(mosslight.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[mosslight.key],{genre:'explore',title:"Glove",author:"fuopy"});
const sunbeamguide=E.pocketList('care').find(entry=>entry.key==='yard/pocket-sunbeam-crossing-guide');
assert(sunbeamguide);assert.equal(sunbeamguide.game.id,'pocket-sunbeam-crossing-guide');assert.equal(sunbeamguide.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[sunbeamguide.key],{genre:'care',title:"The Social Distance Game",author:"Marcus Sanatan"});
const kanatrail=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-kana-trail-tickets');
assert(kanatrail);assert.equal(kanatrail.game.id,'pocket-kana-trail-tickets');assert.equal(kanatrail.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[kanatrail.key],{genre:'puzzle',title:"Bananonsense",author:"OBONO"});
const windowlightphoto=E.pocketList('action').find(entry=>entry.key==='yard/pocket-windowlight-photo-run');
assert(windowlightphoto);assert.equal(windowlightphoto.game.id,'pocket-windowlight-photo-run');assert.equal(windowlightphoto.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[windowlightphoto.key],{genre:'action',title:"Evade 2",author:"Modus Create, Inc."});
const starlit=E.pocketList('action').find(entry=>entry.key==='yard/pocket-starlit-parcel-deck');
assert(starlit);assert.equal(starlit.game.id,'pocket-starlit-parcel-deck');assert.equal(starlit.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[starlit.key],{genre:'action',title:'Back to the Jungle',author:'eried / Innovation Garage'});
const bracket=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-lantern-bracket-lab');
assert(bracket);assert.equal(bracket.game.id,'pocket-lantern-bracket-lab');assert.equal(bracket.game.seconds,12);
assert.deepEqual(E.POCKET_ORIGINS[bracket.key],{genre:'puzzle',title:'Reversi',author:'OBONO'});
const wordWindow=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-word-window-archive');
assert(wordWindow);assert.equal(wordWindow.game.id,'pocket-word-window-archive');assert.equal(wordWindow.game.seconds,25);
assert.deepEqual(E.POCKET_ORIGINS[wordWindow.key],{genre:'puzzle',title:'Hangman',author:'serisman'});
const skyBook=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-cloud-notebook');
assert(skyBook);assert.equal(skyBook.game.id,'pocket-cloud-notebook');assert.equal(skyBook.game.seconds,21);
assert.deepEqual(E.POCKET_ORIGINS[skyBook.key],{genre:'explore',title:'The Curse of AstaroK',author:'Press Play On Tape'});
const shadowPress=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-komorebi-shadow-press');
assert(shadowPress);assert.equal(shadowPress.game.id,'pocket-komorebi-shadow-press');assert.equal(shadowPress.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[shadowPress.key],{genre:'puzzle',title:'ArduLO',author:'Jon Thysell'});
const ribbon=E.pocketList('sports').find(entry=>entry.key==='gym/pocket-ribbon-duet');
assert(ribbon);assert.equal(ribbon.game.id,'pocket-ribbon-duet');assert.equal(ribbon.game.seconds,9);
assert.deepEqual(E.POCKET_ORIGINS[ribbon.key],{genre:'sports',title:'StickFighter',author:'Tony Mamacos'});
const acorn=E.pocketList('action').find(entry=>entry.key==='yard/pocket-acorn-loop-catcher');
assert(acorn);assert.equal(acorn.game.id,'pocket-acorn-loop-catcher');assert.equal(acorn.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[acorn.key],{genre:'action',title:'Crate Confusion',author:'phoboslab'});
const orbitLedger=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-orbit-ledger');
assert(orbitLedger);assert.equal(orbitLedger.game.id,'pocket-orbit-ledger');assert.equal(orbitLedger.game.seconds,21);
assert.deepEqual(E.POCKET_ORIGINS[orbitLedger.key],{genre:'puzzle',title:'Cribbage',author:'Press Play On Tape'});
const frost=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-frostglass-twin-dock');
assert(frost);assert.equal(frost.game.id,'pocket-frostglass-twin-dock');assert.equal(frost.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[frost.key],{genre:'puzzle',title:'Dark Star',author:'Mr.Blinky'});
const tailwind=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-tailwind-handoff-lab');
assert(tailwind);assert.equal(tailwind.game.id,'pocket-tailwind-handoff-lab');assert.equal(tailwind.game.seconds,20);
assert.deepEqual(E.POCKET_ORIGINS[tailwind.key],{genre:'puzzle',title:'Arduventure',author:'TEAM a.r.g.'});
const lens=E.pocketList('action').find(entry=>entry.key==='roof/pocket-observatory-lens-match');
assert(lens);assert.equal(lens.game.id,'pocket-observatory-lens-match');assert.equal(lens.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[lens.key],{genre:'action',title:'Arduboy extension prototype',author:'NoobGeek-Ilia'});
const canal=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-canal-colorworks');
assert(canal);assert.equal(canal.game.id,'pocket-canal-colorworks');assert.equal(canal.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[canal.key],{genre:'puzzle',title:'Flood Fill',author:'Gary Franz'});
const lantern=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-lantern-circuit-courier');
assert(lantern);assert.equal(lantern.game.id,'pocket-lantern-circuit-courier');assert.equal(lantern.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[lantern.key],{genre:'explore',title:'Star Honor',author:'Wenceslao Villanueva Jr'});
const prism=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-prism-seal-bench');
assert(prism);assert.equal(prism.game.id,'pocket-prism-seal-bench');assert.equal(prism.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[prism.key],{genre:'puzzle',title:'Psi Colo',author:'OBONO'});
const dawn=E.pocketList('race').find(entry=>entry.key==='yard/pocket-dawn-gear-courier');
assert(dawn);assert.equal(dawn.game.id,'pocket-dawn-gear-courier');assert.equal(dawn.game.seconds,25);
assert.deepEqual(E.POCKET_ORIGINS[dawn.key],{genre:'race',title:'Road Trip',author:'Press Play On Tape'});
assert.equal(E.pocketList('race').length,5);
const memoryPost=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-starlight-memory-post');
assert(memoryPost);assert.equal(memoryPost.game.id,'pocket-starlight-memory-post');assert.equal(memoryPost.game.seconds,28);
assert.deepEqual(E.POCKET_ORIGINS[memoryPost.key],{genre:'puzzle',title:'TnTank',author:'Vincentius Madya'});
const phaseRail=E.pocketList('action').find(entry=>entry.key==='yard/pocket-phase-rail-workshop');
assert(phaseRail);assert.equal(phaseRail.game.id,'pocket-phase-rail-workshop');assert.equal(phaseRail.game.seconds,25);
assert.deepEqual(E.POCKET_ORIGINS[phaseRail.key],{genre:'action',title:'Poitto',author:'inajob (@ina_ani)'});

const sunbeam=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-sunbeam-sums');
assert(sunbeam);assert.equal(sunbeam.game.id,'pocket-sunbeam-sums');assert.equal(sunbeam.game.seconds,20);
assert.deepEqual(E.POCKET_ORIGINS[sunbeam.key],{genre:'puzzle',title:'Calculate',author:'Frank van de Ven'});
const windward=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-windward-ring-flight');
assert(windward);assert.equal(windward.game.id,'pocket-windward-ring-flight');assert.equal(windward.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[windward.key],{genre:'explore',title:'Escape From Earth',author:'jaychugstein'});
const moonlight=E.pocketList('sports').find(entry=>entry.key==='gym/pocket-moonlight-mini-putt');
assert(moonlight);assert.equal(moonlight.game.id,'pocket-moonlight-mini-putt');assert.equal(moonlight.game.seconds,29);
assert.deepEqual(E.POCKET_ORIGINS[moonlight.key],{genre:'sports',title:'2D Minigolf',author:'David (Bennett) Ballentine'});
const books=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-library-book-relay');
assert(books);assert.equal(books.game.id,'pocket-library-book-relay');assert.equal(books.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[books.key],{genre:'puzzle',title:'Forest Trader',author:'Brian Smith'});
const snow=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-snowline-repair-cart');
assert(snow);assert.equal(snow.game.id,'pocket-snowline-repair-cart');assert.equal(snow.game.seconds,27);
assert.deepEqual(E.POCKET_ORIGINS[snow.key],{genre:'explore',title:'MicroTank',author:'Thomas Hartmann'});
const klondike=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-klondike-workshop');
assert(klondike);assert.equal(klondike.game.id,'pocket-klondike-workshop');assert.equal(klondike.game.seconds,30);
const arc=E.pocketList('action').find(entry=>entry.key==='yard/pocket-clockwork-arc-lab');
assert(arc);assert.equal(arc.game.id,'pocket-clockwork-arc-lab');assert.equal(arc.game.seconds,23);
assert.deepEqual(E.POCKET_ORIGINS[arc.key],{genre:'action',title:'Devil Pendulum World 1.02',author:'dima-78'});
const letterpress=E.pocketList('action').find(entry=>entry.key==='yard/pocket-letterpress-paths');
assert(letterpress);assert.equal(letterpress.game.id,'pocket-letterpress-paths');assert.equal(letterpress.game.seconds,29);
assert.deepEqual(E.POCKET_ORIGINS[letterpress.key],{genre:'action',title:'Turtle Bridge',author:'Press Play On Tape'});
const rook=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-little-rook-studio');
assert(rook);assert.equal(rook.game.id,'pocket-little-rook-studio');assert.equal(rook.game.seconds,30);
assert.deepEqual(E.POCKET_ORIGINS[rook.key],{genre:'puzzle',title:'Little Rook Chess',author:'Oliver Kraus'});
const rain=E.pocketList('care').find(entry=>entry.key==='yard/pocket-rain-garden-relay');
assert(rain);assert.equal(rain.game.id,'pocket-rain-garden-relay');assert.equal(rain.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[rain.key],{genre:'care',title:'Rain Garden Relay',author:'Press Play On Tape'});
const relay=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-satellite-relay');
assert(relay);assert.equal(relay.game.id,'pocket-satellite-relay');assert.equal(relay.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[relay.key],{genre:'puzzle',title:'Satellite Relay Workshop',author:'Freezing Snail'});
const seeds=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-bangi-star-seeds');
assert(seeds);assert.equal(seeds.game.id,'pocket-bangi-star-seeds');assert.equal(seeds.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[seeds.key],{genre:'puzzle',title:'Bangi',author:'Ignacio Vina'});
const spark=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-spark-chime-school');
assert(spark);assert.equal(spark.game.seconds,20);assert.equal(spark.game.id,'pocket-spark-chime-school');
assert.deepEqual(E.POCKET_ORIGINS[spark.key],{genre:'puzzle',title:'Spark Chime',author:'poevoid'});
const breeze=E.pocketList('action').find(entry=>entry.key==='yard/pocket-shadow-breeze-mail');
assert(breeze);assert.equal(breeze.game.seconds,16);assert.equal(breeze.game.id,'pocket-shadow-breeze-mail');
assert.deepEqual(E.POCKET_ORIGINS[breeze.key],{genre:'action',title:'Shadow Runner',author:'TEAM a.r.g.'});
const starlamp=E.pocketList('action').find(entry=>entry.key==='lab/pocket-starlamp-beat-lab');
assert(starlamp);assert.equal(starlamp.game.seconds,9);assert.equal(starlamp.game.id,'pocket-starlamp-beat-lab');
assert.deepEqual(E.POCKET_ORIGINS[starlamp.key],{genre:'action',title:'Starlamp Beat',author:'shiyouganai'});
const hashi=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-hashi-star-waterway');
assert(hashi);assert.equal(hashi.game.seconds,26);assert.equal(hashi.game.id,'pocket-hashi-star-waterway');
assert.deepEqual(E.POCKET_ORIGINS[hashi.key],{genre:'puzzle',title:'Hashi',author:'Sebastian Nowozin'});
const catacomb=E.pocketList('explore').find(entry=>entry.key==='lab/pocket-catacomb-archive');
assert(catacomb);assert.equal(catacomb.game.seconds,26);assert.equal(catacomb.game.id,'pocket-catacomb-archive');
assert.deepEqual(E.POCKET_ORIGINS[catacomb.key],{genre:'explore',title:'Catacombs of the Damned',author:'James Howard'});
const dice=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-farkle-classroom-dice');
assert(dice);assert.equal(dice.game.seconds,18);assert.equal(dice.game.id,'pocket-farkle-classroom-dice');
assert.deepEqual(E.POCKET_ORIGINS[dice.key],{genre:'puzzle',title:'Farkle',author:'Press Play On Tape'});
const park=E.pocketList('care').find(entry=>entry.key==='yard/pocket-poop-panic-puddle-park');
assert(park);assert.equal(park.game.seconds,10);assert.equal(park.game.id,'pocket-poop-panic-puddle-park');
assert.deepEqual(E.POCKET_ORIGINS[park.key],{genre:'care',title:'Poop Panic',author:'inajob'});
const rift=E.pocketList('explore').find(entry=>entry.key==='lab/pocket-rift-glowlane');
assert(rift);assert.equal(rift.game.seconds,22);assert.equal(rift.game.id,'pocket-rift-glowlane');
assert.deepEqual(E.POCKET_ORIGINS[rift.key],{genre:'explore',title:'Rift',author:'sub1inear'});
const canopy=E.pocketList('explore').find(entry=>entry.key==='lab/pocket-mystic-balloon-canopy-lab');
assert(canopy);assert.equal(canopy.game.seconds,22);assert.equal(canopy.game.id,'pocket-mystic-balloon-canopy-lab');
assert.deepEqual(E.POCKET_ORIGINS[canopy.key],{genre:'explore',title:'Mystic Balloon',author:'TEAM a.r.g.'});
const whist=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-german-whist-lantern-library');
assert(whist);assert.equal(whist.game.seconds,26);assert.equal(whist.game.id,'pocket-german-whist-lantern-library');
assert.deepEqual(E.POCKET_ORIGINS[whist.key],{genre:'puzzle',title:'German Whist',author:'Press Play On Tape'});
const sirene=E.pocketList('action').find(entry=>entry.key==='yard/pocket-sirene-tide-lantern');
assert(sirene);assert.equal(sirene.game.seconds,18);assert.equal(sirene.game.id,'pocket-sirene-tide-lantern');
assert.deepEqual(E.POCKET_ORIGINS[sirene.key],{genre:'action',title:'Sirène',author:'TEAM a.r.g.'});const aurora=E.pocketList('race').find(entry=>entry.key==='yard/pocket-fast-aurora-circuit');
assert(aurora);assert.equal(aurora.game.seconds,22);assert.equal(aurora.game.id,'pocket-fast-aurora-circuit');
assert.deepEqual(E.POCKET_ORIGINS[aurora.key],{genre:'race',title:'Fast',author:'Byron Holldorf'});
const mirror=E.pocketList('explore').find(entry=>entry.key==='lab/pocket-escaper-droid-mirror-archive');
assert(mirror);assert.equal(mirror.game.seconds,22);assert.equal(mirror.game.id,'pocket-escaper-droid-mirror-archive');
assert.deepEqual(E.POCKET_ORIGINS[mirror.key],{genre:'explore',title:'Escaper Droid',author:'TEAM a.r.g.'});
const lights=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-fantasy-rampage');
assert(lights);assert.equal(lights.game.seconds,22);assert.equal(lights.game.id,'pocket-fantasy-rampage');
assert.deepEqual(E.POCKET_ORIGINS[lights.key],{genre:'puzzle',title:'Fantasy Rampage',author:'TEAM a.r.g.'});
const micro=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-microtd-garden-lab');
assert(micro);assert.equal(micro.game.seconds,26);assert.equal(micro.game.id,'pocket-microtd-garden-lab');
assert.deepEqual(E.POCKET_ORIGINS[micro.key],{genre:'puzzle',title:'MicroTD',author:'Miloslav Číž (drummyfish)'});
const lunar=E.pocketList('race').find(entry=>entry.key==='yard/pocket-ardubuggy-lunar-relay');
assert(lunar);assert.equal(lunar.game.seconds,22);assert.equal(lunar.game.id,'pocket-ardubuggy-lunar-relay');
assert.deepEqual(E.POCKET_ORIGINS[lunar.key],{genre:'race',title:'ArduBuggy',author:'NonoNano'});
const trolly=E.pocketList('action').find(entry=>entry.key==='yard/pocket-trolly-fish-lantern-current');
assert(trolly);assert.equal(trolly.game.seconds,22);assert.equal(trolly.game.id,'pocket-trolly-fish-lantern-current');
assert.deepEqual(E.POCKET_ORIGINS[trolly.key],{genre:'action',title:'Trolly Fish',author:'TEAM a.r.g.'});
const down=E.pocketList('action').find(entry=>entry.key==='yard/pocket-downdraft-shaft');
assert(down);assert.equal(down.game.seconds,28);assert.equal(down.game.id,'pocket-downdraft-shaft');
assert.deepEqual(E.POCKET_ORIGINS[down.key],{genre:'action',title:'DownDraft',author:'Tony Mamacos'});
const pixel=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-pixelportal-tidal-arches');
assert(pixel);assert.equal(pixel.game.seconds,22);assert.equal(pixel.game.id,'pocket-pixelportal-tidal-arches');
assert.deepEqual(E.POCKET_ORIGINS[pixel.key],{genre:'puzzle',title:'PixelPortal',author:'jaguile6'});
const buck=E.pocketList('action').find(entry=>entry.key==='yard/pocket-buck-clockwork');
assert(buck);assert.equal(buck.game.seconds,26);assert.equal(buck.game.id,'pocket-buck-clockwork');
assert.deepEqual(E.POCKET_ORIGINS[buck.key],{genre:'action',title:'Buck Off',author:'jaychugstein'});
const jelliboi=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-jelliboi-lantern-tide');
assert(jelliboi);assert.equal(jelliboi.game.seconds,22);assert.equal(jelliboi.game.id,'pocket-jelliboi-lantern-tide');
assert.deepEqual(E.POCKET_ORIGINS[jelliboi.key],{genre:'explore',title:'JelliBoi',author:'FreezingSnail'});
const banana=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-banana-rocker');
assert(banana);assert.equal(banana.game.seconds,22);assert.equal(banana.game.id,'pocket-banana-rocker');
assert.deepEqual(E.POCKET_ORIGINS[banana.key],{genre:'puzzle',title:'Banana Rocker',author:'Tommy (rockTronica)'});
const starvault=E.pocketList('explore').find(entry=>entry.key==='lab/pocket-ardudemon-starvault');
assert(starvault);assert.equal(starvault.game.seconds,22);assert.equal(starvault.game.id,'pocket-ardudemon-starvault');
assert.deepEqual(E.POCKET_ORIGINS[starvault.key],{genre:'explore',title:'ArduDemon',author:'Sublinear'});
const octet=E.pocketList('care').find(entry=>entry.key==='yard/pocket-octet-night');
assert(octet);assert.equal(octet.game.seconds,22);assert.equal(octet.game.id,'pocket-octet-night');
assert.deepEqual(E.POCKET_ORIGINS[octet.key],{genre:'care',title:'Octet Night',author:'Fran J. Alvarez'});
const lakeshore=E.pocketList('care').find(entry=>entry.key==='yard/pocket-lagunita-lakeshore');
assert(lakeshore);assert.equal(lakeshore.game.seconds,26);assert.equal(lakeshore.game.id,'pocket-lagunita-lakeshore');
assert.deepEqual(E.POCKET_ORIGINS[lakeshore.key],{genre:'care',title:'Lagunita',author:'Renato Grottesi / Guus Sliepen'});
const undertow=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-undertow-beacon');
assert(undertow);assert.equal(undertow.game.seconds,32);
assert.deepEqual(E.POCKET_ORIGINS[undertow.key],{genre:'puzzle',title:'Undertow',author:'bitb4nger'});
const tackle=E.pocketList('care').find(entry=>entry.key==='yard/pocket-tackle-box');
assert(tackle);assert.equal(tackle.game.seconds,22);
assert.deepEqual(E.POCKET_ORIGINS[tackle.key],{genre:'care',title:'Tackle Box',author:'Matt Greer'});
const jumpboy=E.pocketList('action').find(entry=>entry.key==='roof/pocket-jump-boy-2');
assert(jumpboy);assert.equal(jumpboy.game.seconds,16);
assert.deepEqual(E.POCKET_ORIGINS[jumpboy.key],{genre:'action',title:'Jump Boy 2',author:'t-iwasaki'});
const glasswind=E.pocketList('action').find(entry=>entry.key==='yard/pocket-dazzle-glasswind');
assert(glasswind);assert.equal(glasswind.game.seconds,26);assert.equal(glasswind.game.id,'pocket-dazzle-glasswind');
assert.deepEqual(E.POCKET_ORIGINS[glasswind.key],{genre:'action',title:'Dazzle Dash',author:'Peter Brown'});
const starPeg=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-star-peg-solitaire');
assert(starPeg);assert.equal(starPeg.game.seconds,29);assert.equal(starPeg.game.id,'pocket-star-peg-solitaire');
assert.deepEqual(E.POCKET_ORIGINS[starPeg.key],{genre:'puzzle',title:'Peg Solitaire',author:'Frank van de Ven'});
const mosaic=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-tiles-mosaic');
assert(mosaic);assert.equal(mosaic.game.seconds,22);
assert.deepEqual(E.POCKET_ORIGINS[mosaic.key],{genre:'puzzle',title:'Tiles',author:'Frank van de Ven'});
assert.deepEqual(E.pocketList('explore').map(entry=>entry.key),[
 'lab/pocket-hollow-seeker','yard/pocket-maze-rider','yard/pocket-incher','lab/pocket-ardudemon-starvault','yard/pocket-jelliboi-lantern-tide',mirror.key,canopy.key,rift.key,catacomb.key,snow.key,windward.key,lantern.key,skyBook.key,moonlanding.key,imprinthall.key,ebbtide.key,foldatlas.key,mosslight.key,
]);
const incher=E.pocketList('explore').find(entry=>entry.key==='yard/pocket-incher');
assert(incher);assert.equal(incher.game.seconds,26);
assert.deepEqual(E.POCKET_ORIGINS[incher.key],{genre:'explore',title:'Incher',author:'Dial (DLeinHellios)'});
assert.deepEqual(E.pocketList('puzzle').map(entry=>entry.key),[
 'lab/pocket-waterline','yard/pocket-pawn-path','lab/pocket-joinery','lab/pocket-light-greenhouse',
 'roof/pocket-starcross','lab/pocket-montana','lab/pocket-logix','lab/pocket-knight-move',
 'lab/pocket-ring-puzzle','lab/pocket-santa-packer','lab/pocket-floor-fall','lab/pocket-go-home-specimen-lab',
 'lab/pocket-tiles-mosaic','lab/pocket-star-peg-solitaire','lab/pocket-undertow-beacon','lab/pocket-pixelportal-tidal-arches',
 'lab/pocket-banana-rocker','lab/pocket-microtd-garden-lab','lab/pocket-fantasy-rampage','lab/pocket-german-whist-lantern-library',
 'lab/pocket-farkle-classroom-dice','lab/pocket-hashi-star-waterway','lab/pocket-spark-chime-school','lab/pocket-bangi-star-seeds',
 'lab/pocket-satellite-relay','lab/pocket-little-rook-studio','lab/pocket-klondike-workshop','lab/pocket-library-book-relay',
 'lab/pocket-sunbeam-sums','lab/pocket-starlight-memory-post','lab/pocket-prism-seal-bench','lab/pocket-canal-colorworks',
 'lab/pocket-tailwind-handoff-lab',
 'lab/pocket-frostglass-twin-dock',
 'lab/pocket-orbit-ledger',
 shadowPress.key,wordWindow.key,bracket.key,starnumber.key,tesserae.key,postcard.key,markettrio.key, kanatrail.key,
]);
const specimen=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-go-home-specimen-lab');
assert(specimen);assert.equal(specimen.game.seconds,24);
assert.equal(specimen.game.id,'pocket-go-home-specimen-lab');
assert(!registered.some(key=>/go-home-dash/.test(key)));
assert.deepEqual(E.POCKET_ORIGINS[specimen.key],{genre:'puzzle',title:'Go Home',author:'Frank van de Ven'});
assert.deepEqual(E.pocketList('action').map(entry=>entry.key),[
 'roof/hopper-spire-pilot','gym/pocket-breakout-v','roof/pocket-flappy-ball','roof/pocket-rooftop-rescue','roof/pocket-stellar-impact',
 'yard/pocket-dazzle-glasswind','roof/pocket-jump-boy-2','yard/pocket-buck-clockwork','yard/pocket-downdraft-shaft',trolly.key,sirene.key,starlamp.key,breeze.key,letterpress.key,arc.key,phaseRail.key,lens.key,acorn.key,starlit.key,livewire.key,mistcanopy.key,warpshuttle.key,windowlightphoto.key,
]);
const stellar=E.pocketList('action').find(entry=>entry.key==='roof/pocket-stellar-impact');
assert(stellar);assert.equal(stellar.game.seconds,16);
assert(E.pocketList('puzzle').some(entry=>entry.key==='lab/pocket-floor-fall'));
assert.deepEqual(E.POCKET_ORIGINS['lab/pocket-floor-fall'],{genre:'puzzle',title:'Floor Fall',author:'Pharap'});
const packer=E.pocketList('puzzle').find(entry=>entry.key==='lab/pocket-santa-packer');
assert(packer);assert.equal(packer.game.seconds,22);
assert(E.pocketList('puzzle').some(entry=>entry.key==='lab/pocket-ring-puzzle'));
assert.deepEqual(E.POCKET_ORIGINS['lab/pocket-ring-puzzle'],{genre:'puzzle',title:'Ring Puzzle',author:'Skuratovich Sergey'});
assert.equal(E.POCKET_GENRE_IDS.length,6);
assert.deepEqual(Object.fromEntries(E.POCKET_GENRE_IDS.map(g=>[g,E.pocketList(g).length])),{action:23,puzzle:43,explore:18,race:5,sports:6,care:10});
assert.deepEqual(E.pocketList('race').map(entry=>entry.key),['yard/pocket-research-rally',lunar.key,aurora.key,dawn.key,forkline.key]);
assert(registered.every(key=>E.POCKET_ORIGINS[key].title&&E.POCKET_ORIGINS[key].author));
const baselineFirst='yard/pocket-cloudgarden';
const uncoveredSecond=new Set(registered.filter(key=>key!==baselineFirst));
for(let seed=0;seed<131_072&&uncoveredSecond.size;seed++){
 if(E.pocketRound(seed,1).key===baselineFirst)uncoveredSecond.delete(E.pocketRound(seed,2).key);
}
assert.deepEqual([...uncoveredSecond],[],'all natural QA cabinets can follow a real Toyokumono opening within the bounded seed search');
assert.deepEqual(E.pocketList('sports').map(entry=>entry.key),['gym/pocket-ardu-skiing','gym/pocket-reverse-mermaid-hockey',moonlight.key,ribbon.key,kittenballoon.key,footwork.key]);
for(let seed=0;seed<512;seed++)for(let i=1;i<=registered.length;i++)assert.notEqual(E.pocketRound(seed,i,'sports').key,E.pocketRound(seed,i+1,'sports').key,'sports shelf cannot repeat a title back to back');
assert.deepEqual(E.pocketList('care').map(entry=>entry.key),['yard/pocket-cloudgarden','yard/pocket-pocketchi','yard/pocket-tackle-box','yard/pocket-lagunita-lakeshore','yard/pocket-octet-night',park.key,rain.key,duskaviary.key,sunpatch.key,sunbeamguide.key]);
assert.equal(new Set(registered).size,registered.length);
assert.deepEqual(Object.keys(E.POCKET_ORIGINS).sort(),registered.toSorted());
assert.equal(E.startPocketRush(0,'legacy').tag,'lobby','legacy categories cannot enter native Rush');
for(const genre of [undefined,...E.POCKET_GENRE_IDS]){
 const list=E.pocketList(genre);
 const valid=new Set(list.map(row=>row.key));
 assert(valid.size>0);
 for(let seed=0;seed<512;seed++){
  let last;
  for(let pass=0;pass<3;pass++){
   const keys=[];
   for(let slot=0;slot<list.length;slot++){
    const row=E.pocketRound(seed,pass*list.length+slot+1,genre);
    assert(row&&valid.has(row.key)&&!row.game.action);
    if(list.length>1)assert.notEqual(row.key,last,'no title repeats across a shuffle boundary');
    last=row.key;keys.push(row.key);
   }
   assert.deepEqual(new Set(keys),valid,'every title is dealt once per pass');
  }
 }
}
// Seed-band fairness does not depend on the current roster length.
for(const size of [41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,80,128,525]){
 for(const band of [0,1,23,145,951,40957]){
  for(const cycle of [0,1,5]){
   const openings=new Set(Array.from({length:size},(_,i)=>E.pocketOpeningIndex(size,band*size+i,cycle)));
   assert.deepEqual([...openings].sort((a,b)=>a-b),Array.from({length:size},(_,i)=>i),size+' consecutive seeds cover each opening exactly once');
  }
 }
}
// Audit the old titles too: adding another port cannot hide one until a later pass.
const first=new Map(registered.map(key=>[key,0]));
const broad=new Map(first);
const firstWindow=2048;
for(let seed=0;seed<8192;seed++){
 const key=E.pocketRound(seed,1).key;
 broad.set(key,broad.get(key)+1);
 if(seed<firstWindow)first.set(key,first.get(key)+1);
}
const expectedOpening=8192/registered.length;
for(const key of registered){
 assert(first.get(key)>=Math.floor(firstWindow/registered.length*.60),key+' must appear in the first-round distributions');
 assert(Math.abs(broad.get(key)-expectedOpening)<expectedOpening*.18,key+' should have a fair share of Mix openings');
}
console.log('PASS '+registered.length+' first-round distributions',Object.fromEntries(first));
for(let seed=0;seed<128;seed++){
 let stage=E.startPocketRush(1,undefined,seed);
 for(let number=1;number<=registered.length;number++){
  assert.equal(stage.tag,'ready');assert.equal(stage.run.number,number);
  assert(registered.includes(stage.round.entry.key));assert.equal(stage.round.entry.game.action,undefined);
  assert.equal(Boolean(stage.round.entry.game.boss),number%8===0);
  assert.equal(stage.round.speed,1,'native WASM cadence is not rescaled');
  stage=E.step(stage,stage.now+E.readyDuration(stage));
  const wrong=registered.find(id=>id!==stage.round.entry.key);
  assert.strictEqual(E.finishPocketTrial(stage,stage.now+1,wrong,true),stage);
  const frozen=E.pause(stage,stage.now+2);
  assert.strictEqual(E.finishPocketTrial(frozen,frozen.now+5,stage.round.entry.key,true),frozen);
  assert.strictEqual(E.step(frozen,frozen.now+1_000),frozen);
  stage=E.finishPocketTrial(stage,stage.now+3,stage.round.entry.key,true);
  assert.equal(stage.outcome,'clear');
  assert.strictEqual(E.finishPocketTrial(stage,stage.now+1,stage.round.entry.key,true),stage,'completion accepted once');
  stage=E.step(stage,stage.now+E.feedbackDuration(stage));
  if(number%8===0){
   assert.equal(stage.tag,'study');assert.equal(stage.run.number,number+1);
   assert.strictEqual(E.step(stage,stage.run.number+500_000),stage);
   stage=E.resumeAfterStudy(stage,5_000_000+number);
  }
 }
}
console.log('PASS all '+registered.length+' registered original ports, 512 seeds per shelf, native finals, pause/once-only signals and study boundaries');
