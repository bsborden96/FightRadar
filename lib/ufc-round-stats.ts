export type RoundStats={significant:number|null;significantAttempted:number|null;total:number|null;totalAttempted:number|null;knockdowns:number|null;takedowns:number|null;takedownsAttempted:number|null;control:string|null;submissions:number|null};
export type JudgeCard={name:string;a:number;b:number;rounds:{number:number;a:number;b:number}[]};
export type BoutStats={state:'upcoming'|'live'|'final'|'unavailable';round?:number;elapsed?:string;rounds:{number:number;a:RoundStats;b:RoundStats}[];scheduled?:number;judges?:JudgeCard[];source?:string;updatedAt?:string};
export const statName=(n:string)=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const full=(x:any)=>[x?.Name?.FirstName,x?.Name?.LastName].filter(Boolean).join(' ');
export function findFight(card:any,a:string,b:string){
 return card?.find?.((f:any)=>Array.isArray(f.Fighters)&&f.Fighters.length===2&&[a,b].every(n=>f.Fighters.some((p:any)=>statName(full(p))===statName(n))));
}
export function parseBout(data:any,a:string,b:string):BoutStats{
 const fight=data?.LiveFightDetail;
 const left=fight?.Fighters?.find((f:any)=>statName(full(f))===statName(a)),right=fight?.Fighters?.find((f:any)=>statName(full(f))===statName(b));
 if(!left||!right||left.FighterId===right.FighterId)return {state:'unavailable',rounds:[]};
 const event=fight.Event,active=event?.LiveFightId===fight.FightId;
 const state=fight.Status==='Final'?'final':active?'live':fight.Status==='Upcoming'?'upcoming':'unavailable';
 const rows=(id:number)=>fight.RoundStats?.find((r:any)=>r.FighterId===id)?.Rounds||[];
 const r1=rows(left.FighterId),r2=rows(right.FighterId);
 const num=(n:any)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
 const map=(r:any):RoundStats=>({significant:num(r.SigStrikesLanded),significantAttempted:num(r.SigStrikesAttempted),total:num(r.TotalStrikesLanded),totalAttempted:num(r.TotalStrikesAttempted),knockdowns:num(r.Knockdowns),takedowns:num(r.TakedownsLanded),takedownsAttempted:num(r.TakedownsAttempted),control:typeof r.ControlTime==='string'&&/^\d+:\d{2}$/.test(r.ControlTime)?r.ControlTime:null,submissions:num(r.SubmissionsAttempted)});
 const rounds=state==='upcoming'?[]:r1.flatMap((l:any)=>{const r=r2.find((v:any)=>v.RoundNumber===l.RoundNumber);return r&&Number.isInteger(l.RoundNumber)&&l.RoundNumber>=1&&l.RoundNumber<=5?[{number:l.RoundNumber,a:map(l),b:map(r)}]:[]});
 const scores=(r:any)=>{const a=num(r?.Fighters?.find((f:any)=>f.FighterId===left.FighterId)?.Score),b=num(r?.Fighters?.find((f:any)=>f.FighterId===right.FighterId)?.Score);return a!==null&&b!==null?{a,b}:null};
 const judges:JudgeCard[]=state==='final'?(fight.Result?.FightScores||[]).flatMap((j:any)=>{const score=scores(j),name=[j.JudgeFirstName,j.JudgeLastName].filter(Boolean).join(' ');if(!score||!name)return [];const jr=fight.Result?.RoundScores?.find((r:any)=>r.JudgeId===j.JudgeId)?.Rounds||[];return [{name,...score,rounds:jr.flatMap((r:any)=>{const q=scores(r);return q&&Number.isInteger(r.RoundNumber)&&r.RoundNumber>=1&&r.RoundNumber<=5?[{number:r.RoundNumber,...q}]:[]})}]}):[];
 return {state,rounds,judges,scheduled:num(fight.RuleSet?.PossibleRounds)??undefined,round:active&&Number.isInteger(event.LiveRoundNumber)?event.LiveRoundNumber:undefined,elapsed:active&&typeof event.LiveRoundElapsedTime==='string'?event.LiveRoundElapsedTime:undefined,updatedAt:new Date().toISOString()};
}
