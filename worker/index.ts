import handler from "vinext/server/fetch-handler";
import {limiter,cachePolicy,routeName} from "../lib/security-policy";

type Bindings={DB:D1Database};
const origin='https://bsborden96.github.io';
const counters=new Map<string,number>();
let lastFlush=0,flushing=false;
function metric(route:string,kind:string){const key=new Date().toISOString().slice(0,10)+'|'+route+'|'+kind;counters.set(key,(counters.get(key)||0)+1)}
function flush(env:Bindings,ctx:ExecutionContext){
 if(flushing||Date.now()-lastFlush<60000||!counters.size)return;
 lastFlush=Date.now();flushing=true;const batch=[...counters];counters.clear();
 ctx.waitUntil((async()=>{try{for(let i=0;i<batch.length;i+=40)await env.DB.batch(batch.slice(i,i+40).map(([key,count])=>{const [day,route,kind]=key.split('|');return env.DB.prepare('INSERT INTO fr_security_metrics(day,route,kind,count) VALUES(?,?,?,?) ON CONFLICT(day,route,kind) DO UPDATE SET count=count+excluded.count').bind(day,route,kind,count)}))}catch{ /* monitoring must never block normal requests; counts are best-effort */ }finally{flushing=false}})());
}
function failure(status:number,error:string){return Response.json({error},{status,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(status===429?{'Retry-After':'60'}:{})}})}
const jsonRoutes=new Set(['/api/social','/api/community','/api/experience','/api/discord/setup']);
async function validatedJson(req:Request,max:number):Promise<{action?:string}|null>{
 const reader=req.clone().body?.getReader();if(!reader)return null;
 const decoder=new TextDecoder();let text='',length=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>max){void reader.cancel();return null}text+=decoder.decode(value,{stream:true})}text+=decoder.decode();
 const obj=JSON.parse(text);return obj&&typeof obj==='object'&&!Array.isArray(obj)&&typeof obj.action==='string'&&obj.action.length<=64?obj:null;
 }catch{return null}
}
export default {
 async fetch(req:Request,env:Bindings,ctx:ExecutionContext):Promise<Response>{
  const url=new URL(req.url);if(!url.pathname.startsWith('/api/'))return handler.fetch(req,env,ctx);
  const route=routeName(url.pathname),method=req.method;
  if(method==='OPTIONS')return handler.fetch(req,env,ctx);
  metric(route,'requests');
  const finish=(r:Response)=>{if(r.status===429)metric(route,'blocked');else if([400,405,413,415].includes(r.status))metric(route,'invalid');else if([401,403].includes(r.status))metric(route,'denied');else if(r.status>=500)metric(route,'errors');flush(env,ctx);return r};
  // Cloudflare supplies this address; never accept a client-supplied forwarding chain or retain raw IPs in D1.
  const ip=(req.headers.get('CF-Connecting-IP')||'unknown').slice(0,64);
  const limit=method==='POST'?90:240;
  if(!limiter.allow('global',6000)||!limiter.allow('ip:'+ip+':'+method,limit)||!limiter.allow('route:'+ip+':'+route,route==='/api/photos'?120:90))return finish(failure(429,'Too many requests. Try again shortly.'));
  if(!['GET','HEAD','POST'].includes(method))return finish(failure(405,'Method not allowed.'));
  if(url.search.length>2048||url.pathname.length>256)return finish(failure(400,'Invalid request URL.'));
  if(method==='POST'&&jsonRoutes.has(route)){
   const max=route==='/api/social'?300000:route==='/api/community'?16000:route==='/api/experience'?16000:10000;
   if(Number(req.headers.get('content-length')||0)>max)return finish(failure(413,'Request too large.'));
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return finish(failure(415,'JSON request required.'));
   const json=await validatedJson(req,max);if(!json)return finish(failure(400,'Invalid or oversized JSON request.'));
   if(route==='/api/social'&&['firebaseExchange','exchange'].includes(json.action||'')&&!limiter.allow('signin:'+ip,20))return finish(failure(429,'Too many sign-in attempts. Try again shortly.'));
  }
  // Cache only known public JSON feeds, never login, personal data, social or admin routes.
  const policy=method==='GET'?cachePolicy(url):null;
  const cache=policy?(caches as unknown as {default?:Cache}).default:undefined;
  const key=policy?new Request(policy.key,{method:'GET'}):null;
  if(cache&&key){try{const found=await cache.match(key);if(found){metric(route,'cache_hits');return finish(found)}}catch{}}
  let response:Response;
  try{response=await handler.fetch(req,env,ctx)}catch{return finish(failure(503,'Service temporarily unavailable.'))}
  if(cache&&key&&policy&&response.status===200&&response.headers.get('content-type')?.includes('application/json')&&!response.headers.has('set-cookie')){
   const clone=response.clone(),headers=new Headers(clone.headers);headers.set('Cache-Control','public, max-age='+policy.ttl);
   ctx.waitUntil(cache.put(key,new Response(clone.body,{status:200,headers})).catch(()=>{}));
  }
  return finish(response);
 }
};
