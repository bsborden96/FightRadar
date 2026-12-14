export type LiveBout={a:string;b:string;round:number|null;clock:string|null;lagSeconds:number|null;status:string};
export type LiveFeed={configured:boolean;state?:'checking'|'connected'|'unavailable';source?:string;bouts:LiveBout[];updatedAt?:string;message?:string;boxing?:'unavailable'};
const validRound=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>0&&n<=5;
const validClock=(v:unknown):v is string=>typeof v==='string'&&/^(?:[0-4]:[0-5]\d|5:00)$/.test(v);
// ESPN supplies the bout status, period and displayClock in each competition.
// Never use event-level clocks or completed/scheduled bout clocks.
export function parseScoreboard(data:any):LiveBout[]{
 if(!Array.isArray(data?.events))throw Error('Unexpected UFC scoreboard');
 const bouts:LiveBout[]=[];
 for(const e of data.events){
  if(!Array.isArray(e.competitions))continue;
  for(const c of e.competitions){
   const s=c.status;
   if(s?.type?.state!=='in'||s.type.completed===true)continue;
   const [a,b]=Array.isArray(c.competitors)?c.competitors.map((x:any)=>x.athlete?.displayName||x.athlete?.fullName):[];
   if(typeof a!=='string'||typeof b!=='string'||!a.trim()||!b.trim())continue;
   const round=validRound(s.period)?s.period:null;
   bouts.push({a,b,round,clock:round!==null&&validClock(s.displayClock)?s.displayClock:null,lagSeconds:null,status:'live'});
  }
 }
 return bouts;
}
