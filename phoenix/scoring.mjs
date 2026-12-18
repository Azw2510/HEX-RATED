// Isolated Phoenix foundation; no production integration.
export function score(stats, weights) {
  if (!stats || !weights || !Object.keys(weights).length) throw new Error('missing scoring inputs');
  let total = 0;
  for (const [key, weight] of Object.entries(weights)) {
    if (!Number.isFinite(weight)) throw new Error('invalid weight: '+key);
    if (weight === 0) continue;
    if (!Object.hasOwn(stats,key) || !Number.isFinite(stats[key])) return null;
    total += stats[key] * weight;
  }
  if (!Number.isFinite(total)) throw new Error('score overflow');
  return total;
}
export const PPR=Object.freeze({"passing_yards":0.04,"passing_tds":4,"interceptions":-2,"rushing_yards":0.1,"rushing_tds":6,"receiving_yards":0.1,"receiving_tds":6,"receptions":1,"fumbles_lost":-2});
export function selfTest(){
const zero=Object.fromEntries(Object.keys(PPR).map(k=>[k,0]));
const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};
const throws=f=>{let ok=false;try{f()}catch{ok=true}eq(ok,true)};
eq(score({...zero,rushing_yards:100,receptions:5,receiving_yards:30,rushing_tds:1},PPR),24);
eq(score({...zero,passing_yards:250,passing_tds:2,interceptions:1},PPR),16);
eq(score({...zero,fumbles_lost:1},PPR),-2);
eq(score({},PPR),null);
eq(score({...zero,receptions:null},PPR),null);
eq(score({receptions:5},{receptions:.5}),2.5);
eq(score({}, {receptions:0}),0);
throws(()=>score({}, {receptions:NaN}));
throws(()=>score({}, {}));
return 9;
}
