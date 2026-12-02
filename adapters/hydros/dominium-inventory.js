import {corpusBody} from '../../anatomy/src/corpus-body.js';
// A finite native reserve, deliberately distinct from the abstract MATTER experiment ledger.
// HYDROS is the sole owner/mass authority. Spatial positions are host projection coordinates.
import {HydrosMaterials,HydrosTransformation} from '../../../HYDROS/index.js';
const ref={id:'dominium-native-stone',revision:1};
const ground='world:ground',owner=id=>'agent:'+id;
export const INVENTORY_RULES=Object.freeze({version:1,reachM:1.2,maxOwners:1023,maxHeld:1});
const check=(x,m)=>{if(!x)throw Error('Inventory refused: '+m);};
const copy=structuredClone;
const pos=a=>({cell:a.cell,x:a.x,z:a.z});
const part={ref,massG:1280,waste:false,shape:{kind:'cuboid',sizeMm:[80,80,80]}};
export class DominiumInventory{
 #ledger;#locations=new Map();
 constructor(view,seedStock=true){
  const m=new HydrosMaterials();m.registerSubstance({...ref,properties:{density:{value:2500,status:'estimated',source:'W13 scenario model; not measured'}},provenance:{kind:'scenario',source:'W13 native reserve; no claim of extraction from MATTER'}});
  const owners=[ground,...Array.from({length:INVENTORY_RULES.maxOwners},(_,i)=>owner(i+1))].map(id=>({id,energyUJ:0,capabilities:['transfer']}));
  const items=seedStock?view.actors.slice(0,80).map(a=>{const id='stone:'+a.agentId;this.#locations.set(id,{...pos(a),x:a.x+.4});return {id,owner:ground,kind:'piece',parts:[copy(part)]};}):[];
  this.#ledger=new HydrosTransformation({materials:m.snapshot(),owners,items,policy:{splitUJ:1,assembleUJ:1,disassembleUJ:1,cutUJPerMm2:1,source:'Transfer-only scenario; no fabrication budget'}});this.#ledger.assert();
 }
 #transfer(ledger,item,recipient,tag){return ledger.commit({operationId:tag,actor:item.owner,kind:'transfer',inputIds:[item.id],recipient});}
 view(){return this.#ledger.list().map(item=>({...item,location:item.owner===ground?copy(this.#locations.get(item.id)):null,holder:item.owner===ground?null:Number(item.owner.slice(6))}));}
 snapshot(){return {schemaVersion:1,ledger:this.#ledger.snapshot(),locations:[...this.#locations.entries()].map(x=>copy(x))};}
 stage(action,itemId,agent,tag){
  check(agent&&agent.agentId<=INVENTORY_RULES.maxOwners,'owner capacity or absent agent');check(['pickup','drop'].includes(action),'unknown operation');
  const item=this.#ledger.list().find(x=>x.id===itemId);check(item,'unknown object');const own=owner(agent.agentId),locations=new Map(this.#locations),base=this.#ledger,ledger=base.fork();
  if(action==='pickup'){const p=locations.get(itemId);check(item.owner===ground&&p&&p.cell===agent.cell&&Math.hypot(p.x-agent.x,p.z-agent.z)<=INVENTORY_RULES.reachM*(agent.vita?.growth??1),'not within reach or not on ground');check(this.#ledger.list(own).length<INVENTORY_RULES.maxHeld,'hands occupied');check(item.parts.reduce((n,p)=>n+p.massG,0)<=corpusBody(agent.agentId,agent.vita).maxCarryMassG,'body load capacity');locations.delete(itemId);}
  else{check(item.owner===own,'not owned');locations.set(itemId,{...pos(agent),x:agent.x+.4});}
  const receipt=this.#transfer(ledger,item,action==='pickup'?own:ground,tag);ledger.assert();
  let published=false;return {receipt,publish:()=>{check(!published&&this.#ledger===base,'stale staged transfer');published=true;this.#ledger=ledger;this.#locations=locations;}};
 }
 sync(previous,next){const live=new Set(next.actors.map(a=>a.agentId)),ledger=this.#ledger.fork(),locations=new Map(this.#locations);let changed=false;for(const item of this.#ledger.list()){if(item.owner===ground)continue;const id=Number(item.owner.slice(6));if(live.has(id))continue;const a=previous.actors.find(x=>x.agentId===id);check(a,'missing last living position');this.#transfer(ledger,item,ground,`death:${next.tick}:${item.id}`);locations.set(item.id,pos(a));changed=true;}if(changed){ledger.assert();this.#ledger=ledger;this.#locations=locations;}}
}
