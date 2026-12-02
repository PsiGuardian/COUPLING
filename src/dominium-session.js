import {dominiumEquivalent} from './replay-comparison.js';
import {projectionDelta} from './projection.js';
// Versioned orchestration only. The physical adapter is injected at the composition root.
const copy=structuredClone;
const MAX_COMMANDS=4096;
export class DominiumSession{
 #host;#factory;#inventory;#initial;#view;#commands=[];#queue=Promise.resolve();#broken=false;#seedStock;#stride;#positions=new Map();
 constructor(psyche,inventoryFactory,stride=null){if(typeof inventoryFactory!=='function')throw Error('Native inventory provider required');this.#host=psyche;this.#factory=inventoryFactory;this.#stride=stride;}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p;}
 #require(){if(!this.#inventory||this.#broken)throw Error('Healthy DOMINIUM session required');}
 #spatial(view){const live=new Set(view.actors.map(a=>a.agentId));for(const id of this.#positions.keys())if(!live.has(id))this.#positions.delete(id);return {...view,actors:view.actors.map(a=>{const p=this.#positions.get(a.agentId);if(a.natura){this.#positions.delete(a.agentId);return a;}if(!p)return a;if(p.cell!==a.cell){this.#positions.delete(a.agentId);return a;}return {...a,x:p.x,z:p.z};})};}
 #publish(r){this.#view=this.#spatial(r.view);return {...r,view:{...copy(this.#view),inventory:this.#inventory.view()}};}
 async #attach(r,seedStock){this.#initial=await this.#host.save();this.#seedStock=seedStock;this.#inventory=this.#factory(r.view,seedStock);return this.#publish(r);}
 init(options){return this.#serial(async()=>{if(this.#inventory)throw Error('Already initialized');return this.#attach(await this.#host.init(options),true);});}
 observe(){return this.#serial(async()=>{this.#require();return this.#publish(await this.#host.observe());});}
 archive(id){return this.#serial(async()=>{this.#require();return this.#host.archive(id);});}
 async #apply(c){this.#require();if(!c||Object.getPrototypeOf(c)!==Object.prototype||this.#commands.length>=MAX_COMMANDS)throw Error('Invalid DOMINIUM command or journal full');let r;const before=this.#view;
  if(c.kind==='walk'){
   if(Object.keys(c).sort().join(',')!=='direction,kind'||!this.#stride)throw Error('Invalid CORPUS command');
   const l=before.psyche.link,a=before.actors.find(a=>a.agentId===l?.agentId);if(!a||!['possession','maintenance'].includes(l.phase)||l.progress<50||l.pending)throw Error('Movement unavailable');if(a.vita?.physiology?.dependent)throw Error('Movement refused: dependent child');
   const path=this.#stride(before,a.agentId,c.direction);if(!path.accepted)throw Error('Movement refused: '+path.reason);
   const crossing=path.to.cell!==a.cell;
   if(a.natura){r=await this.#host.command({kind:'motor',action:'explore',targetCell:path.to.cell,peerId:null,position:{x:path.to.x,z:path.to.z}});}
   else if(crossing){r=await this.#host.command({kind:'motor',action:'explore',targetCell:path.to.cell,peerId:null});}
   else{r=await this.#host.command({kind:'manipulation',action:'stride'});}
   if(!a.natura&&r.view.actors.some(b=>b.agentId===a.agentId&&b.cell===path.to.cell))this.#positions.set(a.agentId,path.to);
   try{this.#inventory.sync(before,this.#spatial(r.view));}catch(e){this.#broken=true;throw e;}
   r={...r,receipt:{...path,crossing,agentId:a.agentId}};
  }else if(c.kind==='item'){
   if(Object.keys(c).sort().join(',')!=='action,itemId,kind'||!['pickup','drop'].includes(c.action)||typeof c.itemId!=='string')throw Error('Invalid item command');
   const l=this.#view.psyche.link,a=this.#view.actors.find(a=>a.agentId===l?.agentId);if(!a||!['possession','maintenance'].includes(l.phase)||l.progress<50||l.pending||this.#view.psyche.energy<12)throw Error('Manipulation unavailable');if(a.vita?.physiology?.dependent&&c.action==='pickup')throw Error('Manipulation refused: dependent child');
   const staged=this.#inventory.stage(c.action,c.itemId,a,`item:${this.#commands.length}`);r=await this.#host.command({kind:'manipulation',action:c.action});staged.publish();r={...r,receipt:staged.receipt};
  }else if(c.kind==='manipulation')throw Error('Use physical item command');
  else if(c.kind==='step'){
   if(Object.keys(c).sort().join(',')!=='kind,n'||!Number.isInteger(c.n)||c.n<1||c.n>256||this.#view.tick+c.n>this.#initial.anchor.checkpoint.engine.config.maxTicks)throw Error('Invalid tick batch');
   // Each barrier observes losses; the inventory drops objects at the last known living position.
   try{for(let i=0;i<c.n;i++){const previous=this.#view;r=await this.#host.step(1);this.#inventory.sync(previous,this.#spatial(r.view));this.#view=this.#spatial(r.view);}}catch(e){this.#broken=true;throw e;}
  }else{const previous=this.#view;r=await this.#host.command(c);try{this.#inventory.sync(previous,this.#spatial(r.view));}catch(e){this.#broken=true;throw e;}}
  this.#commands.push(copy(c));return this.#publish({...r,delta:projectionDelta(before,this.#spatial(r.view))});
 }
 command(c){const x=copy(c);return this.#serial(()=>this.#apply(x));}
 step(n=1){return this.command({kind:'step',n});}
 async #save(){this.#require();return {format:'arkhe-dominium',version:this.#commands.some(c=>c.kind==='walk')?2:1,...(this.#commands.some(c=>c.kind==='walk')?{spatial:[...this.#positions.entries()].map(x=>copy(x))}:{}),anchor:copy(this.#initial),seedStock:this.#seedStock,commands:copy(this.#commands),psyche:await this.#host.save(),inventory:this.#inventory.snapshot()};}
 save(){return this.#serial(()=>this.#save());}
 restore(s){return this.#serial(async()=>{if(this.#inventory)throw Error('Restore requires fresh session');try{
  if(['zeta-session','arkhe-psyche'].includes(s?.format)){if(s.format==='arkhe-psyche'&&s.commands?.some(c=>c.kind==='manipulation'))throw Error('Physical transfers require complete DOMINIUM save');return this.#attach(await this.#host.restore(s),false);}
  if(s?.format!=='arkhe-dominium'||![1,2].includes(s.version)||typeof s.seedStock!=='boolean'||!Array.isArray(s.commands)||s.commands.length>MAX_COMMANDS)throw Error('Invalid DOMINIUM save');
  if(s.seedStock&&(s.anchor?.anchor?.checkpoint?.engine?.state?.tick!==0||s.anchor.commands?.length!==0))throw Error('Native reserve can only originate at foundation');await this.#attach(await this.#host.restore(s.anchor),s.seedStock);for(const c of s.commands)await this.#apply(c);
  if(!dominiumEquivalent(await this.#save(),s))throw Error('DOMINIUM replay mismatch');return this.#publish(await this.#host.observe());
 }catch(e){this.#broken=true;throw e;}});}
}
