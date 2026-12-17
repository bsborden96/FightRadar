import {db,bindings,digest,type Account} from './social-server';
export async function deletedProvider(provider:string){return !!await db().prepare('SELECT 1 FROM fr_deleted_accounts WHERE provider_hash=?').bind(await digest(provider)).first()}
type Verified={provider:string;key:string;idToken:string;owner:boolean};
async function verifyRecent(idToken:unknown):Promise<Verified|null>{
 const key=bindings.FR_FIREBASE_API_KEY,project=bindings.FR_FIREBASE_PROJECT_ID;
 if(!key||!project||typeof idToken!=='string'||idToken.length>12000||idToken.split('.').length!==3)return null;
 let claim:any;try{const b=idToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');claim=JSON.parse(atob(b.padEnd(Math.ceil(b.length/4)*4,'=')))}catch{return null}
 const now=Math.floor(Date.now()/1000);
 if(claim.aud!==project||claim.iss!=='https://securetoken.google.com/'+project||typeof claim.sub!=='string'||!Number.isInteger(claim.exp)||claim.exp<=now||!Number.isInteger(claim.auth_time)||claim.auth_time<now-300||claim.auth_time>now+30)return null;
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)return null;
 const user=(await r.json() as {users?:{localId:string;email:string;emailVerified:boolean;disabled?:boolean;validSince?:string}[]}).users?.[0];
 if(!user||user.disabled||user.localId!==claim.sub||!user.emailVerified||!user.email||Number(user.validSince||0)>claim.auth_time)return null;
 return {provider:'firebase:'+project+':'+user.localId,key,idToken,owner:!!bindings.FR_ADMIN_EMAIL&&user.email.trim().toLowerCase()===bindings.FR_ADMIN_EMAIL.trim().toLowerCase()};
}
export async function deleteAccount(me:Account,idToken:unknown,confirmation:unknown){
 if(me.role==='admin')return {status:403,error:'The owner account cannot be removed here.'};
 if(confirmation!=='DELETE')return {status:400,error:'Type DELETE to confirm.'};
 const verified=await verifyRecent(idToken);
 if(!verified||verified.owner)return {status:403,error:'Re-enter the password for this account to confirm deletion.'};
 const member=me.member,account=await db().prepare('SELECT provider_id,avatar,role FROM fan_accounts WHERE member=?').bind(member).first<{provider_id:string;avatar:string|null;role:string}>();
 if(!account||account.role==='admin'||account.provider_id!==verified.provider)return {status:403,error:'The confirmed email does not match your FightRadar account.'};
 const hash=await digest(verified.provider),now=Date.now();
 // Delete only the member's records. Transfer leagues to an existing member, or remove empty leagues.
 await db().batch([
 db().prepare('INSERT OR IGNORE INTO fr_deleted_accounts(provider_hash,member,deleted_at,avatar_key) VALUES(?,?,?,?)').bind(hash,member,now,account.avatar),
 db().prepare("UPDATE fan_leagues SET owner=(SELECT lm.member FROM fan_league_members lm JOIN fan_accounts a ON a.member=lm.member WHERE lm.league=fan_leagues.id AND lm.member<>? ORDER BY a.suspended,lm.joined,lm.member LIMIT 1) WHERE owner=? AND EXISTS(SELECT 1 FROM fan_league_members lm JOIN fan_accounts a ON a.member=lm.member WHERE lm.league=fan_leagues.id AND lm.member<>?)").bind(member,member,member),
 db().prepare('DELETE FROM fan_league_members WHERE league IN (SELECT id FROM fan_leagues WHERE owner=?) OR member=?').bind(member,member),
 db().prepare('DELETE FROM fan_leagues WHERE owner=?').bind(member),
 db().prepare('DELETE FROM fan_reports WHERE reporter=? OR post IN (SELECT id FROM fan_posts WHERE member=?)').bind(member,member),
 db().prepare('DELETE FROM fan_relations WHERE source=? OR target=?').bind(member,member),
 db().prepare("DELETE FROM fan_discord_outbox WHERE kind='dm' AND target=?").bind(member),
 ...['fan_posts','fan_cards','fan_picks','fan_discord_links','fan_discord_codes','fan_discord_personal_alerts','fan_daily_activity','fan_bug_reports','fan_notification_reads','fan_sessions'].map(t=>db().prepare('DELETE FROM '+t+' WHERE member=?').bind(member)),
 db().prepare('DELETE FROM fan_login_codes WHERE provider_id=?').bind(verified.provider),
 db().prepare('DELETE FROM fan_accounts WHERE member=?').bind(member),
 db().prepare('DELETE FROM fan_members WHERE id=?').bind(member),
 ]);
 // The tombstone stops account recreation even if Firebase or object storage are briefly unavailable.
 let authDeleted=false;
 try{const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:delete?key='+encodeURIComponent(verified.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:verified.idToken}),signal:AbortSignal.timeout(10000)});authDeleted=r.ok}catch{}
 if(account.avatar)try{await bindings.BUCKET.delete(account.avatar);await db().prepare('UPDATE fr_deleted_accounts SET avatar_key=NULL WHERE provider_hash=?').bind(hash).run()}catch{/* maintenance retries */}
 return {status:200,ok:true,authDeleted};
}
