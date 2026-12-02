import {corpusBody} from '../../anatomy/src/corpus-body.js';
// Composition adapter. HYDROS owns static kinematic admission; no position mutation here.
import {evaluateGroundPath} from '../../../HYDROS/kinematics.js';
import {terrainHeight} from '../../../HYDROS/world-geometry.js';
import {projectPosition} from '../../src/projection.js';
export function checkDominiumRoute(view,command){
 const a=view.actors.find(x=>x.agentId===command.agentId),g=view.grid,cell=command.targetCell;
 if(!a||!Number.isInteger(cell)||cell<0||cell>=g.width*g.height||Math.abs(cell%g.width-a.cell%g.width)+Math.abs(Math.floor(cell/g.width)-Math.floor(a.cell/g.width))!==1)return {accepted:false,reason:'nonadjacent cell'};
 const to=projectPosition(a.agentId,cell,g),n=Math.max(1,Math.ceil(Math.hypot(to.x-a.x,to.z-a.z)/.2)),points=Array.from({length:n+1},(_,i)=>{const x=a.x+(to.x-a.x)*i/n,z=a.z+(to.z-a.z)*i/n;return [x,terrainHeight(x,z),z];});
 // The current active clearing has no rendered static trees/rocks; the Ark is outside it.
 // Bounds include the body radius and only cover this declared region, not the whole landscape.
 const body=a.vita?corpusBody(a.agentId,a.vita):{radiusM:.29,heightM:1.75};return evaluateGroundPath({points,radiusM:body.radiusM,heightM:body.heightM,maxGrade:.5,maxSegmentM:.3,maxDistanceM:12,bounds:{min:[4.5,-1,-17.5],max:[25.5,4,17.5]},obstacles:[]});
}
