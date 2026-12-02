// Durable native physical checkpoint, committed before a transition is exposed.
// Single owner; independent from the intent journal, which can reconcile a lost acknowledgement.
import {CoupledPhysicalObservationWorld} from './physical-observation.mjs';
const check=b=>{if(!b)throw Error('TRANSACTIO physical checkpoint');};
function commitSync(store,value){const result=store.commit(value);check(!result||typeof result.then!=='function');}
export class DurablePhysicalWorld{
 #world;#store;#bridge;#port;#scope;#broken=false;#busy=false;
 constructor(bridge,port,store,{scope,initialState}){
  check(bridge?.version===1&&port?.version===1&&typeof port.restore==='function'&&typeof port.checkpoint==='function'&&typeof store?.load==='function'&&typeof store.commit==='function'&&typeof scope==='string'&&scope.length>0);
  this.#bridge=bridge;this.#port=port;this.#store=store;this.#scope=scope;
  const saved=store.load();let state;
  if(saved?.version===1&&Array.isArray(saved.entries)&&saved.entries.length===0){
   check(initialState!==undefined);state=port.restore(port.checkpoint(initialState));
   commitSync(store,{version:1,scope,checkpoint:port.checkpoint(state)});
  }else{check(saved?.version===1&&saved.scope===scope&&saved.checkpoint);state=port.restore(saved.checkpoint);}
  this.#world=new CoupledPhysicalObservationWorld(bridge,{scope,state});
 }
 #ready(){check(!this.#broken&&!this.#busy);}
 nativeState(){this.#ready();return this.#world.nativeState();}
 observe(){this.#ready();return this.#world.observe();}
 step(command,options={}){
  this.#ready();this.#busy=true;
  try{
   const next=new CoupledPhysicalObservationWorld(this.#bridge,{scope:this.#scope,state:this.#world.nativeState(),options});
   const result=next.step(command,options);
   if(result.status==='committed'){
    const checkpoint=this.#port.checkpoint(next.nativeState());
    try{commitSync(this.#store,{version:1,scope:this.#scope,checkpoint});}catch(e){this.#broken=true;throw e;}
   }else check(result.status==='retry');
   this.#world=next;return result;
  }finally{this.#busy=false;}
 }
}
