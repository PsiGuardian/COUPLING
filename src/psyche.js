// ARKHÉ fictional link rules. No psychology, physical law or ZETA internals.
const clamp=(v,lo=0,hi=100)=>Math.min(hi,Math.max(lo,v));
const copy=structuredClone;
const idOK=id=>Number.isSafeInteger(id)&&id>0;
function roll(seed,id,salt){let h=2166136261;for(const c of `${seed}:${id}:${salt}`)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h%101;}
export function signature(seed,id){if(!idOK(id)||!Number.isSafeInteger(seed))throw Error('Invalid signature identity');return {will:35+Math.floor(roll(seed,id,1)*.65),coherence:75+Math.floor(roll(seed,id,2)*.25),plasticity:20+Math.floor(roll(seed,id,3)*.65),resistance:25+Math.floor(roll(seed,id,4)*.75),autonomy:100,resonance:10+Math.floor(roll(seed,id,5)*.55),adaptation:0,stability:50+Math.floor(roll(seed,id,6)*.5)};}
export const PSYCHE_RULES=Object.freeze({version:1,maxEnergy:1000,regeneration:16,maxLinks:1,historyLimit:256});
export const POSSESSION_ACTIONS=Object.freeze(['forage','explore','experiment','communicate','cooperate','rest']);
export class Psyche {
 #seed;#tick;#energy=1000;#link=null;#traits=new Map();#history=[];#live=new Set();
 constructor(seed,tick,ids){if(!Number.isSafeInteger(seed)||!Number.isSafeInteger(tick)||tick<0)throw Error('Invalid psyche origin');this.#seed=seed;this.#tick=tick;this.#sync(ids);}
 #sync(ids){if(!Array.isArray(ids)||ids.some(id=>!idOK(id))||new Set(ids).size!==ids.length)throw Error('Invalid live identities');this.#live=new Set(ids);for(const id of this.#traits.keys())if(!this.#live.has(id))this.#traits.delete(id);}
 #record(type,extra={}){this.#history.push({tick:this.#tick,type,...extra});if(this.#history.length>PSYCHE_RULES.historyLimit)this.#history.shift();}
 #trait(id){if(!this.#live.has(id))throw Error('Target absent');return this.#traits.get(id)??signature(this.#seed,id);}
 #mut(id){const x=this.#trait(id);this.#traits.set(id,x);return x;}
 #pay(cost){if(this.#energy<cost)return false;this.#energy-=cost;return true;}
 #phase(phase){if(this.#link.phase!==phase){this.#link.phase=phase;this.#record(phase,{agentId:this.#link.agentId});}}
 #close(reason){if(!this.#link)return;const {agentId}=this.#link;if(this.#live.has(agentId)){const t=this.#mut(agentId);t.adaptation=clamp(t.adaptation+4);t.autonomy=100;}this.#record(reason,{agentId});this.#link=null;}
 profile(id){const t=copy(this.#trait(id));return {...t,phase:this.#link?.agentId===id?this.#link.phase:'autonomy'};}
 view(){return copy({version:1,tick:this.#tick,energy:this.#energy,maxEnergy:1000,link:this.#link,profiles:[...this.#live].map(id=>({agentId:id,...this.profile(id)})),history:this.#history});}
 start(id,power){if(this.#link)throw Error('Link already active');if(!this.#live.has(id)||!Number.isInteger(power)||power<1||power>100)throw Error('Invalid link');if(!this.#pay(30))throw Error('Insufficient energy');this.#link={agentId:id,phase:'attunement',power,progress:0,mode:'pressure',pending:null};this.#record('attunement',{agentId:id});}
 tune(power,mode){if(!this.#link||!Number.isInteger(power)||power<1||power>100||!['pressure','reconstruct','hold'].includes(mode))throw Error('Invalid tuning');if(mode==='reconstruct'&&!['fragmentation','reconstitution'].includes(this.#link.phase))throw Error('Reconstitution unavailable');if(mode==='hold'&&!['possession','maintenance'].includes(this.#link.phase))throw Error('Maintenance unavailable');if(mode==='pressure'&&['possession','maintenance'].includes(this.#link.phase))throw Error('Use maintenance or release');this.#link.power=power;this.#link.mode=mode;this.#record('tune',{agentId:this.#link.agentId,power,mode});}
 canSuggest(action){const l=this.#link;if(!l||!['possession','maintenance'].includes(l.phase)||l.pending||!POSSESSION_ACTIONS.includes(action)||this.#energy<12)throw Error('Intent unavailable');return l.agentId;}
 suggested(action,eventId){const id=this.canSuggest(action);this.#pay(12);this.#link.pending=eventId;this.#record('suggestion',{agentId:id,action,eventId});}
 canMotor(action){const l=this.#link;if(!l||!['possession','maintenance'].includes(l.phase)||l.progress<50||l.pending||!POSSESSION_ACTIONS.includes(action)||this.#energy<12+5+Math.ceil(l.power/5))throw Error('Motor unavailable');return l.agentId;}
 motorExecuted(action){const id=this.canMotor(action);this.#pay(12);this.#record('motor',{agentId:id,action});}
 canManipulate(cost=12){const l=this.#link;if(!l||!['possession','maintenance'].includes(l.phase)||l.progress<50||l.pending||this.#energy<cost)throw Error('Manipulation unavailable');return l.agentId;}
 manipulated(action){if(!['pickup','drop','stride'].includes(action))throw Error('Invalid manipulation');const cost=action==='stride'?2:12,id=this.canManipulate(cost);this.#pay(cost);this.#record('manipulation',{agentId:id,action});}
 spendWave(cost,agentId,components){if(!Number.isSafeInteger(cost)||cost<1||!this.#live.has(agentId)||!this.#pay(cost))throw Error('Insufficient wave energy');this.#record('wave',{agentId,cost,components});}
 release(){if(!this.#link)throw Error('No link');this.#close('release');}
 advance(tick,ids){if(tick!==this.#tick+1)throw Error('Nonconsecutive psyche tick');this.#tick=tick;this.#sync(ids);
  for(const [id,t] of this.#traits){if(id!==this.#link?.agentId){const base=signature(this.#seed,id);t.coherence=Math.min(base.coherence,t.coherence+3);t.autonomy=100;}}
  const l=this.#link;if(!l){this.#energy=clamp(this.#energy+PSYCHE_RULES.regeneration,0,1000);return;}
  if(!this.#live.has(l.agentId)){this.#close('target-lost');return;}l.pending=null;
  const t=this.#mut(l.agentId),cost=5+Math.ceil(l.power/5);if(!this.#pay(cost)){this.#close('energy-exhausted');return;}
  const pressure=l.power+.35*t.resonance,opposition=.42*t.will+.38*t.resistance+.20*t.coherence+.35*t.adaptation,margin=pressure-opposition;
  if(l.phase==='attunement'){this.#phase('intrusion');return;}
  if(l.phase==='intrusion'){this.#phase('confrontation');return;}
  if(l.phase==='confrontation'){
   if(margin<0){t.adaptation=clamp(t.adaptation+2);l.progress=Math.max(0,l.progress-8);if(l.progress===0&&t.adaptation>=12)this.#close('repelled');return;}
   l.progress=clamp(l.progress+Math.max(1,Math.floor(margin/3)));t.coherence=clamp(t.coherence-Math.max(1,Math.floor(margin/5)));t.autonomy=clamp(100-l.progress/2);
   if(t.coherence<=40){l.progress=0;this.#phase('fragmentation');}else if(l.progress>=100){l.progress=100;l.mode='hold';this.#phase('possession');}return;
  }
  if(l.phase==='fragmentation'||l.phase==='reconstitution'){
   if(l.mode!=='reconstruct'){t.coherence=clamp(t.coherence+5);if(t.coherence>=65)this.#close('self-recovery');return;}
   this.#phase('reconstitution');const reconstruction=l.power+.45*t.plasticity+.2*t.resonance-t.will-.4*t.adaptation;
   if(reconstruction<=0){t.adaptation=clamp(t.adaptation+3);t.coherence=clamp(t.coherence+5);if(t.coherence>=65)this.#close('self-recovery');return;}
   l.progress=clamp(l.progress+Math.max(1,Math.floor(reconstruction/4)));t.coherence=clamp(t.coherence+3);t.autonomy=clamp(100-l.progress);
   if(l.progress>=100){l.mode='hold';this.#phase('possession');}return;
  }
  if(l.phase==='possession'||l.phase==='maintenance'){this.#phase('maintenance');t.adaptation=clamp(t.adaptation+1);if(margin<0)l.progress=clamp(l.progress-10);else l.progress=clamp(l.progress+2);t.autonomy=100-l.progress;if(l.progress<50)this.#close('rupture');}
 }
}
