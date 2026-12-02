import {ZetaClient,createSessionProtocol} from '../../ZETA/src/sdk.js';
import {dependencies} from '../adapters/zeta/bootstrap.js';
import {CURRENT_WORLD_PROFILE} from '../src/release.js';
import {CoupledObservation} from '../src/session.js';
import {PsycheSession} from '../src/psyche-session.js';
const host=new PsycheSession(new CoupledObservation(new ZetaClient(createSessionProtocol(dependencies),{prefix:'front-exp'})));
const {view}=await host.init({worldId:'front-exp',seed:27,width:12,height:12,...CURRENT_WORLD_PROFILE});
const spec={version:3,components:[{id:'Φ12',amplitude:80,action:null}],target:{mode:'radius',agentId:2,radius:20},duration:3,signal:'continuous',delay:1,period:1,propagation:'front',speed:4,quota:12,direction:0,aperture:360};
const r=await host.command({kind:'wave',spec});console.log(JSON.stringify({emission:r.receipt,energy:r.view.psyche.energy},null,2));
for(let i=1;i<=9;i++){const {view}=await host.step(1),f=view.waveFronts[0];console.log(JSON.stringify({tick:view.tick,radius:f.radius,status:f.status,delivered:f.delivered,newHits:f.hits.filter(h=>h.tick===view.tick).map(({agentId,distance,attenuation,status})=>({agentId,distance,attenuation,status})),active:view.resonanceActive?.length??0,energy:view.psyche.energy}));}
