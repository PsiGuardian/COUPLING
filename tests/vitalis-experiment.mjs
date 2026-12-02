import {ZetaClient,createSessionProtocol} from '../../ZETA/src/sdk.js';
import {dependencies} from '../adapters/zeta/bootstrap.js';
import {CURRENT_WORLD_PROFILE} from '../src/release.js';
import {CoupledObservation} from '../src/session.js';
import {PsycheSession} from '../src/psyche-session.js';
for(const seed of [27,42,103]){
 const host=new PsycheSession(new CoupledObservation(new ZetaClient(createSessionProtocol(dependencies),{prefix:'vitalis-'+seed})));
 await host.init({worldId:'vitalis-'+seed,seed,width:12,height:12,...CURRENT_WORLD_PROFILE});
 let view;for(let t=0;t<120;t++)({view}=await host.step(1));
 const counts={};for(const d of view.vitalis.deaths){const k=d.kind+':'+d.cause;counts[k]=(counts[k]??0)+1;}
 console.log(JSON.stringify({seed,ticks:view.tick,population:view.actors.length,animals:view.fauna.animals.length,births:view.summary.births,deaths:counts,reserve:view.vitalis.reserve,psi:view.psyche.energy}));
}
