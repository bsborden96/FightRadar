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
 {name:'subscribe',description:'Turn fight announcements, results and reminders on or off in this server channel',default_member_permissions:'32',options:[{type:5,name:'enabled',description:'Enable channel alerts',required:true},{type:3,name:'sport',description:'Which fights to follow',choices:[{name:'All fights',value:'ALL'},{name:'UFC',value:'UFC'},{name:'Boxing',value:'BOXING'}]}]},
 {name:'myalerts',description:'Opt in or out of private alerts for your favorite fighters',options:[{type:5,name:'enabled',description:'Enable favorite fighter DMs',required:true}]},
 {name:'follow',description:'Add or remove a fighter from your FightRadar favorites',options:[{type:3,name:'fighter',description:'Exact fighter name',required:true,max_length:80},{type:5,name:'enabled',description:'Follow or unfollow',required:true}]},
 {name:'score',description:'Save a round to your public FightRadar fan scorecard',options:[{type:3,name:'fight',description:'Fighter or full matchup',required:true,max_length:80},{type:4,name:'round',description:'Round number',required:true,min_value:1,max_value:15},{type:3,name:'winner',description:'Exact winning fighter name, or draw',required:true,max_length:80},{type:4,name:'other_points',description:'Points for the other fighter (10 for draw)',required:true,min_value:5,max_value:10}]},
 {name:'scorecard',description:'View your saved FightRadar scorecard privately',options:[{type:3,name:'fight',description:'Fighter or full matchup',required:true,max_length:80}]},
 {name:'website',description:'Open the FightRadar website'},
 {name:'help',description:'See the available FightRadar commands'}
].map(c=>({...c,type:1}));
export const discordEndpoint='https://fightradar-hq.spbgxrmpnk.chatgpt.site/api/discord';
export const discordInvite=(id:string)=>'https://discord.com/oauth2/authorize?client_id='+id+'&scope=bot%20applications.commands&permissions=19456&integration_type=0';
export const fightRadarWebsite='https://bsborden96.github.io/FightRadar/';
