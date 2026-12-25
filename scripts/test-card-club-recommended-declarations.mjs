import {registerHooks} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
registerHooks({resolve(specifier,context,next){if(specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier)&&context.parentURL){const p=new URL(specifier+'.ts',context.parentURL);if(fs.existsSync(p))return next(p.href,context);}return next(specifier,context);},load(url,context,next){if(url.endsWith('.json'))return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8'),shortCircuit:true};return next(url,context)}});
const {createClubGame,legalActions,applyAction,viewFor,cpuAction}=await import('../src/mini-games/card-club/engine.ts');
const {RECOMMENDED_NEW_IDS}=await import('../src/mini-games/card-club/recommendedModel.ts');
const {definition}=await import('../src/mini-games/card-club/catalog.ts');
const terms=JSON.parse(fs.readFileSync('src/data/recommendedDeclarationLines.json','utf8')),legacy=JSON.parse(fs.readFileSync('src/data/tableDeclarationLines.json','utf8'));
const known=new Set([...Object.keys(terms),...Object.keys(legacy)]);
const seen=new Map();let actions=0,voiced=0,silent=0;
const create=(id,seed,n=definition(id).defaultPlayers)=>createClubGame(id,Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,hero:'high-school-warrior',cpu:i>0})),seed);
function observe(s,prev,actor,a,initialStage){
 const old=s.revision;assert.equal(applyAction(s,actor,a),true,s.game+' '+initialStage+' '+JSON.stringify(a));
 assert.equal(s.revision,old+1,s.game+' revision'); const calls=(s.declarations??[]).filter(d=>d.revision===s.revision);actions++;
 if(calls.length)voiced++;else silent++;
 for(const call of calls){assert.ok(call.seat>=0&&call.seat<s.players.length);assert.ok(call.lines.length);for(const l of call.lines){assert.ok(known.has(l),s.game+' unexpected '+l);if(l.startsWith('cc-')&&!seen.has(l))seen.set(l,{game:s.game,seed:s.seed,stage:initialStage,actor,spokenActor:call.seat,action:a});}}
 assert.deepEqual(viewFor(s,actor).declarations??[],s.declarations??[]);
 if(['secretBid','eleusisChoose','pokerDraw','viraSelect','exchange','ultiTalon','bury'].includes(initialStage)||initialStage==='discard'&&a.type!=='reveal')assert.equal(calls.length,0,s.game+' private phase voice');
 return calls;
}
const phase=s=>s.extra.recommended?.stage??s.extra.step;
const choose=(s,as,seed,k)=>{
 const g=s.game,st=phase(s),find=(t,v)=>as.find(a=>a.type===t&&(v===undefined||a.value===v));
 const c=()=>cpuAction(viewFor(s,s.turn))??as[0];
 if(s.phase==='round')return as[0];
 if(g==='99'&&st==='premium'){if(s.extra.recommended.offerSeat===0)return find('bid',seed%2+1);return find('pass');}
 if(g==='bridge'&&st==='auction'){if(s.extra.recommended.bid<0)return find('bid',seed%35);if(find('double'))return find('double');if(find('challenge'))return find('challenge');return find('pass')??c();}
 if(g==='coinche'&&st==='auction'){if(s.extra.recommended.bid<0)return find('bid',seed%36);if(find('double'))return find('double');return find('pass')??c();}
 if(g==='coinche'&&st==='coincheRaise')return find('challenge')??c();
 if(g==='botifarra'&&st==='double')return find('double')??c();
 if(g==='solow'&&st==='auction'&&s.extra.recommended.bid<0)return find('bid',3)??c();
 if(g==='skat2'&&st==='skatChoose')return find('stand')??c();
 if(g==='ulti'&&st==='ultiDeclare')return as[seed%as.length];
 if(g==='ulti'&&st==='ultiDouble'||g==='ulti'&&st==='ultiRedouble')return find('double')??c();
 if(g==='hombre'&&st==='hombreAbandon')return seed%2===0?find('stand'):find('continue');
 if(g==='hombre'&&st==='hombreStop')return find('continue')??c();
 if(g==='poker'&&st==='pokerBet')return find('accept')??c();
 if(g==='poker'&&st==='pokerDraw')return find('stand')??c();
 if(g==='doudizhu'&&st==='douAuction')return find('bid',3)??c();
 if(g==='eleusis'&&st==='eleusisPredict')return find('challenge')??c();
 return c();
};
const byGame={"99":["cc-99-declare","cc-99-revelation"],"500":["cc-no-trump","cc-open-misere"],"bridge":["cc-no-trump","cc-redouble","cc-small-slam","cc-grand-slam"],"hombre":["cc-game","cc-tourne","cc-nolo","cc-grand-tourne","cc-solo","cc-pure-nolo","cc-open-nolo","cc-self","cc-tout","cc-bete"],"solow":["cc-prop","cc-cop","cc-solo","cc-abundance","cc-abundance-trump","cc-open-misere","cc-abundance-declared"],"skat2":["cc-hold","cc-hand","cc-grand","cc-null","cc-schneider","cc-schwarz","cc-open"],"ulti":["cc-parti","cc-forty-hundred","cc-twenty-hundred","cc-ulti","cc-durchmars","cc-betli","cc-minor","cc-open","cc-kontra","cc-rekontra","cc-concede"],"coinche":["cc-capot","cc-coinche","cc-surcoinche","cc-belote","cc-rebelote"],"fipsen":["cc-hold","cc-hand","cc-ruten","cc-durch","cc-kieker","cc-siebener-fips"],"vira":["cc-hold","cc-six","cc-seven","cc-eight","cc-nine","cc-tourne","cc-vingel","cc-gask","cc-gok","cc-kop-misere","cc-tringel","cc-solo","cc-vira","cc-petite-misere","cc-grande-misere","cc-ouvert","cc-royal","cc-preference","cc-colour","cc-concede"],"sheepshead":["cc-pick-blind"],"spady":["cc-bianca","cc-blanche"],"belote":["cc-tierce","cc-quarte","cc-quinte","cc-carre","cc-belote","cc-rebelote"],"botifarra":["cc-botifarra","cc-kontra","cc-rekontra","cc-sant-vicens"],"mizerka":["cc-mizerka","cc-no-trump"],"piquet":["cc-carte-blanche","cc-point","cc-sequence","cc-set","cc-pique","cc-repique","cc-capot"],"jamaicankaluki":["cc-call","cc-contract-open"],"canasta":["cc-canasta"],"cuarenta":["cc-ronda","cc-cuatro","cc-caida","cc-limpia"],"doudizhu":["cc-bomb","cc-rocket"],"poker":["cc-check","cc-call","cc-bet","cc-raise","cc-fold","cc-high-card","cc-straight","cc-flush"],"eleusis":["cc-prophet","cc-no-play","cc-rule-match","cc-rule-mismatch","cc-hint"]};
// Explicit legal witnesses for public partnership and betting choices.
{
 const s=create('solow',1);let a=legalActions(s).find(a=>a.type==='bid'&&a.value===0);observe(s,s.revision,s.turn,a,phase(s));a=legalActions(s).find(a=>a.type==='accept');assert.ok(a);observe(s,s.revision,s.turn,a,phase(s));
}
{
 const s=create('poker',1),a=legalActions(s).find(a=>a.type==='bid');observe(s,s.revision,s.turn,a,phase(s));
 for(const t of ['bid','pass']){const c=structuredClone(s),z=legalActions(c).find(a=>a.type===t);assert.ok(z);observe(c,c.revision,c.turn,z,phase(c));}
}
for(const id of RECOMMENDED_NEW_IDS){
 let expected=byGame[id]??[],checked=0;
 for(let seed=1;seed<=65;seed++){
   let s=create(id,seed);
   // One ordinary game is also exercised for games with no special declaration.
   for(let k=0;k<140&&s.phase!=='result';k++){
    const actor=s.turn,st=phase(s),as=legalActions(s,actor);assert.ok(as.length,id+' no legal');
    const d=JSON.stringify(s.declarations??[]);
    assert.equal(applyAction(s,(actor+1)%s.players.length,{type:'name',value:999999}),false);assert.equal(applyAction(s,actor,{type:'name',value:999999}),false);assert.equal(JSON.stringify(s.declarations??[]),d);
    const missing=expected.filter(x=>!seen.has(x));
    if(missing.length&&as.length<=300){
      const interesting=as.filter(a=>a.type!=='next'&&(!['discard','exchange','play'].includes(a.type)||id==='doudizhu'||id==='cuarenta'||id==='belote'||id==='coinche'));
      for(const a of interesting){const copy=structuredClone(s);observe(copy,copy.revision,actor,a,st);}
    }
    const a=choose(s,as,seed,k);assert.ok(a,id+' no CPU');observe(s,s.revision,actor,a,st);
    checked++;
    if(expected.length&&expected.every(k=>seen.has(k))&&seed>1)break;
   }
   if(expected.every(k=>seen.has(k)))break;
 }
 console.log(id,'moves',checked,'missing',expected.filter(x=>!seen.has(x)));
}
// Rare Spady Bianca: actual seeded cards contain no face cards or aces,
 // and a legal declaration follows the real opening lead. No state injection.
 for(let seed=1;seed<=20000&&!seen.has('cc-bianca');seed++){
  const s=create('spady',seed);
  if(!s.players.some(p=>p.hand.every(c=>![1,11,12,13].includes(c%13+1))))continue;
  let a=legalActions(s)[0];observe(s,s.revision,s.turn,a,phase(s));
  for(let k=0;k<4;k++){const choices=legalActions(s),a=choices.find(x=>x.type==='meld')??choices.find(x=>x.type==='pass');assert.ok(a);observe(s,s.revision,s.turn,a,phase(s));}
 }
 console.log('rare cc-bianca',seen.get('cc-bianca')??'not reached');
 // Rare legal initial combinations: search real seeded deals, not an invented
