import {env} from 'cloudflare:workers';
export const bindings=env as unknown as {DB:D1Database;BUCKET:R2Bucket;FR_ADMIN_EMAIL?:string;FR_BOT_LINK_KEY?:string;FR_FIREBASE_API_KEY?:string;FR_FIREBASE_PROJECT_ID?:string;FR_DISCORD_SECRET_KEY?:string};
export const db=()=>bindings.DB;
export const cors={'Access-Control-Allow-Origin':'https://bsborden96.github.io','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store'};
export const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:cors});
export const validId=(s:unknown):s is string=>typeof s==='string'&&/^[a-zA-Z0-9_-]{16,64}$/.test(s);
export const secretValid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
export const uid=()=>crypto.randomUUID().replaceAll('-','');
export async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')}
export type Account={member:string;handle:string;name:string;bio:string;avatar:string|null;role:string;suspended:number;favorites:string;private_profile:number};
export async function accountAuth(input:any):Promise<Account|null>{if(!validId(input.id)||!secretValid(input.secret))return null;return await db().prepare('SELECT a.member,a.handle,m.name,a.bio,a.avatar,a.role,a.suspended,a.favorites,a.private_profile FROM fan_sessions s JOIN fan_accounts a ON a.member=s.member JOIN fan_members m ON m.id=a.member WHERE s.token_hash=? AND s.member=? AND s.expires>? AND a.suspended=0').bind(await digest(input.secret),input.id,Date.now()).first<Account>()}
export const clean=(s:unknown,max:number)=>typeof s==='string'?s.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').slice(0,max):'';
export const accountDTO=(a:Account)=>({id:a.member,handle:a.handle,name:a.name,bio:a.bio,avatar:a.avatar,role:a.role,favorites:JSON.parse(a.favorites||'[]'),privateProfile:!!a.private_profile});
