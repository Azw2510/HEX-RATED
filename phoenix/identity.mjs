// Modern GSIS IDs only; historical formats intentionally unresolved.
// Source schema: https://nflreadr.nflverse.com/reference/load_ff_playerids.html
function buildIdentityIndex(rows) {
  const forward = new Map(), reverse = new Map(), rejected = [];
  const validG = x => typeof x === 'string' && /^00-\d{7}$/.test(x);
  const validS = x => typeof x === 'string' && /^\d+$/.test(x);
  for (const row of rows) {
    const g = row?.gsis_id, s = row?.sleeper_id;
    if (!validG(g) || !validS(s)) { rejected.push({gsis_id:g??null,sleeper_id:s??null,reason:'missing_or_invalid_id'}); continue; }
    if (!forward.has(g)) forward.set(g,new Set());
    if (!reverse.has(s)) reverse.set(s,new Set());
    forward.get(g).add(s); reverse.get(s).add(g);
  }
  const byGsis = new Map(), bySleeper = new Map();
  for (const [g, ids] of forward) for (const s of ids) {
    if (ids.size !== 1 || reverse.get(s).size !== 1) {
      rejected.push({gsis_id:g,sleeper_id:s,reason:'ambiguous_crosswalk'}); continue;
    }
    byGsis.set(g,s); bySleeper.set(s,g);
  }
  return {byGsis,bySleeper,rejected};
}
function resolveSleeper(index, sleeperId, claimedGsis = null) {
  const gsis = index.bySleeper.get(sleeperId);
  if (!gsis) return {status:'unresolved',id:null};
  if (claimedGsis !== null && claimedGsis !== gsis) return {status:'conflict',id:null};
  return {status:'matched',id:'gsis:'+gsis};
}
function selfTest() {
  const a='00-0000001', b='00-0000002', c='00-0000003';
  const row=(g,s)=>({gsis_id:g,sleeper_id:s});
  const index=buildIdentityIndex([row(a,'1'),row(a,'1'),row(b,'2'),row(c,'2'),row(null,'3'),row('bad','4')]);
  let n=0; const eq=(a,b)=>{if(a!==b)throw Error(String(a)+' != '+String(b));n++;};
  eq(index.byGsis.size,1);
  eq(index.bySleeper.size,1);
  eq(index.rejected.length,4);
  eq(resolveSleeper(index,'1').id,'gsis:'+a);
  eq(resolveSleeper(index,'1',b).status,'conflict');
  eq(resolveSleeper(index,'2').status,'unresolved');
  eq(resolveSleeper(index,'3').id,null);
  eq(resolveSleeper(index,1).status,'unresolved');
  const other=buildIdentityIndex([row(a,'1'),row(a,'2'),row(b,'2')]);
  eq(other.byGsis.size,0);
  eq(other.rejected.length,3);
  return n;
}
export {buildIdentityIndex,resolveSleeper,selfTest};
