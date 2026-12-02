// PERSISTENTIA adapter: store only visual settings and explicit identity associations.
const check=b=>{if(!b)throw Error('MORPHOS convergence checkpoint incompatible');};
const nat=x=>Number.isSafeInteger(x)&&x>=0,copy=structuredClone;
export function createConvergenceVisualPort({morphos:m,worldId,readLive,readRestored,validateStamp}={}){
 check(typeof worldId==='string'&&typeof readLive==='function'&&typeof readRestored==='function'&&typeof validateStamp==='function'&&typeof m?.RepresentationPopulation==='function'&&typeof m.projectConvergenceFrame==='function'&&typeof m.StructureScene==='function');
 function validate(s,barrier){
  check(s?.schema===1&&s.worldId===worldId&&nat(s.tick)&&nat(s.physicalRevision)&&s.visual?.version===1&&s.visual.worldId===worldId&&(s.mechanicsBindings===null||Array.isArray(s.mechanicsBindings)));
  const pop=new m.RepresentationPopulation(s.visual);
  check(JSON.stringify(pop.visualCheckpoint())===JSON.stringify(s.visual));
  if(s.mechanicsBindings!==null)check(s.mechanicsBindings.every(b=>b.worldId===worldId&&b.tick===s.tick&&b.physicalRevision===s.physicalRevision));
  return barrier===undefined||validateStamp(copy({worldId,tick:s.tick,physicalRevision:s.physicalRevision}),barrier)===true;
 }
 function reconstruct(s,sources){
  check(validate(s)&&sources?.view?.worldId===worldId&&sources.view.tick===s.tick&&sources.physical?.worldId===worldId&&sources.physical.tick===s.tick&&sources.physical.observation?.revision===s.physicalRevision);
  const {view,physical}=sources,physiology=sources.physiology??[];
  const population=new m.RepresentationPopulation(s.visual);
  population.apply({view,delta:{schema:1,worldId,tick:view.tick,fromTick:null,created:view.organisms,updated:[],removed:[]}});
  const frame=m.projectConvergenceFrame({view,physical,physiology},{...s.visual,...(s.mechanicsBindings===null?{}:{mechanicsBindings:s.mechanicsBindings})});
  if(s.mechanicsBindings!==null)check(Array.isArray(frame.mechanics)&&frame.mechanics.length===s.mechanicsBindings.length);
  const structure=new m.StructureScene(worldId,physical.observation);
  return {population,frame,structure,visual:copy(s.visual),mechanicsBindings:copy(s.mechanicsBindings)};
 }
 return Object.freeze({id:'morphos-convergence',version:'1.0.0',
  capture(){const live=readLive(),s={schema:1,worldId,tick:live.view.tick,physicalRevision:live.physical.observation.revision,visual:copy(live.visual),mechanicsBindings:copy(live.mechanicsBindings??null)};reconstruct(s,live);return s;},
  validate,
  restore(s,staged,barrier){check(validate(s,barrier));return reconstruct(s,readRestored(staged,barrier));}
 });
}
