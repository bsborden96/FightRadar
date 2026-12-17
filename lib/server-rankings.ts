import {guardedFetch} from '@/lib/security-store';
import {rankingsSnapshot,type RankGroup,type RankRow,orgs} from '@/lib/rankings';
const cache=new Map<string,{at:number;groups:RankGroup[]}>();
const pending=new Map<string,Promise<RankGroup[]>>();
const clean=(s:string)=>s.replace(/<[^>]*>/g,' ').replace(/&(?:amp|#38);/g,'&').replace(/&(?:apos|#39|#x27);/g,"'").replace(/&(?:nbsp|#160);/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g,' ').trim();
async function read(url:string,accept:string){
 const r=await guardedFetch('rankings',url,{headers:{Accept:accept},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Rankings unavailable');return r;
}
function parseUfcRankings(html:string):RankGroup[]{
 const groups:RankGroup[]=[];
 const matches=html.matchAll(/<div class="view-grouping-header"[^>]*>([\s\S]*?)<\/div>[\s\S]*?<table\b[^>]*>([\s\S]*?)<\/table>/g);
 for(const [,heading,table] of matches){
  const division=clean(heading).replace(/ Top Rank$/,'');
  const existing=rankingsSnapshot.groups.find(g=>g.sport==='UFC'&&g.division===division);
  if(!existing||groups.some(g=>g.id===existing.id))continue;
  const rows:RankRow[]=[];
  if(!division.includes('Pound-for-Pound')){const c=table.match(/<h5[^>]*>([\s\S]*?)<\/h5>/);if(c)rows.push({name:clean(c[1]),rank:null,title:'Champion',org:'UFC',source:'https://www.ufc.com/rankings'})}
  for(const tr of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)){const cells=[...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(x=>clean(x[1]));if(cells.length>=2&&/^\d+$/.test(cells[0])&&cells[1])rows.push({name:cells[1],rank:Number(cells[0]),org:'UFC',source:'https://www.ufc.com/rankings'})}
  if(rows.length>=10)groups.push({...existing,rows});
 }
 if(groups.length!==rankingsSnapshot.groups.filter(g=>g.sport==='UFC').length)throw Error('Incomplete UFC rankings');
 return groups;
}
const titles:Record<string,string>={'Weltmeister':'Champion','Weltmeisterin':'Champion','Interimsweltmeister':'Interim champion','Interimsweltmeisterin':'Interim champion','Interim-Weltmeister':'Interim champion','Superchampion':'Super champion','Super-Weltmeister':'Super champion','Champion in Recess':'Champion in recess','Weltmeister in Recess':'Champion in recess','Super-Weltmeisterin':'Super champion'};
async function load(group:RankGroup):Promise<RankGroup[]>{
 if(group.sport==='UFC')return parseUfcRankings(await (await read('https://www.ufc.com/rankings','text/html')).text());
 const params=new URLSearchParams({gender:group.providerGender!,division:group.providerDivision!});
 const data=await (await read('https://www.boxwelt.com/wp-json/boxwelt/v1/rankings/view?'+params,'application/json')).json() as any;
 if(!Array.isArray(data.items)||!data.items.length)throw Error('No ranking rows');
 const rows:RankRow[]=data.items.filter((r:any)=>orgs.includes(r.org)&&typeof r.name==='string'&&!/^(vacant|vakant|unbesetzt)$/i.test(r.name)&&(r.rank===null||Number.isInteger(r.rank))).map((r:any)=>({name:r.name,rank:r.rank,org:r.org,title:r.rank===null?(titles[r.status]||r.status||'Titleholder'):null,country:r.country,sourceDate:r.source_date,source:r.source}));
 if(!rows.length)throw Error('No valid ranking rows');
 return [{...group,rows}];
}
export async function getRankings(id:string){
 const group=rankingsSnapshot.groups.find(g=>g.id===id);
 if(!group)return Response.json({message:'Choose a valid division.'},{status:400});
 const key=group.sport==='UFC'?'ufc':group.id;
 const prior=cache.get(key);if(prior&&Date.now()-prior.at<6*3600000)return Response.json({groups:prior.groups,checkedAt:new Date(prior.at).toISOString(),mode:'connected'});
 try{
  if(!pending.has(key))pending.set(key,load(group).then(groups=>{cache.set(key,{at:Date.now(),groups});return groups}).finally(()=>pending.delete(key)));
  return Response.json({groups:await pending.get(key),checkedAt:new Date().toISOString(),mode:'connected'});
 }catch{return Response.json({groups:prior?.groups||(group.sport==='UFC'?rankingsSnapshot.groups.filter(g=>g.sport==='UFC'):[group]),checkedAt:prior?new Date(prior.at).toISOString():rankingsSnapshot.checkedAt,mode:prior?'cached':'snapshot'});}
}
