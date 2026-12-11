/** Exercise the actual storefront, retaining the SKU selector after localized search. */
export async function findIslandFurniture(page,room,id,language,{useKana=false}={}){
 const name=await page.evaluate(async({id,language,useKana})=>{
  const {RETAIL_FURNITURE}=await import('/src/mini-games/gakuro-island/islandRetailData.ts');
  return RETAIL_FURNITURE[id].names[useKana?2:language==='en'?1:0];
 },{id,language,useKana});
 const search=room.locator('[data-retail-furniture-search]');
 let query=name;
 if(useKana){
  // Easy labels have reading breaks that aren't typed by keyboard users.
  query=name.replace(/\s+/g,'').replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
 }
 await search.fill(query);
 const result=room.locator(`[data-retail-furniture="${id}"]`);
 await result.waitFor();
 return result;
}
