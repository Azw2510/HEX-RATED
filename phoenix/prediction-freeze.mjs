// Phoenix prediction freeze. Persist returned records atomically in the caller.
export function freezePrediction({existing=null, gameId, playerId, kickoff, now, prediction}) {
 if(typeof gameId!=='string'||!gameId||typeof playerId!=='string'||!playerId||!Number.isFinite(kickoff)||!Number.isFinite(now)) throw Error('invalid context');
 if(existing && (existing.gameId!==gameId||existing.playerId!==playerId||!Number.isFinite(existing.asOf)||!Number.isFinite(existing.kickoff)||existing.asOf>=existing.kickoff||existing.asOf>now||!Number.isFinite(existing.points))) throw Error('invalid existing record');
 // Never reopen a record after its original kickoff, even if schedule changes.
 if(now>=kickoff || (existing && now>=existing.kickoff)) return {status:existing?'frozen':'missing_at_kickoff',record:existing?{...existing}:null};
 if(!prediction||!Number.isFinite(prediction.points)||!Number.isFinite(prediction.asOf)||prediction.asOf>now||prediction.asOf>=kickoff) throw Error('invalid prediction');
 if(existing && prediction.asOf<=existing.asOf) return {status:'unchanged',record:{...existing}};
 return {status:'updated',record:{gameId,playerId,kickoff,asOf:prediction.asOf,points:prediction.points}};
}
export function selfTest(){
 let n=0;const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++};
 const base={gameId:'g',playerId:'gsis:00-0000001',kickoff:100,now:90,prediction:{points:12,asOf:89}};
 const run=x=>freezePrediction({...base,...x});
 const r=run({}).record;
 eq(r.points,12);eq(run({now:100,existing:r}).status,'frozen');
 eq(run({now:100}).status,'missing_at_kickoff');
 eq(run({now:101,kickoff:200,existing:r}).status,'frozen');
 eq(run({existing:r,prediction:{points:99,asOf:88}}).record.points,12);
 eq(run({existing:r,prediction:{points:13,asOf:90}}).record.points,13);
 eq(run({existing:r,prediction:{points:99,asOf:89}}).status,'unchanged');
 for(const x of [{prediction:{points:NaN,asOf:89}},{prediction:{points:1,asOf:91}},{existing:{...r,playerId:'other'}}]){let failed=false;try{run(x)}catch{failed=true}eq(failed,true)}
 eq(r.points,12);return n;
}
