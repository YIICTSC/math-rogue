/** Real UI navigation for v14. Older non-RPG checkpoints use the existing Start. */
const links=[['club','road'],['club','gym'],['gym','road'],['road','station'],['station','arcade'],['station','gallery'],['arcade','gallery'],['arcade','garden'],['gallery','garden'],['garden','academy'],['garden','roof'],['academy','roof']];
export async function enterSchoolChapter(page,root){
 const panel=page.locator('[data-testid=school-rpg-panel]');
 if(!await panel.isVisible()){
   if(await root.getAttribute('data-rpg-level')!=='0'){
     const open=root.getByRole('button',{name:/探索マップ|Explore map|たんさく マップ/});
     if(await open.isVisible())await open.click();
     else await panel.waitFor({timeout:5000});
   }else{await root.getByRole('button',{name:/出発|Start!/}).click();return;}
 }
 const overview=panel.locator('[data-district-overview]');if(await overview.isVisible())await overview.click();
 const stage=+await root.getAttribute('data-story-stage'),target=['road','arcade','academy'][stage];
 const selected=panel.locator('[data-rpg-area][data-selected=true]');let area=await selected.getAttribute('data-rpg-area');const paths=[[area]],known=new Set([area]);let route;
 while(paths.length){const p=paths.shift(),last=p.at(-1);if(last===target){route=p;break;}for(const link of links){const next=link[0]===last?link[1]:link[1]===last?link[0]:null;if(next&&!known.has(next)){known.add(next);paths.push([...p,next]);}}}
 if(!route)throw new Error('No route');
 for(const step of route.slice(1)){await panel.locator('[data-rpg-area='+step+']').click();await panel.locator('[data-rpg-area='+step+'][data-selected=true]').waitFor();}
 await panel.locator('.school-rpg-main').click();
}
