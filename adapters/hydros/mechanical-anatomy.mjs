// HC-01 read-only bridge. One detached native state is the source of both reads.
const check=(x,m)=>{if(!x)throw TypeError('HC-01 coupling: '+m);};
export function connectMechanicalAnatomy(hydros,morphos){
 const port=hydros?.physicalObservationPortV5;
 check(port?.version===5&&typeof port.world==='function'&&typeof hydros.observeMechanicalAnatomy==='function'&&typeof morphos?.projectMechanicalAnatomy==='function','explicit HC-01 and v5 providers required');
 return Object.freeze({version:1,observe({worldId,state,actorId,expectedRevision,representation=null,bindings=[]}={}){
  check(state?.version===5&&Number.isSafeInteger(expectedRevision)&&expectedRevision>=0&&state.revision===expectedRevision,'native revision');
  const snapshot=structuredClone(state),observation=port.world(snapshot,{includeContacts:false}),anatomy=hydros.observeMechanicalAnatomy(snapshot,actorId);
  check(observation.revision===expectedRevision&&anatomy.actorId===actorId&&anatomy.version===1,'native witness mismatch');
  return morphos.projectMechanicalAnatomy({worldId,physicalRevision:expectedRevision,observation,anatomy,representation,bindings});
 }});
}
