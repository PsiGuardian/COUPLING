import {composeDepthFrame} from './depth-compositor.js';
import {Corpus,SpriteCache,canonical,point,sub,cross,dot,norm,unit,jsonData} from '../../../MORPHOS/src/index.js';
import {historicalManifest,historicalProfile,frameInput,projectAtlas} from '../../anatomy/src/rig.js';
import {viewKey,SIZE,PIXELS} from './frames.js';
const m=historicalManifest();export const STYLE='arkhe-historical-depth-v1';
const check=(v,s)=>{if(!v)throw Error('Historical IMAGO: '+s);};
export function composeHistoricalFrame(base,scene,view){return composeDepthFrame(base,scene,viewKey(view),m,projectAtlas,STYLE);}
export class HistoricalAppearance{
 #corpus;#equipment;#identity;
 constructor(designs,registry,equipment=[]){this.#corpus=new Corpus(historicalProfile(),designs,registry);jsonData(equipment);this.#equipment=structuredClone(equipment);this.#identity=this.#corpus.spriteIdentity(this.#equipment);check(this.#identity.length<=1048576,'appearance identity budget');}
 plan(view,base,asset){const v=viewKey(view);return {content:canonical({style:STYLE,asset,appearance:this.#identity,view:v}),render:()=>{const {pose,world}=frameInput(v.action,v.frame),scene=this.#corpus.compose(pose,this.#equipment,world);return composeHistoricalFrame(base,scene,v);}};}
}
export class HistoricalSprites{
 #bank;#cache;
 constructor(bank,{maxBytes=16*1024*1024}={}){this.#bank=bank;this.#cache=new SpriteCache(maxBytes);}
 get stats(){return {frames:this.#bank.stats,sprites:this.#cache.stats};}
 async render(appearance,view){check(appearance instanceof HistoricalAppearance,'prepared appearance required');const v=viewKey(view),base=await this.#bank.get(v);return this.#cache.get(appearance.plan(v,base,this.#bank.identity(v)));}
}
