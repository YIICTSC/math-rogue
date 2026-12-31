import assert from 'node:assert/strict';

/**
 * Historical town-system scenarios exercise an adventure created before the
 * clearing tutorial existed. Preserve every character-creation choice, time,
 * resource and RNG value. Untouched default rules emulate the old automatic
 * combat default; any explicit rules are retained. Reopen a real valid legacy-shaped save through the
 * normal title. Only the test harness changes storage: no production shortcut.
 * New-start tutorial behavior is covered separately by its actual UI test.
 */
export async function resumeLegacyFrontierFixture(page){
 await page.locator('[data-tutorial-stage=walk],[data-homestead-stage=walk]').waitFor();
 const character=await page.evaluate(()=>{
  const key='learning_rogue_school_trpg_adventure_v1';
  const book=JSON.parse(localStorage.getItem(key));
  const slot=book.slots[0];
  if(slot.revision!==0||slot.tutorial?.stage!=='walk'&&slot.homestead?.stage!=='walk')throw Error('Legacy fixture requires untouched new character');
  delete slot.tutorial;delete slot.homestead;
  if(slot.character.fieldRules===undefined)slot.frontier.rules.tactical=false;
  let checksum=2166136261;
  const raw=JSON.stringify(book.slots);
  for(let i=0;i<raw.length;i++)checksum=Math.imul(checksum^raw.charCodeAt(i),16777619);
  book.checksum=checksum>>>0;book.serial++;
  localStorage.setItem(key,JSON.stringify(book));
  localStorage.removeItem(key+'_pending');
  return slot.character.name;
 });
 await page.locator('.sa-status > button').first().click();
 await page.locator('.sa-frontier-title').waitFor();
 await page.locator('.sa-frontier-journeys > button.sa-primary').first().click();
 await page.locator('[data-frontier-screen=play]').waitFor();
 assert.equal(await page.locator('[data-tutorial-stage]').count(),0,'existing adventure must not be returned to tutorial');
 const resumed=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0]);
 assert.equal(resumed.character.name,character);assert.equal(resumed.revision,0);assert.equal(resumed.tutorial,undefined);assert.equal(resumed.homestead,undefined);
}

// Old end-to-end fixtures whose original assertions rely on automatic battles
// choose that mode explicitly at character creation, without changing saves.
export async function chooseLegacyAutoCombat(page){
 await page.getByRole('button',{name:'Journey rules',exact:true}).click();
 await page.getByRole('checkbox',{name:'Manual tactical combat',exact:true}).uncheck();
 await page.locator('[data-homestead-tutorial-toggle]').uncheck();
}
