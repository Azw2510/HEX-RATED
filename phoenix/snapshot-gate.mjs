// Candidate eligibility only; not a publisher or independent verifier. Caller must authenticate evidence and persist atomically.
export function gate(candidate, previous, policy, now) {
 if (!Number.isFinite(now)||!Number.isFinite(policy?.maxAgeMs)||policy.maxAgeMs<0||!Number.isSafeInteger(policy?.minRows)||policy.minRows<1) throw Error("invalid policy");
 const reasons=[];
 if(candidate?.schemaVersion!==1) reasons.push("schema");
 if(!Number.isFinite(candidate?.asOf)||candidate.asOf>now||now-candidate.asOf>policy.maxAgeMs) reasons.push("freshness");
 if(previous&&candidate?.asOf<previous.asOf) reasons.push("rollback");
 if(!Array.isArray(candidate?.rows)||candidate.rows.length<policy.minRows) reasons.push("coverage");
 else {const keys=new Set();for(const row of candidate.rows){if(typeof row?.key!=="string"||!row.key||keys.has(row.key)) reasons.push("identity");else keys.add(row.key);}}
 if(!Array.isArray(candidate?.quarantine)||candidate.quarantine.length) reasons.push("quarantine");
 if(candidate?.verification?.status!=="passed"||!candidate.verification.evidenceId) reasons.push("verification");
 return reasons.length?{status:"rejected",reasons:[...new Set(reasons)],snapshot:previous??null}:{status:"eligible",reasons:[],snapshot:candidate};
}
export function selfTest(){
 const p={maxAgeMs:100,minRows:1}, now=1000, good={schemaVersion:1,asOf:950,rows:[{key:"a"}],quarantine:[],verification:{status:"passed",evidenceId:"fixture"}}, prev={...good,asOf:940};
 let n=0;const eq=(a,b)=>{if(a!==b)throw Error("assertion "+n);n++;};
 eq(gate(good,prev,p,now).status,"eligible");
 for(const patch of [{schemaVersion:2},{asOf:899},{asOf:1001},{asOf:939},{rows:[]},{rows:[{key:"a"},{key:"a"}]},{rows:[{}]},{quarantine:[{}]},{verification:{status:"pending"}},{verification:{status:"passed"}}]){
 const r=gate({...good,...patch},prev,p,now);eq(r.status,"rejected");eq(r.snapshot,prev);}
 eq(gate(null,null,p,now).snapshot,null);
 return n;
}
