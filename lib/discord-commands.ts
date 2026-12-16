export const discordCommands=[
 {name:'upcoming',description:'The next major UFC and boxing cards'},
 {name:'ufc',description:'Upcoming UFC fights'},
 {name:'boxing',description:'Upcoming major professional boxing fights'},
 {name:'tonight',description:'Fights taking place today (Central time)'},
 {name:'weekend',description:'Fight cards this weekend'},
 {name:'results',description:'Recent completed fights and results'},
 {name:'fightcard',description:'Find a fight card by fighter or event',options:[{type:3,name:'search',description:'Fighter or event name',required:true,max_length:80}]},
 {name:'live',description:'Current UFC round and clock when reported'},
 {name:'rankings',description:'Find a fighter in the FightRadar ranking directory',options:[{type:3,name:'fighter',description:'All or part of a fighter name',required:true,max_length:80}]},
 {name:'link',description:'Link your FightRadar account privately',options:[{type:3,name:'code',description:'One-time pairing code from your profile',required:true,min_length:16,max_length:16}]},
 {name:'website',description:'Open the FightRadar website'},
 {name:'help',description:'See the available FightRadar commands'}
].map(c=>({...c,type:1}));
export const discordEndpoint='https://fightradar-hq.spbgxrmpnk.chatgpt.site/api/discord';
export const discordInvite=(id:string)=>'https://discord.com/oauth2/authorize?client_id='+id+'&scope=bot%20applications.commands&permissions=0&integration_type=0';
export const fightRadarWebsite='https://bsborden96.github.io/FightRadar/';
