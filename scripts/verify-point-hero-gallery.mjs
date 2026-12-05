import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import sharp from 'sharp';

const args=process.argv.slice(2),showNext=args.includes('--next'),full=args.includes('--require-complete');
const output=await build({stdin:{contents:"export * from './src/point-exchange/catalog'; export {HEROES as LANTERN_HEROES, ORIGINALS} from './src/mini-games/lantern-war/roster';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {LANTERN_HEROES,ORIGINALS,BACKGROUNDS,LEGACY_BACKGROUNDS,BACKGROUND_STYLES,BACKGROUND_STYLE_IDS,HERO_BACKGROUNDS,ART_STYLES,heroBackgroundId,backgroundPath,PRODUCTS}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const cast=JSON.parse(await readFile('src/point-exchange/cast.json','utf8'));
const planned=JSON.parse(await readFile('src/point-exchange/heroThemePlan.json','utf8'));
const scope=JSON.parse(await readFile('src/point-exchange/heroGalleryScope.json','utf8'));
const canonical=new Map(['高校編','マジック編','ダンジョンズ2','星潮の航路'].map(title=>[title,LANTERN_HEROES.filter(hero=>hero.origin===title).map(hero=>hero.id)]));
canonical.set('継界戦記',ORIGINALS);
assert.equal(scope.length,canonical.size);
for(const group of scope){
  assert.deepEqual(new Set(group.ids),new Set(canonical.get(group.title)),'Scope must match the original playable roster: '+group.title);
  assert.equal(group.ids.length,new Set(group.ids).size);
  canonical.delete(group.title);
}
const eligible=new Set(scope.flatMap(group=>group.ids));
const galleryCast=cast.filter(hero=>eligible.has(hero.id));
assert.equal(galleryCast.length,eligible.size,'Every scoped hero needs a registered portrait');
const legacyCast=JSON.parse(await readFile('src/point-exchange/backgroundCast.json','utf8'));
const actors=new Set(cast.map(row=>row.id)),styles=new Set(BACKGROUND_STYLES.map(row=>row.id));
assert.equal(actors.size,cast.length,'Character IDs must be unique');
assert.equal(LEGACY_BACKGROUNDS.length,40,'Keep all original 40 products');
assert.deepEqual(new Set(BACKGROUND_STYLES.map(row=>row.copy[0])),new Set(LEGACY_BACKGROUNDS.map(row=>ART_STYLES[row.id][0])),'Preserve every distinct displayed art style');
assert.deepEqual(new Set(legacyCast.flatMap(row=>row.actors)),actors,'The original theater cast must remain covered');
for(const bg of LEGACY_BACKGROUNDS){
  assert.deepEqual(BACKGROUNDS.find(row=>row.id===bg.id),bg,'Do not overwrite original products');
  assert(styles.has(BACKGROUND_STYLE_IDS[bg.id]));
}
assert.equal(planned.length,galleryCast.length,'Every protagonist needs a two-theme assignment');
assert.deepEqual(new Set(planned.map(row=>row.heroId)),eligible,'Use every protagonist once in the theme plan');
const knownPlan=new Map(), planStyles=new Set();
const sameGuests=(a,b)=>[...(a??[])].sort().join(',')===[...(b??[])].sort().join(',');
for(const row of planned){
  assert(row.themes.length===2,'Exactly two themes per hero');
  assert.equal(new Set(row.themes.map(t=>t.styleId)).size,2,'Use two distinct styles per hero');
  assert.equal(row.themes.filter(t=>(t.guests??[]).length>0).length,1,'Reserve one solo and one co-star theme');
  for(const theme of row.themes){
    const guests=theme.guests??[];
    assert(styles.has(theme.styleId),'Use one of the existing 28 styles');
    assert(guests.every(id=>eligible.has(id)&&id!==row.heroId),'Use only other registered characters as guests');
    assert.equal(new Set(guests).size,guests.length,'Do not repeat co-stars');
    knownPlan.set(heroBackgroundId(row.heroId,theme.styleId),theme);
    planStyles.add(theme.styleId);
  }
}
// Keep the original assignments for all eligible heroes; the smaller scope need not cover all styles.
const seen=new Set(),hashes=new Set(),knownFiles=new Set();
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
let duets=0;
for(const bg of LEGACY_BACKGROUNDS)for(const portrait of [false,true]){
  try { hashes.add(digest(await readFile('public/'+backgroundPath(bg.id,portrait)))); }
  catch(error){if(error.code!=='ENOENT')throw error;/* Allow sparse source checkouts. New images are always required. */}
}
for(const row of HERO_BACKGROUNDS){
  assert(eligible.has(row.heroId),`Unknown hero: ${row.heroId}`);
  assert(styles.has(row.styleId),`Non-canonical or unknown art style: ${row.styleId}`);
  assert(Array.isArray(row.name)&&row.name.length===3&&row.name.every(label=>typeof label==='string'&&label.trim()),'Require Japanese, English and kana captions');
  assert(row.guests===undefined||Array.isArray(row.guests),'Guests must be an array');
  const guests=row.guests??[];
  assert.equal(new Set(guests).size,guests.length,'No duplicate guests');
  assert(guests.every(id=>eligible.has(id)&&id!==row.heroId),'Guest must be a different registered hero');
  if(guests.length)duets++;
  const id=heroBackgroundId(row.heroId,row.styleId);
  assert(knownPlan.has(id),`Unplanned theme (only two per protagonist): ${id}`);
  assert(sameGuests(guests,knownPlan.get(id).guests),`Co-stars differ from the assignment: ${id}`);
  assert(!seen.has(id),`Repeated hero/style pair: ${id}`);
  seen.add(id);
  for(const portrait of [false,true]){
    const path='public/'+backgroundPath(id,portrait);
    const bytes=await readFile(path).catch(error=>{throw new Error(`Missing orientation file: ${path}`,{cause:error});});
    const hash=digest(bytes),{format,width,height}=await sharp(bytes).metadata();
    assert(format==='webp'&&width>=800&&height>=800&&Math.max(width,height)<=1536,`Invalid high-resolution WebP: ${path}`);
    assert(portrait?height>width:width>height,`Incorrect orientation: ${path}`);
    assert(!hashes.has(hash),`Image duplicated from another catalog asset: ${path}`);
    hashes.add(hash);
    knownFiles.add(path.split('/').at(-1));
  }
  assert(PRODUCTS.some(p=>p.id==='bg:'+id&&p.price===80),`Missing approved point-exchange listing: ${id}`);
}
try {
  const files=await readdir('public/sprites/point-exchange');
  for(const file of files.filter(file=>/^hero-.*-(landscape|portrait)\.webp$/.test(file)))assert(knownFiles.has(file),`Unlisted generated asset: ${file}`);
} catch(error){if(error.code!=='ENOENT')throw error;}

const total=knownPlan.size;
assert.equal(total,galleryCast.length*2);
assert.equal(BACKGROUNDS.length,40+seen.size,'Publish complete pairs only');
if(full)assert.equal(seen.size,total,'At least one protagonist / style pair is missing');
const info={protagonists:galleryCast.length,styles:styles.size,pairs:seen.size,images:knownFiles.size,duets,plannedPairs:total,remainingPairs:total-seen.size,plannedImages:total*2};
if(showNext){
  const next=[];
  // First pass gives all protagonists a featured work; second adds their other theme.
  for(let round=0;round<2&&next.length<12;round++)
    for(let i=0;i<galleryCast.length&&next.length<12;i++){
      const hero=galleryCast[i],theme=planned.find(row=>row.heroId===hero.id).themes[round];
      const style=BACKGROUND_STYLES.find(row=>row.id===theme.styleId);
      if(!seen.has(heroBackgroundId(hero.id,style.id)))next.push({heroId:hero.id,name:hero.name,portrait:hero.portrait,styleId:style.id,style:style.copy,
        guests:(theme.guests??[]).map(id=>{const guest=cast.find(row=>row.id===id);return {heroId:guest.id,name:guest.name,portrait:guest.portrait};})});
    }
  console.log(JSON.stringify({...info,next},null,2));
}else console.log('PASS point-exchange hero gallery',JSON.stringify(info));
