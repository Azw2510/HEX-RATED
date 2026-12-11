import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,document:{querySelector:()=>({})}});
vm.runInContext(await fs.readFile('engine.js','utf8'),ctx);
const res=vm.runInContext(`players.splice(0); season=2026;targetWeek=5; ingestSleeper({'1':{team:'DET',position:'RB',full_name:'Test One',gsis_id:'id1',active:true},'2':{team:'DAL',position:'RB',full_name:'Test Two',gsis_id:'id2',active:true}});const header='player_id,player_display_name,position,season,week,season_type,team,opponent_team,fantasy_points_ppr,carries,targets,rushing_yards,receiving_yards,rushing_tds,receiving_tds,receptions';const csv=header+'\\n'+[1,2,3,4].flatMap(w=>['id1,Test One,RB,2026,'+w+',REG,DET,DAL,20,15,5,80,30,1,0,4','id2,Test Two,RB,2026,'+w+',REG,DAL,DET,10,10,2,40,10,0,0,1']).join('\\n');history=readHistory(csv);importStats(csv);schedule=[{week:5,home:'DET',away:'DAL',homeScore:null,awayScore:null}];weekPicks=[0,1];JSON.stringify({rank:playerMarket(0).rank,points:resolveAggregate(0).total,axes:players[0][2],weekly:[...weeklyProfiles()].map(([i,g])=>[i,g.opp.team]),roster:roster.length})`,ctx);
const d=JSON.parse(res);assert.equal(d.rank,'RB1');assert.equal(d.points,80);assert.equal(d.axes[0],null);assert.equal(d.axes[3],null);assert.deepEqual(d.weekly,[[0,'DAL'],[1,'DET']]);assert.equal(d.roster,2);console.log('PASS: synthetic ID joins, ranks, totals, missing grades and scheduled opponents');


const page=await fs.readFile('site/index.html','utf8');
const eligibility=page.split('\n').find(l=>l.startsWith('function fantasyEligible('));
assert.ok(eligibility);
const ui=vm.createContext({players:[['QB','QB'],['RB','RB'],['WR','WR'],['TE','TE'],['DE','DE'],['OL','OL'],['K','K'],['Former','QB']],roster:Array.from({length:7},(_,i)=>({i}))});
vm.runInContext(eligibility,ui);
assert.equal(vm.runInContext('[0,1,2,3,4,5,6,7].map(fantasyEligible).join(",")',ui),'true,true,true,true,false,false,false,false');
assert.ok(page.includes('const matches=rankedSearch(q)'));
assert.ok(page.includes('fantasyEligible(r.i)?'));
console.log('PASS: fantasy search eligibility and roster comparison controls');

const qbtest=vm.runInContext(`players.splice(0);history=[];ingestSleeper({'1':{team:'DET',position:'QB',full_name:'QB One',gsis_id:'q1',active:true},'2':{team:'DAL',position:'QB',full_name:'QB Two',gsis_id:'q2',active:true},'3':{team:'DET',position:'TE',full_name:'TE One',gsis_id:'t1',active:true},'4':{team:'DAL',position:'TE',full_name:'TE Two',gsis_id:'t2',active:true}});const h='player_id,player_display_name,position,season,week,season_type,team,opponent_team,fantasy_points_ppr,carries,targets,rushing_yards,receiving_yards,rushing_tds,receiving_tds,receptions,attempts,passing_yards,completions,passing_tds,interceptions,sacks_suffered';const input=h+'\\n'+[1,2,3,4].flatMap(w=>['q1,QB One,QB,2026,'+w+',REG,DET,DAL,25,5,0,40,0,1,0,0,35,280,25,2,0,1','q2,QB Two,QB,2026,'+w+',REG,DAL,DET,12,2,0,10,0,0,0,0,25,150,15,1,1,3','t1,TE One,TE,2026,'+w+',REG,DET,DAL,15,0,8,0,60,0,1,5,0,0,0,0,0,0','t2,TE Two,TE,2026,'+w+',REG,DAL,DET,8,0,5,0,30,0,0,3,0,0,0,0,0,0']).join('\\n');history=readHistory(input);importStats(input);JSON.stringify(players.map((p,i)=>({pos:p[1],s:p[2],hr:ovr(i)})))`,ctx);
const profiles=JSON.parse(qbtest);assert.equal(profiles[0].s[0],null);assert.equal(profiles[0].s.filter(Number.isFinite).length,5);assert.ok(profiles[0].hr>profiles[1].hr);assert.ok(profiles[2].hr>profiles[3].hr);assert.equal(profiles[2].s[3],null);
assert.ok(!page.includes('poly(score(i).map(v=>v??0))'));
console.log('PASS: QB/TE provisional grades and missing-axis rendering');

