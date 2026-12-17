import {guardedFetch} from '@/lib/security-store';
import {knownProfile,type Profile} from '@/lib/profile-data';
import {parseCareer} from '@/lib/career';
export const dynamic='force-dynamic';

const cache=new Map<string,{at:number;value:Profile}>();
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s*\([^)]*\)\s*$/,'').replace(/[^a-zA-Z0-9]/g,'').toLowerCase();
const strip=(s:string)=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim().slice(0,180);
async function api(base:string,params:Record<string,string>){const q=new URLSearchParams({...params,format:'json',formatversion:'2'});const r=await guardedFetch('profiles',base+'?'+q,{headers:{'User-Agent':'FightRadar/1.0 (private sports schedule; image attribution provided)','Accept':'application/json'},signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('Profile HTTP '+r.status);return await r.json() as any}
const WIKI='https://en.wikipedia.org/w/api.php',COMMONS='https://commons.wikimedia.org/w/api.php',DATA='https://www.wikidata.org/w/api.php';
const metric=(val:any)=>{const x=Number(val?.amount);if(!Number.isFinite(x))return undefined;const u=val.unit?.split('/').at(-1);return u==='Q11573'?Math.round(x*100):u==='Q174728'?Math.round(x):u==='Q218593'?Math.round(x*2.54):u==='Q3710'?Math.round(x*30.48):undefined};
const heightText=(cm:number)=>{const inches=Math.round(cm/2.54);return Math.floor(inches/12)+"′ "+inches%12+"″ ("+cm+" cm)"};
const aliases:Record<string,string>={robertvalentin:'robert-valentin-frey',seanking:'sean-king-iii'};
const readText=async(url:string)=>{const r=await guardedFetch('profiles',url,{headers:{Accept:'text/html','User-Agent':'FightRadar/1.0 (sports schedule and sourced fighter information)'},signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error('Profile unavailable');return r.text()};
const grab=(html:string,re:RegExp)=>strip(html.match(re)?.[1]||'');
async function officialUfc(name:string,seed?:Profile):Promise<Profile|undefined>{
 const slug=aliases[clean(name)]||name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 if(!slug)return;
 const page=seed?.page?.startsWith('https://www.ufc.com/athlete/')?seed.page:'https://www.ufc.com/athlete/'+slug;
 try{
  const raw=await readText(page),actual=grab(raw,/class="hero-profile__name"[^>]*>([\s\S]*?)<\/h1>/);
  if(clean(actual)!==clean(name)&&!(aliases[clean(name)]&&clean(actual).startsWith(clean(name))))return;
  const p:Profile={name,page,sourceName:'UFC athlete profile',checked:new Date().toISOString().slice(0,10)};
  const field=(label:string)=>grab(raw,new RegExp('class="c-bio__label"[^>]*>\\s*'+label+'\\s*</div>\\s*<div class="c-bio__text"[^>]*>([\\s\\S]*?)</div>'));
  const h=Number(field('Height')),r=Number(field('Reach')),a=Number(field('Age'));if(h>=48&&h<=90)p.height=Math.floor(h/12)+'′ '+h%12+'″';if(r>=48&&r<=95)p.reach=r+'″';if(a>=18&&a<=75)p.age=a;
  const record=grab(raw,/class="hero-profile__division-body"[^>]*>([\s\S]*?)<\/p>/).match(/\d+-\d+-\d+/)?.[0];if(record)p.record=record;
  const stats=(label:string)=>grab(raw,new RegExp('class="hero-profile__stat-numb"[^>]*>\\s*(\\d+)\\s*</p>\\s*<p[^>]*class="hero-profile__stat-text"[^>]*>\\s*'+label+'\\s*</p>','i'));
  const comp=(label:string)=>grab(raw,new RegExp('class="c-stat-compare__number"[^>]*>\\s*([\\d.:]+)\\s*(?:<div[^>]*>\\s*%\\s*</div>\\s*)?</div>\\s*<div[^>]*class="c-stat-compare__label"[^>]*>\\s*'+label+'\\s*</div>','i'));
  const numeric=(v:string)=>v!==''&&Number.isFinite(Number(v))?Number(v):undefined;
  const ko=numeric(stats('Wins by Knockout')),sub=numeric(stats('Wins by Submission')),first=numeric(stats('First Round Finishes'));
  const rec=parseCareer(p.record); if(rec&&ko!==undefined&&sub!==undefined&&ko+sub<=rec.wins){p.kos=ko;p.submissions=sub;} if(rec&&first!==undefined&&first<=rec.wins)p.firstRoundFinishes=first;
  const dec=numeric(grab(raw,/class="c-stat-3bar__label"[^>]*>\s*DEC\s*<\/div>\s*<div class="c-stat-3bar__value"[^>]*>\s*(\d+)\s*\(/i));if(rec&&dec!==undefined&&dec<=rec.wins&&p.kos!==undefined&&p.submissions!==undefined&&p.kos+p.submissions+dec<=rec.wins)p.decisions=dec;
  p.strikesLandedPerMin=numeric(comp('Sig. Str. Landed'));p.strikesAbsorbedPerMin=numeric(comp('Sig. Str. Absorbed'));p.takedownsPer15=numeric(comp('Takedown avg'));p.submissionsPer15=numeric(comp('Submission avg'));p.strikeDefense=numeric(comp('Sig. Str. Defense'));p.takedownDefense=numeric(comp('Takedown Defense'));p.avgFightTime=comp('Average fight time')||undefined;
  p.strikeAccuracy=numeric(grab(raw,/<title>\s*Striking accuracy (\d+)%\s*<\/title>/i));p.takedownAccuracy=numeric(grab(raw,/<title>\s*Takedown Accuracy (\d+)%\s*<\/title>/i));p.gym=field('Trains at')||undefined;p.debut=field('Octagon Debut')||undefined;p.legReach=field('Leg reach')||undefined;
  // Newcomers sometimes have only a UFC/DWCS record on the official profile.
  const seedRec=parseCareer(seed?.record,seed?.noContests);
  if(seedRec&&rec&&seedRec.total>rec.total){delete p.record;delete p.kos;delete p.submissions;delete p.firstRoundFinishes;delete p.decisions;}
  for(const k of Object.keys(p) as (keyof Profile)[])if(p[k]===undefined)delete p[k];
  const style=field('Fighting style'),country=field('Place of Birth'),weight=field('Weight'),nickname=grab(raw,/class="hero-profile__nickname"[^>]*>([\s\S]*?)<\/p>/).replace(/^"|"$/g,'');
  if(style)p.style=style;if(country)p.country=country;if(weight)p.weight=weight;if(nickname)p.nickname=nickname;
  const img=grab(raw,/<img\s+src="([^"]+)"[^>]*class="hero-profile__image"/).replace('https://ufc.com/','https://www.ufc.com/');
  if(/^https:\/\/www\.ufc\.com\/images\//.test(img)&&!seed?.photo){p.photo=img;p.photoPage=page;p.credit='UFC';p.license='Official athlete photo';p.photoKind='official'}
  return p;
 }catch{return undefined}
}
// MVP publishes individual professional records and measurements in structured labels.
async function officialBoxing(name:string,seed?:Profile):Promise<Profile|undefined>{
 const slug=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const page=seed?.page?.startsWith('https://www.mostvaluablepromotions.com/athlete/')?seed.page:'https://www.mostvaluablepromotions.com/athlete/'+slug+'/';
 try{const html=await readText(page);const title=grab(html,/<title>(.*?)<\/title>/i).split(/ [-–] /)[0];if(clean(title)!==clean(name))return;
 const get=(label:string)=>grab(html,new RegExp('<h3[^>]*>\\s*'+label+'\\s*</h3>\\s*<h4[^>]*>([\\s\\S]*?)</h4>','i'));
 const num=(v:string)=>/^\d+$/.test(v)?Number(v):undefined;
 const w=num(get('Wins')),l=num(get('Losses')),d=num(get('Draws')),ko=num(get('KOs'));
 const p:Profile={name,page,sourceName:'Most Valuable Promotions athlete profile',checked:new Date().toISOString().slice(0,10)};
 const candidate=w!==undefined&&l!==undefined&&d!==undefined?parseCareer([w,l,d].join('-')):undefined;
 if(candidate&&candidate.total>=(parseCareer(seed?.record)?.total||0)){p.record=candidate.record;if(ko!==undefined&&ko<=candidate.wins)p.kos=ko;}
 const age=num(get('Age'));if(age&&age>=18&&age<=75)p.age=age;const h=get('Height').replace(/&#039;|&#39;/g,"'").match(/(\d+)'\s*([\d.]+)"/);if(h)p.height=h[1]+'′ '+h[2]+'″';const reach=get('Reach').match(/^([\d.]+)/);if(reach)p.reach=reach[1]+'″';
 return p;}catch{return undefined}
}
async function fetchProfile(name:string,sport:string):Promise<Profile>{
 const seed=knownProfile(name);const result:Profile={name};if(name==='TBA')return result;const official=sport==='UFC'?await officialUfc(name,seed):await officialBoxing(name,seed);if(official){Object.assign(result,official);if((official.height||seed?.height)&&(official.reach||seed?.reach)&&(official.photo||seed?.photo))return {...seed,...official,name}}
 try{
  const d=await api(WIKI,{action:'query',redirects:'1',prop:'pageimages|pageprops|description',pilicense:'free',piprop:'thumbnail|name',pithumbsize:'700',titles:[name,name+' (fighter)',name+' (boxer)',name+' (martial artist)'].join('|')});
  const pages=d.query?.pages||[];
  const p=pages.find((x:any)=>!x.missing&&clean(x.title)===clean(name)&&/boxer|boxing|mixed martial artist|mma fighter|kickboxer/i.test(x.description||x.pageprops?.['wikibase-shortdesc']||''));
  if(!p)return {...seed,...result,name};
  if(!result.page&&!seed?.page)result.page='https://en.wikipedia.org/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_'));
  const id=p.pageprops?.wikibase_item;
  const jobs:Promise<void>[]=[];
  if(id&&/^Q\d+$/.test(id))jobs.push((async()=>{try{const data=await api(DATA,{action:'wbgetentities',ids:id,props:'claims'});const claims=data.entities?.[id]?.claims;const val=(p:string)=>claims?.[p]?.find((c:any)=>c.rank==='preferred')?.mainsnak?.datavalue?.value||claims?.[p]?.[0]?.mainsnak?.datavalue?.value;const birth=claims?.P569?.map((c:any)=>c.mainsnak?.datavalue?.value).find((v:any)=>v?.precision===11)?.time;if(!result.birthDate&&!seed?.birthDate&&typeof birth==='string'&&/^\+\d{4}-\d{2}-\d{2}/.test(birth))result.birthDate=birth.slice(1,11);const h=metric(val('P2048'));if(!result.height&&!seed?.height&&h&&h>120&&h<240)result.height=heightText(h);const w=val('P2067');if(w?.unit?.endsWith('/Q11570')&&Number(w.amount)>40&&Number(w.amount)<200)result.weight=Math.round(Number(w.amount)*2.20462)+' lb';}catch{}})());
  if(!seed?.photo&&!result.photo&&p.pageimage&&p.thumbnail?.source&&/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(p.thumbnail.source))jobs.push((async()=>{try{const i=await api(COMMONS,{action:'query',prop:'imageinfo',iiprop:'extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|Credit',titles:'File:'+p.pageimage});const m=i.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata;const license=m?.LicenseShortName?.value||'';const credit=strip(m?.Artist?.value||m?.Credit?.value||'');if(!/CC BY|public domain|CC0/i.test(license)||!credit)return;result.photo=p.thumbnail.source;result.photoPage='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage.replaceAll(' ','_'));result.credit=credit;result.license=license;const l=m?.LicenseUrl?.value;if(typeof l==='string'&&l.startsWith('https://'))result.licenseUrl=l}catch{}})());
  // Read factual reach/height parameters when the public article exposes an infobox.
  jobs.push((async()=>{try{const r=await api(WIKI,{action:'parse',page:p.title,prop:'wikitext'});const text=typeof r.parse?.wikitext==='string'?r.parse.wikitext:r.parse?.wikitext?.['*']||'';const field=(n:string)=>String(text).match(new RegExp('^\\s*\\|\\s*'+n+'\\s*=\\s*([^\\n]+)','im'))?.[1]?.trim();const inch=(v:string|undefined)=>{if(!v)return undefined;const a=v.match(/(?:convert|cvt)\s*\|\s*(\d+(?:\.\d+)?)\s*\|\s*in\b/i)||v.match(/^(\d+(?:\.\d+)?)\s*(?:inches|in\b|")/i);return a?Number(a[1]):undefined};if(sport==='BOXING'){const count=(n:string)=>{const v=field(n);return v&&/^\d{1,3}$/.test(v)?Number(v):undefined};const w=count('wins'),l=count('losses'),d=count('draws'),nc=count('no contests')??count('no_contests'),ko=count('ko')??count('kos');const cand=w!==undefined&&l!==undefined&&d!==undefined?parseCareer([w,l,d].join('-'),nc):undefined;const prev=parseCareer(result.record||seed?.record,seed?.noContests);if(cand&&(!prev||cand.total>=prev.total)){result.record=cand.record;if(nc!==undefined)result.noContests=nc;if(ko!==undefined&&ko<=cand.wins)result.kos=ko;result.recordSource='Wikipedia boxer infobox';result.recordPage='https://en.wikipedia.org/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_'));}}const reach=inch(field('reach'));if(!result.reach&&!seed?.reach&&reach&&reach>=50&&reach<=95)result.reach=reach+'″';const h=field('height');if(!result.height&&!seed?.height&&h){const m=h.match(/(?:convert|cvt)\s*\|\s*(\d+)\s*\|\s*ft\s*\|\s*(\d+)\s*\|\s*in/i)||h.match(/(\d+)\s*ft\s*(\d+)\s*in/i);if(m)result.height=m[1]+"′ "+m[2]+"″";}}catch{}})());
  await Promise.all(jobs);
 }catch{}
 return {...seed,...result,...(seed?.photo?{photo:seed.photo,photoPage:seed.photoPage,credit:seed.credit,license:seed.license,photoKind:seed.photoKind}:{}),name};
}
export async function GET(req:Request){
 const params=new URL(req.url).searchParams;const sport=params.get('sport')==='UFC'?'UFC':'BOXING';const names=(params.get('names')||'').split('|').filter(x=>x.length>0&&x.length<=85&&/^[\p{L}\p{M}\p{N} .’'\-]+$/u.test(x)).slice(0,2);
 const profiles=await Promise.all(names.map(async name=>{const k=sport+':'+clean(name),old=cache.get(k);if(old&&Date.now()-old.at<6*3600000)return old.value;const value=await fetchProfile(name,sport);if(cache.size>500)cache.clear();cache.set(k,{at:Date.now(),value});return value}));
 return Response.json({profiles},{headers:{'Access-Control-Allow-Origin':'https://bsborden96.github.io','Cache-Control':'private, max-age=600'}});
}
