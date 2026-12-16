import fs from 'node:fs/promises';
import vm from 'node:vm';
const engine=await fs.readFile(new URL('./engine.js',import.meta.url),'utf8');
const ctx=vm.createContext({console,document:{querySelector:()=>({}),readyState:'loading',addEventListener:()=>{}}});
vm.runInContext(engine,ctx);
const run=(code,inputs={})=>{Object.assign(ctx,inputs);return vm.runInContext(code,ctx);};
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error(`${url}: HTTP ${r.status}`);return r.text();}
const state=JSON.parse(await get('https://api.sleeper.app/v1/state/nfl'));
const year=Number(state.season);if(!Number.isInteger(year)||year<2020||year>2100)throw Error('Invalid season');
const base='https://github.com/nflverse/nflverse-data/releases/download';
const [directory,stats,games,team]=await Promise.all([get('https://api.sleeper.app/v1/players/nfl'),get(`${base}/stats_player/stats_player_week_${year}.csv`),get('https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv'),get(`${base}/stats_team/stats_team_week_${year}.csv`).catch(e=>{console.warn(e.message);return null;})]);
const optional=async url=>get(url).catch(e=>{console.warn(e.message);return null;});
const durabilitySources=await Promise.all([year,year-1,year-2].map(async y=>({year:y,rosters:await optional(`${base}/weekly_rosters/roster_weekly_${y}.csv`),injuries:await optional(`${base}/injuries/injuries_${y}.csv`)})));
const draftSeason = year - 1;
const draftFeeds = Promise.all([
  optional('https://fantasyfootballcalculator.com/api/v1/adp/ppr?teams=12&year=' + year),
  optional('https://fantasyfootballcalculator.com/api/v1/adp/ppr?teams=12&year=' + draftSeason),
  optional(`${base}/stats_player/stats_player_week_${draftSeason}.csv`)
]);
const [combine,playerIds]=await Promise.all([optional(`${base}/combine/combine.csv`),optional(`${base}/players/players.csv`)]);
const snapshot=run(`season=year;targetWeek=week;players.splice(0);ingestSleeper(JSON.parse(directory));schedule=readSchedule(games);history=readHistory(stats);importStats(stats);if(new Set(roster.map(r=>r.team)).size!==32||schedule.length!==272||history.length<100||aggregates.length<100)throw Error('Incomplete required feed');const through=Math.max(...history.map(r=>r.week));if(team){try{teamGrades=calculateTeamGrades(team,season,through);teamGradeSeason=season;teamGradeThrough=through;applyTeamGrades();}catch(e){console.warn(e.message)}};applyDurability(durabilitySources,games,season,through);{try{console.log('Talent profiles',applyTalent(combine,playerIds,stats,season,through));}catch(e){console.warn('Talent unavailable:',e.message)}}weekPicks=players.map((p,i)=>i).filter(i=>['QB','RB','WR','TE'].includes(players[i][1]));const weekly=[...weeklyProfiles()];weekPicks=[null,null,null,null];JSON.stringify({schema:1,publishedAt:new Date().toISOString(),season,targetWeek,through,players,roster,aggregates:aggregates.map(({rows,...g})=>g),market:[...market],history,schedule,weekly})`,{year,week:Math.min(18,Math.max(1,Number(state.week)||1)),directory,stats,games,team,durabilitySources,combine,playerIds});
const diagnostics=run(`(()=>{const header=parseCSV(stats)[0];return JSON.stringify(roster.filter(r=>['QB','RB','WR','TE'].includes(r.pos)&&!players[r.i][2].some(Number.isFinite)).map(r=>{const g=resolveAggregate(r.i),named=aggregates.filter(a=>a.pos===r.pos&&[a.name,a.fullName].some(n=>n&&identityKey(n)===identityKey(r.name)));const attempts=g?[...g.rows.values()].map(row=>{const raw=row[header.indexOf('attempts')];return raw==null||raw===''?null:Number(raw)}):[];return {name:r.name,pos:r.pos,team:r.team,id:r.id,matchedId:g?.id??null,matchedName:g?.name??null,nameCandidates:named.map(a=>a.id),games:g?.n??null,carries:g?.c??null,targets:g?.t??null,attempts:r.pos==='QB'?attempts:null,reason:!g?'no matched season record':!g.s?'qualification or missing inputs':'rating sync mismatch'};}));})()`);
const diagnosticRows=JSON.parse(diagnostics);
for(const name of ['Lamar Jackson',"De'Von Achane",'Jaxson Dart','James Conner','Isiah Pacheco','Calvin Ridley','Michael Pittman Jr.','David Njoku','Cole Kmet'])console.log('PLAYER DIAGNOSTIC '+JSON.stringify(diagnosticRows.filter(x=>x.name===name)));
console.log('UNRATED REASONS '+JSON.stringify(diagnosticRows.reduce((a,r)=>(a[r.reason]=(a[r.reason]||0)+1,a),{})));
const parsed=JSON.parse(snapshot);
const audit={season:parsed.season,through:parsed.through,positions:{}};
for(const pos of ['QB','RB','WR','TE']){
 const indices=[...new Set(parsed.roster.filter(r=>r.pos===pos).map(r=>r.i))];
 const names=indices.map(i=>({name:parsed.players[i][0],team:parsed.players[i][3],axes:parsed.players[i][2],count:parsed.players[i][2].filter(Number.isFinite).length}));
 audit.positions[pos]={total:names.length,rated:names.filter(p=>p.count>0).length,completeAxes:names.filter(p=>p.count===6).length,partial:names.filter(p=>p.count>0&&p.count<6).length,unrated:names.filter(p=>p.count===0).length,missingByAxis:Array.from({length:6},(_,k)=>names.filter(p=>!Number.isFinite(p.axes[k])).length),players:names};
 console.log('RATING COVERAGE '+pos+' '+JSON.stringify({...audit.positions[pos],players:undefined}));
 console.log('UNRATED '+pos+' '+names.filter(p=>p.count===0).map(p=>p.name+' ('+p.team+')').join(', '));
}
const [currentAdp, priorAdp, priorStats] = await draftFeeds;
const draftRadar = [];
for (const [draftAdp, draftYear, draftStats] of [[currentAdp, year, null], [priorAdp, draftSeason, priorStats]]) {
  if (!draftAdp || (draftYear !== year && !draftStats)) continue;
  const draftInjurySources = durabilitySources.find(entry => entry.year === draftYear);
  try {
    const radar = run(`(() => {
      let through = cutoff;
      const priorSeason = draftYear !== season;
      season = draftYear;
      const games = readSchedule(gamesText);
      if (priorSeason) {
        if (games.length !== 272 || games.some(game => game.homeScore === null || game.awayScore === null)) {
          throw Error('Prior regular season is incomplete');
        }
        players.splice(0);
        roster = [];
        importStats(draftStats);
        if (market.size < 100 || ![...market.values()].every(entry => entry.week === 18)) {
          throw Error('Prior-season player stats are incomplete');
        }
        through = 18;
      }
      let evidence = new Map();
      if (draftInjurySources?.rosters && draftInjurySources?.injuries) {
        try {
          evidence = injuryAvailability(draftInjurySources.rosters, draftInjurySources.injuries, gamesText, draftYear, through, true);
        } catch (error) {
          console.warn('Draft Radar injury details unavailable:', error.message);
        }
      }
      const kickoff = games.filter(game => game.week === 1 && game.date).map(game => game.date).sort()[0];
      return JSON.stringify(draftRadarRows(JSON.parse(draftAdp), draftYear, through, kickoff, evidence));
    })()`, {draftAdp, draftYear, draftStats, draftInjurySources, gamesText: games, cutoff: parsed.through});
    draftRadar.push(JSON.parse(radar));
  } catch (error) {
    console.warn('Draft Radar unavailable for', draftYear, error.message);
  }
}
parsed.draftRadar = draftRadar;
await fs.mkdir('site/data',{recursive:true});await fs.writeFile('site/data/snapshot.json.tmp',JSON.stringify(parsed));await fs.rename('site/data/snapshot.json.tmp','site/data/snapshot.json');await fs.writeFile('site/data/rating-audit.json',JSON.stringify({...audit,unratedDiagnostics:diagnosticRows}));console.log('Validated snapshot written',snapshot.length);