const injuryTest=vm.runInContext(`(()=>{const ro='season,week,team,gsis_id,status,game_type\\n2026,1,DAL,a,ACT,REG\\n2026,2,DAL,a,INA,REG\\n2026,3,DAL,a,SUS,REG\\n2026,4,DAL,a,ACT,REG\\n2026,5,DAL,a,PUP,REG';const inj='season,week,team,gsis_id,report_status,report_primary_injury,game_type\\n2026,1,DAL,b,Questionable,Ankle,REG\\n2026,2,DAL,a,Out,Knee,REG\\n2026,3,DAL,b,Questionable,Ankle,REG\\n2026,5,DAL,b,Questionable,Ankle,REG\\n2026,1,DET,b,Questionable,Ankle,REG\\n2026,2,DET,b,Questionable,Ankle,REG\\n2026,3,DET,b,Questionable,Ankle,REG\\n2026,5,DET,b,Questionable,Ankle,REG';const games='season,week,game_type,home_team,away_team,home_score,away_score\\n'+[1,2,3,5].map(w=>'2026,'+w+',REG,DAL,DET,20,10').join('\\n');return JSON.stringify(injuryAvailability(ro,inj,games,2026,5).get('a'));})()`,ctx);
assert.deepEqual(JSON.parse(injuryTest),{n:3,missed:2});console.log('PASS: documented injuries, reserve status, suspension and bye exclusions');

const estimates=vm.runInContext(`(()=>{const r=[{ppr:10},{ppr:20},{ppr:30}],s=[...r,{ppr:20}];return [weeklyEstimate(r,s,{n:5,value:20},'RB'),weeklyEstimate(r,s,{n:5,value:-20},'QB'),weeklyEstimate(r.slice(0,2),s,{n:5,value:0},'WR'),weeklyEstimate(r,s,null,'TE')]})()`,ctx);
assert.equal(estimates[0].points,23);assert.equal(estimates[1].points,17);assert.equal(estimates[2],null);assert.equal(estimates[3],null);
assert.ok(page.includes('playoffRecommendation(active)'));console.log('PASS: weekly estimates, bounded matchup adjustments and insufficient data gates');

const talentCheck=vm.runInContext(`(()=>{const saved=aggregates;try{aggregates=Array.from({length:8},(_,i)=>({id:'tal'+i,pos:'WR',s:Array(6).fill(null)}));const combine='pfr_id,pos,forty,vertical,broad_jump,cone,shuttle,season\\n'+Array.from({length:40},(_,i)=>['p'+i,'WR',4.3+i*.01,40-i*.2,130-i*.4,6.5+i*.02,4+i*.01,2024].join(',')).join('\\n');const ids='gsis_id,pfr_id\\n'+Array.from({length:8},(_,i)=>'tal'+i+',p'+i).join('\\n');const stats='player_id,position,season,week,season_type,carries,targets,receptions,receiving_first_downs,receiving_10,receiving_fumbles\\n'+Array.from({length:8},(_,i)=>['tal'+i,'WR',2026,1,'REG',0,40,25,20-i,15-i,i].join(',')).join('\\n');const count=applyTalent(combine,ids,stats,2026,1);return JSON.stringify({count,first:aggregates[0].s[3],last:aggregates[7].s[3]});}finally{aggregates=saved;syncRatings();}})()`,ctx);
const tc=JSON.parse(talentCheck);assert.equal(tc.count,8);assert.ok(tc.first>tc.last);assert.ok(tc.first<=99&&tc.last>=1);console.log('PASS: Talent ID joins, positional grades and skill/athletic blend');

