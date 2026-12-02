// Provider-injected PHYSICAL OBSERVATION v1 orchestration.
const check=(x,m)=>{if(!x)throw Error('PHYSICAL OBSERVATION COUPLING: '+m);};
const copy=structuredClone,nat=v=>Number.isSafeInteger(v)&&v>=0;
function equal(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(x=>Object.hasOwn(b,x)&&equal(a[x],b[x]));}
export function createPhysicalObservationBridge({physicalPort:p,projectionPort:m,observationVersion=1}={}){
 check([1,2,3,4,5].includes(observationVersion),'unsupported observation version');
 check(p?.version===observationVersion&&['world','stepWorld','physiology','stepPhysiology'].every(k=>typeof p[k]==='function'),'HYDROS port v'+observationVersion+' required');
 check(m?.version===1&&['projectPhysicalWorld','projectPhysicalTransition','projectRegionalPhysiology'].every(k=>typeof m[k]==='function'),'MORPHOS projection v1 required');
 const read=(s,o)=>{const v=p.world(copy(s),copy(o));check(observationVersion===1?(v.schemaVersion===undefined||v.schemaVersion===1):v.schemaVersion===observationVersion,'native observation schema mismatch');return v;};
 return Object.freeze({version:1,...(observationVersion>=2?{observationVersion}:{}),
  observeWorld(scope,state,options={}){const observation=read(state,options);const projection=m.projectPhysicalWorld(scope,copy(observation));if(observationVersion>=2)check(projection?.observationSchemaVersion===observationVersion,'MORPHOS v'+observationVersion+' observation support required');return {observation:copy(observation),projection:copy(projection)};},
  prepareWorld(scope,state,command,options={}){
   check(command&&typeof command.id==='string'&&nat(command.expectedRevision),'transaction identity');
   const previous=read(state,{...options,includeContacts:false}),r=p.stepWorld(copy(state),copy(command),copy(options));
   check(previous.revision===state.revision&&r.receipt?.id===command.id&&r.receipt.kind===command.kind&&r.state?.revision===r.observation?.revision,'native receipt mismatch');
   if(!r.retry)check(command.expectedRevision===previous.revision,'stale new transaction');
   const observation=read(r.state,options);check(equal(observation,r.observation),'native observation mismatch');
   const transition=m.projectPhysicalTransition(scope,copy(previous),copy(r));
   if(observationVersion>=2)check(transition.projection?.observationSchemaVersion===observationVersion,'MORPHOS v'+observationVersion+' observation support required');
   check(transition.projection?.scope===scope&&transition.projection.revision===observation.revision&&transition.status===(r.retry?'retry':'committed'),'projection scope/revision');
   check(r.retry?equal(r.state,state)&&transition.delta===null:r.state.revision===state.revision+1,'native retry/revision mismatch');
   return copy({version:1,scope,expectedRevision:previous.revision,state:r.state,observation,transition});
  },
  observePhysiology(scope,graph,state){const observation=p.physiology(copy(graph),copy(state));return copy({observation,projection:m.projectRegionalPhysiology(scope,copy(observation),null)});},
  preparePhysiology(scope,graph,state,total){
   check(nat(total),'invalid reserve total');
   const before=p.physiology(copy(graph),copy(state)),r=p.stepPhysiology(copy(graph),copy(state),total),observation=p.physiology(copy(graph),copy(r.state));
   check(equal(observation,r.observation)&&observation.totalMicroReserve===total,'native physiology mismatch');
   const prior=new Map(before.regions.map(r=>[r.id,r.stockMicroReserve]));check(r.transport?.regions?.length===prior.size,'transport coverage');
   const seen=new Set();for(const v of r.transport.regions){check(prior.has(v.regionId)&&!seen.has(v.regionId)&&prior.get(v.regionId)===v.beforeMicroReserve,'transport before witness');seen.add(v.regionId);}
   const projection=m.projectRegionalPhysiology(scope,copy(observation),copy(r.transport));
   check(projection.scope===scope&&projection.totalMicroReserve===total,'physiology projection scope/total');
   return copy({version:1,scope,state:r.state,observation,transport:r.transport,projection});
  }
 });
}
export class CoupledPhysicalObservationWorld{
 #bridge;#scope;#current;#busy=false;
 constructor(bridge,{scope,state,options={}}={}){check(bridge?.version===1,'bridge v1 required');this.#bridge=bridge;this.#scope=scope;const native=copy(state);this.#current={state:native,...bridge.observeWorld(scope,native,options)};}
 observe(){return copy({observation:this.#current.observation,projection:this.#current.projection});}
 nativeState(){return copy(this.#current.state);}
 step(command,options={}){
  check(!this.#busy,'reentrant step');this.#busy=true;
  try{const n=this.#bridge.prepareWorld(this.#scope,copy(this.#current.state),command,options);check(n.expectedRevision===this.#current.state.revision,'host compare-and-swap');
   const next=copy({state:n.state,observation:n.observation,projection:n.transition.projection}),out=copy({receipt:n.transition.receipt,status:n.transition.status,delta:n.transition.delta,observation:next.observation,projection:next.projection});this.#current=next;return out;
  }finally{this.#busy=false;}
 }
}
