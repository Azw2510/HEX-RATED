import {ingestWeekly} from "./weekly-ingest.mjs";
import {score,PPR} from "./scoring.mjs";
import {gate} from "./snapshot-gate.mjs";

// Staging only: never writes production. Verification must independently check the exact staged payload.
export async function stageWeekly({rawRows,source,previous=null,policy,now,weights=PPR,verify}){
 if(!Array.isArray(rawRows)||!source||typeof source.url!=="string"||!source.url.startsWith("https://")||!Number.isFinite(source.asOf)||!Number.isFinite(source.checkedAt)||source.asOf>source.checkedAt||source.checkedAt>now||typeof verify!=="function")throw Error("invalid staging context");
 const {rows,quarantine}=ingestWeekly(rawRows);
 const candidate={schemaVersion:1,asOf:source.asOf,source:{...source},weights:{...weights},rows:rows.map(r=>({...r,points:score(r.stats,weights)})),quarantine};
 // Missing scores are not silently zeroed.
 if(candidate.rows.some(r=>r.points===null))candidate.quarantine.push({reason:"missing_scoring_inputs"});
 const payload=JSON.stringify(candidate);
 let evidence;
 try{evidence=await verify(payload);}catch{evidence=null;}
 candidate.verification=evidence?.payload===payload&&evidence?.status==="passed"&&typeof evidence.evidenceId==="string"&&evidence.evidenceId.trim()?{status:"passed",evidenceId:evidence.evidenceId}:{status:"pending"};
 return gate(candidate,previous,policy,now);
}
export async function selfTest(){
 const row={player_id:"00-0000001",season:2026,week:1,season_type:"REG",game_id:"2026_01_DAL_PHI",receptions:4,targets:5};
 const previous={asOf:900}, base={rawRows:[row],source:{url:"https://example.org/stats",asOf:950,checkedAt:990},previous,policy:{maxAgeMs:100,minRows:1},now:1000,weights:{receptions:1},verify:async payload=>({payload,status:"passed",evidenceId:"fixture"})};
 let n=0;const eq=(a,b)=>{if(a!==b)throw Error("assertion "+n+": "+a+" != "+b);n++;};
 const run=patch=>stageWeekly({...base,...patch});
 const good=await run({});eq(good.status,"eligible");eq(good.snapshot.rows[0].points,4);eq(good.snapshot.source.checkedAt,990);
 for(const patch of [{verify:async()=>({status:"passed",evidenceId:"fixture",payload:"wrong"})},{verify:async()=>{throw Error("offline")}},{weights:{passing_yards:1}},{rawRows:[row,{...row,receptions:3}]},{source:{...base.source,asOf:800}}]){
 const bad=await run(patch);eq(bad.status,"rejected");eq(bad.snapshot,previous);}
 return n;
}
