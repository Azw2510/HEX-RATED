const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'../engine.js'),'utf8');
function extract(name){const start=src.indexOf('function '+name+'(');assert(start>=0,name);const end=src.indexOf('\n',start);return src.slice(start,end);}
const start=src.indexOf('function applyScoringV5('),end=src.indexOf('// Compatibility entry point',start);
const ctx=vm.createContext({});vm.runInContext("const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null; const num=x=>x==null||String(x).trim()===''?null:Number.isFinite(Number(x))?Number(x):null;"+extract('percentile')+'\n'+extract('parseCSV')+'\n'+extract('csvObjects')+'\n'+extract('parseCareerSeason')+'\n'+src.slice(start,end),ctx);
vm.runInContext(`const header='player_id,position,season,week,season_type,fantasy_points_ppr\\n'; const row='a,RB,2026,1,REG,12'; if(parseCareerSeason(header+row,2026).length!==1)throw Error('valid row'); let rejected=false;try{parseCareerSeason(header+row+'\\n'+row,2026)}catch(e){rejected=/Duplicate/.test(e.message)}if(!rejected)throw Error('duplicate accepted'); const all=Array.from({length:8},(_,i)=>({pos:'RB',n:14,s:Array(6).fill(null),rows:new Map(Array.from({length:14},(_,j)=>[j,{rushing_tds:i,receiving_tds:0}]))}));applyScoringV5(all,(r,k)=>r[k]??null);if(!(all[7].s[3]>all[0].s[3]))throw Error('scoring order');all[0].rows.get(0).rushing_tds=null;applyScoringV5(all,(r,k)=>r[k]??null);if(all[0].s[3]!==null)throw Error('missing data accepted');`,ctx);
console.log('V5 isolated regression tests passed');
