import {createPhysicalObservationBridge} from '../../src/physical-observation.mjs';
export function connectPhysicalObservation(hydros,morphos){
 return createPhysicalObservationBridge({physicalPort:hydros?.physicalObservationPort,projectionPort:{version:1,projectPhysicalWorld:morphos?.projectPhysicalWorld,projectPhysicalTransition:morphos?.projectPhysicalTransition,projectRegionalPhysiology:morphos?.projectRegionalPhysiology}});
}
