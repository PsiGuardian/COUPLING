import {planFront,createFront,frontCandidates,arrivalPlan} from './confluentia.js';
import {planWave} from './resonance.js';
import {SIMULATION_VERSIONS} from './release.js';
import {checkpointEquivalent} from './replay-comparison.js';
import {Psyche} from './psyche.js';
import {projectionDelta} from './projection.js';
const copy=structuredClone;
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const MAX_COMMANDS=4096;
const FIELDS={frontCancel:['kind','frontId'],waveCancel:['kind','eventId'],wave:['kind','spec'],start:['kind','agentId','power'],tune:['kind','mode','power'],release:['kind'],suggest:['kind','action'],motor:['kind','action','targetCell','peerId'],manipulation:['kind','action'],step:['kind','n']};
function validate(c){if(c?.kind==='motor'&&Object.hasOwn(c,'position')){const {position,...base}=c;if(!position||Object.keys(position).sort().join(',')!=='x,z'||![position.x,position.z].every(Number.isFinite))throw Error('Invalid PSYCHE position');return validate(base);}if(!c||Object.getPrototypeOf(c)!==Object.prototype||!Object.hasOwn(FIELDS,c.kind)||Object.keys(c).length!==FIELDS[c.kind].length||FIELDS[c.kind].some(k=>!Object.hasOwn(c,k)))throw Error('Invalid PSYCHE command fields');}
// One game-side state machine, one authoritative population. Never writes ZETA internals.
// Restoration is performed on a fresh host and replays all accepted game commands.
export class PsycheSession {
 #host;#core;#anchor;#view;#journal=[];#queue=Promise.resolve();#broken=false;#horizon;#fronts=[];
 constructor(host){this.#host=host;}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p;}
 #require(){if(!this.#core||this.#broken)throw Error('Healthy PSYCHE session required');}
 #room(){this.#require();if(this.#journal.length>=MAX_COMMANDS)throw Error('PSYCHE journal full');}
 #result(previous=null,receipt){return {view:{...copy(this.#view),psyche:this.#core.view(),resonanceHorizon:this.#horizon,...(this.#fronts.length?{waveFronts:copy(this.#fronts)}:{})},delta:projectionDelta(previous,this.#view),...(receipt?{receipt}:{})};}
 #attach(result,anchor){this.#anchor=copy(anchor);const config=anchor.checkpoint.engine.config;this.#horizon=config.maxTicks;this.#view=result.view;this.#core=new Psyche(config.seed,this.#view.tick,this.#view.actors.map(x=>x.agentId));return this.#result();}
 init(options={}){return this.#serial(async()=>{if(this.#core)throw Error('Already initialized');const r=await this.#host.init(options);return this.#attach(r,await this.#host.save());});}
 observe(){return this.#serial(async()=>{this.#require();return this.#result(this.#view);});}
 archive(id){return this.#serial(async()=>{this.#require();return this.#host.archive(id);});}
 async #advanceFronts(previous){
  const staged=copy(this.#fronts),active=staged.filter(f=>f.status==='active');
  if(!active.length)return;
  const checkpoint=(await this.#host.save()).checkpoint,occupied=checkpoint.events.filter(e=>e.status==='active'),batch=[],contacts=[];
  for(const [order,f] of active.entries()){
   const {radius,candidates,done}=frontCandidates(f,this.#view,previous);f.radius=radius;
   for(const a of candidates)contacts.push({f,a,order});if(done)f.status='complete';
  }
  contacts.sort((x,y)=>x.a.fraction-y.a.fraction||x.order-y.order||x.a.distance-y.a.distance||x.a.agentId-y.a.agentId);
  for(const {f,a} of contacts){let status='delivered',events=[];
   if(f.delivered>=f.quota)status='quota';else if(this.#core.view().link?.agentId===a.agentId)status='linked';else{
    try{events=arrivalPlan(f,a,this.#view,this.#core.view(),occupied,this.#horizon);}catch(e){if(!(e instanceof RangeError))throw e;status='unavailable';}
    if(status==='delivered'&&!events.length)status='attenuated';
    if(status==='delivered'&&checkpoint.events.length+batch.length+events.length>10000)status='ledger-full';
   }
   const eventIds=[];
   if(status==='delivered'){f.delivered++;for(const [i,e] of events.entries()){const eventId=`resonance-${f.id}-${a.agentId}-${i}`;eventIds.push(eventId);batch.push({...e,eventId});occupied.push({event:{...e,eventId,channel:'action-schedule'}});}}
   f.hits.push({agentId:a.agentId,tick:this.#view.tick,fraction:a.fraction,distance:a.distance,attenuation:a.attenuation,transmission:a.transmission,media:a.media,status,eventIds});
   if(f.delivered>=f.quota)f.status='complete';
  }
  if(batch.length){const r=await this.#host.waveBatch(batch);this.#view=r.view;}
  this.#fronts=staged;this.#trimFronts();
 }
 #trimFronts(){const finished=this.#fronts.filter(f=>f.status!=='active').slice(-16);this.#fronts=this.#fronts.filter(f=>f.status==='active'||finished.includes(f));}
 async #apply(c){this.#room();validate(c);const previous=this.#view;let receipt;
  switch(c.kind){
   case 'start':if(this.#view.resonanceActive?.some(e=>e.agentId===c.agentId))throw Error('Existing wave influence');if(this.#view.actors.find(x=>x.agentId===c.agentId)?.psiEventId||this.#anchor.checkpoint.events.some(r=>r.status==='active'&&r.event.agentId===c.agentId&&r.endTick>this.#view.tick))throw Error('Existing influence');this.#core.start(c.agentId,c.power);break;
   case 'wave':{if(c.spec?.version===3){const plan=planFront(c.spec,this.#view,this.#core.view(),{horizon:this.#horizon,fronts:this.#fronts});const id=`front-${this.#journal.length}-${this.#view.tick}`;this.#core.spendWave(plan.cost,c.spec.target.agentId,plan.components);this.#fronts.push(createFront(id,c.spec,plan));receipt={...plan,id};break;}const checkpoint=(await this.#host.save()).checkpoint;const occupied=checkpoint.events.filter(e=>e.status==='active');const plan=planWave(c.spec,this.#view,this.#core.view(),{occupied,horizon:this.#horizon});if(checkpoint.events.length+plan.events.length>10000)throw Error('Wave event ledger full');const events=plan.events.map((e,i)=>({...e,eventId:`resonance-${this.#journal.length}-${this.#view.tick}-${e.agentId}${plan.version===2?'-'+i:''}`}));if(events.some(e=>checkpoint.events.some(r=>r.event.eventId===e.eventId)))throw Error('Wave event identity conflict');try{if(plan.version===2){const r=await this.#host.waveBatch(events);this.#view=r.view;}else for(const e of events){const r=await this.#host.wave(e);this.#view=r.view;}this.#core.spendWave(plan.cost,c.spec.target.agentId,plan.components);receipt=plan;}catch(e){this.#broken=true;throw e;}break;}
   case 'frontCancel':{const f=this.#fronts.find(f=>f.id===c.frontId&&f.status==='active');if(!f)throw Error('Unknown active front');f.status='cancelled';receipt={id:f.id,status:f.status};this.#trimFronts();break;}
   case 'waveCancel':{if(typeof c.eventId!=='string'||!this.#view.resonanceActive?.some(e=>e.eventId===c.eventId))throw Error('Unknown active wave');try{const r=await this.#host.cancel(c.eventId);this.#view=r.view;receipt=r.receipt;}catch(e){this.#broken=true;throw e;}break;}
   case 'tune':this.#core.tune(c.power,c.mode);break;
   case 'release':{const link=this.#core.view().link;if(!link)throw Error('No link');if(link.pending){try{const r=await this.#host.cancel(link.pending);this.#view=r.view;}catch(e){this.#broken=true;throw e;}}this.#core.release();break;}
   case 'suggest':{const agentId=this.#core.canSuggest(c.action);if(this.#view.tick>=this.#horizon)throw Error('World horizon reached');const eventId=`omega-${this.#journal.length}-${this.#view.tick}-${agentId}`;try{const r=await this.#host.suggest({eventId,agentId,action:c.action});this.#view=r.view;this.#core.suggested(c.action,eventId);receipt=r.receipt;}catch(e){this.#broken=true;throw e;}break;}
   case 'motor':{const agentId=this.#core.canMotor(c.action);if(this.#view.tick>=this.#horizon)throw Error('World horizon reached');try{const r=await this.#host.motorStep({agentId,action:c.action,targetCell:c.targetCell,peerId:c.peerId,...(c.position?{position:c.position}:{})});this.#core.motorExecuted(c.action);this.#view=r.view;this.#core.advance(this.#view.tick,this.#view.actors.map(x=>x.agentId));await this.#advanceFronts(previous);receipt={agentId,action:c.action,tick:this.#view.tick,cell:this.#view.actors.find(a=>a.agentId===agentId)?.cell??null};}catch(e){if(!e.message.startsWith('Motor refused:'))this.#broken=true;throw e;}break;}
   case 'manipulation':this.#core.manipulated(c.action);break;
   case 'step':if(!Number.isInteger(c.n)||c.n<1||c.n>256||this.#view.tick+c.n>this.#horizon)throw Error('Invalid tick batch');try{for(let i=0;i<c.n;i++){const beforeTick=this.#view;const r=await this.#host.step(1);this.#view=r.view;this.#core.advance(this.#view.tick,this.#view.actors.map(x=>x.agentId));await this.#advanceFronts(beforeTick);}}catch(e){this.#broken=true;throw e;}break;
   default:throw Error('Unknown PSYCHE command');
  }this.#journal.push(copy(c));return this.#result(previous,receipt);
 }
 command(c){const command=copy(c);return this.#serial(()=>this.#apply(command));}
 step(n=1){return this.command({kind:'step',n});}
 save(){return this.#serial(async()=>{this.#require();return {format:'arkhe-psyche',version:1,anchor:copy(this.#anchor),commands:copy(this.#journal),psyche:this.#core.view(),...(this.#fronts.length?{waveFronts:copy(this.#fronts)}:{}),zetaCheckpoint:(await this.#host.save()).checkpoint};});}
 restore(save){return this.#serial(async()=>{if(this.#core)throw Error('Restore requires fresh session');try{
  if(save?.format==='zeta-session'){return this.#attach(await this.#host.restore(save),save);}
  if(save?.format!=='arkhe-psyche'||save.version!==1||!Array.isArray(save.commands)||save.commands.length>MAX_COMMANDS)throw Error('Unsupported PSYCHE save');
  this.#attach(await this.#host.restore(save.anchor),save.anchor);for(const c of save.commands)await this.#apply(c);
  const actual=(await this.#host.save()).checkpoint,expected=copy(save.zetaCheckpoint);if(!['1.7.0','1.7.1',...Object.values(SIMULATION_VERSIONS)].includes(expected?.engine?.version)||expected.engine.version!==actual.engine.version&&save.commands.some(c=>['motor','manipulation'].includes(c.kind)))throw Error('PSYCHE replay version mismatch');expected.engine.version=actual.engine.version;if(canonical(this.#fronts)!==canonical(save.waveFronts??[])||canonical(this.#core.view())!==canonical(save.psyche)||!checkpointEquivalent(actual,expected))throw Error('PSYCHE replay mismatch');return this.#result();
 }catch(e){this.#broken=true;throw e;}});}
}
