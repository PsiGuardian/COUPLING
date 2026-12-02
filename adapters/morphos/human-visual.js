// Read-only translation of the ZETA public projection to MORPHOS anatomy.
// Breadth is a deterministic visual variation, not a hereditary trait.
export {humanMorphology,humanoidPose,kinesisFacing} from '../../../MORPHOS/src/index.js';
export function humanAppearance(actor){return {sex:actor.vita?.sex??'unknown',stage:actor.vita?.stage??'adult',breadth:.96+(actor.agentId%5)*.02};}
// IMAGO3D candidate — renderer consumes public local instances, never biological state.
export {humanUnitMesh,human3DInstances,humanActionPose,compileHuman3D,selectHumanLOD} from '../../../MORPHOS/src/index.js';
