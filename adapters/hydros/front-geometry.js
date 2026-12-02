export {radialBand,sweptRadialContact,segmentBoxLength} from '../../../HYDROS/radial-front.js';
import {worldObstacles} from '../../../HYDROS/world-geometry.js';
export const frontObstacles=Object.freeze(worldObstacles().map(o=>Object.freeze({id:o.id,minX:o.min[0],maxX:o.max[0],minZ:o.min[2],maxZ:o.max[2]})));
