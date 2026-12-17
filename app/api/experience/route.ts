import {limiter} from '@/lib/security-policy';
import {accountAuth,clean,cors,db,reply,uid,validId} from '@/lib/social-server';
import {fighterKey} from '@/lib/fan-tools';
import {readCache} from '@/lib/discord-vault';
export const dynamic='force-dynamic';
export async function OPTIONS(){return new Response(null,{status:204,headers:cors})}
let popularity:{at:number;rows:{name:string;followers:number}[]}|undefined;
export async function GET(){
 try{
  if(!popularity||Date.now()-popularity.at>300000){
   const result=await db().prepare("SELECT j.value name,COUNT(DISTINCT a.member) followers FROM fan_accounts a,json_each(CASE WHEN json_valid(a.favorites) THEN a.favorites ELSE '[]' END) j WHERE a.suspended=0 AND j.type='text' GROUP BY j.value ORDER BY followers DESC LIMIT 1000").all<{name:string;followers:number}>();
   const map=new Map<string,{name:string;followers:number}>();for(const r of result.results){const k=fighterKey(r.name);if(!k)continue;const old=map.get(k);map.set(k,{name:old?.name||r.name,followers:(old?.followers||0)+r.followers})}
   popularity={at:Date.now(),rows:[...map.values()].sort((a,b)=>b.followers-a.followers||a.name.localeCompare(b.name)).slice(0,25)};
  }
  return Response.json({trending:popularity.rows},{headers:{...cors,'Cache-Control':'public,max-age=300'}});
 }catch{return reply({error:'Popularity data unavailable'},503)}
}
export async function POST(req:Request){
 try{
 const raw=await req.text();if(raw.length>12000)return reply({error:'Request too large'},413);
 const x=JSON.parse(raw),me=await accountAuth(x);if(!me)return reply({error:'Sign in to continue.'},401);
 const id=me.member,now=Date.now();if(!limiter.allow('experience:'+id,120))return reply({error:'Too many requests. Try again shortly.'},429);
 if(x.action==='overview'){
  const [stats,seen,relations,discussions]=await Promise.all([
   db().prepare("SELECT (SELECT COUNT(*) FROM fan_picks WHERE member=?) picks,(SELECT COUNT(*) FROM fan_picks WHERE member=? AND points IS NOT NULL) settled,(SELECT COUNT(*) FROM fan_picks WHERE member=? AND points>0) correct,(SELECT COALESCE(SUM(points),0) FROM fan_picks WHERE member=?) points,(SELECT COUNT(*) FROM fan_cards WHERE member=?) cards,(SELECT COALESCE(SUM(judge_matches),0) FROM fan_cards WHERE member=?) matches,(SELECT COUNT(*) FROM fan_posts WHERE member=? AND hidden=0) posts,(SELECT COUNT(*) FROM fan_league_members WHERE member=?) leagues").bind(id,id,id,id,id,id,id,id).first(),
   db().prepare('SELECT seen FROM fan_notification_reads WHERE member=?').bind(id).first<{seen:number}>(),
   db().prepare("SELECT r.source id,r.kind,r.created,m.name,a.handle FROM fan_relations r JOIN fan_accounts a ON a.member=r.source JOIN fan_members m ON m.id=a.member WHERE r.target=? AND r.kind IN ('request','friend','follow') AND a.suspended=0 AND NOT EXISTS(SELECT 1 FROM fan_relations b WHERE b.kind='block' AND ((b.source=? AND b.target=r.source) OR (b.target=? AND b.source=r.source))) ORDER BY r.created DESC LIMIT 30").bind(id,id,id).all(),
   db().prepare("SELECT p.id,p.channel,p.created,m.name FROM fan_posts p JOIN fan_accounts a ON a.member=p.member JOIN fan_members m ON m.id=p.member WHERE p.hidden=0 AND p.member<>? AND a.suspended=0 AND p.created>? AND EXISTS(SELECT 1 FROM fan_posts own WHERE own.member=? AND own.channel=p.channel AND own.hidden=0 AND own.created<p.created) AND NOT EXISTS(SELECT 1 FROM fan_relations b WHERE b.kind='block' AND ((b.source=? AND b.target=p.member) OR (b.target=? AND b.source=p.member))) ORDER BY p.created DESC LIMIT 30").bind(id,now-14*86400000,id,id,id).all()
  ]);
  return reply({stats,seen:seen?.seen||0,relations:relations.results,discussions:discussions.results});
 }
 if(x.action==='markRead'){await db().prepare('INSERT INTO fan_notification_reads(member,seen) VALUES(?,?) ON CONFLICT(member) DO UPDATE SET seen=excluded.seen').bind(id,now).run();return reply({ok:true,seen:now})}
 if(x.action==='bug'){
  const title=clean(x.title,100),body=clean(x.body,1200);if(title.length<3||body.length<10)return reply({error:'Enter a title and describe the problem (at least 10 characters).'},400);
  const count=await db().prepare('SELECT COUNT(*) n FROM fan_bug_reports WHERE member=? AND created>?').bind(id,now-86400000).first<{n:number}>();
  if((count?.n||0)>=5)return reply({error:'You can send up to five reports per day.'},429);
  await db().prepare('INSERT INTO fan_bug_reports(id,member,title,body,created) VALUES(?,?,?,?,?)').bind(uid(),id,title,body,now).run();return reply({ok:true});
 }
 if(x.action==='adminMetrics'){
  if(me.role!=='admin')return reply({error:'Administrator only'},403);
  const start=new Date(now-29*86400000).toISOString().slice(0,10);
  const [activity,growth,engagement,bugs,odds,backup]=await Promise.all([
    db().prepare('SELECT day,COUNT(*) users FROM fan_daily_activity WHERE day>=? GROUP BY day ORDER BY day').bind(start).all(),
    db().prepare("SELECT date(created/1000,'unixepoch') day,COUNT(*) users FROM fan_accounts WHERE created>=? GROUP BY day ORDER BY day").bind(now-30*86400000).all(),
    db().prepare('SELECT (SELECT COUNT(*) FROM fan_picks WHERE created>?) picks,(SELECT COUNT(*) FROM fan_cards WHERE updated>?) cards,(SELECT COUNT(*) FROM fan_posts WHERE created>? AND hidden=0) posts,(SELECT COUNT(DISTINCT member) FROM fan_daily_activity WHERE day>=?) active').bind(now-30*86400000,now-30*86400000,now-30*86400000,start).first(),
    db().prepare("SELECT b.id,b.title,b.body,b.created,b.status,m.name FROM fan_bug_reports b JOIN fan_members m ON m.id=b.member ORDER BY (b.status='open') DESC,b.created DESC LIMIT 100").all(),
    readCache<any>('odds:quota'),readCache<any>('backup:status')
  ]);
  return reply({activity:activity.results,growth:growth.results,engagement,bugs:bugs.results,odds:odds?.value||null,backup:backup?.value||null});
 }
 if(x.action==='bugStatus'){
  if(me.role!=='admin')return reply({error:'Administrator only'},403);
  if(!validId(x.report)||!['open','resolved'].includes(x.status))return reply({error:'Invalid report'},400);
  await db().prepare('UPDATE fan_bug_reports SET status=? WHERE id=?').bind(x.status,x.report).run();return reply({ok:true});
 }
 return reply({error:'Unknown action'},400);
 }catch{return reply({error:'Unable to load community feature. Please try again.'},503)}
}
