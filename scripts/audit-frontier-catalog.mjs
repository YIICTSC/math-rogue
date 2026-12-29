import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'ts',contents:`
import {props,ROOM_USES,BUILD_MATERIALS} from './plot';
import {WALL_DECOR} from './wallDecor';
import {furnitureCategory,FURNITURE_CATEGORIES} from './furnitureIndex';
import {BIOMES,FOES,RESIDENT_ROLES,GOODS,WEAPONS,AFFIXES,MASTERWORKS,RECIPES,CALLINGS,ORIGINS} from './content';
import {RESIDENT_FULL_BODY} from './residentFullBody';
import {SUBREGIONS} from './subregions';
import {REGION_IDS} from './expeditionRegions';
import {MEALS} from './provisions';
import {CROP_TYPES} from './crops';
import {TERRAIN,DEVICES,DEVICE_MODS,RECIPES_LAB,LIQUIDS,FOLLOWER_ORDERS} from './frontierContent';
import {ROUTES,RELICS} from './journeyContent';
import {FIXTURE_NAMES,ISLAND_RESIDENTS} from './oneBlockState';
import {HERO_ACTIONS,HERO_ACTION_ATLASES,heroActionDirectionAvailable,validHeroActionAtlas} from './heroActionArt';
import {INDIVIDUAL_RESIDENT_ART} from './residentIndividualArt';
import {islandSheets,districtSheets} from './FacilityArt';
import {PORTRAIT_IDS} from './state';
import {BLUEPRINT_IDS} from './building';
import {SLOT_IDS} from './inventory';
import {LIFE_PRACTICE} from './lifePractice';
import {APPRENTICESHIP_PLANS,APPRENTICESHIP_STEPS} from './callingApprenticeship';
import {OUTPOSTS} from './roadsideOutposts';
import {WILDLIFE_ATLAS} from './wildlifeWatch';
import {HABITATS} from './habitatRecovery';
import {EXCHANGE_IDS} from './artisanExchange';
import {JOURNEY} from './oneBlockGuide';
export {HERO_ACTIONS,HERO_ACTION_ATLASES,heroActionDirectionAvailable,validHeroActionAtlas,INDIVIDUAL_RESIDENT_ART,islandSheets,districtSheets,PORTRAIT_IDS,BLUEPRINT_IDS,SLOT_IDS,LIFE_PRACTICE,APPRENTICESHIP_PLANS,APPRENTICESHIP_STEPS,OUTPOSTS,WILDLIFE_ATLAS,HABITATS,EXCHANGE_IDS,JOURNEY};
export {props,ROOM_USES,BUILD_MATERIALS,WALL_DECOR,furnitureCategory,FURNITURE_CATEGORIES,BIOMES,FOES,RESIDENT_ROLES,GOODS,WEAPONS,AFFIXES,MASTERWORKS,RECIPES,CALLINGS,ORIGINS,RESIDENT_FULL_BODY,SUBREGIONS,REGION_IDS,MEALS,CROP_TYPES,TERRAIN,DEVICES,DEVICE_MODS,RECIPES_LAB,LIQUIDS,FOLLOWER_ORDERS,ROUTES,RELICS,FIXTURE_NAMES,ISLAND_RESIDENTS};
`},bundle:true,write:false,format:'esm',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const c=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const ids=c.props.map(p=>p.id),files=c.props.map(p=>p.file);
assert.equal(new Set(ids).size,ids.length,'duplicate registered furniture ID');
assert.equal(new Set(files).size,files.length,'one source registered twice');
const root='public/sprites/frontier-quarter/';
const sourceHashes=new Set();
for(const p of c.props){
 const path=root+p.file+'.png';assert(existsSync(path),path);sourceHashes.add(sha(path));
 assert(p.name.length>=2&&p.name[0]&&p.name[1],p.file+' name');
}
assert.equal(sourceHashes.size,c.props.length,'duplicate registered furniture source content');
const categories=Object.fromEntries(c.FURNITURE_CATEGORIES.map(k=>[k,c.props.filter(p=>c.furnitureCategory(p)===k).length]));
assert.equal(Object.values(categories).reduce((a,b)=>a+b,0),ids.length);
const count=k=>Object.keys(c[k]).length;
const roles=Object.entries(c.RESIDENT_FULL_BODY);
for(const [role,record] of roles){assert(Object.hasOwn(c.RESIDENT_ROLES,role));assert(existsSync(root+'codex/'+record.file+'.png'));assert.equal(record.feet.length,4)}
const wallItems=Object.values(c.WALL_DECOR);
assert.equal(new Set(wallItems.map(w=>w.art)).size,wallItems.length,'duplicate wall art registry');
const newWall=wallItems.filter(w=>w.art.startsWith('frontier-quarter/codex/webp/wall/'));for(const w of newWall)assert(existsSync(root+'codex/wall/'+w.art.split('/').at(-1).replace(/\.webp$/,'.png')),w.art+' source');
// Registry inventory: a directed animation cell is neither a new hero design nor
// a completed action. Decode/anchoring verification stays in the independent
// hero/action and facility regressions, also executed by the formal workflow.
const heroRows=Object.entries(c.HERO_ACTION_ATLASES),coreActions=['strike','cast','special','evade','hurt','down'];
const heroFiles=new Set();let physicalCells=0,activeCells=0,actionDirections=0;
const byAction=Object.fromEntries(c.HERO_ACTIONS.map(action=>[action,{atlases:0,availableDirections:0}]));
for(const [portrait,actions] of heroRows){
 assert(c.PORTRAIT_IDS.includes(portrait),portrait+' portrait');
 for(const [action,a] of Object.entries(actions)){
  assert(c.HERO_ACTIONS.includes(action)&&c.validHeroActionAtlas(portrait,action,a));
  assert(!heroFiles.has(a.file));heroFiles.add(a.file);
  assert.equal(sha('public/'+a.file),a.sha256,a.file);
  const available=[0,1,2,3].filter(d=>c.heroActionDirectionAvailable(a,d)).length;
  byAction[action].atlases++;byAction[action].availableDirections+=available;
  physicalCells+=a.frames.length*4;activeCells+=a.frames.length*available;actionDirections+=available;
 }
}
const complete=(actions,list)=>list.every(action=>actions[action]&&[0,1,2,3].every(d=>c.heroActionDirectionAvailable(actions[action],d)));
const residentIds=new Set(),residentFiles=new Set(),residentSourceSha=new Set();
for(const a of c.INDIVIDUAL_RESIDENT_ART){
 assert(!residentIds.has(a.id)&&!residentFiles.has(a.file));residentIds.add(a.id);residentFiles.add(a.file);residentSourceSha.add(a.sourceSHA256);
 assert.equal(a.feet.length,4);assert.equal(sha(root+'resident-individual/'+a.file+'.webp'),a.sha256,a.file);
}
const islandArt=Object.values(c.islandSheets),townArt=Object.values(c.districtSheets).flat(),facilityArt=[...islandArt,...townArt];
assert.equal(new Set(facilityArt).size,facilityArt.length);
const facilityHashes=new Set(facilityArt.map(id=>sha(root+'integrated/cx-'+String(id).padStart(6,'0')+'-v1.webp')));
assert.equal(facilityHashes.size,facilityArt.length);
const builtInSurfaceSheets=['joins','masonry','towns',...[1,2,3,4,5,6,7,8,9,23,24,25,26,27,28].map(n=>'codex/cx-'+String(n).padStart(6,'0'))];
const fullDerivativeIds=new Set([...files,...builtInSurfaceSheets]);
const report={
 countMethod:'Counts are distinct registered runtime IDs/source files, not dimensions, recolors, generated combinations, or completed 1000-art target. Categories include decor/fixtures as well as furniture.',
 registeredDecor:{ids:ids.length,distinctPngFiles:files.length,distinctSourceHashes:sourceHashes.size,byUse:categories},
 wallDecor:{ids:wallItems.length,reusedSourceArt:wallItems.length-newWall.length,newOriginalArtwork:newWall.length},
 generatedDerivatives:{fullSizeConversionInputs:fullDerivativeIds.size,catalogPreviewInputs:files.length,flatWallTextureInputs:newWall.length},
 facilityArtwork:{townDisplaySheets:townArt.length,islandDisplaySheets:islandArt.length,distinctWebpFiles:facilityArt.length,distinctWebpHashes:facilityHashes.size,directionalCells:facilityArt.length*4},
 individualResidentArtwork:{residentIds:residentIds.size,distinctWebpFiles:residentFiles.size,distinctDeclaredSourceHashes:residentSourceSha.size,directionalCells:residentIds.size*4},
 heroActionArtwork:{heroChoices:c.PORTRAIT_IDS.length,heroesWithAnyDedicatedAction:heroRows.length,heroesWithSixCoreActionsAllDirections:heroRows.filter(([,a])=>complete(a,coreActions)).length,heroesWithAllDeclaredActionsAllDirections:heroRows.filter(([,a])=>complete(a,c.HERO_ACTIONS)).length,physicalAtlases:heroFiles.size,physicalDirectionalCells:physicalCells,registeredDirectionalFrameCells:activeCells,heldDirectionalFrameCells:physicalCells-activeCells,registeredActionDirections:actionDirections,declaredActionTypes:c.HERO_ACTIONS.length,byAction},
 gameplaySystems:{lifePracticeTypes:count('LIFE_PRACTICE'),apprenticeshipCallings:count('APPRENTICESHIP_PLANS'),apprenticeshipStepsPerCalling:c.APPRENTICESHIP_STEPS,workshopDefaultRows:count('RECIPES')+c.SLOT_IDS.length+c.BLUEPRINT_IDS.length,workshopAdditionalLearnableRows:c.EXCHANGE_IDS.length,workshopMaximumRows:count('RECIPES')+c.SLOT_IDS.length+c.BLUEPRINT_IDS.length+c.EXCHANGE_IDS.length,oneBlockGuideGoals:c.JOURNEY.length,wildlifeObservationTypes:c.WILDLIFE_ATLAS.length,habitatTypes:count('HABITATS'),roadsideWorkshopTypes:count('OUTPOSTS')},
 characterAndCreature:{residentRoleDesigns:count('RESIDENT_ROLES'),residentFullBodySheets:roles.length,residentFullBodyDirectionFrames:roles.length*4,enemyTemplates:c.FOES.length,enemyDistinctArtKeys:new Set(c.FOES.map(f=>f.artKey??('image-'+f.image))).size,islandResidentIds:count('ISLAND_RESIDENTS'),companionOrderTypes:count('FOLLOWER_ORDERS')},
 geography:{biomes:count('BIOMES'),subregionRules:count('SUBREGIONS'),independentExpeditionRegions:c.REGION_IDS.length,terrainRuleTypes:count('TERRAIN'),roomUseTypes:c.ROOM_USES.length,buildingMaterialTypes:c.BUILD_MATERIALS.length,travelRoutes:c.ROUTES.length},
 usableContent:{goods:count('GOODS'),cropTypes:c.CROP_TYPES.length,mealRecipes:count('MEALS'),labRecipes:count('RECIPES_LAB'),craftRecipeDefinitions:count('RECIPES'),weaponTypes:count('WEAPONS'),namedMasterworks:count('MASTERWORKS'),equipmentAffixes:count('AFFIXES'),deviceTypes:count('DEVICES'),deviceMods:count('DEVICE_MODS'),liquidTypes:count('LIQUIDS'),relicTypes:count('RELICS'),islandFixtureTypes:count('FIXTURE_NAMES'),callings:count('CALLINGS'),origins:count('ORIGINS')}
};
console.log(JSON.stringify(report,null,2));
