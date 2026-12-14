export type CareerRecord={wins:number;losses:number;draws:number;nc?:number;total:number;rate:number;record:string};
export function parseCareer(record?:string,noContests?:number):CareerRecord|undefined{
 if(!record)return;
 const m=record.trim().match(/^(\d+)\s*[-–—]\s*(\d+)\s*[-–—]\s*(\d+)(?:\s*[-–—]\s*(\d+)|\s*\(?\s*(\d+)\s*(?:NC|no contests?)\s*\)?)?(?:\s*\(W-L-D\))?$/i);
 if(!m)return; const [wins,losses,draws]=m.slice(1,4).map(Number);const suffix=m[4]??m[5];const nc=suffix!==undefined?Number(suffix):noContests;
 if([wins,losses,draws,nc??0].some(x=>!Number.isInteger(x)||x<0||x>500))return;
 const decided=wins+losses+draws;return {wins,losses,draws,nc,total:decided+(nc??0),rate:decided?Math.round(wins/decided*1000)/10:0,record:[wins,losses,draws].join('-')};
}
export const validCount=(n:unknown,max=500):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=max;
