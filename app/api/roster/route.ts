import {currentRoster,officialSearch} from '@/lib/server-roster';
import {pagesCors} from '@/lib/pages-cors';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const q=new URL(req.url).searchParams.get('search');
 const fighters=q?await officialSearch(q):await currentRoster();
 return pagesCors(Response.json({fighters},{headers:{'Cache-Control':q?'public, max-age=300':'public, max-age=3600'}}));
}
