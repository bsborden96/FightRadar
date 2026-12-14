import {getRankings} from '@/lib/server-rankings';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{group:string}>}){return getRankings((await params).group)}
