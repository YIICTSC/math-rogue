/**
 * Partition the existing natural-browser scenario inventory, not the game list.
 * The integer identity is the scenario's stable position after any explicit local mode filter.
 * Modulo partitioning preserves every keyboard/touch, win/loss, and reload case exactly once.
 */
export function selectNaturalRushCases(rows,{only,shard}={}){
 const filtered=only?rows.filter(row=>row[4]?.type===only):rows;
 if(!filtered.length)throw Error('No natural Rush browser scenarios'+(only?' for '+only:''));
 if(!shard)return {cases:filtered,total:filtered.length,index:1,count:1};
 const m=/^([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(shard);
 if(!m)throw Error('POCKET_NATURAL_SHARD must look like 1/3');
 const index=Number(m[1]),count=Number(m[2]);
 if(!Number.isSafeInteger(index)||!Number.isSafeInteger(count)||index>count||count>filtered.length){
  throw Error('POCKET_NATURAL_SHARD is outside the nonempty scenario partition');
 }
 return {cases:filtered.filter((_,i)=>i%count===index-1),total:filtered.length,index,count};
}
