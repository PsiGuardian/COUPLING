import {setup,visualRegistry} from '../../adapters/fabrication/src/fixture.js';
import {NativeCutBridge} from '../../adapters/fabrication/src/native-cut.js';
import {NativePolicy,MAX_TICKS} from './policy.js';
import {HistoricalAppearance} from '../../imago/src/historical-sprite.js';
import {canonical} from '../../../MORPHOS/src/index.js';
const check=(x,m)=>{if(!x)throw Error('W8 host: '+m)};
const equal=(a,b)=>canonical(a)===canonical(b);
// Only expected explicit solver refusals are learning signals; protocol/geometry errors halt.
const refusal=e=>/^(HYDROS session: )?HYDROS transformation: (insufficient-granularity(?:: cut mass)?|insufficient-energy|mass\/volume inconsistent with declared density interval)$/.test(e.message);
export class NativeEmergence {
 #w;#p;#busy=false;#halted=false;#horizontal=0;
 constructor(world,policy){this.#w=world;this.#p=policy;}
 static async create(config={}){return new NativeEmergence(await setup(config),new NativePolicy(config));}
 get policy(){return this.#p.snapshot()}
 report(){return this.#p.report()}
 async observe(){return this.#w.z.call('observe')}
 async inventory(){return this.#w.bridge.inventory()}
 async physicalReport(){return this.#w.bridge.report()}
 async #resolve(){const p=this.#p.snapshot().pending;if(!p)return null;const operationId=p.proposal.operationId;let r;try{r=await this.#w.bridge.commit(p.proposal);}catch(e){if(this.#w.h.uncertain)throw e;const existing=await this.#w.h.receipt('cut:'+operationId);if(existing||!refusal(e))throw e;return this.#p.settle({operationId,status:'refused',reason:e.message});}return this.#p.settle({operationId,status:'committed',receipt:r.receipt});}
 async step(){check(!this.#busy&&!this.#halted,'busy or halted');this.#busy=true;try{if(this.#p.snapshot().pending)return await this.#resolve();check(this.#p.snapshot().tick<MAX_TICKS,'tick budget');await this.#w.z.call('step',{n:1});const o=await this.observe(),c=await this.#w.z.call('confluenceReport'),events=c.history.filter(e=>e.tick===o.tick),missed=c.totals.horizontal-this.#horizontal-events.filter(e=>e.type==='horizontal').length;this.#horizontal=c.totals.horizontal;this.#p.advance(o,events,missed);this.#p.propose(o,await this.inventory());return await this.#resolve();}catch(e){this.#halted=true;throw e;}finally{this.#busy=false;}}
 // A fresh client bound to the same authority can reconcile only an unresolved fabrication.
 // No ZETA step is repeated; unrelated faults remain terminal.
 async recover(h){check(this.#halted&&!this.#busy&&this.#p.snapshot().pending,'no recoverable pending fabrication');this.#busy=true;try{const s=this.#p.snapshot(),bridge=new NativeCutBridge(h,visualRegistry()),pending=await h.receipt('cut:'+s.pending.proposal.operationId),report=await bridge.report();check(report.operations===this.report().committed+Number(pending!==null)&&report.energy.residualUJ==='0','recovery ledger');for(const t of s.trials){const tx=await h.receipt('cut:'+t.proposal.operationId);check(t.status==='committed'?equal(tx?.results[0],t.receipt):tx===null,'recovery receipt binding');}check(BigInt(report.energy.spentUJ)===BigInt(this.report().spentUJ)+BigInt(pending?.results[0]?.energyCostUJ??0),'recovery energy');this.#w.h=h;this.#w.bridge=bridge;const r=await this.#resolve();await this.#consistent();this.#halted=false;return r;}finally{this.#busy=false;}}
 async #consistent(){const s=this.#p.snapshot(),o=await this.observe(),r=await this.physicalReport(),live=new Set(o.agents.map(a=>a.id));check(o.tick===s.tick&&(!s.worldId||s.worldId===o.worldId),'clock');check(s.memories.every(m=>live.has(m.id)),'living memories');const successes=s.trials.filter(t=>t.status==='committed');check(r.operations===successes.length&&r.energy.residualUJ==='0'&&r.energy.spentUJ===this.report().spentUJ,'physical ledger');for(const t of s.trials){const tx=await this.#w.h.receipt('cut:'+t.proposal.operationId);check(t.status==='committed'?equal(tx?.results[0],t.receipt):tx===null,'receipt binding');}return true;}
 async checkpoint(){check(!this.#busy&&!this.#halted&&!this.#p.snapshot().pending,'not quiescent');this.#busy=true;try{await this.#consistent();return {version:1,zeta:await this.#w.z.call('exportSave'),hydros:await this.#w.h.checkpoint(),policy:this.#p.snapshot()};}finally{this.#busy=false;}}
 // A visual selection is not a ZETA action, or an inventory transfer. Read current physical ownership every time.
 async appearance(agentId,itemId,socket='hand.R'){check(!this.#busy&&!this.#halted,'not quiescent');this.#busy=true;try{const o=await this.observe();check(o.agents.some(a=>a.id===agentId),'agent not alive');const item=(await this.inventory()).find(i=>i.id===itemId);check(item&&item.owner==='agent:'+agentId,'not current owner');const t=this.#p.snapshot().trials.find(t=>t.status==='committed'&&t.receipt.outputs.some(i=>i.id===itemId));check(t,'not a fabricated output');const tx=await this.#w.h.receipt('cut:'+t.proposal.operationId);check(equal(tx?.results[0],t.receipt)&&t.receipt.outputs.some(i=>equal(i,item)),'unverified item');const design=this.#w.bridge.design(item);design.sockets=[{id:'grip',nodeId:'block',position:[0,0,0],rotation:[0,0,0,1]}];const equipment=[{objectId:item.id,mode:'rigid',bindings:[{id:'hold',designRef:{id:design.designId,revision:1},socket,objectSocket:'grip'}]}];return {appearance:new HistoricalAppearance([design],visualRegistry(),equipment),item,operationId:t.proposal.operationId,geometryStatus:'candidate',physicalModel:t.receipt.physicalModel};}finally{this.#busy=false;}}
}
