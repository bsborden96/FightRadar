import {db} from '@/lib/social-server';
export const dynamic='force-dynamic';
export async function GET(){let database=false;try{database=!!await db().prepare('SELECT 1 AS ok').first()}catch{}return Response.json({ok:database,database:database?'reachable':'unavailable',ufcSource:'UFCalendar public calendar',boxingSource:'Open Boxing public title-bout API',feedStatus:'/api/fights',roundFeed:process.env.CITO_API_KEY?'UFC live feed configured':'not connected',discordConfigured:false},{status:database?200:503,headers:{'Cache-Control':'no-store'}})}
