import assert from 'node:assert/strict';

// All of these calls use the currently rendered proximity action. The overflow
// section is an actual available player control, not a direct DOM invocation.
export async function activateIslandNearby(page,target,act){
 const hud=page.locator('[data-island-context-actions]');
 const action=typeof target==='string'?hud.getByRole('button',{name:target,exact:true,includeHidden:true}):target;
 await action.waitFor({state:'attached'});
 if(!await action.isVisible()){
  const more=hud.locator('details.island-hud-more');
  assert.equal(await more.getAttribute('open'),null);
  await act(more.locator('summary'));
  assert.equal(await more.getAttribute('open'),'');
 }
 await action.waitFor({state:'visible'});
 await act(action);
}

export async function verifyIslandPickerHeading(page){
 const entry=page.locator('[data-island-problem-entry]');
 await entry.locator('.main-mode-selection-screen').waitFor();
 const heading=entry.locator('.study-heading h2');
 await heading.waitFor({state:'attached'});
 assert.equal((await heading.textContent()).trim(),'モード選択');
 const compact=await page.evaluate(()=>matchMedia('(orientation: landscape) and (max-height: 600px)').matches);
 if(compact)assert.equal(await heading.isVisible(),false,'Short landscape folds the decorative heading');
 else await entry.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
}
