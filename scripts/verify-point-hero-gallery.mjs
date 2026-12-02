import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import sharp from 'sharp';

const args=process.argv.slice(2),showNext=args.includes('--next'),full=args.includes('--require-complete');
const output=await build({stdin:{contents:"export * from './src/point-exchange/catalog';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {BACKGROUNDS,LEGACY_BACKGROUNDS,BACKGROUND_STYLES,BACKGROUND_STYLE_IDS,HERO_BACKGROUNDS,ART_STYLES,heroBackgroundId,backgroundPath,PRODUCTS}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const cast=JSON.parse(await readFile('src/point-exchange/cast.json','utf8'));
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
const seen=new Set(),hashes=new Set(),knownFiles=new Set();
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
let duets=0;
for(const bg of LEGACY_BACKGROUNDS)for(const portrait of [false,true]){
  try { hashes.add(digest(await readFile('public/'+backgroundPath(bg.id,portrait)))); }
  catch(error){if(error.code!=='ENOENT')throw error;/* Allow sparse source checkouts. New images are always required. */}
}
for(const row of HERO_BACKGROUNDS){
  assert(actors.has(row.heroId),`Unknown hero: ${row.heroId}`);
  assert(styles.has(row.styleId),`Non-canonical or unknown art style: ${row.styleId}`);
  assert(Array.isArray(row.name)&&row.name.length===3&&row.name.every(label=>typeof label==='string'&&label.trim()),'Require Japanese, English and kana captions');
  assert(row.guests===undefined||Array.isArray(row.guests),'Guests must be an array');
  const guests=row.guests??[];
  assert.equal(new Set(guests).size,guests.length,'No duplicate guests');
  assert(guests.every(id=>actors.has(id)&&id!==row.heroId),'Guest must be a different registered hero');
  if(guests.length)duets++;
  const id=heroBackgroundId(row.heroId,row.styleId);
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

const total=cast.length*BACKGROUND_STYLES.length;
assert.equal(BACKGROUNDS.length,40+seen.size,'Publish complete pairs only');
if(full)assert.equal(seen.size,total,'At least one protagonist / style pair is missing');
const info={protagonists:cast.length,styles:styles.size,pairs:seen.size,images:knownFiles.size,duets,plannedPairs:total,remainingPairs:total-seen.size,plannedImages:total*2};
if(showNext){
  const next=[];
  // Rotate the first style for each protagonist instead of releasing a full row
  // for the first character while everyone else has no completed illustrations.
  for(let round=0;round<BACKGROUND_STYLES.length&&next.length<12;round++)
    for(let i=0;i<cast.length&&next.length<12;i++){
      const hero=cast[i],style=BACKGROUND_STYLES[(i+round)%BACKGROUND_STYLES.length];
      if(!seen.has(heroBackgroundId(hero.id,style.id)))next.push({heroId:hero.id,name:hero.name,portrait:hero.portrait,styleId:style.id,style:style.copy});
    }
  console.log(JSON.stringify({...info,next},null,2));
}else console.log('PASS point-exchange hero gallery',JSON.stringify(info));
