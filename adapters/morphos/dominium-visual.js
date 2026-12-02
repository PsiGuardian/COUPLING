// Read-only projection of an actual HYDROS inventory part. No ownership or fabrication.
import {MaterialRegistry,compileShape,transform,rasterSprite} from '../../../MORPHOS/src/index.js';
export function nativePartShape(part,{held=false}={}){
 if(part?.ref?.id!=='dominium-native-stone'||part?.shape?.kind!=='cuboid'||!Array.isArray(part.shape.sizeMm)||part.shape.sizeMm.length!==3||!part.shape.sizeMm.every(n=>Number.isFinite(n)&&n>0&&n<=2000))throw Error('Unsupported physical part geometry');
 const r=new MaterialRegistry();r.register({schemaVersion:1,id:'native-stone-visual',revision:1,physicalRef:part.ref,provenance:{kind:'scenario',source:'W13 finite native reserve, estimated stone appearance'},visual:{baseColor:[.43,.45,.42],roughness:.92,metalness:0,opacity:1,structure:{kind:'granular',scaleM:.008,contrast:.22},seed:27}});
 const d={schemaVersion:1,designId:'native-stone',revision:1,status:'confirmed',rootNodeId:'stone',nodes:[{id:'stone',kind:'box',sizeM:part.shape.sizeMm.map(n=>n/1000),transform:transform([0,held?0:part.shape.sizeMm[1]/2000,0]),materialRef:{id:'native-stone-visual',revision:1}}],joints:[],sockets:[]};
 return compileShape(d,r);
}
export function nativeStoneSprite(part){return rasterSprite(nativePartShape(part),{azimuth:45,elevation:35,resolution:128});
}
