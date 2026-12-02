import {createPhysicalObservationBridge} from '../../src/physical-observation.mjs';
export function connectPhysicalObservation(hydros,morphos,{observationVersion=1}={}){
 return createPhysicalObservationBridge({observationVersion,physicalPort:observationVersion===1?hydros?.physicalObservationPort:hydros?.['physicalObservationPortV'+observationVersion],projectionPort:{version:1,projectPhysicalWorld:morphos?.projectPhysicalWorld,projectPhysicalTransition:morphos?.projectPhysicalTransition,projectRegionalPhysiology:morphos?.projectRegionalPhysiology}});
}
