// Dedicated pure spatial query worker; no provider mutations or shared mutable state.
import {parentPort,workerData} from 'node:worker_threads';
import {SpatialIndex} from '../../src/scalabilitas.mjs';
const {rows,queries,cellSize}=workerData;
const index=new SpatialIndex(rows,{cellSize});
parentPort.postMessage(queries.map(q=>({id:q.id,matches:index.within(q.center,q.radius)})));
