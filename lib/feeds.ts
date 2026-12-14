import {snapshot,matchupColors,type Event,type Fight} from './fights';
export const UFC_FEED='https://www.ufcalendar.com/api/calendar/ufc.ics';
export const BOXING_FEED='https://openboxing.org/api/bouts/all/index.json';
export const BOXING_SCHEDULE='https://openboxing.org/api/bouts/scheduled/index.json';
const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]/g,'').toLowerCase();
const boutKey=(f:Fight)=>[normal(f.a),normal(f.b)].sort().join(':');
const dateOf=(stamp:string)=>stamp.match(/^\d{8}T\d{6}Z$/)?stamp.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,'$1-$2-$3T$4:$5:$6Z'):undefined;
const decode=(s:string)=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
const name=(s:string)=>s.replace(/[\u{1F1E6}-\u{1F1FF}]/gu,'').replace(/\s*#\d+\b/g,'').replace(/\s*\(C\)/gi,'').trim();
const fallbackTheme:[string,string]=['#b9f45d','#4b9ba6'];
function theme(f:Fight,old?:Event):[string,string]{return matchupColors(f.a,f.b,old?.colors)}
function existing(sport:Event['sport'],f:Fight,date:string){return snapshot.find(e=>e.sport===sport&&e.date===date&&boutKey(e.fights[0])===boutKey(f))}
export function parseUfcCalendar(raw:string):Event[]{
 if(!raw.includes('BEGIN:VCALENDAR')) throw Error('Invalid UFC calendar');
 const text=raw.replace(/\r?\n[ \t]/g,'');
 const events:Event[]=[];
 for(const item of text.split('BEGIN:VEVENT').slice(1)){
  const props:Record<string,string>={};
  for(const line of item.split(/\r?\n/)){const i=line.indexOf(':');if(i>=0)props[line.slice(0,i).split(';')[0]]=decode(line.slice(i+1));}
  const {UID='',SUMMARY='',DESCRIPTION='',LOCATION=''}=props;
  const slug=UID.match(/^event-(ufc-[a-z\d-]+)@ufcalendar\.com$/)?.[1];
  const time=dateOf(props.DTSTART||'');
  const endTime=dateOf(props.DTEND||'');
  const date=time?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time)):undefined;
  if(!slug||!time||!date||!SUMMARY||props.STATUS==='CANCELLED')continue;
  const descStatus=DESCRIPTION.match(/^Status:\s*(.+)$/m)?.[1]?.trim().toLowerCase();
  if(descStatus?.includes('cancel'))continue;
  const status:Event['status']=descStatus==='completed'?'finished':descStatus==='live'||descStatus==='in progress'?'live':'scheduled';
  if(status==='scheduled'&&endTime&&Date.parse(endTime)<Date.now()-86400000)continue;
  let fights:Fight[]=[];let current:Fight|undefined;
  for(const line of DESCRIPTION.split('\n')){
   const title=line.match(/^🥊\s*(.*?)\s+vs\.?\s+(.*?)\s*$/u);
   if(title){current={a:name(title[1]),b:name(title[2])};if(current.a&&current.b)fights.push(current);else current=undefined;continue}
   if(!current)continue;
   const bio=line.match(/^• (.+?): (\d+-\d+-\d+) · (\d+) yrs/);
   if(bio){const side=normal(current.a).endsWith(normal(bio[1]))?'fighterA':normal(current.b).endsWith(normal(bio[1]))?'fighterB':null;if(side)current[side]={record:bio[2],age:Number(bio[3])};continue}
   if(line.startsWith('• Result:')){
    const p=line.slice('• Result:'.length).trim().split(' · ');
    const winner=p[0].match(/^(.*?)\s+wins?$/i)?.[1]; if(winner) current.winner=name(winner);
    else if(/draw|no contest/i.test(p[0]))current.winner=p[0];
    if(p[1]) current.method=p[1];else if(!winner)current.method=p[0];
    const round=p.find(x=>/^R\d+/i.test(x))?.match(/^R(\d+)(?:\s+(\d+:\d+))?/i);
    if(round){current.round=Number(round[1]);current.finishTime=round[2]}
   }else if(line.startsWith('• ')&&line.includes('rounds')&&!line.includes(':')){
    current.division=line.slice(2).split(' · ')[0];
    const rounds=line.match(/(\d+) rounds/); if(rounds)current.roundsScheduled=Number(rounds[1]);
    if(/Co-main event/i.test(line))current.section='Co-main event';else if(/Main event/i.test(line))current.section='Main event';
    if(/Title bout|Championship bout|BMF/i.test(line))current.championship=/BMF/i.test(line)?'BMF championship':'UFC '+current.division.toLowerCase().replace(/ title$/,'')+' title';
   }
  }
  if(!fights.length)fights=[{a:'TBA',b:'TBA'}];
  const old=existing('UFC',fights[0],date)||snapshot.find(e=>e.sport==='UFC'&&boutKey(e.fights[0])===boutKey(fights[0]));
  if(old?.date===date){for(const f of fights){const known=old.fights.find(k=>boutKey(k)===boutKey(f));if(known?.championship&&(!f.championship||/BMF|interim/i.test(known.championship)))f.championship=known.championship;}}
  const originalTitle=SUMMARY.split(':')[0].replace(/^.*?(?=UFC)/i,'');
  events.push({id:old?.id||slug,sport:'UFC',name:originalTitle,date,time,endTime,timeLabel:'Event start',venue:LOCATION||old?.venue||'TBA',network:old?.network||'TBA',headline:fights[0].a==='TBA'?'Fight card not yet announced':fights[0].division||'UFC event',colors:theme(fights[0],old),source:'https://www.ufcalendar.com/events/'+slug,feed:'UFCalendar',status,fights});
 }
 if(!events.length)throw Error('UFC calendar schema changed');
 return events;
}
type Boxer={born?:string;name?:string|{first?:string;last?:string;short?:string}};
type BoxingBout={boutId:number;date:string;boxers?:{boxerA?:Boxer;boxerB?:Boxer};status:string;result?:{winner?:string;methodOfVictory?:string;totalRounds?:number};weight?:{class?:string;lb?:string};scheduledRounds?:number;titles?:{org?:{name?:{abbreviation?:string;short?:string}}}[];location?:{venue?:string;locality?:string;country?:string}};
const boxer=(b?:Boxer)=>typeof b?.name==='string'?b.name:[b?.name?.first,b?.name?.last].filter(Boolean).join(' ')||b?.name?.short||'';
const methodNames:Record<string,string>={UD:'Unanimous decision',SD:'Split decision',MD:'Majority decision',KO:'KO',TKO:'TKO',RTD:'Retirement',DQ:'Disqualification',PTS:'Points',TD:'Technical decision'};
export function parseBoxing(raw:unknown,now=new Date()):Event[]{
 if(!Array.isArray(raw)||!raw.length||!raw.some((b:any)=>b?.boutId&&b?.boxers))throw Error('Invalid boxing dataset');
 const cutoff=new Date(now.getTime()-60*86400000).toISOString().slice(0,10),today=now.toISOString().slice(0,10);
 const events:Event[]=[];
 for(const b of raw as BoxingBout[]){
  if(!b.date||!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||b.date<cutoff||!['SCHEDULED','FINISHED'].includes(b.status)||(b.status==='SCHEDULED'&&b.date<today))continue;
  const a=boxer(b.boxers?.boxerA),o=boxer(b.boxers?.boxerB);if(!a||!o)continue;
  const old=existing('BOXING',{a,b:o},b.date);
  const f:Fight={...old?.fights[0],a,b:o,division:b.weight?.class||old?.fights[0].division,roundsScheduled:b.scheduledRounds||old?.fights[0].roundsScheduled,fighterA:{birthDate:b.boxers?.boxerA?.born,weight:b.weight?.lb?b.weight.lb+' lb division':undefined},fighterB:{birthDate:b.boxers?.boxerB?.born,weight:b.weight?.lb?b.weight.lb+' lb division':undefined}};
  const status=b.status==='FINISHED'?'finished':'scheduled';

  if(status==='finished'){
   const winner=b.result?.winner;
   f.winner=winner==='BOXER A'?a:winner==='BOXER B'?o:winner==='DRAW'?'Draw':winner==='NO CONTEST'?'No contest':undefined;
   if(b.result?.methodOfVictory)f.method=methodNames[b.result.methodOfVictory]||b.result.methodOfVictory;
   if(b.result?.totalRounds)f.round=b.result.totalRounds;
   if(old?.fights[0].winner&&normal(old.fights[0].winner)===normal(f.winner||''))f.score=old.fights[0].score;
  }
  const title=[...new Set((b.titles||[]).map(t=>t.org?.name?.abbreviation||t.org?.name?.short).filter(Boolean))].join(' · ');
  if((b.titles||[]).length)f.championship=f.championship||(title?title.replaceAll(' · ',' & ')+' '+(b.weight?.class||'world').toLowerCase()+' title':'World title');
  const location=[b.location?.venue,b.location?.locality,b.location?.country].filter(Boolean).join(' · ');
  events.push({id:old?.id||'openboxing-'+b.boutId,sport:'BOXING',name:old?.name||a.split(' ').at(-1)+' vs '+o.split(' ').at(-1),date:b.date,time:old?.time,timeLabel:old?.time?'Card start':undefined,venue:location||old?.venue||'TBA',network:old?.network||'TBA',headline:title?title+' · '+(b.weight?.class||'World title'):b.weight?.class||'Professional boxing',colors:theme(f,old),source:old?.source||'https://openboxing.org/api/',feed:old?.fights.length&&old.fights.length>1?'Open Boxing + published card':'Open Boxing',status,fights:[f,...(old?.fights.slice(1)||[])]});
 }
 return events;
}
export function mergeFeed(ufc:Event[]|undefined,boxing:Event[]|undefined){
 // A verified title-bout list supersedes matching snapshot bouts; non-title snapshot rows remain explicitly dated.
 const rawBoxes=boxing?[...boxing,...snapshot.filter(e=>e.sport==='BOXING'&&!boxing.some(b=>b.id===e.id||boutKey(b.fights[0])===boutKey(e.fights[0]))).map(e=>({...e,feed:'Initial snapshot'}))]:snapshot.filter(e=>e.sport==='BOXING').map(e=>({...e,feed:'Initial snapshot'}));
 const boxes=rawBoxes.map(e=>({...e,fights:[...e.fights]}));
 const nested=new Set<string>();for(const parent of boxes.filter(e=>e.fights.length>1)){for(let i=1;i<parent.fights.length;i++){const f=parent.fights[i];const match=boxes.find(e=>e.id!==parent.id&&e.date===parent.date&&boutKey(e.fights[0])===boutKey(f));if(match){parent.fights[i]={...f,...match.fights[0],section:f.section||match.fights[0].section,championship:f.championship||match.fights[0].championship,division:match.fights[0].division||f.division,roundsScheduled:match.fights[0].roundsScheduled||f.roundsScheduled,roundMinutes:match.fights[0].roundMinutes||f.roundMinutes};nested.add(match.id)}}}
 const mma=ufc||snapshot.filter(e=>e.sport==='UFC').map(e=>({...e,feed:'Initial snapshot'}));
 return [...mma,...boxes.filter(e=>!nested.has(e.id))].sort((a,b)=>a.date.localeCompare(b.date));
}
