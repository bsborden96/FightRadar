import {getRankings} from '@/lib/server-rankings';
export const dynamic='force-dynamic';
export async function GET(){return getRankings('ufc-0')}