// private hand or injected declaration. Stop when each published rare call is found.
for(const [id,key] of [['fipsen','cc-siebener-fips'],['piquet','cc-carte-blanche'],['cuarenta','cc-cuatro']]){
 for(let seed=1;seed<=80000&&!seen.has(key);seed++){
   const s=create(id,seed);
   // Before card selection all turns can be reached by the real allowed pass.
   for(let k=0;k<s.players.length;k++){
     const a=legalActions(s),z=a.find(x=>id==='cuarenta'?x.type==='bid'&&x.value===4:x.type==='reveal');
     if(z){observe(s,s.revision,s.turn,z,phase(s));break;}
     const pass=a.find(x=>x.type==='pass');if(!pass)break;
     const st=phase(s);if(!applyAction(s,s.turn,pass)||phase(s)!==st)break;
   }
 }
 console.log('rare',key,seen.get(key)??'not reached');
}

const {cardClubVoice,CARD_CLUB_VOICE_HEROES}=await import('../src/data/cardClubVoices.ts');
assert.equal(CARD_CLUB_VOICE_HEROES.length,26);
const paths=new Set();
for(const hero of CARD_CLUB_VOICE_HEROES)for(const k of Object.keys(terms)){
 const voice=cardClubVoice(hero,k);assert.equal(voice?.path,'sfx/card-club-recommended-declarations/'+hero+'/'+k+'.ogg');
 assert.ok(!paths.has(voice.path));paths.add(voice.path);
}
for(const hero of ['elementary-boy','elementary-warrior','elementary-caretaker','elementary-assassin','unknown','guest'])for(const k of Object.keys(terms))assert.equal(cardClubVoice(hero,k),null);
assert.equal(paths.size,2626);
for(const hero of CARD_CLUB_VOICE_HEROES)for(const k of Object.keys(legacy))assert.equal(cardClubVoice(hero,k)?.path,'sfx/table-declarations/'+hero+'/'+k+'.mp3');
console.log('PASS exact 2626 new media routes, legacy declarations unchanged, no unknown/elementary voice.');

const missing=Object.keys(terms).filter(k=>!seen.has(k));console.log(JSON.stringify({actions,voiced,silent,terms:seen.size,missing,witnesses:Object.fromEntries(seen)}));assert.deepEqual(missing,[],'Every declared phrase must be reached through actual legal public operations');
