// Follow the real title controls; a successful click alone isn't a launched screen.
export async function dismissLauncherTitlePrompts(page) {
  const notice=page.locator('[role="dialog"][aria-labelledby="web-play-limit-title"]');
  if(await notice.isVisible())await notice.getByRole('button').click({timeout:2500}).catch(()=>{});
  for(const label of [/^(あとで|後で|Later)$/,/^(あとで決める|Decide Later)$/,/^(ランキングに参加しない|Do Not Join the Ranking)$/]){
    const button=page.getByText(label,{exact:true}).filter({visible:true}).first();
    if(await button.isVisible())await button.click({timeout:1800}).catch(()=>{});
  }
}

export async function openLauncherFromTitle(page, menu, grid, evidenceFile) {
  let cause;
  for(let tries=0;tries<8;tries++){
    if(await grid.isVisible())return;
    await dismissLauncherTitlePrompts(page);
    try{
      await menu.click({timeout:3000});
      await grid.waitFor({state:'visible',timeout:4000});
      return;
    }catch(error){cause=error;}
  }
  try{await grid.waitFor({state:'visible',timeout:18000});}
  catch(error){
    const state=await page.evaluate(()=>({
      title:document.title,
      currentScreen:document.querySelector('[data-gamepad-initial-scope]')?.getAttribute('data-gamepad-initial-scope')??null,
      dialogs:[...document.querySelectorAll('[role="dialog"],dialog[open]')].filter(e=>e.getClientRects().length).map(e=>e.innerText.trim().slice(0,240)),
      controls:[...document.querySelectorAll('button')].filter(e=>e.getClientRects().length).slice(0,35).map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,100)),
    })).catch(()=>null);
    console.error('Launcher did not become visible',JSON.stringify(state));
    if(evidenceFile)await page.screenshot({path:evidenceFile,timeout:20000}).catch(()=>{});
    throw new Error('The mini-game launcher did not open from the visible title control',{cause:cause??error});
  }
}
