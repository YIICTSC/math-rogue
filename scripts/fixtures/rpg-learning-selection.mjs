// Exercise the real shared mode and difficulty screens rather than bypassing them.
export async function chooseRpgLearning(page,{unit,touch=false}={}){
 const act=loc=>touch?loc.tap():loc.click();
 const mode=page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
 await mode.waitFor();
 if(unit)await act(mode.getByRole('button',{name:unit,exact:typeof unit==='string'}));
 await act(mode.locator('button').filter({hasText:/^(?:この条件で開始|Start with These Settings|この\s*じょうけんで\s*(?:はじめる|かいし))$/}).filter({visible:true}).first());
 const difficulty=page.locator('[data-gamepad-initial-scope="difficulty-selection"]');
 await difficulty.waitFor();
 await act(difficulty.locator('.difficulty-floating-confirm:visible, .selectable-difficulty:visible').first());
 await page.locator('.rpg-character-preparation').waitFor();
}
