import {knownProfile,profileKey} from './profile-data';

type Pair=[string,string];
export type FighterPalette={colors:Pair;basis:'requested'|'fight kit'|'ring attire'|'country';source?:string;description:string};
const ufc2024='https://www.ufc.com/news/a-year-of-style-and-storytelling-ufc-venum-unrivaled-fight-kits';
const ufc333='https://www.ufc.com/news/step-ufc-333-ufc-store-unrivaled-fight-short-collection';
const records:Record<string,FighterPalette>={};
function add(name:string,colors:Pair,basis:FighterPalette['basis'],description:string,source?:string){records[profileKey(name)]={colors,basis,description,source};}
add('Paddy Pimblett',['#f04b58','#f5f5f2'],'requested','Red and white, as requested');
add("Sean O’Malley",['#f84bc9','#39bfff'],'requested','Pink and electric blue, as requested');
add('Conor McGregor',['#33b978','#f18e36'],'requested','Green and orange, as requested');
// The following are FightRadar interpretations, not a claim of exclusive or permanent athlete brand colors.
add('Ilia Topuria',['#ee5052','#efb849'],'fight kit','Red and gold bullfighting-inspired kit','https://www.venum.com/collections/ilia-topuria/products/ufc-adrenaline-by-venum-unrivaled-men-s-vale-tudo-short-ilia-topuria-red');
add('Max Holloway',['#ee5962','#4d9be9'],'fight kit','Hawaiian red, white and blue floral kit',ufc2024);
add('Justin Gaethje',['#dfe5eb','#424c58'],'fight kit','Monochrome patriotic kit',ufc2024);
add('Israel Adesanya',['#efbd48','#292c34'],'fight kit','Black and gold lightning kit',ufc2024);
add('Brandon Moreno',['#eb5157','#343640'],'fight kit','Red and black Aztec-inspired kit',ufc2024);
add('Jon Jones',['#edb64d','#e25459'],'fight kit','Red, black and gold lion kit',ufc2024);
add('Michael Chandler',['#e06161','#5b91cd'],'fight kit','American stars-and-bars kit',ufc2024);
add('Stipe Miocic',['#e96063','#e7e7ec'],'fight kit','Croatian red and white crest',ufc2024);
add('Charles Oliveira',['#48b876','#e2c54e'],'fight kit','Brazilian pride kit; flag-inspired color interpretation',ufc2024);
add('Alex Pereira',['#efaa47','#347e6c'],'fight kit','Pataxó heritage and leopard-inspired kit; interpreted palette','https://www.ufc.com/news/alex-pereiras-new-ufc-unrivaled-fight-shorts');
add('Leon Edwards',['#4ebd80','#f0d258'],'fight kit','Jamaican heritage-inspired kit',ufc2024);
add('Dricus Du Plessis',['#46b37f','#f1c84d'],'fight kit','South African flag-inspired kit',ufc2024);
add('Alexander Volkanovski',['#4cb877','#eac74d'],'fight kit','Australian green and yellow kit',ufc333);
add('Merab Dvalishvili',['#f0575b','#f5f4f1'],'fight kit','Georgian red and white cross kit',ufc333);
add('Petr Yan',['#6492e7','#e75a5e'],'fight kit','Russian national pride kit',ufc333);
add('Islam Makhachev',['#e3c14b','#46515c'],'fight kit','Mountain design with yellow trim','https://www.ufc.com/news/islam-makhachev-merab-dvalishvili-talk-about-their-custom-venum-shorts-ufc-311');
add('Zhang Weili',['#ec5050','#edbd4e'],'fight kit','Chinese red and gold dragon kit','https://row.venum.com/products/ufc-adrenaline-unrivaled-by-venum-weili-zhang-fightshort-red-yellow-black');
add('Weili Zhang',['#ec5050','#edbd4e'],'fight kit','Chinese red and gold dragon kit','https://row.venum.com/products/ufc-adrenaline-unrivaled-by-venum-weili-zhang-fightshort-red-yellow-black');
add('Tom Aspinall',['#5899e5','#f05b59'],'fight kit','British blue, red and white kit','https://www.venum.com/collections/ufc-adrenaline-unrivaled-by-venum/products/ufc-unrivaled-by-venum-tom-aspinal-men-s-fight-short-blue-red-white');
add('Valentina Shevchenko',['#50b987','#e1bf60'],'fight kit','Green Thai-inspired custom kit','https://www.venum.com/products/ufc-unrivaled-by-venum-green-valentina-shevchenko-vale-tudo-short');
add('Joshua Van',['#f34d54','#f1db77'],'fight kit','Red custom kit with heritage-inspired accent','https://www.venum.com/products/men-s-ufc-adrenaline-unrivaled-by-venum-red-josh-van-short-fit-fight-short');
add('Amanda Serrano',['#f15c66','#6cc7ec'],'ring attire','Red and sky blue Puerto Rican flag ring attire','https://www.irishtimes.com/sport/boxing/2023/02/06/amanda-serrano-ticks-a-major-box-as-she-sets-her-sights-on-katie-taylor/');
add('Devin Haney',['#c5cbd4','#444c57'],'ring attire','Silver and dark gray, inspired by documented ring attire','https://www.gettyimages.co.uk/detail/news-photo/devin-haney-walks-to-his-corner-between-rounds-against-ryan-news-photo/2149544378');
add('Ryan Garcia',['#f3f3ed','#9cb2c7'],'ring attire','White trunks with a neutral broadcast accent','https://www.gettyimages.co.uk/detail/news-photo/ryan-garcia-punches-devin-haney-during-their-wbc-super-news-photo/2149468419');
// Country/location colors are editorial approximations, never advertised as an athlete's own kit.
const countryColors:Record<string,Pair>={
 'united states':['#e65e68','#629ce3'],'united kingdom':['#e85c67','#729be1'],'england':['#e95962','#f2f2f4'],'scotland':['#639de5','#f4f6f7'],'northern ireland':['#e96069','#f1f1ef'],'ireland':['#41ba83','#f0a45a'],
 'australia':['#51b979','#edc44e'],'new zealand':['#bec8d2','#576574'],'brazil':['#42bf7b','#f2d351'],'mexico':['#44b981','#ed5867'],'puerto rico':['#ed5763','#72c3ef'],'canada':['#e8505f','#f1f2f4'],
 'france':['#5999ed','#f2676b'],'poland':['#e95168','#f2f4f5'],'russia':['#6599ed','#e96169'],'ukraine':['#509bea','#f5d452'],'serbia':['#e85e67','#618fe2'],'bosnia &amp; herzegovina':['#629be8','#f2d352'],'bosnia and herzegovina':['#629be8','#f2d352'],
 'japan':['#e85d69','#f2f3f3'],'south korea':['#ee6671','#679bec'],'philippines':['#649be5','#f3cb50'],'kazakhstan':['#53bcd4','#efcb57'],'uzbekistan':['#59bcdf','#5abe86'],'myanmar':['#e76166','#f2d058'],'angola':['#e76164','#f1c454'],
 'chile':['#6499e5','#ef6471'],'peru':['#e75e68','#f4f4f4'],'ecuador':['#eec84e','#5d9ee5'],'cuba':['#6c9cea','#eb5c63'],'denmark':['#df5d68','#f4f3f1'],'belgium':['#efc652','#e75f64'],'italy':['#49b87e','#e7666a'],'syria':['#62bd90','#ef606b'],'morocco':['#ed535c','#52ba83'],'sweden':['#599ee7','#f1ce52'],
 'china':['#ec5050','#edbd4e'],'georgia':['#f0575b','#f5f4f1'],'spain':['#ed575a','#efc248'],'south africa':['#46b37f','#f1c84d'],'nigeria':['#46be87','#ecf5ee'],'ghana':['#edc04b','#dc565c']
};
const nationalOverrides:Record<string,string>={
 adelaidaruiz:'mexico',leannacruz:'puerto rico',elisesoto:'puerto rico',miaellis:'united states',nickball:'england',smillasundell:'sweden',nassourdineimavov:'france',kennedynzechukwu:'nigeria',
 // Additional stars not yet part of the initial roster; these are editorial country-based looks.
 caneloalvarez:'mexico',saulalvarez:'mexico',oleksandrusyk:'ukraine',tysonfury:'united kingdom',anthonyjoshua:'united kingdom',terencecrawford:'united states',gervontadavis:'united states',naoyainoue:'japan',shakurstevenson:'united states',dmitrybivol:'russia',arturbeterbiev:'russia',jaronennis:'united states',teofimolopez:'united states',deontaywilder:'united states',vasyllomachenko:'ukraine',khabibnurmagomedov:'russia',khamzatchimaev:'united arab emirates'
};
export function fighterPalette(name:string):FighterPalette|undefined{
 const key=profileKey(name);if(records[key])return records[key];
 const p=knownProfile(name);const country=nationalOverrides[key]||p?.country?.split(',').at(-1)?.trim().toLowerCase();
 if(country&&countryColors[country])return {colors:countryColors[country],basis:'country',source:p?.page,description:country.replace(/\b\w/g,x=>x.toUpperCase())+'-inspired editorial colors'};
}
const generic=['#de6476','#dab050','#58aadd','#61b994','#ad83e6','#e18b53','#deb9ce','#56b7c5','#b4d75d','#8f9ee4','#ef846d','#aec5d5'];
const hash=(n:string)=>{let h=0;for(const c of profileKey(n))h=(h*31+c.charCodeAt(0))>>>0;return h%generic.length};
const personal=(p?:FighterPalette)=>p&&p.basis!=='country';
export function matchupColors(a:string,b:string,fallback?:Pair):Pair{
 const A=fighterPalette(a),B=fighterPalette(b);
 // Explicit design preferences take precedence over sourced or editorial palettes.
 if(A?.basis==='requested')return A.colors;if(B?.basis==='requested')return B.colors;
 // A documented main-event athlete's look is used in full; if both have one, main athlete takes priority.
 if(personal(A))return A!.colors;if(personal(B))return B!.colors;
 if(A&&B){return A.colors[0]===B.colors[0]?A.colors:[A.colors[0],B.colors[0]];}
 if(A)return A.colors;if(B)return B.colors;
 if(a==='TBA'&&b==='TBA')return fallback||['#b9f45d','#51b6a5'];
 const x=hash(a),y=hash(b);return [generic[x],generic[y===x?(y+5)%generic.length:y]];
}
export const signaturePaletteCount=Object.keys(records).length-1; // Zhang Weili and Weili Zhang are aliases.
