import {loadState,saveState} from "./storage.js";
const defaultState=()=>({archetypeStats:{},settings:{title:"Untitled Season",logo:"",castSize:18,tribes:3,mergeAt:11,jurySize:7,quits:true,expulsions:true,medical:true,finale:"Final 3"},cast:[],teams:[],assignment:"random",timeline:[],relationships:{},alliances:[],allianceDraft:{name:"",members:[],strengths:{}},game:null});
export let state=loadState(defaultState);
export function save(){saveState(state)}
export function resetSeason(){Object.assign(state,defaultState());ensureData();save();}
export function ensureData(){
 state.settings=state.settings||defaultState().settings;
 state.cast=Array.isArray(state.cast)?state.cast:[];
 state.teams=Array.isArray(state.teams)?state.teams:[];
 state.timeline=Array.isArray(state.timeline)?state.timeline:[];
 state.alliances=Array.isArray(state.alliances)?state.alliances:[];
 state.relationships=state.relationships||{};\n const relationshipAliases={"Best friends":"Ride or die","Close allies":"Close friend","Friendly":"Friend","Distant":"Distrust","Rivals":"Enemies"};\n Object.keys(state.relationships).forEach(key=>{const value=state.relationships[key];if(relationshipAliases[value])state.relationships[key]=relationshipAliases[value]});
 const n=Number(state.settings.castSize)||18;
 while(state.cast.length<n){const i=state.cast.length;state.cast.push({id:crypto.randomUUID(),name:"",nicknameOn:false,nickname:"",image:"",gender:i%2===0?"Female":"Male",archetype:"The Balanced",class:"All-rounder",stats:[5,5,5,5,5,5,5],team:""})}state.cast.forEach((p,i)=>{if(!p.gender)p.gender=i%2===0?"Female":"Male";else if(p.gender==="Woman")p.gender="Female";else if(p.gender==="Man")p.gender="Male"});
 if(state.cast.length>n)state.cast=state.cast.slice(0,n);
 const t=Number(state.settings.tribes)||2;
 while(state.teams.length<t+1)state.teams.push({id:"team"+state.teams.length,name:state.teams.length===t?"Merge":"Team "+(state.teams.length+1),label:"",color:["#777777","#a5a5a5","#555555","#888888"][state.teams.length%4],color1:["#777777","#a5a5a5","#555555","#888888"][state.teams.length%4],color2:"#303030",gradient:false});
 state.teams=state.teams.slice(0,t+1);
 state.teams.forEach((team,i)=>{if(!team){team={id:"team"+i,name:i===t?"Merge":"Team "+(i+1),label:"",color:"#777777",color1:"#777777",color2:"#303030",gradient:false};state.teams[i]=team}if(i===t)team.name=(!team.name||team.name==="Team "+(i+1)||team.name==="Merge Tribe")?"Merge":team.name;else if(!team.name||team.name==="Merge"||team.name==="Merge Tribe")team.name="Team "+(i+1);team.color1=team.color1||(/^#[0-9a-f]{6}$/i.test(team.color||"")?team.color:"#777777");team.color2=team.color2||"#303030";team.gradient=!!team.gradient;team.color=team.gradient?"linear-gradient(135deg, "+team.color1+", "+team.color2+")":team.color1;});
 state.teams[t].name=state.teams[t].name||"Merge";
}
