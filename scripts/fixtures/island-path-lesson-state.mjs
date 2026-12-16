import assert from 'node:assert/strict';

// These suites exercise the path editor and the resulting island records.
// The real resident request and construction are exercised end-to-end in
// test-gakuro-island-construction-tutorial-browser.mjs.
export async function resumeAfterPathLesson(page, chooseIsland) {
 const button=name=>page.getByRole('button',{name,exact:true});
 const path=page.locator('[data-open-island-paths]');
 const bridge=page.locator('[data-open-island-bridges]');
 await button('島の地図').tap();
 assert(await path.isDisabled(),'A newly created island cannot open paths before the lesson');
 await button('閉じる').tap();
 await button('島のタイトルへ').tap();
 await page.getByRole('button',{name:/つづきから/}).waitFor();
 await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const before=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!before||before.mode!=='real'||before.constructionTutorial?.completed!==0)throw Error('Expected the fresh real-island fixture before the first lesson');
  const updated={...before,constructionTutorial:{version:1,completed:1}};
  localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(updated));
 });
 await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).tap();
 await button('島の地図').tap();
 assert(await path.isEnabled(),'The first completed lesson enables the actual path editor');
 assert(await bridge.isDisabled(),'The later bridge lesson is not implied by the first one');
 await button('閉じる').tap();
}
