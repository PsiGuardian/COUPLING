// Free runs: no commands, no injected culture, no demographic adjustments.
import {ZetaClient,createSessionProtocol} from '../../ZETA/src/sdk.js';
import {dependencies} from '../adapters/zeta/bootstrap.js';
import {CURRENT_WORLD_PROFILE} from '../src/release.js';
import {CoupledObservation} from '../src/session.js';
import {PsycheSession} from '../src/psyche-session.js';
for(const seed of [27,42,103]){
 const host=new PsycheSession(new CoupledObservation(new ZetaClient(createSessionProtocol(dependencies),{prefix:'traditio-'+seed})));await host.init({worldId:'traditio-'+seed,seed,width:12,height:12,...CURRENT_WORLD_PROFILE});
 const roots=new Set(),holders=new Set(),trials=new Set(),adopted=new Set(),vertical=new Set(),relayed=new Set(),survivedOrigin=new Set(),varied=new Set();let final;
 for(let t=1;t<=120;t++){const {view}=await host.step(1);final=view;const living=new Set(view.echo.agents.map(a=>a.agentId));for(const a of view.echo.agents)for(const r of a.culture){const k=a.agentId+':'+r.key;roots.add(r.key);holders.add(k);if(r.trials)trials.add(k);if(r.successes)adopted.add(k);if(r.vertical)vertical.add(k);if(r.origin!==r.teacher)relayed.add(k);if(!living.has(r.origin)&&r.successes)survivedOrigin.add(k);if(r.varied)varied.add(k);}}
 console.log(JSON.stringify({seed,ticks:120,roots:roots.size,acquisitions:holders.size,trialHolders:trials.size,positiveHolders:adopted.size,parental:vertical.size,relay:relayed.size,survivedOrigin:survivedOrigin.size,varied:varied.size,population:final.actors.length,energy:final.psyche.energy}));
}
