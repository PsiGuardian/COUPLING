import {createPhysicalObservationBridge} from '../../src/physical-observation.mjs';
export function connectPhysicalObservation(hydros,morphos,{observationVersion=1}={}){
 return createPhysicalObservationBridge({observationVersion,physicalPort:observationVersion===2?hydros?.physicalObservationPortV2:hydros?.physicalObservationPort,projectionPort:{version:1,projectPhysicalWorld:morphos?.projectPhysicalWorld,projectPhysicalTransition:morphos?.projectPhysicalTransition,projectRegionalPhysiology:morphos?.projectRegionalPhysiology}});
}
