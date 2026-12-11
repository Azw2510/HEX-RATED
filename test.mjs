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
assert.ok(page.includes('fantasyEligible(i)&&normalize'));
assert.ok(page.includes('fantasyEligible(r.i)?'));
console.log('PASS: fantasy search eligibility and roster comparison controls');
