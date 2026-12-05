// Selective vendor ABI v1. Metadata only until a capability is requested.
// This entry point never starts a world, worker, scheduler or render loop.
const deepFreeze=value=>{if(value&&typeof value==='object'){for(const v of Object.values(value))deepFreeze(v);Object.freeze(value);}return value;};
export const manifest=deepFreeze({
  "abi": 1,
  "framework": "COUPLING",
  "frameworkVersion": "0.6.0",
  "sourceBase": "4546bd7fdba565a31e0fa9439b1ea3491e8f5b8d",
  "modules": [
    "adapters/hydros/perturbatio.mjs",
    "adapters/hydros/transfiguratio.mjs",
    "adapters/hydros/vascularis.mjs",
    "adapters/zeta/cooperatio-transport.mjs",
    "adapters/zeta/coordinatio.mjs",
    "adapters/zeta/executio.mjs",
    "adapters/zeta/fab-c23-trials.mjs",
    "adapters/zeta/fabrication-authority-file.mjs",
    "adapters/zeta/gestus-vivens.mjs",
    "adapters/zeta/ins-c24.mjs",
    "adapters/zeta/manipulatio.mjs",
    "adapters/zeta/motus-continuus.mjs",
    "adapters/zeta/native-fabrication-transaction.mjs",
    "adapters/zeta/praxis.mjs",
    "adapters/zeta/realisatio.mjs",
    "adapters/zeta/regulatio.mjs",
    "adapters/zeta/reservatio.mjs",
    "adapters/zeta/stabilitas.mjs",
    "adapters/zeta/synergia.mjs",
    "src/causalitas.mjs",
    "src/contractus-registry.mjs",
    "src/event-calendar.mjs",
    "src/persistentia.mjs",
    "src/physical-observation.mjs",
    "src/representation-feed.mjs",
    "src/route-graph.mjs",
    "src/rolling-terrain-transaction.mjs",
    "src/checkpoint-value.mjs",
    "src/sparse-records.mjs",
    "src/indexed-checkpoint.mjs",
    "src/sparse-checkpoint.mjs",
    "src/scalabilitas.mjs",
    "src/temporis.mjs",
    "src/transactio.mjs",
    "src/universalis.mjs",
    "src/verificatio.mjs"
  ],
  "vendorFiles": [
    "LICENSE",
    "plugin.js",
    "src/event-calendar.mjs",
    "src/route-graph.mjs",
    "src/persistentia.mjs",
    "src/rolling-terrain-transaction.mjs",
    "src/checkpoint-value.mjs",
    "src/sparse-records.mjs",
    "src/indexed-checkpoint.mjs",
    "src/sparse-checkpoint.mjs",
    "src/scalabilitas.mjs"
  ],
  "capabilities": [
    {"id":"transactio.initializeRollingTerrain","module":"src/rolling-terrain-transaction.mjs","symbol":"initializeRollingTerrain","kind":"coordination","dependencies":[]},
    {"id":"transactio.commitRollingTerrain","module":"src/rolling-terrain-transaction.mjs","symbol":"commitRollingTerrain","kind":"coordination","dependencies":[]},
    {"id":"transactio.commitIndexedRollingTerrain","module":"src/rolling-terrain-transaction.mjs","symbol":"commitIndexedRollingTerrain","kind":"coordination","dependencies":[]},
    {"id":"transactio.initializeIndexedRollingTerrain","module":"src/rolling-terrain-transaction.mjs","symbol":"initializeIndexedRollingTerrain","kind":"coordination","dependencies":[]},
    {"id":"transactio.commitRollingTerrainBatch","module":"src/rolling-terrain-transaction.mjs","symbol":"commitRollingTerrainBatch","kind":"coordination","dependencies":[]},
    {"id":"persistentia.SparseCheckpointStore","module":"src/sparse-checkpoint.mjs","symbol":"SparseCheckpointStore","kind":"coordination","dependencies":["src/sparse-records.mjs","src/checkpoint-value.mjs"]},
    {"id":"persistentia.IndexedCheckpointStore","module":"src/indexed-checkpoint.mjs","symbol":"IndexedCheckpointStore","kind":"coordination","dependencies":["src/sparse-records.mjs","src/checkpoint-value.mjs"]},
    {
      "id": "route-graph.RouteGraph",
      "module": "src/route-graph.mjs",
      "symbol": "RouteGraph",
      "kind": "coordination",
      "dependencies": ["src/event-calendar.mjs"]
    },
    {
      "id": "event-calendar.EventCalendar",
      "module": "src/event-calendar.mjs",
      "symbol": "EventCalendar",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.SpatialIndex",
      "module": "src/scalabilitas.mjs",
      "symbol": "SpatialIndex",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.eventRangeIndex",
      "module": "src/scalabilitas.mjs",
      "symbol": "eventRangeIndex",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.instrumentPort",
      "module": "src/scalabilitas.mjs",
      "symbol": "instrumentPort",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.providerBudget",
      "module": "src/scalabilitas.mjs",
      "symbol": "providerBudget",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.MeteredCalendar",
      "module": "src/scalabilitas.mjs",
      "symbol": "MeteredCalendar",
      "kind": "coordination",
      "dependencies": []
    },
    {
      "id": "scalabilitas.orderedReadBatch",
      "module": "src/scalabilitas.mjs",
      "symbol": "orderedReadBatch",
      "kind": "coordination",
      "dependencies": []
    }
  ]
});
const loaders=Object.freeze({
  "src/rolling-terrain-transaction.mjs":()=>import("./src/rolling-terrain-transaction.mjs"),
  "src/indexed-checkpoint.mjs":()=>import("./src/indexed-checkpoint.mjs"),
  "src/sparse-checkpoint.mjs":()=>import("./src/sparse-checkpoint.mjs"),
  "src/route-graph.mjs":()=>import("./src/route-graph.mjs"),
  "src/event-calendar.mjs":()=>import("./src/event-calendar.mjs"),
  "src/scalabilitas.mjs":()=>import("./src/scalabilitas.mjs")
});
const modules=new Map();
const capabilities=new Map(manifest.capabilities.map(row=>[row.id,row]));
export function listCapabilities(){return manifest.capabilities;}
export function listModules(){return manifest.modules;}
export async function loadCapability(id){
  const row=capabilities.get(id);
  if(!row)throw new RangeError('Unqualified capability: '+id);
  if(!modules.has(row.module)){
    const pending=loaders[row.module]();
    modules.set(row.module,pending);
    pending.catch(()=>{if(modules.get(row.module)===pending)modules.delete(row.module);});
  }
  const value=(await modules.get(row.module))[row.symbol];
  if(typeof value!=='function')throw new TypeError('Invalid callable export: '+id);
  return value;
}