const trend=vm.runInContext(`performanceTrend([{week:1,ppr:10},{week:2,ppr:20},{week:3,ppr:30},{week:4,ppr:46},{week:5,ppr:99}],5)`,ctx);
assert.equal(trend.points.length,4);assert.equal(trend.points[3].expected,20);assert.equal(trend.points[3].delta,26);assert.equal(trend.boom,1);
const script=page.split('<script>')[1].split('</script>')[0];new vm.Script(script);assert.equal(page.split('</html>')[1].trim(),'');
const searchCtx=vm.createContext({});vm.runInContext(script.split('\n').filter(l=>l.startsWith('const normalize=')||l.startsWith('function nameDistance(')||l.startsWith('function searchRelevance(')).join('\n'),searchCtx);
assert.ok(vm.runInContext("searchRelevance('Jah Gibbs','Jahmyr Gibbs','DET','RB')>searchRelevance('Jah Gibbs','Joe Flacco','CIN','QB')",searchCtx));
assert.ok(vm.runInContext("searchRelevance('Gibs','Jahmyr Gibbs','DET','RB')>0",searchCtx));
assert.ok(vm.runInContext("searchRelevance('Gibbs DET','Jahmyr Gibbs','DET','RB')>0",searchCtx));
console.log('PASS: prior-only performance baseline, search relevance and browser script syntax');

const reserveCheck=vm.runInContext(`(()=>{const ro='season,week,team,gsis_id,status,game_type\\n2026,1,DAL,a,ACT,REG\\n2026,2,DAL,a,IR,REG\\n2026,3,DAL,a,RES,REG';const inj='season,week,team,gsis_id,report_status,report_primary_injury,game_type\\n'+[1,2,3].flatMap(w=>['2026,'+w+',DAL,b,Questionable,Ankle,REG','2026,'+w+',DET,b,Questionable,Ankle,REG']).join('\\n');const games='season,week,game_type,home_team,away_team,home_score,away_score\\n'+[1,2,3].map(w=>'2026,'+w+',REG,DAL,DET,20,10').join('\\n');return JSON.stringify(injuryAvailability(ro,inj,games,2026,3).get('a'));})()`,ctx);
assert.deepEqual(JSON.parse(reserveCheck),{n:2,missed:1,unknown:1});
assert.ok(page.includes('Weekly numbers &amp; methodology'));assert.ok(page.includes('Points above or below prior-game expectation'));
console.log('PASS: explicit IR, ambiguous reserve handling and separate performance charts');

const talentNoCombine=vm.runInContext(`(()=>{const saved=aggregates;try{aggregates=Array.from({length:8},(_,i)=>({id:'tal'+i,pos:'WR',s:Array(6).fill(null)}));const combine='pfr_id,pos,forty,vertical,broad_jump,cone,shuttle,season\\n'+Array.from({length:40},(_,i)=>['p'+i,'WR',4.3+i*.01,40-i*.2,130-i*.4,6.5+i*.02,4+i*.01,2024].join(',')).join('\\n');const ids='gsis_id,pfr_id\\n'+Array.from({length:8},(_,i)=>'tal'+i+',p'+i).join('\\n');const stats='player_id,position,season,week,season_type,carries,targets,receptions,receiving_first_downs,receiving_10,receiving_fumbles\\n'+Array.from({length:8},(_,i)=>['tal'+i,'WR',2026,1,'REG',0,40,25,20-i,15-i,i].join(',')).join('\\n');const count=applyTalent(null,null,stats,2026,1);return JSON.stringify({count,first:aggregates[0].s[3],last:aggregates[7].s[3]});}finally{aggregates=saved;syncRatings();}})()`,ctx);
const nc=JSON.parse(talentNoCombine);assert.equal(nc.count,8);assert.ok(nc.first>nc.last);assert.ok(page.includes('matchedComparison(active)'));console.log('PASS: Talent without combine and shared-axis comparison');

const windows=vm.runInContext(`performanceTrend([10,10,10,30,0,30,0,30,0,30,0,30,0].map((ppr,i)=>({week:i+1,ppr})))`,ctx);
assert.equal(windows.season.n,10);assert.equal(windows.n,6);assert.equal(windows.season.boom,5);assert.equal(windows.season.bust,5);assert.equal(windows.boom,3);assert.equal(windows.bust,3);
assert.ok(page.includes("trend.season.boom"));assert.ok(page.includes("trend.season.bust"));console.log('PASS: season chart totals versus recent Start/Sit window');
