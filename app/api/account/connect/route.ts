import {getChatGPTUser,chatGPTSignInPath} from '@/app/chatgpt-auth';
import {bindings,db,digest,random} from '@/lib/social-server';
export const dynamic='force-dynamic';
const SITE='https://fightradar-hq.spbgxrmpnk.chatgpt.site',PAGES='https://bsborden96.github.io/FightRadar/';
export async function GET(req:Request){
 const p=new URL(req.url).searchParams,state=p.get('state')||'',target=p.get('target')==='pages'?'pages':'site';if(!/^[a-f0-9]{64}$/.test(state))return new Response('Start sign-in from FightRadar Community.',{status:400});
 const path='/api/account/connect?'+new URLSearchParams({state,target});const user=await getChatGPTUser();if(!user)return Response.redirect(SITE+chatGPTSignInPath(path),302);
 const code=random(),now=Date.now(),admin=!!bindings.FR_ADMIN_EMAIL&&user.email.trim().toLowerCase()===bindings.FR_ADMIN_EMAIL.trim().toLowerCase();
 await db().batch([db().prepare('DELETE FROM fan_login_codes WHERE expires<?').bind(now),db().prepare('INSERT INTO fan_login_codes(code_hash,provider_id,state,admin,expires) VALUES(?,?,?,?,?)').bind(await digest(code),user.userId,state,admin?1:0,now+120000)]);
 return new Response(null,{status:302,headers:{Location:(target==='pages'?PAGES:SITE+'/')+'#community-auth='+code+'&state='+state,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
