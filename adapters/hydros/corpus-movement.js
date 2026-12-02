import {path as naturaPath,cellAt as naturaCell} from '../../../HYDROS/natura.js';
import {corpusBody} from '../../anatomy/src/corpus-body.js';
// Spatial port for short controlled strides. The population remains ZETA's.
import {evaluateGroundPath} from '../../../HYDROS/kinematics.js';
import {terrainHeight} from '../../../HYDROS/world-geometry.js';
export const CORPUS_RULES=Object.freeze({version:1,strideM:.6,radiusM:.29,heightM:1.75,energyPerStride:2,bounds:{minX:5,maxX:25,minZ:-17,maxZ:17}});
const {minX,maxX,minZ,maxZ}=CORPUS_RULES.bounds;
const dir={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
export function spatialCell(x,z,g){if(!Number.isSafeInteger(g?.width)||!Number.isSafeInteger(g?.height)||g.width<1||g.height<1||!Number.isFinite(x)||!Number.isFinite(z)||x<minX||x>=maxX||z<minZ||z>=maxZ)return null;return Math.floor((z-minZ)/(maxZ-minZ)*g.height)*g.width+Math.floor((x-minX)/(maxX-minX)*g.width);}
export function checkCorpusStride(view,agentId,direction){
 const a=view.actors.find(x=>x.agentId===agentId),d=Object.hasOwn(dir,direction)?dir[direction]:null;
 if(!a||!d)return {accepted:false,reason:'invalid stride'};
 if(a.vita&&(a.vita.health<10||a.vita.energy<3))return {accepted:false,reason:'body unavailable'};
 const stride=CORPUS_RULES.strideM*(a.vita?.growth??1);const to={x:Math.round((a.x+d[0]*stride)*1e9)/1e9,z:Math.round((a.z+d[1]*stride)*1e9)/1e9};
 to.cell=a.natura?naturaCell(view.grid,to):spatialCell(to.x,to.z,view.grid);if(to.cell===null)return {accepted:false,reason:'world boundary'};
 const body=corpusBody(agentId,a.vita),r=body.radiusM,h=body.heightM,obstacles=[];
 for(const b of view.actors){if(b.agentId===agentId)continue;const other=corpusBody(b.agentId,b.vita),br=other.radiusM,dx=a.x-b.x,dz=a.z-b.z,tx=to.x-b.x,tz=to.z-b.z;
  // Existing overlaps from historical projection may only be escaped, never deepened.
  if(Math.abs(dx)<=r+br&&Math.abs(dz)<=r+br&&dx*d[0]+dz*d[1]>=0&&Math.hypot(tx,tz)>Math.hypot(dx,dz))continue;
  const y=terrainHeight(b.x,b.z);obstacles.push({id:`agent:${b.agentId}`,min:[b.x-br,y,b.z-br],max:[b.x+br,y+other.heightM,b.z+br]});}
 if(a.natura){const receipt=naturaPath(view.grid,a,to,stride,r,h,obstacles);return {...receipt,...(receipt.accepted?{to}:{})};}
 const n=4,points=Array.from({length:n+1},(_,i)=>{const x=a.x+(to.x-a.x)*i/n,z=a.z+(to.z-a.z)*i/n;return [x,terrainHeight(x,z),z];});
 const receipt=evaluateGroundPath({points,radiusM:r,heightM:h,maxGrade:.5,maxSegmentM:.3,maxDistanceM:1,bounds:{min:[minX-r,-1,minZ-r],max:[maxX+r,4,maxZ+r]},obstacles});
 return {...receipt,...(receipt.accepted?{to}: {})};
}
