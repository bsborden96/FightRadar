import {pagesCors} from '@/lib/pages-cors';
import {getRankings} from '@/lib/server-rankings';
export const dynamic='force-dynamic';
export async function GET(){return pagesCors(await getRankings('ufc-0'))}
