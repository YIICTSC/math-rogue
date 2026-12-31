import assert from 'node:assert/strict';
import { build } from 'esbuild';
import {execFileSync} from 'node:child_process';
const src=await build({stdin:{contents:`
  export {PLACEMENT_TCG_CARDS,PLACEMENT_TCG_SUPPORT_ART_REPLACEMENTS,PLACEMENT_TCG_LEGACY_CARD_ID_MAP} from './src/mini-games/placement-tcg/placementTcgCards';
  export {CARDS_LIBRARY} from './src/constants';
  export {getCardIllustrationPaths} from './src/utils/cardIllustration';
  export {getPlacementTcgIllustrationPaths,withPlacementTcgTrackedIllustrations} from './src/mini-games/placement-tcg/placementTcgIllustrationPaths';
  export {getAssetBaseUrl} from './src/utils/assetPaths';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
try {
 const m=await import('data:text/javascript;base64,'+Buffer.from(src.outputFiles[0].text).toString('base64'));
 const tree=execFileSync('git',['ls-tree','-r','-z','HEAD','--','public'],{maxBuffer:32*1024*1024}).toString('utf8').split('\0').filter(Boolean).map(line=>{const [info,path]=line.split('\t');return [path.slice(7),info.split(' ')[2]]});
 const index=new Map(tree), groups=new Map();
 for(const [path,blob] of tree){const key=path.normalize('NFC');groups.set(key,[...(groups.get(key)||[]),{path,blob}]);}
 const paths=new Map(), roles=new Map(), impacted=new Set();
 for(const card of m.PLACEMENT_TCG_CARDS){
   const fallback=m.getCardIllustrationPaths(card.sourceCardId,card.name,[card.name]).map(p=>decodeURIComponent(p.slice(m.getAssetBaseUrl().length).split('?')[0]));
   const candidates=[['main',card.artAsset],['attack',card.attackArtAsset],...fallback.map(x=>['manifest',x])];
   for(const [role,path] of candidates){
    if(!path||/^(?:data:|[a-z]+:\/\/|\/)/i.test(path)||index.has(path))continue;
    const matches=groups.get(path.normalize('NFC'));if(!matches)continue;
    impacted.add(card.id);
    const entry=paths.get(path)||{matches,ids:new Set(),roles:new Set()};
    entry.ids.add(card.id);entry.roles.add(role);paths.set(path,entry);
    roles.set(role,new Set([...(roles.get(role)||[]),card.id]));
   }
 }
 const fixes={}, ambiguous={};
 for(const [path,entry] of paths){const view={matches:entry.matches,ids:[...entry.ids],roles:[...entry.roles]};(entry.matches.length===1?fixes:ambiguous)[path]=view;}
 assert.equal(m.PLACEMENT_TCG_CARDS.length,584);
 const changed=Object.entries(m.PLACEMENT_TCG_SUPPORT_ART_REPLACEMENTS);
 assert.equal(changed.length,50);
 assert.equal(new Set(changed.map(([,source])=>source)).size,50);
 const actualArt=new Set();
 for(const [oldSource,newSource] of changed){
   const id='MTCG_SUPPORT_'+oldSource;
   const card=m.PLACEMENT_TCG_CARDS.find(c=>c.id===id);
   const source=m.CARDS_LIBRARY[newSource];
   assert(card && source && card.kind==='SUPPORT',id);
   assert.equal(card.sourceCardId,newSource);
   assert.equal(card.name,source.name);
   assert.equal(card.textureRef,source.textureRef || 'NOTEBOOK|青|SKILL');
   assert.equal(m.PLACEMENT_TCG_LEGACY_CARD_ID_MAP.get('MTCG_'+oldSource),id);
   assert(!m.PLACEMENT_TCG_CARDS.some(c=>c.id!==id && c.kind!=='UNIT' && c.sourceCardId===newSource));
   const art=m.getPlacementTcgIllustrationPaths(newSource,card.name)
    .map(url=>decodeURIComponent(url.slice(m.getAssetBaseUrl().length).split('?')[0]))
    .find(path=>index.has(path)&&!path.includes('unknown-card'));
   assert(art,id+' actual art');
   assert(!actualArt.has(art),id+' distinct art');
   actualArt.add(art);
 }
 console.log('PASS 50 explicit non-literary supply replacements, 50 unique existing card artworks, legacy saved IDs preserved');

 assert.equal(impacted.size,44);
 assert.equal(paths.size,44);
 assert.deepEqual(Object.keys(ambiguous),[]);
 assert.deepEqual([...roles.keys()],['manifest']);
 for(const card of m.PLACEMENT_TCG_CARDS){
  const before=m.getCardIllustrationPaths(card.sourceCardId,card.name,[card.name]);
  const expected=Array.from(new Set(before.flatMap(url=>{
    const path=decodeURIComponent(url.slice(m.getAssetBaseUrl().length).split('?')[0]);
    const hit=fixes[path];
    if(!hit)return [url];
    const prefix=url.slice(0,url.lastIndexOf('/')+1), legacy=url.slice(prefix.length);
    const suffix=legacy.slice(legacy.indexOf('?'));
    const basename=hit.matches[0].path.split('/').at(-1);
    return [prefix+encodeURIComponent(basename)+suffix,url];
  })));
  assert.deepEqual(m.getPlacementTcgIllustrationPaths(card.sourceCardId,card.name),expected,card.id);
 }
 const legacy='/card-illustrations/'+encodeURIComponent('幾重のキャベツ.webp')+'?v=dev#keep';
 const untouched=['https://assets.example'+legacy,'//assets.example'+legacy,'/elsewhere/%E5%A3.webp', '/card-illustrations/%X.webp', 'data:image/png;x'];
 assert.deepEqual(m.withPlacementTcgTrackedIllustrations(untouched),untouched);
 assert.equal(m.withPlacementTcgTrackedIllustrations(['/math-rogue'+legacy])[1],'/math-rogue'+legacy);
 assert.match(m.withPlacementTcgTrackedIllustrations([legacy])[0],/\?v=dev#keep$/);
 console.log('PASS all 584 TCG cards, 44 tracked aliases, 0 collisions, legacy/external URLs preserved');
 if(process.argv.includes('--json'))console.log(JSON.stringify({cards:m.PLACEMENT_TCG_CARDS.length,impacted:impacted.size,distinctPaths:paths.size,impactedByRole:Object.fromEntries([...roles].map(([role,ids])=>[role,ids.size])),fixes,ambiguous},null,2));
} catch(e) {console.error(e.message);process.exitCode=1;}
