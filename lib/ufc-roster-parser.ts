export const rosterSource='https://en.wikipedia.org/wiki/List_of_current_UFC_fighters';
export type RosterFighter={name:string;record?:string;noContests?:number;nickname?:string;height?:string;page?:string;photo?:string};
const clean=(s:string)=>s.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi,'').replace(/<[^>]*>/g,'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(?:nbsp|amp|quot|apos|lt|gt);/g,x=>({'&nbsp;':' ','&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'}[x]||x)).replace(/\s+/g,' ').trim();
const key=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
const valid=(s:string)=>s.length>=3&&s.length<=85&&/^[\p{L}\p{M}\p{N} .’'\-]+$/u.test(s)&&!/^tba|^to be |^unknown/i.test(s);
function record(s:string){const m=s.match(/^(\d+)\s*[-–—]\s*(\d+)(?:\s*[-–—]\s*(\d+))?(?:\s*\((\d+)\s*NC\))?$/i);return m?{record:[m[1],m[2],m[3]||'0'].join('-'),...(m[4]?{noContests:Number(m[4])}:{})}:{}}
export function parseRoster(html:string):RosterFighter[]{
 const map=new Map<string,RosterFighter>();
 for(const table of html.matchAll(/<table\b[^>]*class="[^"]*wikitable[^"]*"[^>]*>[\s\S]*?<\/table>/gi)){
  const rows=[...table[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x=>clean(x[1])));
  const head=rows[0]||[],name=head.indexOf('Name'),rec=head.indexOf('MMA record'),nick=head.indexOf('Nickname'),height=head.indexOf('Ht.');
  if(name<0||rec<0||(!head.includes('Age')&&!head.includes('Status / next fight / Info')))continue;
  for(const cells of rows.slice(1)){
   if(cells.length!==head.length)continue;
   const n=cells[name].replace(/\s*\([^)]*\)\s*$/,'').replace(/\s*[*†‡]+\s*$/,'').trim();
   if(!valid(n))continue;
   const h=cells[height]?.match(/(\d+)\s*ft\s*(\d+)\s*in/);
   map.set(key(n),{name:n,...record(cells[rec]),...(cells[nick]?{nickname:cells[nick]}:{}),...(h?{height:h[1]+'′ '+h[2]+'″'}:{})});
  }
 }
 return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function parseOfficialSearch(html:string):RosterFighter[]{
 const rows:RosterFighter[]=[];
 for(const part of html.split('class="c-listing-athlete-flipcard white"').slice(1)){
  const name=clean(part.match(/class="c-listing-athlete__name"[^>]*>([\s\S]*?)<\/span>/)?.[1]||'');
  const href=part.match(/href="(\/athlete\/[a-z0-9-]+)"/i)?.[1];
  if(!valid(name)||!href)continue;
  const rec=clean(part.match(/class="c-listing-athlete__record"[^>]*>([\s\S]*?)<\/span>/)?.[1]||'').replace(/\s*\(W-L-D\)/,'');
  const photo=part.match(/<img\b[^>]*src="(https:\/\/(?:www\.)?ufc\.com\/images\/[^"]+)"/i)?.[1]?.replace(/&amp;/g,'&').replace('https://ufc.com/','https://www.ufc.com/');
  rows.push({name,page:'https://www.ufc.com'+href,...record(rec),...(photo?{photo}:{})});
 }
 return rows;
}
