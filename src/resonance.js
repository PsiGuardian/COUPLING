import {WAVE_CATALOG} from './resonance-catalog.js';
// Fictional game grammar v1. A native ZETA suggestion is not a forced action.
export {WAVE_CATALOG};
export const RESONANCE_VERSION=2;
export const WAVE_ACTIONS=Object.freeze(['rest','explore','forage','experiment','communicate','cooperate']);
const presets=Object.freeze({'Ω02':{action:null,sign:1},'Φ12':{action:'cooperate',sign:1},'Θ02':{action:'rest',sign:1},'Θ10':{action:'communicate',sign:-1}});
const spectrum=Object.freeze({'Χ01':{action:'motor-chicken',sign:1},'Χ02':{action:'motor-mammoth',sign:1},'Χ04':{action:'motor-reverse',sign:1},'Χ05':{action:'motor-dance',sign:1},'Ψ01':{action:'visual-mirage',sign:1},'Ψ03':{action:'auditory-echo',sign:1},'Ψ13':{action:'episodic-recall',sign:1},'Ψ02':{action:'material-visibility',sign:-1},'Ψ14':{action:'memory-access',sign:-1},'Χ10':{action:'experiment',sign:1},'Χ17':{action:'priority-noise',sign:1},'Φ01':{action:null,sign:1},'Φ13':{action:'cooperate',sign:-1},'Λ09':{action:'social-openness',sign:1},'Θ16':{action:'neutrality',sign:1}});
export const LEGACY_WAVES=Object.freeze(Object.keys(presets));
export const EXECUTABLE_WAVES=Object.freeze([...LEGACY_WAVES,...Object.keys(spectrum)]);
export const WAVE_EFFECTS=Object.freeze({'Χ01':'motor-chicken','Χ02':'motor-mammoth','Χ04':'motor-reverse','Χ05':'motor-dance','Ψ01':'visual-mirage','Ψ03':'auditory-echo','Ψ13':'episodic-recall','Ψ02':'material-visibility','Ψ14':'memory-access','Χ10':'experiment','Χ17':'priority-noise','Φ01':'common-intention','Φ13':'cooperate','Λ09':'social-openness','Θ16':'neutrality'});
const spectralPresets=Object.freeze({...presets,...spectrum});
const motorChannels=['motor-chicken','motor-mammoth','motor-reverse','motor-dance'];
const spectralChannels=[...motorChannels,'memory-access','material-visibility','priority-noise','social-openness','neutrality','visual-mirage','auditory-echo','episodic-recall'];
const exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const refuse=m=>{throw new RangeError('RESONANCE: '+m);};
function planLegacy(spec,view,psyche,{occupied=[],horizon=Infinity}={}){
 if(!exact(spec,['version','components','target','duration','signal','propagation'])||spec.version!==1||spec.signal!=='continuous'||spec.propagation!=='direct'||!int(spec.duration,1,16)||!Array.isArray(spec.components)||!int(spec.components.length,1,4))refuse('Unsupported or invalid grammar');
 if(!view||!Array.isArray(view.actors)||!Array.isArray(psyche?.profiles)||!int(psyche.energy,0,1000)||view.tick+spec.duration>horizon)refuse('Invalid world or horizon');
 const parts=spec.components.map(c=>{if(!exact(c,['id','amplitude','action'])||!Object.hasOwn(presets,c.id)||!int(c.amplitude,1,100))refuse('Unavailable wave or invalid amplitude');const p=presets[c.id],action=p.action??c.action;if(!WAVE_ACTIONS.includes(action)||p.action!==null&&c.action!==null||c.id==='Ω02'&&spec.duration!==1)refuse('Invalid action or impulse duration');return {id:c.id,action,strength:p.sign*c.amplitude};});
 if(new Set(parts.map(p=>p.action)).size!==1)refuse('Incompatible action channels (native single channel)');
 const t=spec.target;if(!exact(t,['mode','agentId','radius'])||!['individual','radius'].includes(t.mode)||!int(t.agentId,1,Number.MAX_SAFE_INTEGER)||!int(t.radius,0,40)||t.mode==='individual'&&t.radius!==0||t.mode==='radius'&&t.radius<1)refuse('Invalid target');
 const center=view.actors.find(a=>a.agentId===t.agentId);if(!center)refuse('Target absent');
 // Snapshot of the authoritative cell projection, not a physical wave field.
 const targets=view.actors.filter(a=>t.mode==='individual'?a.agentId===t.agentId:Math.hypot(a.x-center.x,a.z-center.z)<=t.radius).sort((a,b)=>a.agentId-b.agentId);
 if(targets.length>24)refuse('Target limit (24)');
 const raw=parts.reduce((n,p)=>n+p.strength,0);if(raw===0)refuse('Components cancel completely');
 const events=targets.map(a=>{if(occupied.includes(a.agentId)||psyche.link?.agentId===a.agentId)refuse('Target already influenced or linked');const profile=psyche.profiles.find(p=>p.agentId===a.agentId);if(!profile)refuse('Missing target signature');const strength=Math.max(-100,Math.min(100,raw));return {agentId:a.agentId,action:parts[0].action,intensity:Math.round(strength*(200-profile.resistance)/200)/100,duration:spec.duration};});
 // Prepay all component amplitudes and all target ticks. No refunds; no free propagation.
 const cost=targets.length*(2+spec.duration*parts.reduce((n,p)=>n+Math.ceil(Math.abs(p.strength)/20),0));
 if(cost>psyche.energy)refuse('Insufficient energy');
 return {version:1,cost,events,components:parts.map(p=>p.id),targetIds:targets.map(a=>a.agentId)};
}

