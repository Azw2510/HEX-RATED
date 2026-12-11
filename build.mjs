import fs from 'node:fs/promises';
import vm from 'node:vm';
const engine=await fs.readFile(new URL('./engine.js',import.meta.url),'utf8');
const ctx=vm.createContext({console,document:{querySelector:()=>({})}});
vm.runInContext(engine,ctx);
const run=(code,inputs={})=>{Object.assign(ctx,inputs);return vm.runInContext(code,ctx);};
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error(`${url}: HTTP ${r.status}`);return r.text();}
const state=JSON.parse(await get('https://api.sleeper.app/v1/state/nfl'));
const year=Number(state.season);if(!Number.isInteger(year)||year<2020||year>2100)throw Error('Invalid season');
const base='https://github.com/nflverse/nflverse-data/releases/download';
const [directory,stats,games,team]=await Promise.all([get('https://api.sleeper.app/v1/players/nfl'),get(`${base}/stats_player/stats_player_week_${year}.csv`),get('https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv'),get(`${base}/stats_team/stats_team_week_${year}.csv`).catch(e=>{console.warn(e.message);return null;})]);
const optional=async url=>get(url).catch(e=>{console.warn(e.message);return null;});
const durabilitySources=await Promise.all([year,year-1,year-2].map(async y=>({year:y,rosters:await optional(`${base}/weekly_rosters/roster_weekly_${y}.csv`),injuries:await optional(`${base}/injuries/injuries_${y}.csv`)})));
const [combine,playerIds]=await Promise.all([optional(`${base}/combine/combine.csv`),optional(`${base}/players/players.csv`)]);
const snapshot=run(`season=year;targetWeek=week;players.splice(0);ingestSleeper(JSON.parse(directory));schedule=readSchedule(games);history=readHistory(stats);importStats(stats);if(new Set(roster.map(r=>r.team)).size!==32||schedule.length!==272||history.length<100||aggregates.length<100)throw Error('Incomplete required feed');const through=Math.max(...history.map(r=>r.week));if(team){try{teamGrades=calculateTeamGrades(team,season,through);teamGradeSeason=season;teamGradeThrough=through;applyTeamGrades();}catch(e){console.warn(e.message)}};applyDurability(durabilitySources,games,season,through);if(combine&&playerIds){try{console.log('Talent profiles',applyTalent(combine,playerIds,stats,season,through));}catch(e){console.warn('Talent unavailable:',e.message)}}weekPicks=players.map((p,i)=>i).filter(i=>['QB','RB','WR','TE'].includes(players[i][1]));const weekly=[...weeklyProfiles()];weekPicks=[null,null,null,null];JSON.stringify({schema:1,publishedAt:new Date().toISOString(),season,targetWeek,through,players,roster,aggregates:aggregates.map(({rows,...g})=>g),market:[...market],history,schedule,weekly})`,{year,week:Math.min(18,Math.max(1,Number(state.week)||1)),directory,stats,games,team,durabilitySources,combine,playerIds});
await fs.mkdir('site/data',{recursive:true});await fs.writeFile('site/data/snapshot.json.tmp',snapshot);await fs.rename('site/data/snapshot.json.tmp','site/data/snapshot.json');console.log('Validated snapshot written',snapshot.length);
