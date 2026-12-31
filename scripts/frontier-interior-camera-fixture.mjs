// The default interior now follows the hero closely; pick a distant actor
// through the actual whole-room switch, then restore the closer view.
// No position, selection, transaction, save or resource is changed by the harness.
export async function selectInteriorActor(page,actor,act=el=>el.tap()){
 const toggle=page.locator('[data-interior-camera-toggle]');
 await toggle.click();await page.locator('[data-interior-camera=overview]').waitFor();
 await act(actor);
 await toggle.click();await page.locator('[data-interior-camera=focus]').waitFor();
}
