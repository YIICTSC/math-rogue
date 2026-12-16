import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-outdoor-six-'));
const twoD=process.env.ISLAND_FURNITURE_2D==='1';
const wave=process.env.ISLAND_OUTDOOR_WAVE;
const mode=twoD?'2d':'webgl';
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite-'+mode),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'outdoor-furniture-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1',...twoD?['--disable-webgl']:[]]});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const context=await browser.newContext({viewport:twoD?{width:844,height:390}:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await context.route('**/*',r=>r.request().url().startsWith(url.split('/island-test')[0])?r.continue():r.abort());
 const errors=[];
 const day=Date.UTC(2026,6,1,3);
 let page,field,scene,editor,confirm;
 const openPage=async time=>{
  // Close the active renderer instead of reloading a live software-WebGL tab.
  // The same context retains the real localStorage save across fresh documents.
  await page?.close();
  page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(35000);
  await page.clock.setFixedTime(time);
  await page.goto(url,{waitUntil:'commit'});
  field=page.locator('[data-island-phase=field]');scene=page.locator('[data-island-scene]');
  editor=page.getByRole('dialog',{name:'屋外設備'});
  confirm=editor.locator('[data-outdoor-confirm]');
 };
 await openPage(day);
 const ids=wave==='13B'?[
  'sky-lunar-phase-arc-table','sky-observer-telescope-tube','sky-equinox-sundial-section','sky-three-constellation-relief',
  'sky-solar-eclipse-alignment','sky-meteor-radiant-fan','sky-saturn-ring-section','marine-tide-line-terraces',
  'marine-eelgrass-cutaway','marine-shell-growth-ridges','marine-coastal-current-section','marine-intertidal-barnacle-cluster',
  'marine-dune-root-cross-section','marine-drift-seed-comparison','forest-deadwood-food-web','forest-canopy-light-levels',
  'forest-pinecone-seed-cross-section','forest-woodpecker-nesting-face','forest-leaf-vein-relief','forest-watershed-root-sponge',
  'forest-track-print-comparison','wayfinding-cardinal-rose-floor','wayfinding-contour-map-layer-stack','wayfinding-distance-post-comparison',
  'wayfinding-line-of-sight-peaks','wayfinding-accessible-trail-profile','wayfinding-rest-bay-wind-shelter',
 ]:wave==='13A'?[
  'japanese-raked-sand-study','japanese-garden-straw-sandal-plaque','japanese-bamboo-deer-screen-model','japanese-pond-iris-basket-model',
  'japanese-folded-screen-pond-art','japanese-moss-stone-milepost','japanese-cherry-bough-umbrella-replica','nordic-birch-path-log-pins',
  'nordic-cabin-wool-rail','nordic-willow-snow-shoe-plaque','nordic-frosted-birch-fern-box','nordic-ceramic-flask-nook',
  'nordic-two-tone-windowbox','nordic-riverside-rowboat-oar-rack','antique-stone-postcard-ledge','antique-walking-stick-stone-rack',
  'antique-stone-rose-dial-relief','antique-narrow-hourglass-display','antique-pressed-ivy-frame','antique-stone-music-scroll-case',
  'antique-stone-coin-flip-tile','garden-spring-sparrow-nest-view','garden-late-spring-blossom-tunnel-model','garden-early-summer-rill-miniature',
  'garden-midsummer-vine-parasol-model','garden-autumn-brown-acorn-box','garden-winter-stacked-snowbirds','garden-four-season-post-marker',
 ]:wave==='12B'?[
  'harbortrip-ferry-profile-model','shopping-arcade-rain-canopy-model','shopping-tailor-window-mannequin','shopping-sweet-shop-tin-window',
  'shopping-florist-wrapping-window','shopping-bookshop-bay-window','shopping-optician-spectacle-sign','harbortrip-gangway-cutaway',
  'harbortrip-helm-pedestal-display','harbortrip-harbor-route-chart','harbortrip-channel-buoy-model','harbortrip-cabin-porthole-display',
  'snowplay-wool-scarf-snowman','snowplay-brick-tunnel-miniature','snowplay-curling-house-model','snowplay-saucer-sled-cutaway',
  'snowplay-snowshoe-print-display','snowplay-snowy-flag-course-model','fieldtrip-group-roll-call-board','fieldtrip-foldout-route-board-model',
  'fieldtrip-numbered-backpack-rack','fieldtrip-stream-sample-tray-model','fieldtrip-rubbing-sample-station','fieldtrip-group-photo-step-marks',
 ]:wave==='12A'?[
  'apiary-solitary-bee-hotel-model','orchard-fruit-ladder-model','orchard-fruit-grading-ramp-model','orchard-grafting-bench-model',
  'orchard-pruning-twig-bundle','orchard-blossom-walk-plaque','orchard-bird-net-roll-prop','apiary-smoker-model-inactive',
  'apiary-comb-frame-exhibit','apiary-wax-mold-set-model','apiary-veil-apron-stand','apiary-pebble-water-tray',
  'field-cloth-row-cover-model','field-pitchfork-border-ornament','field-farm-wind-vane-model','field-hand-plow-model',
  'field-garlic-braid-drying-post','field-frost-straw-cover-display','porch-evening-cushion-pile','porch-rolled-reed-blind-rail',
  'porch-charcoal-brazier-replica-unlit','porch-quiet-sewing-box','porch-closed-umbrella-drip-stand','porch-domino-low-board-model',
 ]:wave==='11B'?[
  'market-striped-textile-bolt-counter','civic-round-table-meeting-pavilion','civic-puzzle-petal-table','civic-paired-listening-tubes',
  'civic-welcome-speech-sculpture','civic-dance-footprint-plaque','civic-lost-property-hook-board','market-terracotta-pot-stall',
  'market-bakers-tasting-canopy','market-used-book-crate-ramp','market-spice-drawer-mosaic','market-open-umbrella-mending',
  'culture-shadow-puppet-screen','culture-indigo-dye-frame','culture-calligraphy-brush-station','culture-tea-ceremony-miniature',
  'culture-woodblock-print-press-model','culture-folk-mask-gallery-stand','sportsfield-basketball-halfcourt-model','sportsfield-volleyball-net-layout',
  'sportsfield-long-jump-pit-model','sportsfield-baseball-diamond-model','sportsfield-tug-rope-centermark','sportsfield-agility-ladder-layout',
 ]:wave==='11A'?[
  'japanese-moon-viewing-tray','japanese-night-paper-lamp-replica','japanese-pond-edge-stone-bench-model','japanese-bamboo-wind-screen',
  'japanese-koi-water-ripple-plaque','western-evening-tea-rail','western-path-silhouette-iron-gate','western-garden-globe-dusk-replica',
  'western-stone-heron-pond-statue','western-night-fern-planter','antique-park-telescope-replica','antique-cameo-path-medallion',
  'antique-pocket-watch-path-sculpture','antique-brass-watering-globe-stand','magic-wisp-crystal-cairn','magic-brook-floating-map-replica',
  'magic-night-pool-orb-arch','magic-moth-garden-sign','magic-firefly-jar-replica-unlit','spring-petal-skimming-tray',
  'summer-folded-night-fans','autumn-gourd-and-maple-marker','winter-frost-bough-perch','rainy-season-hydrangea-tile-marker',
 ]:wave==='10B'?[
  'fairground-cotton-candy-counter','plaza-bronze-crest-relief','plaza-ribbon-kinetic-sculpture','plaza-sorting-arch-display',
  'plaza-quartet-sheet-stage','fairground-bumper-car-display','fairground-ring-toss-shelf','fairground-snail-parade-float',
  'schoolyard-sprint-hurdles-model','schoolyard-stevenson-screen-model','schoolyard-chalk-eraser-cleaner-model','schoolyard-folded-gym-mat-rack',
  'station-flap-arrival-board','station-turnout-cutaway','station-platform-baggage-trolley','station-ticket-punch-lectern',
  'tourist-route-seal-station-model','tourist-postcard-spindle','tourist-upland-contour-model','tourist-owl-waymark-miniature',
 ]:wave==='10A'?[
  'garden-herb-pot-steps','garden-hanging-begonia-basket','garden-miniature-bonsai-shelf','garden-tipped-clay-pot-stack',
  'garden-pea-climbing-tripod','garden-leaf-coldframe-miniature','garden-hedgehog-hide-model','garden-rain-chain-catch-pot',
  'shore-shell-shadowbox','shore-dock-rope-coil','shore-seaweed-drying-mat','shore-lighthouse-lens-replica',
  'shore-maritime-flag-post','shore-beach-toy-chest','shore-seaglass-mosaic-inset','shore-beach-boot-rinse-crate',
  'farm-apiary-demonstration-box','farm-seed-row-measuring-pegs','farm-miniature-cider-press','farm-egg-collecting-tray',
  'farm-stile-fence-display','farm-fermentation-crock-row','farm-rooftop-wind-hawk-display','farm-barn-tack-wall-display',
 ]:wave==='9'?[
  'garden-swing-bird-feeder','garden-seed-label-crate','garden-rain-chime-canopy','garden-succulent-triad',
  'garden-stepping-stone-display','garden-picnic-basket-blanket','japanese-ema-rail-model','western-rose-trellis-marker',
  'nordic-porch-boot-brush','antique-ceramic-urn-plinth','retro-box-camera-stand','schoolyard-seedling-observation',
  'magic-crystal-visitor-chime','orbital-airlock-door-cutaway','shore-driftwood-seat-display','farm-field-birdbath-planting-tray',
  'urban-cafe-sidewalk-menu','fairground-pinwheel-west-sign',
 ]:wave==='8'?[
  'urban-sheltered-bus-stop-model','garden-stone-wash-basin','western-garden-page-lectern','nordic-folded-trail-stools',
  'antique-compass-rose-bench','retro-picnic-radio-display','schoolyard-handwash-display','magic-runestone-path-marker',
  'orbital-receiving-dish-display','harbor-rescue-gear-rack','farm-woven-produce-baskets','fairground-carousel-organ-model',
 ]:wave==='7'?[
  'festival-taiko-display','garden-sundial-display','nordic-firewood-shelter','antique-postal-scale-display',
  'retro-outdoor-film-projector','schoolyard-relay-podium','magic-moon-phase-orbit','orbital-solar-charger-demo',
  'harbor-tide-reading-post','farm-herb-drying-shelf','urban-bike-repair-display','fairground-ticket-booth-model',
 ]:wave==='6'?[
  'harbor-kayak-cradle','garden-bamboo-water-clock-model','nordic-terrace-skis','garden-checker-table-model',
  'schoolyard-chime-frame-model','farm-saddling-rail','magic-lantern-blossom-statue','fairground-bell-tower-model',
  'orbital-rover-wheel-monument','town-tram-rail-plaque','antique-garden-tool-caddy','woodland-mushroom-sign-model',
 ]:wave==='5'?[
  'harbor-mechanical-gantry-model','garden-paper-parasol','garden-poodle-topiary','nordic-clothesline-frame',
  'antique-hand-pump-model','magic-owl-parcel-nook','farm-rainwater-catcher','schoolyard-little-library',
  'schoolyard-sports-cage','fairground-balloon-photo-prop','fairground-seahorse-spring-model','orbital-robot-directory-statue',
 ]:wave==='4'?[
  'antique-lookout-telescope','garden-ema-rack','nordic-sled-display','schoolyard-soccer-goal-model',
  'magic-crystal-garden','harbor-net-drying-frame','farm-glass-coldframe','city-crossing-signal-model',
 ]:['shore-sail-sculpture','fairground-teacup-statue','schoolyard-chalkboard','field-straw-scarecrow','garden-arch-stone-lantern','ridge-weather-monitor'];
 const [id]=ids;
 const fixture=await page.evaluate(async({day,id})=>{
  const m=await import('/src/mini-games/gakuro-island/engine.ts');
  const {applyIslandOutdoorEdit:apply}=await import('/src/mini-games/gakuro-island/islandOutdoorEdit.ts');
  const {OUTDOOR_FIXTURE_COSTS}=await import('/src/mini-games/gakuro-island/islandOutdoorTopology.ts');
  const initial=m.createIsland({seed:'bridge-save-6',name:'こもれび島',playerName:'旅人',mode:'real'},day);
  const base={...initial,energy:20,inventory:{...initial.inventory,wood:8,stone:9}};
  const world=m.getIslandForState(base),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const position of world.tiles){
   if(!m.canWalk(world,position))continue;
   for(let index=0;index<4;index++){
    const [dx,dz]=dirs[index],point={x:position.x+dx,z:position.z+dz};
    const standing={...base,position:{x:position.x,z:position.z}};
    if(apply(standing,{kind:'place',point,fixture:id}).code!=='placed')continue;
    localStorage.setItem(m.ISLAND_SAVE_KEY,m.writeIslandSave(standing));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {index,point,cost:OUTDOOR_FIXTURE_COSTS[id],before:{wood:standing.inventory.wood,stone:standing.inventory.stone}};
   }
  }
  throw Error('No legal test construction plot');
 },{day,id});
 await openPage(day);
 const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
 const choose=async()=>{
  await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click({noWaitAfter:true});
  const entry=page.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:'計算',exact:true}).click({noWaitAfter:true});
  await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click({noWaitAfter:true});
  await entry.getByRole('button',{name:'この条件で開始',exact:true}).click({noWaitAfter:true});
  await button(/つづきから/).click({noWaitAfter:true});
  await field.waitFor();
 };
 const localState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
 const localRow=async()=>(await localState()).outdoorFixtures?.find(p=>p.fixture===id);
 const assertCost=async()=>{const {inventory}=await localState();for(const k of ['wood','stone'])assert.equal(inventory[k],fixture.before[k]-fixture.cost[k]);};
 const waitRotation=rotation=>page.waitForFunction(({id,r})=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.outdoorFixtures?.some(p=>p.fixture===id&&p.rotation===r),{id,r:rotation});
 const open=async()=>{
  await button('島の地図').tap({noWaitAfter:true});
  await page.locator('[data-open-island-outdoor]').tap({noWaitAfter:true});
 };
 const tile=()=>editor.locator('[data-outdoor-tile="'+fixture.index+'"]').tap({noWaitAfter:true});
 await choose();
 await scene.and(page.locator('[data-island-renderer="'+mode+'"]')).waitFor();
 await open();await tile();
 const options=editor.locator('[data-outdoor-theme]');
 for(const item of ids)assert.equal(await options.locator('option[value="'+item+'"]').count(),1,item);
 await options.selectOption(id);
 if(process.env.ISLAND_OUTDOOR_SEARCH_PROOF==='1'){
  const search=editor.locator('[data-outdoor-search]'),hits=editor.locator('[data-outdoor-search-total]');
  assert.equal(await hits.getAttribute('data-outdoor-search-total'),'295');
  const beforeSearch=await localState();
  await search.fill('ツキノミチカケノカタチ');
  assert.equal(await hits.getAttribute('data-outdoor-search-total'),'1');
  assert.equal(await options.inputValue(),id);
  await search.fill('zebra-spaceship-none');
  assert.equal(await hits.getAttribute('data-outdoor-search-total'),'0');
  assert.equal(await options.inputValue(),id,'keep selected item pinned even outside results');
  assert.deepEqual(await localState(),beforeSearch,'browsing never edits the world or materials');
  if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'island-outdoor-search-pinned.png'),animations:'disabled',timeout:45000});
  await editor.locator('[data-outdoor-clear-search]').tap({noWaitAfter:true});
  assert.equal(await hits.getAttribute('data-outdoor-search-total'),'295');
  assert.equal(await options.inputValue(),id);
 }
 await confirm.tap({noWaitAfter:true});await waitRotation(0);await assertCost();
 assert.deepEqual(await localRow(),{...fixture.point,fixture:id,rotation:0});
 await tile();
 await editor.locator('[data-outdoor-tool=rotate]').tap({noWaitAfter:true});
 await confirm.tap({noWaitAfter:true});await waitRotation(1);await assertCost();
 await button('閉じる').tap({noWaitAfter:true});await editor.waitFor({state:'hidden'});
 const visible=()=>twoD?scene.locator('canvas[data-island-outdoor-2d="1"]'):page.locator('[data-island-outdoor-themed*="'+id+'"]');
 await visible().waitFor({state:'attached'});
 await openPage(day);await choose();await waitRotation(1);await assertCost();await visible().waitFor({state:'attached'});
 assert.deepEqual(await localRow(),{...fixture.point,fixture:id,rotation:1});
 assert.deepEqual(errors,[]);
 console.log('PASS Island construction and persisted placement before screenshot');
 if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'island-outdoor-'+id+'-'+mode+'.png'),animations:'disabled',timeout:45000});
 console.log('PASS island title → '+ids.length+' outdoor decorations in selector → actual '+id+' payment/build/rotate/'+mode+' rendering/reopen');
}finally{await browser?.close();await vite?.close();}
