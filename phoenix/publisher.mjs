// Serialize publication within a single process. Store must implement durable atomic compare-and-swap.
export function publisher(store, stage) {
 if(typeof store?.read!=="function"||typeof store?.compareAndSwap!=="function"||typeof stage!=="function")throw Error("invalid publisher");
 let tail=Promise.resolve();
 return function publish(input){
  const run=tail.then(async()=>{
   const previous=await store.read();
   const result=await stage({...input,previous:previous?.snapshot??null});
   if(result.status!=="eligible")return result;
   const next={revision:(previous?.revision??0)+1,snapshot:result.snapshot};
   if(!await store.compareAndSwap(previous?.revision??0,next))return {status:"conflict",snapshot:(await store.read())?.snapshot??null};
   return {status:"published",snapshot:next.snapshot,revision:next.revision};
  });
  tail=run.catch(()=>{});
  return run;
 };
}
export async function selfTest(){
 let current=null, fail=false, conflict=false,n=0;
 const eq=(a,b)=>{if(a!==b)throw Error("assertion "+n);n++;};
 const store={read:async()=>current,compareAndSwap:async(rev,next)=>{if(fail)throw Error("disk");if(conflict||rev!==(current?.revision??0))return false;current=next;return true;}};
 const publish=publisher(store,async({value,previous})=>value<0?{status:"rejected",snapshot:previous}:{status:"eligible",snapshot:{value}});
 eq((await publish({value:1})).status,"published");
 eq((await publish({value:-1})).snapshot.value,1);eq(current.revision,1);
 const results=await Promise.all([publish({value:2}),publish({value:3})]);eq(results[0].revision,2);eq(results[1].revision,3);eq(current.snapshot.value,3);
 conflict=true;eq((await publish({value:4})).status,"conflict");eq(current.snapshot.value,3);conflict=false;
 fail=true;try{await publish({value:5});throw Error("expected failure");}catch(e){eq(e.message,"disk");}eq(current.snapshot.value,3);fail=false;
 eq((await publish({value:6})).revision,4);return n;
}
