const pick=a=>a[Math.floor(Math.random()*a.length)];
const weightedPick=list=>{let roll=Math.random()*list.reduce((n,x)=>n+Math.pow(Math.max(.1,x.score),.65),0);return list.find(x=>(roll-=Math.pow(Math.max(.1,x.score),1.25))<=0)||list[0]};
const alive=p=>p.status==="active";
export const playersOnTribe=(g,id)=>g.cast.filter(p=>alive(p)&&p.team===id);
export const activeTribes=g=>g.tribes.filter(t=>playersOnTribe(g,t.id).length);
export function startSeason(s){
 const tribes=s.teams.slice(0,+s.settings.tribes).map(t=>({id:t.id,name:t.name,color:t.color1||t.color||"#55735a",color1:t.color1||t.color||"#55735a",color2:t.color2||"#303030",gradient:!!t.gradient}));
 const cast=s.cast.map(p=>({...p,stats:[...(p.stats||[5,5,5,5,5,5,5])],status:"active"}));
 s.game={episode:1,stage:"contestants",seasonTitle:s.settings.title||"Survivor",logo:s.settings.logo||"",tribes,cast,alliances:s.alliances.map((a,i)=>({...a,id:"a"+i,status:a.status||"Solid",strength:a.strength||"Moderate",leaderId:(a.members||[]).length<=2?null:a.leaderId||null,secret:!!a.secret,enemyAllianceIds:[...(a.enemyAllianceIds||[])],everMembers:[...(a.members||[])],formedEpisode:1,loyalty:Object.fromEntries((a.members||[]).map(id=>[id,Number((a.loyalty||{})[id]??65)])),betrayals:[],decisionHistory:[]})),allianceHistory:[],mergeAt:+s.settings.mergeAt,merged:false,challenge:null,eventTribes:[],eventIndex:0,losers:[],tribalIndex:0,tribal:null,history:[],winner:null};
 prepare(s);
}
function prepare(s){
 const g=s.game;
 if(!g.merged&&g.cast.filter(alive).length<=g.mergeAt){g.merged=true;const t=s.teams[+s.settings.tribes];g.tribes=[{id:"merge",name:t?.name||"Merge Tribe",color:t?.color1||t?.color||"#a18b53",color1:t?.color1||t?.color||"#a18b53",color2:t?.color2||"#303030",gradient:!!t?.gradient}];g.cast.filter(alive).forEach(p=>p.team="merge")}
 g.stage="contestants";g.challenge=null;g.eventTribes=activeTribes(g).map(t=>({tribeId:t.id,events:[],confessionals:[]}));g.eventIndex=0;g.losers=[];g.tribalIndex=0;g.tribal=null;
}
const rel=(s,a,b)=>({"Ride or die":3,"Close friend":2,"Friend":1,"Trust":1,"Neutral":0,"Distrust":-1,"Enemies":-3}[s.relationships[[a.id,b.id].sort().join("|")]]??0);
const allianceLoyalty=(a,id)=>Math.max(0,Math.min(100,Number((a.loyalty||{})[id]??65)));
function allianceRelAverage(s,p,members){const others=members.filter(id=>id!==p.id).map(id=>s.game.cast.find(q=>q.id===id)).filter(Boolean);return others.length?others.reduce((sum,q)=>sum+rel(s,p,q),0)/others.length:0}
function enforceRivalDisjointness(g){const byId=new Map(g.alliances.map(a=>[a.id,a]));g.alliances.forEach(a=>{a.enemyAllianceIds=(a.enemyAllianceIds||[]).filter(id=>{const rival=byId.get(id);if(!rival||rival===a||rival.status==="Dissolved"||rival.status==="Disbanded")return false;const shared=(a.members||[]).some(pid=>(rival.members||[]).includes(pid));if(shared){rival.enemyAllianceIds=(rival.enemyAllianceIds||[]).filter(x=>x!==a.id);return false;}return true;});});}
function adjustAllianceLoyalty(s,a){a.loyalty=a.loyalty||{};(a.members||[]).forEach(id=>{const p=s.game.cast.find(x=>x.id===id);if(!p)return;const avg=allianceRelAverage(s,p,a.members);a.loyalty[id]=Math.max(5,Math.min(100,allianceLoyalty(a,id)+avg*5+(Math.random()<.12?(Math.random()*6-3):0)))});}
export function runChallenge(s){
 const g=s.game,types=[
 {name:"Hold Your Ground",description:"Castaways cling to narrow poles above the water. The last tribe still holding on wins.",w:[.15,.65,.2,0,0,0,0]},
 {name:"The Heavy Haul",description:"Tribes carry heavy crates through an obstacle course before solving a puzzle.",w:[.45,.25,.2,.1,0,0,0]},
 {name:"Memory Lane",description:"Castaways study a sequence of symbols, then recreate it accurately under pressure.",w:[0,.05,.35,.1,0,0,.5]},
 {name:"All Hands on Deck",description:"The tribe navigates a balance course while keeping everyone in sync.",w:[.15,.3,.1,.4,0,0,.05]},
 {name:"The Final Lock",description:"A physical relay ends with a complicated combination puzzle. Every stage matters.",w:[.25,.15,.35,.05,0,0,.2]}];
 const c=pick(types);
 if(g.merged){
  const scores=g.cast.filter(alive).map(p=>({playerId:p.id,score:c.w.reduce((n,w,i)=>n+w*(+p.stats[i]||5),0 )*(.48+Math.random()*1.04)})).sort((a,b)=>b.score-a.score);
  const winner=weightedPick(scores);g.challenge={name:c.name,description:c.description,stats:c.w.map((w,i)=>w>0?["Physical","Endurance","Strategy","Social","Loyalty","Threat","Intuition"][i]:null).filter(Boolean),individual:true,winner:winner.playerId,results:scores};g.losers=["merge"];
 }else{
  const scores=activeTribes(g).map(t=>{const ps=playersOnTribe(g,t.id),avg=c.w.reduce((n,w,i)=>n+w*ps.reduce((a,p)=>a+(+p.stats[i]||5),0)/Math.max(1,ps.length),0),bond=ps.length>1?ps.reduce((n,p)=>n+ps.reduce((a,q)=>a+(p.id===q.id?0:rel(s,p,q)),0),0)/(ps.length*(ps.length-1)):0;const streak=(g.history||[]).filter(h=>h.type==="Immunity"&&!(Array.isArray(h.winner)?h.winner.includes(t.id):h.winner===t.id)).slice(-3).length;return {tribeId:t.id,score:avg*(1+bond*.018)*(1+Math.min(.30,streak*.10))*(.40+Math.random()*1.20)}}).sort((a,b)=>b.score-a.score);
  const winners=scores.slice(0,Math.max(0,scores.length-1)).map(x=>x.tribeId);g.challenge={name:c.name,description:c.description,stats:c.w.map((w,i)=>w>0?["Physical","Endurance","Strategy","Social","Loyalty","Threat","Intuition"][i]:null).filter(Boolean),winner:winners[0],winners,results:scores};g.losers=scores.filter(x=>!winners.includes(x.tribeId)).map(x=>x.tribeId);
 }
 g.stage="immunity";g.history.push({episode:g.episode,type:"Immunity",winner:g.challenge.winners||g.challenge.winner});
}
const eventTypes=[
 ["Camp Life","A shelter disagreement","A disagreement over the shelter leaves the tribe a little divided.","rel",-1],
 ["Camp Life","A productive afternoon","The tribe works together and gets the camp in order.","social",1],
 ["Strategy","An unexpected conversation","A quiet conversation gives one castaway a clearer picture of the tribe.","intuition",1],
 ["Strategy","Whispers by the water","A possible voting plan begins to take shape around camp.","strategy",1],
 ["Relationships","A bond gets stronger","Two castaways spend time together and build trust.","rel",1],
 ["Relationships","A clash of personalities","Two castaways struggle to see eye to eye.","rel",-1],
 ["Challenge Prep","A training session","The tribe practises together and feels more prepared for the next challenge.","endurance",1]
];
export function generateEvents(s,tribeId){
 const g=s.game,ps=playersOnTribe(g,tribeId),entry=g.eventTribes.find(x=>x.tribeId===tribeId);if(!entry||entry.events.length)return;
 const count=Math.min(3,Math.max(1,Math.ceil(ps.length/5)));
 for(let i=0;i<count;i++){const e=pick(eventTypes),p=pick(ps),q=pick(ps.filter(x=>x.id!==p.id));entry.events.push({category:e[0],title:e[1],description:e[2],actor:p.id});if(e[3]==="rel"&&q){const key=[p.id,q.id].sort().join("|"),order=["Enemies","Distrust","Neutral","Trust","Friend","Close friend","Ride or die"],idx=order.indexOf(s.relationships[key]||"Neutral");s.relationships[key]=order[Math.max(0,Math.min(6,idx+e[4]))]}else{const ix={social:3,intuition:6,strategy:2,endurance:1}[e[3]];if(ix!==undefined)p.stats[ix]=Math.max(1,Math.min(10,(+p.stats[ix]||5)+e[4]))}}
 if(ps.length>=3&&Math.random()<.38){
  // Alliances are formed through trust, strategic compatibility and shared positioning—not a random membership roll.
  const existing=g.alliances.filter(a=>a.status!=="Dissolved"&&a.status!=="Disbanded"&&(a.members||[]).filter(id=>ps.some(p=>p.id===id)).length>=2);
  const seedPool=ps.filter(p=>g.alliances.filter(a=>(a.members||[]).includes(p.id)&&a.status!=="Dissolved"&&a.status!=="Disbanded").length<2);
  if(seedPool.length>=2){
   const seed=pick(seedPool);
   const candidates=seedPool.filter(p=>p.id!==seed.id).map(p=>{
    const sharedThreat= Math.max(0,(+seed.stats[5]||5)-(+p.stats[5]||5));
    const friendship=rel(s,seed,p);
    const compatibility=(+p.stats[3]||5)*.22+(+p.stats[2]||5)*.18+(+p.stats[4]||5)*.12;
    const overlap=g.alliances.filter(a=>(a.members||[]).includes(seed.id)&&(a.members||[]).includes(p.id)&&a.status!=="Dissolved").length;
    return {p,score:friendship*2.8+compatibility+sharedThreat*.18+Math.random()*2.5-overlap*4};
   }).sort((a,b)=>b.score-a.score);
   const recruitPool=candidates.filter(x=>x.score>-1.5);
   if(recruitPool.length){
    const size=Math.min(recruitPool.length+1,Math.random()<.48?2:Math.random()<.72?3:Math.max(2,Math.ceil(ps.length*.52)));
    const members=[seed,...recruitPool.slice(0,size-1).map(x=>x.p)];
    const duplicate=g.alliances.some(a=>a.status!=="Dissolved"&&a.status!=="Disbanded"&&a.members.length===members.length&&a.members.every(id=>members.some(p=>p.id===id)));
    if(!duplicate){
     const rival=existing.find(a=>(a.members||[]).some(id=>ps.some(p=>p.id===id))&&!members.some(p=>(a.members||[]).includes(p.id)));
     const counter=!!rival&&Math.random()<.38,secret=Math.random()<.32;
     const kind=members.length===2?"Duo":members.length>=Math.ceil(ps.length*.5)?"Majority":"Alliance";
     const leader=members.slice().sort((a,b)=>((+b.stats[2]||5)+(+b.stats[3]||5)+(+b.stats[6]||5))-((+a.stats[2]||5)+(+a.stats[3]||5)+(+a.stats[6]||5)))[0];
     const loyalty=Object.fromEntries(members.map(p=>{const trust=members.filter(q=>q.id!==p.id).reduce((n,q)=>n+rel(s,p,q),0);const value=Math.round(58+trust*9+(+p.stats[3]||5)*2+(+p.stats[4]||5));return [p.id,Math.max(25,Math.min(95,value))]}));
     const sharedTarget=ps.filter(p=>!members.includes(p)).sort((a,b)=>((+b.stats[5]||5)-(+a.stats[5]||5)))[0];
     const alliance={id:"a"+Date.now()+"-"+Math.random().toString(36).slice(2,7),name:kind==="Duo"?members.map(p=>p.name.split(" ")[0]).join(" & "):"The "+pick(["Inner Circle","Numbers Game","Final Four","Quiet Majority","New Order","Three's Company","Majority Rules"]),members:members.map(p=>p.id),strengths:Object.fromEntries(members.map(p=>[p.id,loyalty[p.id]>=78?"Core":"Strong"])),status:"Forming",strength:members.length>=Math.ceil(ps.length*.5)?"Strong":"Moderate",leaderId:members.length<=2?null:Math.random()<.24?null:leader.id,secret,type:counter?"Counter-alliance":kind,enemyAllianceIds:counter?[rival.id]:[],formedEpisode:g.episode,loyalty,betrayals:[],decisionHistory:[{episode:g.episode,type:"Formed",reason:members.some(p=>rel(s,seed,p)>=2)?"Built around close relationships":"Formed for shared strategic positioning",targetId:sharedTarget?.id||null}]};
     g.alliances.push(alliance);alliance.everMembers=[...alliance.members];
     if(counter){rival.enemyAllianceIds=rival.enemyAllianceIds||[];if(!rival.enemyAllianceIds.includes(alliance.id))rival.enemyAllianceIds.push(alliance.id)}
     // A player can maintain overlapping connections, but cannot belong to more than two formal groups.
    }
   }
  }
 }
 const localAlliances=g.alliances.filter(a=>(a.members||[]).some(id=>ps.some(p=>p.id===id))&&a.status!=="Dissolved");
 if(localAlliances.length){localAlliances.forEach(a=>adjustAllianceLoyalty(s,a));const a=pick(localAlliances),members=a.members.filter(id=>ps.some(p=>p.id===id));if(members.length>=2){
  if(a.status==="Forming")a.status="Solid";
  const candidate=members.map(id=>({id,p:g.cast.find(x=>x.id===id),loyalty:allianceLoyalty(a,id)})).sort((x,y)=>x.loyalty-y.loyalty)[0];
  const poorRelationships=candidate&&allianceRelAverage(s,candidate.p,members)<-.4;
  const defectionChance=poorRelationships?Math.max(.12,.42-candidate.loyalty/250):Math.max(.025,.16-candidate.loyalty/500);
  if(candidate&&Math.random()<defectionChance){a.status="Fracturing";a.betrayals=a.betrayals||[];a.betrayals.push({episode:g.episode,playerId:candidate.id,reason:poorRelationships?"Low relationship trust within alliance":"Strategic disloyalty"});a.members=a.members.filter(x=>x!==candidate.id);if(a.leaderId===candidate.id)a.leaderId=a.members.length<=2?null:a.members[0]||null;if(a.members.length<2)a.status="Dissolved";a.loyalty[candidate.id]=Math.max(0,a.loyalty[candidate.id]-25)}
  else a.status="Solid";
 }}
 enforceRivalDisjointness(g);
 entry.confessionals=ps.map(p=>{const other=ps.find(q=>q.id!==p.id&&rel(s,p,q)!==0);return {playerId:p.id,quote:other?(rel(s,p,other)>0?"I feel like "+(other.name||"they")+" and I are starting to trust each other. That could be important.":"I'm not completely sure where "+(other.name||"they")+" stands with me, and I don't love that."):"I'm keeping my options open. It's still early, and I don't want to show all my cards."}});
}
function createTribal(s){
 const g=s.game,id=g.losers[g.tribalIndex];if(!id){finishEpisode(s);return}
 const ps=playersOnTribe(g,id),immune=g.challenge?.individual?g.challenge.winner:null,eligible=ps.filter(p=>p.id!==immune);
 if(eligible.length<=1){const sole=eligible[0];if(sole){sole.status="eliminated";g.history.push({episode:g.episode,type:"Elimination",playerId:sole.id,tribeId:id});}g.tribalIndex++;g.tribal=null;if(g.tribalIndex<g.losers.length)createTribal(s);else finishEpisode(s);return}
 const groups=g.alliances.map(a=>({a,m:ps.filter(p=>(a.members||[]).includes(p.id)),strength:a.strength||"Moderate"})).filter(x=>x.m.length>=2&&x.a.status!=="Dissolved");
 const pickTarget=(options,voter,exclude=[])=>{let pool=options.filter(p=>!exclude.includes(p.id));if(!pool.length)pool=options;const enemies=voter?pool.filter(p=>rel(s,voter,p)<0):[];if(enemies.length&&Math.random()<.48)pool=enemies;return pick(pool)};
 const plans=[];
 groups.forEach(group=>{const members=group.m.filter(p=>eligible.includes(p));if(members.length<2)return;const outsiders=eligible.filter(p=>!members.includes(p));let target;if(outsiders.length&&Math.random()<.78)target=pickTarget(outsiders,members[0]);else if(Math.random()<.2)target=pick(members);else target=pickTarget(eligible,members[0]);if(target)plans.push({alliance:group.a,memberIds:members.map(p=>p.id),targetId:target.id})});
 const planByVoter=new Map();plans.forEach(plan=>plan.memberIds.forEach(id=>planByVoter.set(id,plan)));
 const defaultTarget=pickTarget(eligible,null);
 const votes=ps.flatMap(v=>{const options=eligible.filter(p=>p.id!==v.id);if(!options.length)return [];const own=groups.filter(x=>x.m.some(p=>p.id===v.id)).sort((a,b)=>b.m.length-a.m.length)[0];let target=defaultTarget;
 if(own){const plan=planByVoter.get(v.id),memberLoyalty=allianceLoyalty(own.a,v.id)/100,relationshipFit=allianceRelAverage(s,v,own.m),targetPlayer=plan?eligible.find(p=>p.id===plan.targetId):null,targetRel=targetPlayer?rel(s,v,targetPlayer):0,loyaltyChance=Math.max(.08,Math.min(.96,memberLoyalty+relationshipFit*.09-targetRel*.10));if(plan&&Math.random()<loyaltyChance)target=eligible.find(p=>p.id===plan.targetId)||pickTarget(options,v);else if(plan){own.a.betrayals=own.a.betrayals||[];own.a.betrayals.push({episode:g.episode,playerId:v.id,reason:"Voted against alliance plan"});target=pickTarget(options,v,[plan.targetId])}if(!target||target.id===v.id||!options.includes(target))target=pickTarget(options,v)}
 else if(Math.random()<.4){const friend=groups.find(x=>x.m.some(p=>rel(s,v,p)>0));const plan=friend&&planByVoter.get(friend.m[0].id);if(plan)target=eligible.find(p=>p.id===plan.targetId)||target}
 if(!target||target.id===v.id)target=pick(options);return [{voterId:v.id,targetId:target.id}] }).sort(()=>Math.random()-.5);
 const dominant=groups.slice().sort((a,b)=>b.m.length-a.m.length)[0];
 if(dominant&&dominant.m.length>=Math.ceil(ps.length*.55)&&Math.random()<.16){const targets=eligible.filter(p=>!dominant.m.includes(p));if(targets.length>=2){const splitTarget=pick(targets);dominant.m.slice(0,Math.max(1,Math.floor(dominant.m.length/3))).forEach(member=>{const ballot=votes.find(x=>x.voterId===member.id);if(ballot)ballot.targetId=splitTarget.id})}}
 groups.forEach(group=>{const plan=plans.find(x=>x.alliance===group.a);if(!plan)return;group.a.decisionHistory=group.a.decisionHistory||[];group.a.decisionHistory.push({episode:g.episode,targetId:plan.targetId,memberVotes:group.m.map(p=>({playerId:p.id,targetId:votes.find(v=>v.voterId===p.id)?.targetId})),type:"Voting plan"});group.m.forEach(p=>{const ballot=votes.find(v=>v.voterId===p.id);if(!ballot)return;const loyalty=allianceLoyalty(group.a,p.id);group.a.loyalty[p.id]=Math.max(5,Math.min(100,loyalty+(ballot.targetId===plan.targetId?4:-12)));if(ballot.targetId!==plan.targetId){group.a.betrayals=group.a.betrayals||[];group.a.betrayals.push({episode:g.episode,playerId:p.id,reason:"Broke from alliance voting plan"})}});});
 const counts={};votes.forEach(v=>counts[v.targetId]=(counts[v.targetId]||0)+1);
 const plansOut=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([targetId])=>{const ids=votes.filter(v=>v.targetId===targetId).map(v=>v.voterId),alliance=groups.find(x=>ids.filter(id=>x.m.some(p=>p.id===id)).length>=2)?.a,leader=ps.filter(p=>ids.includes(p.id)).sort((x,y)=>(+y.stats[2]||5)-(+x.stats[2]||5))[0];return {targetId,voters:ids,allianceId:alliance?.id||null,leaderId:leader?.id,reason:alliance?"Alliance members coordinated, although not every member necessarily followed.":"Independent votes, shifting loyalties, or a split plan shaped this target."}});
 const swing=ps.filter(p=>groups.filter(a=>a.m.some(x=>x.id===p.id)).length!==1||Math.random()<.2).slice(0,4).map(p=>({playerId:p.id,note:groups.filter(a=>a.m.some(x=>x.id===p.id)).length>1?"They are connected to multiple groups and could swing between plans.":groups.some(a=>a.m.some(x=>rel(s,p,x)>0))?"They may be influenced by personal bonds outside their alliance.":"Their vote is not firmly committed and could shift."}));
 g.tribal={tribeId:id,votes,counts,revealed:0,plans:plansOut,swing};g.stage="tribal";
}
function finaleScore(p){return (+p.stats[2]||5)*1.3+(+p.stats[3]||5)*1.4+(+p.stats[6]||5)*.8+(+p.stats[5]||5)*.25}
function beginFinale(s){
 const g=s.game;g.allianceHistory?.forEach(a=>{a.finaleStatus=a.status||"Active";a.finaleMemberStatus={};(a.everMembers||[]).forEach(id=>{const p=g.cast.find(x=>x.id===id),inAlliance=(a.members||[]).includes(id);a.finaleMemberStatus[id]=!p||p.status==="eliminated"?"Eliminated":inAlliance?(a.status==="Dissolved"?"Left":"In at finale"):"Out"});a.episodes=a.episodes||[];if(!a.episodes.some(ep=>ep.episode==="FINALE"))a.episodes.push({episode:"FINALE",status:a.finaleStatus,activeMembers:(a.members||[]).filter(id=>g.cast.some(p=>p.id===id&&p.status==="active")),memberStatus:{...(a.finaleMemberStatus||{})}})});
 g.finalists=g.cast.filter(alive).sort((a,b)=>finaleScore(b)-finaleScore(a));
 const eliminatedChronology=g.history.filter(h=>h.type==="Elimination").map(h=>h.playerId);const jurySize=Math.max(0,Number(s.settings.jurySize??7));g.jury=eliminatedChronology.slice().reverse().map(id=>g.cast.find(p=>p.id===id)).filter(Boolean).slice(0,jurySize);
 const prompts=["What was your biggest move, and why should we respect it?","How did you adapt when your plans fell apart?","Who did you betray, and was it worth it?","What was your strongest social connection?","What do you think your biggest weakness was?","How did you make decisions under pressure?","What moment best represents your game?","Why do you deserve to win?"];
 g.questions=g.jury.map(j=>{
  const answers=g.finalists.map(f=>({finalistId:f.id,text:"I tried to stay adaptable, build relationships, and make decisions that moved my game forward. Not every move worked, but I owned those choices and kept working toward the end."}));
  return {jurorId:j.id,question:pick(prompts),answers};
 });
 g.speeches=g.finalists.map(f=>({finalistId:f.id,text:"I came into this game wanting to prove I could play my own game. I built relationships, made difficult decisions, and adapted when things changed. I know my journey wasn't perfect, but I stayed committed and earned my place here. I hope my game speaks for itself, and I'd be grateful for your vote."}));
 g.juryVotes=g.jury.map(j=>{
  const scores=g.finalists.map(f=>{
   const relation=s.relationships[[j.id,f.id].sort().join("|")];
   const relScore={"Ride or die":10,"Close friend":7,"Friend":4,"Trust":4,"Neutral":0,"Distrust":-2,"Enemies":-10}[relation]||0;
   const alliance=g.alliances.filter(a=>(a.members||[]).includes(j.id)&&(a.members||[]).includes(f.id)&&a.status!=="Dissolved"&&a.status!=="Disbanded").length*4;
   return {id:f.id,score:finaleScore(f)*.45+alliance+relScore+Math.random()*18};
  });
  return {jurorId:j.id,targetId:weightedPick(scores).id};
 }).sort(()=>Math.random()-.5);
 g.voteReveal=0;g.voteCounts={};g.juryVotes.forEach(v=>g.voteCounts[v.targetId]=(g.voteCounts[v.targetId]||0)+1);
 g.voteCountsRevealed={};const finalistRanks=[...g.finalists].sort((a,b)=>(g.voteCounts[b.id]||0)-(g.voteCounts[a.id]||0)||finaleScore(b)-finaleScore(a));const eliminatedOrder=g.history.filter(h=>h.type==="Elimination").map(h=>h.playerId).reverse();const eliminatedRanks=eliminatedOrder.map(id=>g.cast.find(p=>p.id===id)).filter(p=>p&&!finalistRanks.includes(p));const remaining=g.cast.filter(p=>!finalistRanks.includes(p)&&!eliminatedRanks.includes(p));g.rankings=[...finalistRanks,...eliminatedRanks,...remaining];
 g.winner=finalistRanks[0]?.id;g.stage="finalists";
}
function snapshotAllianceEpisode(g){g.allianceHistory=g.allianceHistory||[];const episode=g.episode,immuneIds=new Set();const immunities=g.history.filter(h=>h.episode===episode&&h.type==="Immunity");immunities.forEach(h=>{const val=h.winner;if(Array.isArray(val)){val.forEach(tribeId=>g.cast.filter(p=>p.team===tribeId&&p.status==="active").forEach(p=>immuneIds.add(p.id)))}else if(typeof val==="string")immuneIds.add(val)});g.alliances.forEach(a=>{if(!g.allianceHistory.some(x=>x.id===a.id)){g.allianceHistory.push({id:a.id,name:a.name,type:a.type,secret:a.secret,status:a.status,everMembers:[...(a.everMembers||a.members||[])],formedEpisode:a.formedEpisode||1,episodes:[]})}});g.allianceHistory.forEach(a=>{const live=g.alliances.find(x=>x.id===a.id);if(live){a.name=live.name;a.status=live.status;a.everMembers=[...(live.everMembers||live.members||[])];a.type=live.type;a.secret=live.secret}});g.allianceHistory.forEach(a=>{if(!a.episodes?.some(x=>x.episode===episode)){const live=g.alliances.find(x=>x.id===a.id);if(!live||episode<(live.formedEpisode||1))return;const prev=a.episodes?.[a.episodes.length-1],prevMembers=new Set(prev?.activeMembers||[]),current=new Set(live.status==="Dissolved"?[]:(live.members||[])),all=new Set([...(a.everMembers||[]),...(live.members||[])]),memberStatus={};all.forEach(id=>{const p=g.cast.find(x=>x.id===id);memberStatus[id]=!p?"Out":p.status==="eliminated"?(prevMembers.has(id)?"Eliminated":current.has(id)?"Joined + Eliminated":"Eliminated"):current.has(id)?(immuneIds.has(id)?(!prevMembers.has(id)?"Joined + Immune":"Immune"):!prevMembers.has(id)?"Joined":"In"):prevMembers.has(id)?(live.status==="Dissolved"?"Left":"Defected"):prev?.memberStatus?.[id]==="Defected"?"Defected":"Out"});a.episodes.push({episode,status:live.status||"Active",activeMembers:[...current],memberStatus})}})}
function finishEpisode(s){const g=s.game;g.alliances.filter(a=>a.status!=="Dissolved").forEach(a=>adjustAllianceLoyalty(s,a));snapshotAllianceEpisode(g);const left=g.cast.filter(alive);if(left.length<=(s.settings.finale==="Final 2"?2:3)){beginFinale(s)}else{g.episode++;prepare(s)}}
export function revealVote(s){if(s.game.tribal.revealed<s.game.tribal.votes.length)s.game.tribal.revealed++}
export function resolveTribal(s){
 const g=s.game,t=g.tribal;if(!t||t.revealed<t.votes.length)return;const sorted=Object.entries(t.counts).sort((a,b)=>b[1]-a[1]),top=sorted[0][1],id=pick(sorted.filter(x=>x[1]===top).map(x=>x[0])),p=g.cast.find(x=>x.id===id);if(p)p.status="eliminated";g.history.push({episode:g.episode,type:"Elimination",playerId:id,tribeId:t.tribeId});g.tribalIndex++;g.tribal=null;if(g.tribalIndex<g.losers.length)createTribal(s);else finishEpisode(s);
}
export function advance(s){
 const g=s.game;if(g.stage==="contestants")g.stage="tribes";else if(g.stage==="tribes")runChallenge(s);else if(g.stage==="immunity"){g.stage="events";g.eventIndex=0;generateEvents(s,g.eventTribes[0]?.tribeId)}else if(g.stage==="events"){g.eventIndex++;if(g.eventIndex<g.eventTribes.length)generateEvents(s,g.eventTribes[g.eventIndex]?.tribeId);else if(g.losers.length){g.tribalIndex=0;createTribal(s)}else finishEpisode(s)}else if(g.stage==="tribal"){if(g.tribal.revealed<g.tribal.votes.length)revealVote(s);else g.stage="votes"}else if(g.stage==="votes")resolveTribal(s);else if(g.stage==="finalists")g.stage="questioning";else if(g.stage==="questioning")g.stage="speeches";else if(g.stage==="speeches")g.stage="juryvotes";else if(g.stage==="juryvotes"){if(g.voteReveal<g.juryVotes.length){const v=g.juryVotes[g.voteReveal++];g.voteCountsRevealed[v.targetId]=(g.voteCountsRevealed[v.targetId]||0)+1}else g.stage="winner"}else if(g.stage==="winner")g.stage="rankings"
}
