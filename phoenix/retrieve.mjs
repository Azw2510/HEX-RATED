// Source retrieval: injected transport and clock for deterministic tests.
export async function retrieve(url,{fetcher=fetch,previous=null,attempts=3,timeoutMs=15000,now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),validate=()=>true}={}){
 if(!Number.isInteger(attempts)||attempts<1||attempts>5)throw Error('invalid attempts');
 if(new URL(url).protocol!=='https:')throw Error('HTTPS required');
 let error;
 for(let i=0;i<attempts;i++){
  let delay=1000*2**i;
  try{
   const headers={};
   if(previous?.url===url&&previous.etag)headers['If-None-Match']=previous.etag;
   const r=await fetcher(url,{headers,signal:AbortSignal.timeout(timeoutMs)});
   if(r.status===304){
    if(previous?.url!==url||!previous.etag||!('body' in previous))throw Error('304 without cached body');
    return {...previous,checkedAt:new Date(now()).toISOString(),status:'unchanged'};
   }
   if(!r.ok){
    error='HTTP '+r.status;
    if(r.status!==429&&r.status!==408&&r.status<500)break;
    const retry=r.headers.get('retry-after');
    if(retry!==null){const seconds=Number(retry);const ms=Number.isFinite(seconds)?seconds*1000:Date.parse(retry)-now();if(Number.isFinite(ms))delay=Math.max(delay,ms);}
   }else{
    const body=await r.text();
    if(!await validate(body)){error='validation failed';break;}
    const checkedAt=new Date(now()).toISOString();
    return {url,body,etag:r.headers.get('etag'),upstreamModified:r.headers.get('last-modified'),checkedAt,retrievedAt:checkedAt,status:'retrieved'};
   }
  }catch(e){error=String(e);}
  if(i+1<attempts){if(delay>60000)break;await sleep(delay);}
 }
 return {url,status:'failed',checkedAt:new Date(now()).toISOString(),error,lastKnownGood:previous?.url===url?previous:null};
}
export async function selfTest(){
 let n=0;const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++;};
 const url='https://example.org/data', now=()=>0, delays=[], sleep=async ms=>delays.push(ms);
 const response=(status,body='',h={})=>({status,ok:status>=200&&status<300,headers:{get:k=>h[k]??null},text:async()=>body});
 let calls=0;
 const first=await retrieve(url,{now,sleep,fetcher:async()=>++calls===1?response(429,'',{'retry-after':'2'}):response(200,'data',{etag:'abc'})});
 eq(first.status,'retrieved');eq(first.body,'data');eq(delays[0],2000);eq(first.upstreamModified,null);
 const second=await retrieve(url,{previous:first,now:()=>1000,fetcher:async(u,o)=>{eq(o.headers['If-None-Match'],'abc');return response(304);}});
 eq(second.status,'unchanged');eq(second.retrievedAt,first.retrievedAt);eq(second.checkedAt,new Date(1000).toISOString());
 const bad=await retrieve(url,{previous:first,now,fetcher:async()=>response(200,'bad'),validate:()=>false});
 eq(bad.status,'failed');eq(bad.lastKnownGood,first);
 calls=0;const denied=await retrieve(url,{now,sleep,fetcher:async()=>{calls++;return response(403);}});eq(denied.status,'failed');eq(calls,1);
 return n;
}