// v2: compatible action channels are grouped independently. A schedule is prepaid,
// including silent phases; selection is a snapshot, not a moving wavefront.
export function planWave(spec,view,psyche,{occupied=[],horizon=Infinity}={}){
 if(spec?.version===1)return planLegacy(spec,view,psyche,{occupied:occupied.map(e=>typeof e==='number'?e:(e.event??e).agentId),horizon});
 if(!exact(spec,['version','components','target','duration','signal','propagation','delay','period'])||spec.version!==2||!['continuous','pulse','alternating'].includes(spec.signal)||spec.propagation!=='direct'||!int(spec.duration,1,16)||!int(spec.delay,0,16)||!int(spec.period,1,16)||spec.signal==='continuous'&&spec.period!==1||!Array.isArray(spec.components)||!int(spec.components.length,1,4))refuse('Unsupported or invalid HARMONIA grammar');
 if(!view||!Array.isArray(view.actors)||!Array.isArray(psyche?.profiles)||!int(psyche.energy,0,1000)||view.tick+spec.delay+spec.duration>horizon)refuse('Invalid world or horizon');
 const parts=spec.components.map(c=>{if(!exact(c,['id','amplitude','action'])||!Object.hasOwn(spectralPresets,c.id)||!int(c.amplitude,1,100))refuse('Unavailable wave or invalid amplitude');const p=spectralPresets[c.id],action=p.action??c.action;if(!(p.action===null?WAVE_ACTIONS:[...WAVE_ACTIONS,...spectralChannels]).includes(action)||p.action!==null&&c.action!==null||c.id==='Ω02'&&spec.duration!==1)refuse('Invalid action or impulse duration');if((['Ψ01','Ψ02','Ψ03','Ψ13','Ψ14','Θ16'].includes(c.id)||motorChannels.includes(action))&&spec.signal==='alternating')refuse('Unipolar spectral effect: use continuous or pulse');return {id:c.id,action,strength:p.sign*c.amplitude};});
 const sums=new Map();for(const p of parts)sums.set(p.action,(sums.get(p.action)??0)+p.strength);
 const channels=[...sums].filter(([,n])=>n!==0).sort(([a],[b])=>a<b?-1:a>b?1:0);
 if(!channels.length)refuse('Components cancel completely');
 const t=spec.target;if(!exact(t,['mode','agentId','radius'])||!['individual','radius'].includes(t.mode)||!int(t.agentId,1,Number.MAX_SAFE_INTEGER)||!int(t.radius,0,40)||t.mode==='individual'&&t.radius!==0||t.mode==='radius'&&t.radius<1)refuse('Invalid target');
 const center=view.actors.find(a=>a.agentId===t.agentId);if(!center)refuse('Target absent');
 const targets=view.actors.filter(a=>t.mode==='individual'?a.agentId===t.agentId:Math.hypot(a.x-center.x,a.z-center.z)<=t.radius).sort((a,b)=>a.agentId-b.agentId);
 if(targets.length>24)refuse('Target limit (24)');
 if(channels.some(([a])=>['visual-mirage','auditory-echo',...motorChannels].includes(a))&&targets.some(a=>!a.natura))refuse('Spatial PHANTASIA/KINESIS requires NATURA');
 const events=targets.flatMap(a=>{const rows=occupied.filter(r=>typeof r==='number'?r===a.agentId:(r.event??r).agentId===a.agentId);if(a.psiEventId||psyche.link?.agentId===a.agentId||rows.some(r=>typeof r==='number'||(r.event??r).channel!=='action-schedule'))refuse('Target linked or exclusively influenced');if(rows.length+channels.length>16)refuse('Target schedule limit (16)');const profile=psyche.profiles.find(p=>p.agentId===a.agentId);if(!profile)refuse('Missing target signature');return channels.map(([action,raw])=>({agentId:a.agentId,action,intensity:Math.round(Math.max(-100,Math.min(100,raw))*(200-profile.resistance)/200)/100,duration:spec.duration,delay:spec.delay,signal:spec.signal,period:spec.period}));});
 const nonzero=events.filter(e=>e.intensity!==0);if(!nonzero.length)refuse('All channels attenuated to zero');
 const cost=targets.length*(2+spec.duration*parts.reduce((n,p)=>n+Math.ceil(Math.abs(p.strength)/20),0));if(cost>psyche.energy)refuse('Insufficient energy');
 return {version:2,cost,events:nonzero,components:parts.map(p=>p.id),targetIds:targets.map(a=>a.agentId),startTick:view.tick+spec.delay,endTick:view.tick+spec.delay+spec.duration};
}
