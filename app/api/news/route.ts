import {guardedFetch} from '@/lib/security-store';
import {pagesCors} from '@/lib/pages-cors';
export const dynamic='force-dynamic';
type Article={headline:string;url:string;published:string;sport:'UFC'|'BOXING';source:string};
let previous:{at:number;articles:Article[]}|undefined;
let loading:Promise<Article[]>|undefined;
async function readNews():Promise<Article[]>{
 const feeds=[['UFC','mma/ufc'],['BOXING','boxing']] as const;
 const results=await Promise.allSettled(feeds.map(async ([sport,path])=>{
  const r=await guardedFetch('news','https://site.api.espn.com/apis/site/v2/sports/'+path+'/news?limit=20',{signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});
  if(!r.ok)throw Error('News unavailable');
  const data:any=await r.json();
  if(!Array.isArray(data.articles))throw Error('Invalid news feed');
  return data.articles.flatMap((a:any)=>{const url=a.links?.web?.href;return typeof a.headline==='string'&&typeof url==='string'&&/^https:\/\/([^/]+\.)?espn\.com\//i.test(url)?[{headline:a.headline,url,published:a.published||a.lastModified||'',sport,source:'ESPN'}]:[]}) as Article[];
 }));
 const articles=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).sort((a,b)=>b.published.localeCompare(a.published));
 return [...new Map(articles.map(a=>[a.url,a])).values()];
}
export async function GET(){
 if(!previous||Date.now()-previous.at>900000){
  if(!loading)loading=readNews().finally(()=>{loading=undefined});
  const articles=await loading;if(articles.length)previous={at:Date.now(),articles};
 }
 return pagesCors(Response.json({articles:previous?.articles||[],updatedAt:previous?new Date(previous.at).toISOString():null}));
}
