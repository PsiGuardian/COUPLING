import {RepresentationFeed,readConvergenceFrame} from './representation-feed.mjs';
import {WORKSPACE_RELEASES,simulationVersion} from './release.js';
import {project,projectionDelta} from './projection.js';
// Commands use only the public SDK. This host has no independent population, knowledge or physics.
export class CoupledObservation {
 #client; #representation; #movement; #previous=null; #queue=Promise.resolve(); #ready=false; #broken=false;
 constructor(client,{movement=null,representationProjection=null}={}){if(typeof client?.call!=='function'||movement!==null&&typeof movement!=='function')throw Error('ZETA SDK client and optional movement port required');this.#client=client;this.#representation=new RepresentationFeed(client,{projection:representationProjection});this.#movement=movement;}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p;}
 #require(){if(!this.#ready||this.#broken)throw Error('Initialize a healthy session first');}
 async #publish(o){const view=project(o),delta=projectionDelta(this.#previous,view);this.#previous=structuredClone(view);return {view,delta};}
 init({worldId='arkhe-lab',seed=27,width=3,height=3,initialPopulation=24,maxPopulation=80,maxTicks=2048,biology,fauna,physiology,metabolism,biosphere,natura,echo,vitalis,circulatio}={}){return this.#serial(async()=>{
  if(this.#ready||this.#broken)throw Error('Create a new session to initialize again');
  try{await this.#client.call('init',{worldId,config:{seed,width,height,initialPopulation,maxPopulation,maxTicks,...(biology?{biology}:{}),...(fauna?{fauna}:{}),...(physiology?{physiology}:{}),...(metabolism?{metabolism}:{}),...(biosphere?{biosphere}:{}),...(natura?{natura}:{}),...(echo?{echo}:{}),...(vitalis?{vitalis}:{}),...(circulatio?{circulatio}:{})}});
  const caps=await this.#client.call('capabilities');if(caps.releaseVersion!==WORKSPACE_RELEASES.ZETA||caps.physicsRelease!==WORKSPACE_RELEASES.HYDROS)throw Error(`Release mismatch: ZETA ${caps.releaseVersion}, HYDROS ${caps.physicsRelease}; expected ${WORKSPACE_RELEASES.ZETA}/${WORKSPACE_RELEASES.HYDROS}`);if(caps.engineVersion!==simulationVersion({biology,fauna,physiology,metabolism,biosphere,natura,echo,vitalis,circulatio})||caps.apiVersion!==1||!caps.confluence)throw Error('ZETA compatible simulation profile / API v1 required');
  if(caps.harmoniaPort!==1||caps.spectrumPort!==1||caps.phantasiaPort!==1||caps.echoPort!==4)throw Error('ZETA HARMONIA/SPECTRUM/PHANTASIA v1 and ECHO v4 required');
  await this.#client.call('enableEvolution',{policy:'psi-gap-zeta'});await this.#client.call('enableDynamics');if(caps.hydrosPort!==1)throw Error('HYDROS external port required');await this.#client.call('enableDiscovery',{policy:'random'});
  await this.#client.call('enableDivergence');await this.#client.call('enableConfluence');this.#ready=true;
  return await this.#publish(await this.#client.call('observe'));}catch(e){this.#broken=true;throw e;}
 });}
 convergence(options){return this.#serial(async()=>{this.#require();return readConvergenceFrame(this.#client,options);});}
 representation(){return this.#serial(async()=>{this.#require();return this.#representation.observe();});}
 observe(){return this.#serial(async()=>{this.#require();return this.#publish(await this.#client.call('observe'));});}
 step(n=1){return this.#serial(async()=>{this.#require();if(!Number.isSafeInteger(n)||n<1||n>256)throw Error('Invalid tick batch');return this.#publish(await this.#client.call('step',{n}));});}
 motorStep(command){return this.#serial(async()=>{this.#require();if(command.action==='explore'&&this.#movement&&!command.position){const route=this.#movement(this.#previous,command);if(!route.accepted)throw Error('Motor refused: physical path '+route.reason);}return this.#publish(await this.#client.call('motorStep',command));});}
 psi({eventId,agentId,intensity,duration}){return this.#serial(async()=>{this.#require();if(!this.#previous.actors.some(a=>a.agentId===agentId))throw Error('Agent absent');const receipt=await this.#client.call('emitInfluence',{eventId,agentId,intensity,duration,channel:'psi',origin:'player'});return {receipt,...await this.#publish(await this.#client.call('observe'))};});}
 wave({eventId,agentId,action,intensity,duration}){return this.#serial(async()=>{this.#require();if(!this.#previous.actors.some(a=>a.agentId===agentId))throw Error('Agent absent');const receipt=await this.#client.call('emitInfluence',{eventId,agentId,action,intensity,duration,channel:'action-suggestion',origin:'player'});return {receipt,...await this.#publish(await this.#client.call('observe'))};});}
 waveBatch(events){return this.#serial(async()=>{this.#require();const receipt=await this.#client.call('emitInfluenceBatch',{events:events.map(e=>({...e,channel:'action-schedule',origin:'player'}))});return {receipt,...await this.#publish(await this.#client.call('observe'))};});}
 suggest({eventId,agentId,action}){return this.#serial(async()=>{this.#require();if(!this.#previous.actors.some(a=>a.agentId===agentId))throw Error('Agent absent');const receipt=await this.#client.call('emitInfluence',{eventId,agentId,action,intensity:1,duration:1,channel:'action-suggestion',origin:'player'});return {receipt,...await this.#publish(await this.#client.call('observe'))};});}
 cancel(eventId){return this.#serial(async()=>{this.#require();const receipt=await this.#client.call('cancelInfluence',{eventId});return {receipt,...await this.#publish(await this.#client.call('observe'))};});}
 archive(agentId){return this.#serial(async()=>{this.#require();return this.#client.call('confluenceReport',agentId===undefined?{}:{agentId});});}
 save(){return this.#serial(async()=>{this.#require();return this.#client.call('exportSave');});}
 restore(save){return this.#serial(async()=>{if(this.#broken)throw Error('Use a healthy session');await this.#client.call('replaySave',{save});const caps=await this.#client.call('capabilities');if(caps.releaseVersion!==WORKSPACE_RELEASES.ZETA||caps.physicsRelease!==WORKSPACE_RELEASES.HYDROS||caps.harmoniaPort!==1||caps.spectrumPort!==1||caps.phantasiaPort!==1||caps.echoPort!==4)throw Error('Release mismatch on restore');this.#previous=null;await this.#representation.reset();this.#ready=true;return this.#publish(await this.#client.call('observe'));});}
}
