import {configurePhysicsPort} from '../../../ZETA/src/physics-port.js';
import {matterPort} from '../hydros/matter-port.js';
configurePhysicsPort(matterPort);
export const dependencies=Object.freeze({physicsPort:matterPort});
