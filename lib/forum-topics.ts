// Stable discussion identifiers; existing general, fight and live room IDs remain unchanged.
export const forumTopics=[
 {id:'general',name:'General',description:'Introduce yourself and talk combat sports.'},
 {id:'topic:ufc',name:'UFC & MMA',description:'Events, fighters and everything inside the octagon.'},
 {id:'topic:boxing',name:'Boxing',description:'Title fights, prospects and the sweet science.'},
 {id:'topic:predictions',name:'Predictions',description:'Fight picks, breakdowns and matchup predictions.'},
 {id:'topic:rankings',name:'Rankings & matchups',description:'Pound-for-pound debates and fights to make.'},
 {id:'topic:scoring',name:'Scoring & judging',description:'Discuss rounds, scorecards and decisions.'},
 {id:'topic:news',name:'Fight news',description:'Announcements, interviews and fight-week news.'},
] as const;
export const isForumTopic=(id:string)=>forumTopics.some(t=>t.id===id);
