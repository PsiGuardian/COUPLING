// Single browser host facade, publishes only representations of the completed native observation.
import {RepresentationPopulation} from '../../../MORPHOS/src/projection/representation-v1.js';
export function createRepresentationBrowserHost(host,readRepresentation,{visualAlgorithm=2,animalVisualAlgorithm=2,lod='far'}={}){
 if(typeof readRepresentation!=='function')throw Error('REPRESENTATION reader required');
 let population=null,worldId=null,queue=Promise.resolve(),failed=false;
 const serial=fn=>{const p=queue.then(()=>{if(failed)throw Error('REPRESENTATION browser host invalidated');return fn();});queue=p.catch(()=>{});return p;};
 const publish=async(method,args)=>serial(async()=>{
  const result=await host[method](...args);
  try{
   const packet=await readRepresentation(),view=result.view;
   if(packet.view.worldId!==view.worldId||packet.view.tick!==view.tick)throw Error('REPRESENTATION browser stamp mismatch');
   if(method==='init'||method==='restore'||population===null){worldId=view.worldId;population=new RepresentationPopulation({worldId,visualAlgorithm,animalVisualAlgorithm,lod});}
   if(worldId!==view.worldId)throw Error('REPRESENTATION browser world changed');
   const geometry=population.apply(packet);
   return {...result,view:{...view,representation:{version:1,worldId,tick:view.tick,visual:population.visualCheckpoint(),delta:geometry}}};
  }catch(e){failed=true;throw e;}
 });
 return Object.freeze({init:(...a)=>publish('init',a),restore:(...a)=>publish('restore',a),step:(...a)=>publish('step',a),command:(...a)=>publish('command',a),observe:(...a)=>publish('observe',a),archive:(...a)=>serial(()=>host.archive(...a)),save:(...a)=>serial(()=>host.save(...a))});
}
