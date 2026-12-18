// nflverse weekly row adapter; no implicit zeroes or name matching.
export function normalizeWeekly(row) {
 const integer = (v,min,max) => Number.isInteger(v)&&v>=min&&v<=max;
 if (!row || !/^00-\d{7}$/.test(row.player_id??'') || !integer(row.season,1999,2100) || !integer(row.week,1,30) || !['REG','POST'].includes(row.season_type) || typeof row.game_id!=='string' || !row.game_id.startsWith(row.season+'_'+String(row.week).padStart(2,'0')+'_') && !row.game_id.startsWith(row.season+'_'+row.week+'_')) return {status:'quarantine',reason:'invalid_identity_or_game'};
 const fields=['passing_yards','passing_tds','rushing_yards','rushing_tds','receiving_yards','receiving_tds','receptions','targets','carries','passing_interceptions','sack_fumbles_lost','rushing_fumbles_lost','receiving_fumbles_lost','special_teams_tds','passing_2pt_conversions','rushing_2pt_conversions','receiving_2pt_conversions'];
 const stats={};
 for(const k of fields){
  const v=row[k];
  if(v===null||v===undefined){stats[k]=null;continue;}
  if(!Number.isSafeInteger(v)||(!k.endsWith('_yards')&&v<0))return {status:'quarantine',reason:'invalid_stat:'+k};
  stats[k]=v;
 }
 if(stats.receptions!==null&&stats.targets!==null&&stats.receptions>stats.targets)return {status:'quarantine',reason:'receptions_exceed_targets'};
 stats.interceptions=stats.passing_interceptions;
 const losses=['sack_fumbles_lost','rushing_fumbles_lost','receiving_fumbles_lost'].map(k=>stats[k]);
 stats.fumbles_lost=losses.every(Number.isSafeInteger)?losses.reduce((a,b)=>a+b,0):null;
 return {status:'accepted',key:row.player_id+':'+row.game_id,id:'gsis:'+row.player_id,season:row.season,week:row.week,seasonType:row.season_type,gameId:row.game_id,stats};
}
export function ingestWeekly(rows){
 const accepted=new Map(), quarantine=[], conflicts=new Set();
 for(const row of rows){
  const r=normalizeWeekly(row);
  if(r.status!=='accepted'){quarantine.push(r);continue;}
  if(conflicts.has(r.key))continue;
  if(accepted.has(r.key)&&JSON.stringify(accepted.get(r.key))!==JSON.stringify(r)){
   accepted.delete(r.key);conflicts.add(r.key);quarantine.push({key:r.key,reason:'conflicting_duplicate'});continue;
  }
  accepted.set(r.key,r);
 }
 return {rows:[...accepted.values()],quarantine};
}
export function selfTest(){
 const r={player_id:'00-0000001',season:2025,week:1,season_type:'REG',game_id:'2025_01_DAL_PHI',receptions:3,targets:4,rushing_yards:-2,passing_interceptions:1,sack_fumbles_lost:0,rushing_fumbles_lost:1,receiving_fumbles_lost:0};
 let n=0;const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++;};
 eq(normalizeWeekly(r).stats.fumbles_lost,1);
 eq(normalizeWeekly(r).stats.interceptions,1);
 eq(normalizeWeekly(r).stats.rushing_yards,-2);
 eq(normalizeWeekly(r).stats.passing_yards,null);
 eq(normalizeWeekly({...r,sack_fumbles_lost:null}).stats.fumbles_lost,null);
 eq(normalizeWeekly({...r,targets:2}).status,'quarantine');
 eq(normalizeWeekly({...r,targets:'4'}).status,'quarantine');
 eq(normalizeWeekly({...r,player_id:'bad'}).status,'quarantine');
 eq(normalizeWeekly({...r,game_id:'2024_01_DAL_PHI'}).status,'quarantine');
 eq(ingestWeekly([r,r]).rows.length,1);
 eq(ingestWeekly([r,{...r,targets:5},r]).rows.length,0);
 eq(ingestWeekly([r,{...r,targets:5}]).quarantine.length,1);
 return n;
}
