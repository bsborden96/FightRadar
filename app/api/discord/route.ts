import {waitUntil} from 'cloudflare:workers';
import {getDiscordApp,redeemDiscordCode} from '@/lib/discord-server';
import {discordCommands,fightRadarWebsite} from '@/lib/discord-commands';
import {GET as fightFeed} from '@/app/api/fights/route';
import {GET as liveFeed} from '@/app/api/live/route';
import {rankingsSnapshot} from '@/lib/rankings';
import type {Event} from '@/lib/fights';
import type {LiveFeed} from '@/lib/live-clock';
export const dynamic='force-dynamic';
const hex=(s:string)=>Uint8Array.from(s.match(/../g)||[],v=>parseInt(v,16));
const noMentions={parse:[]};
const plain=(content:string)=>({content:content.slice(0,1900),allowed_mentions:noMentions});
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const clip=(s:string,n:number)=>s.length>n?s.slice(0,n-1)+'…':s;
const day=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const title=(e:Event)=>e.fights[0]?e.fights[0].a+' vs '+e.fights[0].b:e.name;
const time=(e:Event)=>e.time&&Number.isFinite(Date.parse(e.time))?'<t:'+Math.floor(Date.parse(e.time)/1000)+':f>':e.date+' · Time TBA';
const sourceUrl=(e:Event)=>/^https:\/\//.test(e.source)?'\n[Event source]('+e.source+')':'';
function embed(name:string,description:string,fields:{name:string;value:string}[]=[],footer='FightRadar',color=0xef4444){return {embeds:[{title:clip(name,256),description:clip(description,4000),color,fields:fields.slice(0,5).map(f=>({name:clip(f.name,256),value:clip(f.value,850)})),footer:{text:clip(footer,200)},url:fightRadarWebsite}],allowed_mentions:noMentions}}
async function command(i:any){
 const cmd=i.data?.name;const option=(name:string)=>String(i.data?.options?.find((o:any)=>o.name===name)?.value||'').slice(0,80);
 if(cmd==='website')return plain(fightRadarWebsite);
 if(cmd==='help')return embed('FightRadar commands',discordCommands.map(c=>'**/'+c.name+'** — '+c.description).join('\n'));
 if(cmd==='link'){const result=await redeemDiscordCode(option('code').trim().toLowerCase(),i.member?.user?.id||i.user?.id);return plain(result.handle?'Linked to FightRadar @'+result.handle+'.':result.error||'Could not link.')}
 if(cmd==='live'){const data=await (await liveFeed()).json() as LiveFeed;return embed('Live UFC',data.state!=='connected'?'Live scoreboard temporarily unavailable.':data.bouts.length?'Round and clock updates may be delayed.':'No in-progress UFC bout reported.',data.bouts.slice(0,5).map(b=>({name:b.a+' vs '+b.b,value:[b.round?'Round '+b.round:'Round unavailable',b.clock?'Clock '+b.clock:'Clock unavailable',...(b.stats||[]).map(s=>s.label+': '+s.a+' – '+s.b)].join('\n')})),'ESPN UFC scoreboard · Boxing live clock unavailable',0x22c55e)}
 if(cmd==='rankings'){const q=norm(option('fighter'));if(!q)return plain('Enter a fighter name.');const matches=rankingsSnapshot.groups.flatMap(g=>g.rows.filter(r=>norm(r.name).includes(q)).map(r=>({name:r.name,value:g.division+' · '+r.org+' · '+(r.rank===null?r.title||'Titleholder':'#'+r.rank)})));return matches.length?embed('Fighter rankings','FightRadar rankings directory',matches.slice(0,5),'Rankings snapshot · '+rankingsSnapshot.checkedAt.slice(0,10)):plain('No matching fighters in the ranking directory.')}
 const {events,mode}=await(await fightFeed()).json() as {events:Event[];mode:string};
 const today=day(),upcoming=events.filter(e=>e.status==='scheduled'&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
 let rows=upcoming;
 if(cmd==='ufc')rows=rows.filter(e=>e.sport==='UFC');
 if(cmd==='boxing')rows=rows.filter(e=>e.sport==='BOXING');
 if(cmd==='tonight')rows=events.filter(e=>e.date===today&&e.status!=='finished');
 if(cmd==='weekend'){const d=new Date(today+'T12:00:00Z'),offset=(6-d.getUTCDay()+7)%7;d.setUTCDate(d.getUTCDate()+(d.getUTCDay()===0?-1:offset));const fri=new Date(d);fri.setUTCDate(fri.getUTCDate()-1);const sun=new Date(d);sun.setUTCDate(sun.getUTCDate()+1);rows=rows.filter(e=>e.date>=fri.toISOString().slice(0,10)&&e.date<=sun.toISOString().slice(0,10))}
 if(cmd==='results')rows=events.filter(e=>e.status==='finished').sort((a,b)=>b.date.localeCompare(a.date));
 if(cmd==='fightcard'){const q=norm(option('search'));if(!q)return plain('Enter a fighter or event name.');rows=events.filter(e=>norm([e.name,...e.fights.flatMap(f=>[f.a,f.b])].join(' ')).includes(q)).sort((a,b)=>Number(b.status==='scheduled')-Number(a.status==='scheduled')||b.date.localeCompare(a.date))}
 if(!rows.length)return embed('FightRadar · '+cmd,'No matching cards in the available feed.',[],mode);
 const fields=rows.slice(0,cmd==='fightcard'?3:5).map(e=>({name:e.sport+' · '+title(e),value:cmd==='results'||cmd==='fightcard'?clip(e.fights.map(f=>f.a+' vs '+f.b+(f.championship?' · '+f.championship:'')+(f.winner?' — '+f.winner+' · '+(f.method||'Result')+(f.round?' R'+f.round:''):'')).join('\n'),650)+sourceUrl(e):time(e)+'\n'+[e.headline,e.network].filter(Boolean).join(' · ')+sourceUrl(e)}));
 const c=rows[0]?.colors?.[0];return embed('FightRadar · '+cmd,cmd==='results'?'Recent fight results':'Fight cards and schedule',fields,mode,c&&/^#[a-f0-9]{6}$/i.test(c)?parseInt(c.slice(1),16):0xef4444);
}
export async function POST(req:Request){
 const sig=req.headers.get('X-Signature-Ed25519')||'',ts=req.headers.get('X-Signature-Timestamp')||'';
 if(!/^[a-f0-9]{128}$/i.test(sig)||!/^\d{10,13}$/.test(ts)||Math.abs(Date.now()/1000-Number(ts))>300)return new Response('Invalid signature',{status:401});
 const raw=await req.text();if(raw.length>100000)return new Response('Too large',{status:413});
 let app,i:any;try{app=await getDiscordApp();if(!app)return new Response('Not configured',{status:401});const key=await crypto.subtle.importKey('raw',hex(app.public_key),{name:'Ed25519'},false,['verify']);if(!await crypto.subtle.verify('Ed25519',key,hex(sig),new TextEncoder().encode(ts+raw)))return new Response('Invalid signature',{status:401});i=JSON.parse(raw)}catch{return new Response('Invalid signature',{status:401})}
 if(i.type===1)return Response.json({type:1});
 if(!app.ready||i.application_id!==app.application_id||i.type!==2||!discordCommands.some(c=>c.name===i.data?.name)||typeof i.token!=='string'||!/^[\w.-]{10,500}$/.test(i.token))return new Response('Invalid interaction',{status:400});
 const privateReply=i.data.name==='link';
 // Defer immediately, then use the interaction's short-lived webhook token to deliver the actual response.
 waitUntil((async()=>{let data;try{data=await command(i)}catch{data=plain('FightRadar temporarily could not load that information. Please try again.')}try{await fetch('https://discord.com/api/v10/webhooks/'+app.application_id+'/'+encodeURIComponent(i.token)+'/messages/@original',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})}catch{/* no secrets or interaction tokens in logs */}})());
 return Response.json({type:5,...(privateReply?{data:{flags:64}}:{})});
}
