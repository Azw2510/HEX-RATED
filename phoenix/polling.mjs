// Pure polling policy. Caller supplies verified UTC schedule and persisted last attempt.
export function pollingPlan({now,lastAttempt=null,games,phase}){
 if(!Number.isFinite(now)||!Array.isArray(games)||!['season','offseason'].includes(phase))throw Error('invalid schedule context');
 if(lastAttempt!==null&&(!Number.isFinite(lastAttempt)||lastAttempt>now))throw Error('invalid last attempt');
 const minute=60000;
 for(const g of games)if(!Number.isFinite(g.kickoff)|| (g.end!=null&&(!Number.isFinite(g.end)||g.end<g.kickoff)))throw Error('invalid game');
 const active=games.some(g=>now>=g.kickoff-60*minute&&now<Math.max(g.end??g.kickoff+240*minute,g.kickoff)+120*minute);
 const interval=(active?30:phase==='season'?150:720)*minute;
 const nextWindow=Math.min(Infinity,...games.map(g=>g.kickoff-60*minute).filter(t=>t>now));
 const dueAt=lastAttempt===null?now:Math.min(lastAttempt+interval,nextWindow);
 return {active,intervalMs:interval,due:now>=dueAt,nextAt:Math.max(now,dueAt)};
}
export function selfTest(){
 const m=60000,k=1000*m,games=[{kickoff:k}];let n=0;
 const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++;};
 const p=(now,lastAttempt=null,phase='season')=>pollingPlan({now,lastAttempt,games,phase});
 eq(p(k-61*m).intervalMs,150*m);
 eq(p(k-60*m).intervalMs,30*m);
 eq(p(k+359*m).active,true);
 eq(p(k+360*m).active,false);
 eq(p(k,k-29*m).due,false);
 eq(p(k,k-30*m).due,true);
 eq(p(k-70*m,k-80*m).nextAt,k-60*m);
 eq(p(k+400*m,null,'offseason').intervalMs,720*m);
 eq(p(k).due,true);
 try{p(k,k+1);throw Error('accepted future attempt');}catch(e){eq(e.message,'invalid last attempt');}
 return n;
}
