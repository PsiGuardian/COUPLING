import {checkCorpusStride} from '../hydros/corpus-movement.js';
import {checkDominiumRoute} from '../hydros/dominium-movement.js';
import {DominiumSession} from '../../src/dominium-session.js';
import {DominiumInventory} from '../hydros/dominium-inventory.js';
import {ZetaClient,workerTransport} from '../../../ZETA/src/sdk.js';
import {PsycheSession} from '../../src/psyche-session.js';
import {createRepresentationBrowserHost} from './representation-browser-host.js';
import {CoupledObservation} from '../../src/session.js';
// Only the composition root knows the worker, engine SDK and physics adapter.
export function openBrowserObservation({representation=false}={}){
 const worker=new Worker(new URL('./session-worker.js',import.meta.url),{type:'module'});
 const host=new CoupledObservation(new ZetaClient(workerTransport(worker),{prefix:'oculus-'+crypto.randomUUID()}),{movement:checkDominiumRoute});
 const dominium=new DominiumSession(new PsycheSession(host),(view,seed)=>new DominiumInventory(view,seed),checkCorpusStride);
 return {host:representation?createRepresentationBrowserHost(dominium,()=>host.representation()):dominium,close:()=>worker.terminate()};
}
