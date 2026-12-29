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
const report={
 countMethod:'Counts are distinct registered runtime IDs/source files, not dimensions, recolors, generated combinations, or completed 1000-art target. Categories include decor/fixtures as well as furniture.',
 registeredDecor:{ids:ids.length,distinctPngFiles:files.length,distinctSourceHashes:sourceHashes.size,byUse:categories},
 wallDecor:{ids:wallItems.length,reusedSourceArt:wallItems.length-newWall.length,newOriginalArtwork:newWall.length},
 characterAndCreature:{residentRoleDesigns:count('RESIDENT_ROLES'),residentFullBodySheets:roles.length,residentFullBodyDirectionFrames:roles.length*4,enemyTemplates:c.FOES.length,enemyDistinctArtKeys:new Set(c.FOES.map(f=>f.artKey??('image-'+f.image))).size,islandResidentIds:count('ISLAND_RESIDENTS'),companionOrderTypes:count('FOLLOWER_ORDERS')},
 geography:{biomes:count('BIOMES'),subregionRules:count('SUBREGIONS'),independentExpeditionRegions:c.REGION_IDS.length,terrainRuleTypes:count('TERRAIN'),roomUseTypes:c.ROOM_USES.length,buildingMaterialTypes:c.BUILD_MATERIALS.length,travelRoutes:c.ROUTES.length},
 usableContent:{goods:count('GOODS'),cropTypes:c.CROP_TYPES.length,mealRecipes:count('MEALS'),labRecipes:count('RECIPES_LAB'),craftRecipeDefinitions:count('RECIPES'),weaponTypes:count('WEAPONS'),namedMasterworks:count('MASTERWORKS'),equipmentAffixes:count('AFFIXES'),deviceTypes:count('DEVICES'),deviceMods:count('DEVICE_MODS'),liquidTypes:count('LIQUIDS'),relicTypes:count('RELICS'),islandFixtureTypes:count('FIXTURE_NAMES'),callings:count('CALLINGS'),origins:count('ORIGINS')}
};
console.log(JSON.stringify(report,null,2));
