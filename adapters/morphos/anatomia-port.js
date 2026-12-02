import {anatomicalCirculation,contractileAnatomy} from '../../../MORPHOS/src/index.js';
import {humanAppearance} from './human-visual.js';
import {corpusBody} from '../../anatomy/src/corpus-body.js';
// Deterministic action-sampled posture, not renderer FPS or a claim of exact locomotion phase.
function baseAnatomyForBody(species,o){if(species==='human'){const scale=corpusBody(o.id,o.vita).scale,action=o.activity==='drink'?'drink':o.activity==='eat'||o.activity==='eat-reserve'?'eat':o.action==='communicate'?'talk':o.action==='forage'?'forage':'idle';return anatomicalCirculation(species,{appearance:humanAppearance({agentId:o.id,vita:o.vita}),scale,pose:{action,scale}});}return anatomicalCirculation(species,{scale:o.growth,pose:{id:o.id,action:o.action,time:o.tick,moving:false}});}

export function anatomyForBody(species,o){return contractileAnatomy(baseAnatomyForBody(species,o));}
