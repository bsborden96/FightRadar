import {guardedFetch} from '@/lib/security-store';
import {pagesCors} from '@/lib/pages-cors';
import {profileKey,type Profile} from '@/lib/profile-data';
export const dynamic='force-dynamic';
const cache=new Map<string,{value:Profile|null,at:number}>();
const pending=new Map<string,Promise<Profile|null>>();
const alias:Record<string,string>={robertvalentin:'robert-valentin-frey',seanking:'sean-king-iii'};
const strip=(s:string)=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#039;|&#39;|&apos;/g,"'").replace(/&quot;/g,'"').trim();
const slug=(n:string)=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const attr=(tag:string,k:string)=>strip(tag.match(new RegExp('\\b'+k+'=["\\\']([^"\\\']*)["\\\']','i'))?.[1]||'');
const safe=(u:string,host:RegExp)=>host.test(u)&&!/(?:placeholder|default|no[-_ ]?image|silhouette|logo)/i.test(u);
async function read(url:string,ms=6500){const res=await guardedFetch('photos',url,{headers:{Accept:'text/html,application/json','User-Agent':'FightRadar/1.1 (sports photo attribution)'},signal:AbortSignal.timeout(ms)});if(!res.ok)throw Error('Photo source unavailable');return res}
async function ufcPhoto(name:string):Promise<Profile|null>{
 try{const page='https://www.ufc.com/athlete/'+(alias[profileKey(name)]||slug(name)),raw=await (await read(page)).text();const actual=strip(raw.match(/<h1[^>]*class="[^"]*hero-profile__name[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'');
 if(profileKey(actual)!==profileKey(name)&&!(alias[profileKey(name)]&&profileKey(actual).startsWith(profileKey(name))))return null;
 const imgs=raw.match(/<img\b[^>]*>/gi)||[];
 const tag=imgs.find(t=>/hero-profile__image/.test(attr(t,'class')));const url=attr(tag||'','src');
 const p:Profile={name,photoPage:page,credit:'UFC',license:'Official athlete photo',photoKind:'official'};
 if(safe(url,/^https:\/\/(?:www\.)?ufc\.com\/images\//))p.photo=url;
 for(const t of imgs){const alt=attr(t,'alt'),u=attr(t,'src');if(profileKey(alt).startsWith(profileKey(name))&&/\b(?:battles|punches|kicks|strikes|fights|reacts after|celebrates|attempts|secures)\b/i.test(alt)&&safe(u,/^https:\/\/(?:www\.)?ufc\.com\/images\//)){p.actionPhoto=u;p.actionCaption=alt.slice(0,280);p.actionPage=page;break}}
 if(!p.photo&&p.actionPhoto)p.photo=p.actionPhoto;
 return p.photo?p:null;}catch{return null}
}
async function promoter(name:string):Promise<Profile|null>{
 try{const page='https://www.mostvaluablepromotions.com/athlete/'+slug(name)+'/',html=await (await read(page)).text();
 const title=strip(html.match(/<title[^>]*>(.*?)<\/title>/i)?.[1]||'').split(/ [-–|] /)[0];
 if(profileKey(title)!==profileKey(name))return null;
 const img=(html.match(/<img\b[^>]*>/gi)||[]).find(t=>profileKey(attr(t,'alt'))===profileKey(name)&&safe(attr(t,'src'),/^https:\/\/www\.mostvaluablepromotions\.com\/wp-content\/uploads\//));
 if(img)return {name,photo:attr(img,'src'),photoPage:page,credit:'Most Valuable Promotions',license:'Promoter photo',photoKind:'official'};
 }catch{}return null;
}
async function wbc(name:string):Promise<Profile|null>{
 try{const page='https://wbcboxing.com/en/boxer/'+slug(name)+'/',html=await (await read(page)).text();
 const title=strip(html.match(/<title[^>]*>(.*?)<\/title>/i)?.[1]||'').split(/ [-–|] /)[0];
 if(profileKey(title)!==profileKey(name))return null;
 const img=(html.match(/<img\b[^>]*>/gi)||[]).find(t=>profileKey(attr(t,'alt'))===profileKey(name)&&safe(attr(t,'src'),/^https:\/\/(?:www\.)?wbcboxing\.com\/wp-content\/uploads\//));
 if(img)return {name,photo:attr(img,'src'),photoPage:page,credit:'World Boxing Council',license:'Source photo',photoKind:'official'};
 }catch{}return null;
}
async function wikiPhoto(name:string,sport:string):Promise<Profile|null>{
 try{const titles=[name,name+(sport==='UFC'?' (fighter)':' (boxer)'),name+' (mixed martial artist)'];
 const q=new URLSearchParams({action:'query',redirects:'1',prop:'pageimages|description',pilicense:'free',piprop:'thumbnail|name',pithumbsize:'500',titles:titles.join('|'),format:'json',formatversion:'2'});
 const d:any=await (await read('https://en.wikipedia.org/w/api.php?'+q)).json();const p=d.query?.pages?.find((v:any)=>!v.missing&&profileKey(String(v.title).replace(/\s*\([^)]*\)$/,''))===profileKey(name)&&new RegExp(sport==='UFC'?'mixed martial artist|MMA fighter|UFC fighter':'boxer|boxing','i').test(v.description||'')&&v.pageimage&&safe(v.thumbnail?.source||'',/^https:\/\/upload\.wikimedia\.org\//));
 if(!p)return null;
 const args=new URLSearchParams({action:'query',prop:'imageinfo',iiprop:'extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|Credit',titles:'File:'+p.pageimage,format:'json',formatversion:'2'});
 const m:any=await (await read('https://commons.wikimedia.org/w/api.php?'+args)).json();
 const meta=m.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata,license=meta?.LicenseShortName?.value||'',credit=strip(meta?.Artist?.value||meta?.Credit?.value||'').slice(0,180);
 if(!/CC BY|public domain|CC0/i.test(license)||!credit)return null;
 return {name,photo:p.thumbnail.source,photoPage:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage.replaceAll(' ','_')),credit,license,photoKind:'editorial'};
 }catch{return null}
}
async function lookup(name:string,sport:string){const key=sport+':'+profileKey(name),cached=cache.get(key);if(cached&&Date.now()-cached.at<(cached.value?86400000:1200000))return cached.value;if(!pending.has(key)){pending.set(key,(async()=>{const direct=await (sport==='UFC'?ufcPhoto(name):Promise.all([wbc(name),promoter(name)]).then(([a,b])=>a||b));const p=direct||await wikiPhoto(name,sport);if(cache.size>1500)cache.clear();cache.set(key,{value:p,at:Date.now()});return p})().finally(()=>pending.delete(key)))}return pending.get(key)!}
export async function GET(req:Request){const q=new URL(req.url).searchParams,name=(q.get('name')||'').trim(),sport=q.get('sport')==='UFC'?'UFC':'BOXING';if(!name||name==='TBA'||name.length>85||!(/^[\p{L}\p{M}\p{N} .’'\-]+$/u.test(name)))return pagesCors(Response.json({photo:null},{status:400}));
 const photo=await lookup(name,sport);
 return pagesCors(Response.json({photo},{headers:{'Cache-Control':photo?'public,max-age=3600':'public,max-age=300'}}));
}
