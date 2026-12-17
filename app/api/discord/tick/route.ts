import {runCommunityBackup} from '@/lib/community-backup';
import {runDiscordAlerts} from '@/lib/discord-alerts';
export const dynamic='force-dynamic';
const bytes=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const json=(s:string)=>JSON.parse(new TextDecoder().decode(bytes(s)));
const issuer='https://token.actions.githubusercontent.com';
const audience='fightradar-discord-alerts';
async function allowed(req:Request){
 const token=req.headers.get('Authorization')?.replace(/^Bearer /,'')||'';if(token.length>12000)return false;
 try{
  const [h,p,s,...rest]=token.split('.');if(rest.length||!s)return false;
  const header=json(h),claims=json(p),now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.iss!==issuer||claims.aud!==audience||claims.repository!=='bsborden96/FightRadar'||claims.ref!=='refs/heads/main'||claims.workflow_ref!=='bsborden96/FightRadar/.github/workflows/fightradar-alerts.yml@refs/heads/main'||!['schedule','workflow_dispatch','push'].includes(claims.event_name)||!Number.isInteger(claims.exp)||claims.exp<=now||claims.exp>now+600||!Number.isInteger(claims.nbf)||claims.nbf>now+30)return false;
  const response=await fetch(issuer+'/.well-known/jwks',{signal:AbortSignal.timeout(8000)});if(!response.ok)return false;const {keys}=await response.json() as {keys:(JsonWebKey&{kid:string})[]};const jwk=keys.find(k=>k.kid===header.kid);if(!jwk)return false;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(s),new TextEncoder().encode(h+'.'+p))
 }catch{return false}
}
export async function POST(req:Request){if(!await allowed(req))return Response.json({error:'Unauthorized scheduler'},{status:401});await runCommunityBackup().catch(()=>{});return Response.json(await runDiscordAlerts(),{headers:{'Cache-Control':'no-store'}})}
