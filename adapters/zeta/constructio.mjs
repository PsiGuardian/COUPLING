// CONSTRUCTIO A: reuse the existing perceptual transport for a second protocol.
// No physical commands and no shared cognition. One reservation per participant.
import {IntentioTransport} from './intentio-transport.mjs';
const check=b=>{if(!b)throw RangeError('CONSTRUCTIO agreement arbitration');};
const terminal=new Set(['declined','expired','withdrawn']);
const owners=cp=>[...new Set(cp.rows.filter(e=>!terminal.has(e.status)).flatMap(e=>[e.offer.requester,e.offer.recipient]))].sort();
export function configurationTransport(codec){
 return new IntentioTransport({normalizeIntentio:codec.normalizeConfigurationOffer,intentioEvent:codec.configurationOfferEvent,channel:'configuratio'});
}
export function restoreConfigurationTransport(checkpoint,barrier,codec){
 return IntentioTransport.restore(checkpoint,barrier,{normalizeIntentio:codec.normalizeConfigurationOffer,intentioEvent:codec.configurationOfferEvent,channel:'configuratio'});
}
function sessionPort(s){
 return {capture:()=>s.capture(),publicView:()=>s.publicView(),privateHistory:id=>s.privateHistory(id),intentioProposal:id=>s.configuratioProposal(id),intentioResponses:id=>s.configuratioResponses(id),intentioReview:(id,o)=>s.configuratioReview(id,o)};
}
export class ConstructioCoordinator{
 #material;#mechanical;
 constructor(material,mechanical){
  check(material?.checkpoint&&mechanical?.checkpoint&&(material.checkpoint().channel??'intentio')==='intentio'&&mechanical.checkpoint().channel==='configuratio');
  this.#material=material;this.#mechanical=mechanical;this.#disjoint();
 }
 #disjoint(){const a=owners(this.#material.checkpoint()),b=owners(this.#mechanical.checkpoint());check(!a.some(x=>b.includes(x)));return b;}
 // Sensor composition reserves both protocol namespaces. Presence-gated
 // delivery and acknowledged replies remain those of the original transport.
 sensor(base,options){return this.#mechanical.sensor(this.#material.sensor(base,options),options);}
 round(s,readLocal,{held=[]}={}){
  check(Array.isArray(held)&&held.length<=4096);const before=[...new Set([...this.#disjoint(),...held])].sort();s.capture();
  const material=this.#material.round(s,readLocal,{excluded:before});
  const mechanical=this.#mechanical.round(sessionPort(s),()=>null,{excluded:owners(this.#material.checkpoint()),reserved:held});
  check(material.tick===mechanical.tick);return {tick:material.tick,material,mechanical,reserved:[...new Set([...this.#disjoint(),...held])].sort()};
 }
 // A reservation is an agenda exclusion, NOT permission to move. Only an
 // active, acknowledged agreement can yield current private hypotheses.
 review(s,id){
  const cp=this.#mechanical.checkpoint(),tick=s.publicView().tick,e=cp.rows.find(x=>x.offer.id===id);
  if(cp.lastRound!==tick||e?.status!=='active'||e.acknowledgedTick===null)return null;
  const o=e.offer,rows=[o.requester,o.recipient].map(observer=>s.configuratioReview(observer,o));
  if(rows.some((r,i)=>r?.status!=='continue-hypothesis'||r.id!==id||r.tick!==tick||r.observer!==[o.requester,o.recipient][i]||!r.hypothesis))return null;
  return {offer:structuredClone(o),hypotheses:rows.map(r=>structuredClone(r.hypothesis))};
 }
 usesMaterial(transport){return transport===this.#material;}
 reservations(){return this.#disjoint();}
 checkpoint(){return {version:1,material:this.#material.checkpoint(),mechanical:this.#mechanical.checkpoint()};}
 static restore(cp,barrier,materialCodec,mechanicalCodec){check(cp?.version===1&&cp.material.lastRound===cp.mechanical.lastRound);return new ConstructioCoordinator(IntentioTransport.restore(cp.material,barrier,materialCodec),restoreConfigurationTransport(cp.mechanical,barrier,mechanicalCodec));}
}
