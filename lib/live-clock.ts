export type LiveBout={a:string;b:string;round:number|null;clock:string|null;lagSeconds:number|null;status:string;stats?:{label:string;a:string;b:string}[]};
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
   const statKeys:Record<string,string>={significantstrikes:'Significant strikes',totalstrikes:'Total strikes',takedowns:'Takedowns',knockdowns:'Knockdowns',submissionattempts:'Submission attempts'};
   const readStats=(x:any)=>new Map<string,string>((Array.isArray(x.statistics)?x.statistics:[]).flatMap((v:any)=>{const key=String(v.name||v.abbreviation||'').toLowerCase().replace(/[^a-z]/g,'');const value=String(v.displayValue??v.value??'');return statKeys[key]&&/^\d+(?:[./-]\d+)?(?:%)?$/.test(value)?[[key,value]]:[]}));
   const x=readStats(c.competitors[0]),y=readStats(c.competitors[1]);
   const stats=[...x].filter(([k])=>y.has(k)).map(([k,v])=>({label:statKeys[k],a:v,b:y.get(k)!}));
   bouts.push({a,b,round,stats,clock:round!==null&&validClock(s.displayClock)?s.displayClock:null,lagSeconds:null,status:'live'});
  }
 }
 return bouts;
}
