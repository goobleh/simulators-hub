import {state,save,ensureData,resetSeason} from "./state.js";
import {ARCHETYPES,twistDefs,RELATIONSHIPS} from "./data/index.js";
import {renderSetup} from "./pages/setup.js";
import {renderTimeline} from "./pages/timeline.js";
import {renderCast} from "./pages/cast.js";
import {renderTeams} from "./pages/teams.js";
import {renderRelationships} from "./pages/relationships.js"; 
import {renderGame} from "./pages/game.js";
import {startSeason,advance} from "./systems/game-engine.js";
import {esc,heading,field,rangeField,displayName,safeColor,relColor} from "./utils.js";
import {episodeCount as getEpisodeCount,episodePhase as getEpisodePhase} from "./systems/season-generator.js";
import {randomizeTeams} from "./systems/team-assignment.js";
import {openRelationshipMenu} from "./systems/relationship-system.js";
import {setActiveNavigation} from "./navigation.js";
let page="setup";
function render(scrollTop=true){
 const preservedScroll=window.scrollY;ensureData();save();setActiveNavigation(page);
 const episodeCount=()=>getEpisodeCount(state),episodePhase=(i)=>getEpisodePhase(state,i);
 const pages={setup:()=>renderSetup({state,heading,field,esc,rangeField}),timeline:()=>renderTimeline({state,heading,esc,twistDefs,episodeCount,episodePhase}),cast:()=>renderCast({state,heading,esc,displayName,ARCHETYPES}),teams:()=>renderTeams({state,heading,esc,displayName,safeColor}),relationships:()=>renderRelationships({state,heading,esc,displayName,RELATIONSHIPS,relColor}),game:()=>renderGame({state})};
 document.getElementById("page-content").innerHTML=pages[page]();if(scrollTop&&page!=="teams")window.scrollTo(0,0);else{window.scrollTo(0,preservedScroll);requestAnimationFrame(()=>window.scrollTo(0,preservedScroll))}
}
function openUrlDialog(target){
 document.querySelector(".url-backdrop")?.remove();
 const current=target==="logo"?state.settings.logo:target.startsWith("player-")?state.cast[+target.split("-")[1]].image:state.teams[+target.split("-")[1]].icon||"";
 const backdrop=document.createElement("div");backdrop.className="url-backdrop";
 backdrop.innerHTML=`<section class="url-dialog" role="dialog" aria-modal="true"><h3>Add image URL</h3><p>Paste a direct image link below.</p><input class="url-dialog-input" id="image-url-value" type="url" placeholder="https://..." value="${esc(current)}"><div class="button-row"><button class="btn primary" data-url-save="${esc(target)}">Save URL</button><button class="btn" data-url-close>Cancel</button>${current?'<button class="btn danger" data-url-remove="'+esc(target)+'">Remove image</button>':""}</div></section>`;
 backdrop.addEventListener("click",e=>{if(e.target===backdrop)backdrop.remove()});document.body.appendChild(backdrop);
}
function applyUrl(target,value){
 if(target==="logo")state.settings.logo=value;
 else if(target.startsWith("player-"))state.cast[+target.split("-")[1]].image=value;
 else if(target.startsWith("team-"))state.teams[+target.split("-")[1]].icon=value;
 save();document.querySelector(".url-backdrop")?.remove();render(false);
}
document.addEventListener("dragstart",e=>{const chip=e.target.closest("[data-drag-player]");if(!chip)return;e.dataTransfer.setData("text/plain",chip.dataset.dragPlayer);e.dataTransfer.effectAllowed="move";chip.classList.add("dragging")});
document.addEventListener("dragend",e=>{e.target.closest("[data-drag-player]")?.classList.remove("dragging");document.querySelectorAll(".manual-team-drop.drag-over,.manual-unassigned-drop.drag-over").forEach(x=>x.classList.remove("drag-over"))});
document.addEventListener("dragover",e=>{const drop=e.target.closest("[data-drop-team]");if(!drop||!state.manualEditing||state.assignment!=="manual")return;e.preventDefault();e.dataTransfer.dropEffect="move";drop.classList.add("drag-over")});
document.addEventListener("dragleave",e=>{const drop=e.target.closest("[data-drop-team]");if(drop&&!drop.contains(e.relatedTarget))drop.classList.remove("drag-over")});
document.addEventListener("drop",e=>{const drop=e.target.closest("[data-drop-team]");if(!drop||!state.manualEditing||state.assignment!=="manual")return;e.preventDefault();drop.classList.remove("drag-over");const i=Number(e.dataTransfer.getData("text/plain"));if(!Number.isInteger(i)||!state.cast[i])return;state.cast[i].team=drop.dataset.dropTeam||"";save();render(false)});
document.addEventListener("click",e=>{
 const launch=e.target.closest("[data-launch-season]");if(launch){if(state.cast.filter(p=>p.name.trim()).length<2){alert("Add at least two named castaways before launching the season.");return}startSeason(state);page="game";render();return}
 const gameBack=e.target.closest("[data-game-back]");if(gameBack){const g=state.game;const back={contestants:"setup",tribes:"contestants",immunity:"tribes",events:"immunity",tribal:"events",votes:"tribal",finalists:"rankings",questioning:"finalists",speeches:"questioning",juryvotes:"speeches",winner:"juryvotes",rankings:"winner"};if(g.stage==="tribal"&&g.tribal?.revealed>0)g.tribal.revealed=0;if(g.stage==="votes")g.stage="tribal";else if(g.stage==="tribal"&&g.tribalIndex>0){g.tribalIndex--;g.tribal=null;g.stage="events"}else g.stage=back[g.stage]||"contestants";if(g.stage==="setup"){page="teams";state.game=null}else page="game";save();render();return}const gameNext=e.target.closest("[data-game-next]");if(gameNext){const before=state.game?.stage;advance(state);save();render(before===state.game?.stage&&(before==="tribal"||before==="juryvotes")?false:true);return}
 const clearAll=e.target.closest("[data-clear-all]");
 if(clearAll){if(confirm("Clear the entire season setup, cast, teams, timeline, relationships and alliances?")){resetSeason();randomizeTeams(state);page="setup";render()}return}
 if(e.target.closest("[data-url-close]")){document.querySelector(".url-backdrop")?.remove();return}
 const urlSave=e.target.closest("[data-url-save]");if(urlSave){applyUrl(urlSave.dataset.urlSave,document.getElementById("image-url-value").value.trim());return}
 const urlRemove=e.target.closest("[data-url-remove]");if(urlRemove){applyUrl(urlRemove.dataset.urlRemove,"");return}
 const urlOpen=e.target.closest("[data-url-modal]");if(urlOpen){openUrlDialog(urlOpen.dataset.urlModal);return}
 const nick=e.target.closest("[data-nickname-toggle]");if(nick){const i=+nick.dataset.nicknameToggle;state.cast[i].nicknameOn=!state.cast[i].nicknameOn;render(false);return}
 const label=e.target.closest("[data-label-toggle]");if(label){const i=+label.dataset.labelToggle;state.teams[i].labelEdit=!state.teams[i].labelEdit;render();return}
 const nav=e.target.closest("[data-page]");if(nav){page=nav.dataset.page;render();return}
 const go=e.target.closest("[data-go]");if(go){page=go.dataset.go;render();return}
 const twist=e.target.closest("[data-episode-twist]");if(twist){const i=+twist.dataset.episodeTwist,name=twist.dataset.twistName,list=state.timeline[i].twists;state.timeline[i].twists=list.includes(name)?list.filter(x=>x!==name):[...list,name];render();const cards=document.querySelectorAll(".episode-card");if(cards[i])cards[i].open=true;return}
 const openRel=e.target.closest("[data-open-rel]");if(openRel){openRelationshipMenu(state,openRel.dataset.openRel,openRel.dataset.relA,openRel.dataset.relB,esc,displayName,RELATIONSHIPS);return}
 const setRel=e.target.closest("[data-set-rel]");if(setRel){state.relationships[setRel.dataset.relKey]=setRel.dataset.setRel;document.querySelector(".rel-backdrop")?.remove();render(false);return}
 const clearRel=e.target.closest("[data-clear-rel]");if(clearRel){delete state.relationships[clearRel.dataset.clearRel];document.querySelector(".rel-backdrop")?.remove();render(false);return}
 const ass=e.target.closest("[data-assignment]");if(ass){state.assignment=ass.dataset.assignment;state.manualEditing=false;render(false);return}
 const manualToggle=e.target.closest("[data-manual-toggle]");if(manualToggle){state.manualEditing=!state.manualEditing;save();render(false);return}
 if(e.target.closest("[data-randomize]")){randomizeTeams(state);render(false);return}
 const renameAlliance=e.target.closest("[data-rename-alliance]");if(renameAlliance){const a=state.alliances[+renameAlliance.dataset.renameAlliance];if(!a)return;const value=prompt("Rename alliance:",a.name||"");if(value&&value.trim()){a.name=value.trim();save();render()}return}
 const gameRename=e.target.closest("[data-game-rename-alliance]");if(gameRename){const a=state.game?.alliances.find(x=>x.id===gameRename.dataset.gameRenameAlliance);if(!a)return;const value=prompt("Rename alliance:",a.name||"");if(value&&value.trim()){a.name=value.trim();save();render()}return}
 if(e.target.closest("[data-add-alliance]")){const draft=state.allianceDraft||{name:"",members:[],strengths:{},leaderId:""};if(!draft.members?.length){alert("Select at least one castaway for the alliance.");return}const selected=draft.members.map(id=>state.cast.find(p=>p.id===id)).filter(Boolean);if(selected.length>1&&selected.some(p=>p.team!==selected[0].team)){alert("Pre-season alliances must be within one starting tribe. Cross-tribal alliances are not available yet.");return}state.alliances.push({name:draft.name||"Alliance "+(state.alliances.length+1),members:[...draft.members],strengths:{...(draft.strengths||{})},status:"Solid",strength:selected.length>=Math.ceil(state.cast.filter(p=>p.team===selected[0]?.team).length/2)?"Strong":"Moderate",leaderId:selected.length===2?null:(draft.leaderId||null)});state.allianceDraft={name:"",members:[],strengths:{},leaderId:""};save();render();return}
 const alliancePlayer=e.target.closest("[data-alliance-player]");if(alliancePlayer){const key=alliancePlayer.dataset.alliancePlayer,id=alliancePlayer.dataset.playerId,a=key==="draft"?(state.allianceDraft||(state.allianceDraft={name:"",members:[],strengths:{},leaderId:""})):state.alliances[+key];a.members=a.members||[];const wasMember=a.members.includes(id);a.members=wasMember?a.members.filter(x=>x!==id):[...a.members,id];if(wasMember&&a.leaderId===id)a.leaderId="";a.strengths=a.strengths||{};save();render();return}
 const ra=e.target.closest("[data-remove-alliance]");if(ra){state.alliances.splice(+ra.dataset.removeAlliance,1);render();return}
});
document.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const cell=e.target.closest("[data-open-rel]");if(!cell)return;e.preventDefault();openRelationshipMenu(state,cell.dataset.openRel,cell.dataset.relA,cell.dataset.relB,esc,displayName,RELATIONSHIPS)});
document.addEventListener("change",e=>{
 const el=e.target;
 if(el.dataset.setting){state.settings[el.dataset.setting]=el.value;save();render();return}
 if(el.dataset.rangeSetting){const k=el.dataset.rangeSetting;state.settings[k]=Number(el.value);if(k==="castSize"){state.settings.mergeAt=Math.min(state.settings.mergeAt,state.settings.castSize-1);ensureData();if(state.assignment==="random")randomizeTeams(state)}if(k==="tribes"){ensureData();if(state.assignment==="random")randomizeTeams(state)}save();render();return}
 if(el.dataset.settingCheck){state.settings[el.dataset.settingCheck]=el.checked;save();return}
 if(el.dataset.episode!==undefined){state.timeline[+el.dataset.episode][el.dataset.key]=el.value;save();return}
 if(el.dataset.jointSafe!==undefined){state.timeline[+el.dataset.jointSafe].jointSafe=Math.max(0,Number(el.value)||0);save();return}
 if(el.dataset.player!==undefined){const p=state.cast[+el.dataset.player],k=el.dataset.key;p[k]=el.value;if(k==="archetype"){const a=ARCHETYPES.find(x=>x.name===p.archetype)||ARCHETYPES[0];p.class=a.class;p.stats=[...a.stats]}save();render(false);return}
 if(el.dataset.statPlayer!==undefined){const p=state.cast[+el.dataset.statPlayer];p.stats=p.stats||[5,5,5,5,5,5,5];p.stats[+el.dataset.statIndex]=Number(el.value);const out=document.getElementById("stat-value-"+el.dataset.statPlayer+"-"+el.dataset.statIndex);if(out)out.textContent=el.value;save();return}
 if(el.dataset.team!==undefined){const t=state.teams[+el.dataset.team],k=el.dataset.key;t[k]=el.value;if(k==="name"||k==="label")render(false);else save();return}
 if(el.dataset.teamColour!==undefined){const t=state.teams[+el.dataset.team];if(!t)return;t[el.dataset.colourPart]=el.value;const c1=t.color1||"#777777",c2=t.color2||"#303030";t.color=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;save();render(false);return}
 if(el.dataset.teamHex!==undefined){const t=state.teams[+el.dataset.teamHex],part=el.dataset.colourPart;if(!t)return;if(/^#[0-9a-fA-F]{6}$/.test(el.value)){t[part]=el.value;const c1=t.color1||"#777777",c2=t.color2||"#303030";t.color=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;save();render(false)}return}
 if(el.dataset.gradient!==undefined){const t=state.teams[+el.dataset.gradient];if(!t)return;t.gradient=el.checked;const c1=t.color1||"#777777",c2=t.color2||"#303030";t.color=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;save();render(false);return}
 if(el.dataset.playerTeam!==undefined){state.cast[+el.dataset.playerTeam].team=el.value;save();render(false);return}
 if(el.dataset.rel!==undefined){state.relationships[el.dataset.rel]=el.value;save();return}
 if(el.dataset.allianceDraft!==undefined){state.allianceDraft=state.allianceDraft||{name:"",members:[],strengths:{},leaderId:""};state.allianceDraft[el.dataset.allianceDraft]=el.value;save();return}
 if(el.dataset.alliance!==undefined){state.alliances[+el.dataset.alliance][el.dataset.key]=el.value;save();return}
 if(el.dataset.strengthAlliance!==undefined){const a=el.dataset.strengthAlliance==="draft"?(state.allianceDraft||(state.allianceDraft={name:"",members:[],strengths:{},leaderId:""})):state.alliances[+el.dataset.strengthAlliance];a.strengths=a.strengths||{};a.strengths[el.dataset.playerId]=el.value;save();return}
});
document.addEventListener("input",e=>{const el=e.target;
 if(el.dataset.rangeSetting){const out=document.getElementById("value-"+el.dataset.rangeSetting);if(out)out.textContent=el.value}
 if(el.dataset.statPlayer!==undefined){const out=document.getElementById("stat-value-"+el.dataset.statPlayer+"-"+el.dataset.statIndex);if(out)out.textContent=el.value}
 if(el.dataset.teamColour!==undefined){const i=+el.dataset.teamColour,t=state.teams[i],part=el.dataset.colourPart;if(!t)return;t[part]=el.value;const hex=document.querySelector(`[data-team-hex="${i}"][data-colour-part="${part}"]`);if(hex)hex.value=el.value;const c1=t.color1||"#777777",c2=t.color2||"#303030";t.color=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;const preview=document.querySelector(`[data-team-preview="${i}"]`),swatch=document.querySelector(`[data-team-preview-swatch="${i}"]`),bg=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;if(preview){preview.style.background=bg;const n=parseInt(c1.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;preview.style.color=(.2126*r+.7152*g+.0722*b)>145?"#080808":"#fff"}if(swatch)swatch.style.background=bg;save()}
 if(el.dataset.teamHex!==undefined&&/^#[0-9a-fA-F]{6}$/.test(el.value)){const i=+el.dataset.teamHex,t=state.teams[i],part=el.dataset.colourPart;if(!t)return;t[part]=el.value;const picker=document.querySelector('[data-team-colour="'+i+'"][data-colour-part="'+part+'"]');if(picker)picker.value=el.value;const c1=t.color1||"#777777",c2=t.color2||"#303030",bg=t.gradient?`linear-gradient(135deg, ${c1}, ${c2})`:c1;t.color=bg;const preview=document.querySelector(`[data-team-preview="${i}"]`),swatch=document.querySelector(`[data-team-preview-swatch="${i}"]`);if(preview){preview.style.background=bg;const n=parseInt(c1.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;preview.style.color=(.2126*r+.7152*g+.0722*b)>145?"#080808":"#fff"}if(swatch)swatch.style.background=bg;save()}
});
function init(){ensureData();state.cast.forEach(p=>{if(!p.archetype){p.archetype="The Balanced";p.class="All-rounder";p.stats=[5,5,5,5,5,5,5]}});const validTeamIds=state.teams.slice(0,Number(state.settings.tribes)).map(t=>t.id);if(state.assignment==="random"&&state.cast.some(p=>!validTeamIds.includes(p.team)))randomizeTeams(state);else if(!state.cast.some(p=>p.team))randomizeTeams(state);render()}
init();
