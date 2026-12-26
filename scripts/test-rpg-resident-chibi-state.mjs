import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({cacheDir:'.vite-rpg-chibi-state',optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true},appType:'custom',logLevel:'error'});
try{
 const E=await vite.ssrLoadModule('/src/rpg/engine.ts'),T=await vite.ssrLoadModule('/src/rpg/town/model.ts'),C=await vite.ssrLoadModule('/src/rpg/town/catalog.ts'),V=await vite.ssrLoadModule('/src/rpg/residentChibi.ts'),S=await vite.ssrLoadModule('/src/rpg/worldSave.ts'),Voice=await vite.ssrLoadModule('/src/rpg/conversationVoice.ts');
 const A=await vite.ssrLoadModule('/src/rpg/town/dailyDialogue.ts'),O=await vite.ssrLoadModule('/src/rpg/town/outingDialogue.ts'),D=await vite.ssrLoadModule('/src/rpg/town/storyDialogue.ts'),G=await vite.ssrLoadModule('/src/rpg/town/giftDialogue.ts'),R=await vite.ssrLoadModule('/src/rpg/town/reconcileDialogue.ts');
 const allCopies=[...A.DAILY_DIALOGUES.flat(),...A.SEASONAL_DIALOGUES.flat(2),...A.CONTEXT_DIALOGUES.flat(2),...A.PERSONALITY_FOLLOWUPS.flat(2),...A.BOND_FAREWELLS.flat(2),...O.OUTING_DIALOGUES.flat(3),...O.OUTING_INTRODUCTIONS.flat(1),...O.OUTING_FAREWELLS.flat(1),...D.RESIDENT_STORIES.flatMap(s=>[s.title,s.scene,...s.choices,...s.responses]),...G.GIFT_FOLLOWUPS.flat(2),...R.RECONCILE_DIALOGUES.flat()];
 for(const line of allCopies)assert(V.residentChibiReading({text:line.ja,hiragana:line.hi}),line.ja);
 const now=Date.now(),w=E.createWorld(15,undefined,0,now);
 E.addPlayer(w,'local','Test resident voice save');T.advanceTown(w,now);
 const me=w.players.local,player={id:'WARRIOR',currentHp:72,maxHp:72,gold:123,deck:[],relics:[],potions:[],imageData:'',rpgMutationRevision:0};
 me.profile={hp:72,maxHp:72,gold:123,character:'WARRIOR',visualTheme:'elementary',image:'',deck:[],deckSize:0};me.life.energy=6;
 const config={...Voice.DEFAULT_CONVERSATION_VOICE,rate:.8,pitch:1.6,timbre:3,style:'calm',intonation:.4};
 const allProfiles=C.RESIDENTS.map(r=>V.residentChibiProfile(r.id,r.personality));
 const add=(name,voice,portrait)=>E.applyAction(w,'local',{type:'town-resident-create',name,voice,portrait,personality:3,birthday:8},now);
 assert.ok(add('Original',config,C.RESIDENTS[0].portrait));
 assert.ok(add('Device',{...config,engine:'device'},C.RESIDENTS[1].portrait));
 assert.ok(add('Silent',{...config,enabled:false},C.RESIDENTS[2].portrait));
 const custom=w.town.customResidents;
 assert.equal(custom.length,3);
 assert.equal(custom[0].voice.engine,'original');assert.equal(custom[1].voice.engine,'device');assert.equal(custom[2].voice.enabled,false);
 const profiles=custom.map(r=>V.residentChibiProfile(r.id,r.personality,r));
 me.x=custom[0].x;me.y=custom[0].y;
 assert.ok(E.applyAction(w,'local',{type:'town-encounter',target:custom[0].id},now));
 assert.ok(E.applyAction(w,'local',{type:'town-word-teach',target:custom[0].id,word:{text:'青い空',reading:'あおいそら',genre:'nature'}},now+100));
 assert.ok(E.applyAction(w,'local',{type:'town-talk',target:custom[0].id},now+13000));
 const talk=w.social.talks.at(-1);assert(talk?.lines.some(l=>l.speaker===custom[0].id&&V.residentChibiReading(l)));
 assert.ok(E.applyAction(w,'local',{type:'town-encounter',target:null},now+14000));
 const save=S.makeWorldSave(w,'local',player,now+15000);assert.ok(S.validateWorldSave(save));
 const restored=S.restoreWorldSave(JSON.parse(JSON.stringify(save)),now+86400000);
 assert.equal(restored.town.encounters.local,undefined);
 assert.deepEqual(restored.town.customResidents,JSON.parse(JSON.stringify(custom)));
 for(const [i,r]of restored.town.customResidents.entries())assert.deepEqual(V.residentChibiProfile(r.id,r.personality,r),profiles[i]);
 assert.deepEqual(C.RESIDENTS.map(r=>V.residentChibiProfile(r.id,r.personality)),allProfiles);
 assert.equal(restored.town.people[custom[0].id].words[0].reading,'あおいそら');
 assert.ok(restored.social.talks.some(t=>t.id===talk.id),'actual conversation transcript retained after save');
 // Missing custom visual in a lightweight tick must never be treated as a
 // real person's appearance or crash; later full assets restore selection.
 const stripped={...restored.town.customResidents[0],portrait:undefined,hero:undefined};
 assert.ok(V.residentChibiProfile(stripped.id,stripped.personality,stripped).rate>0);
 console.log('Resident Chibi state passed:',allCopies.length,'authored lines; three real original/device/muted custom residents; learned reading, encounter and save/restore; 12 canon profiles retained.');
}finally{await vite.close();}
