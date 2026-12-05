// Directed weighted topology. Admission and physical execution remain external.
import {EventCalendar} from './event-calendar.mjs';
const check=(x,m)=>{if(!x)throw RangeError('COUPLING route graph: '+m);};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=96;
const cost=x=>Number.isFinite(x)&&x>0&&x<=1e12;
const compare=(a,b)=>a<b?-1:a>b?1:0;
export class RouteGraph{
 #adj=new Map();#edges=new Map();#revision=0;
 constructor({nodes,edges}={}){
  check(Array.isArray(nodes)&&nodes.length>0&&nodes.length<=100000&&Array.isArray(edges)&&edges.length<=200000,'size');
  for(const n of nodes){check(id(n)&&!this.#adj.has(n),'node');this.#adj.set(n,[]);}
  for(const e of edges){check(e&&id(e.id)&&!this.#edges.has(e.id)&&this.#adj.has(e.from)&&this.#adj.has(e.to)&&e.from!==e.to&&cost(e.cost)&&typeof e.enabled==='boolean','edge');const row={id:e.id,from:e.from,to:e.to,cost:e.cost,enabled:e.enabled,revision:0};this.#edges.set(row.id,row);this.#adj.get(row.from).push(row);}
  for(const rows of this.#adj.values())rows.sort((a,b)=>compare(a.id,b.id));
 }
 get revision(){return this.#revision;}
 updateEdge(id,{enabled,cost:weight}={}){
  const e=this.#edges.get(id);check(e&&(enabled===undefined||typeof enabled==='boolean')&&(weight===undefined||cost(weight)),'edge update');
  const active=enabled??e.enabled,w=weight??e.cost;if(active===e.enabled&&w===e.cost)return false;
  check(this.#revision<Number.MAX_SAFE_INTEGER,'revision limit');e.enabled=active;e.cost=w;e.revision=++this.#revision;return true;
 }
 route(from,to){
  check(this.#adj.has(from)&&this.#adj.has(to),'endpoints');
  const queue=new EventCalendar(),distance=new Map([[from,0]]),previous=new Map();queue.schedule(from,0);let visitedNodes=0,examinedEdges=0;
  while(queue.size){const {id:u,at:d}=queue.takeDue(queue.nextDeadline(),1)[0];visitedNodes++;if(u===to){const nodes=[to],edges=[];let v=to;while(v!==from){const e=previous.get(v);edges.push({id:e.id,revision:e.revision});v=e.from;nodes.push(v);}return {nodes:nodes.reverse(),edges:edges.reverse(),cost:d,visitedNodes,examinedEdges};}
   for(const e of this.#adj.get(u)){examinedEdges++;if(!e.enabled)continue;const candidate=d+e.cost;if(candidate<(distance.get(e.to)??Infinity)){distance.set(e.to,candidate);previous.set(e.to,e);queue.schedule(e.to,candidate);}}
  }return null;
 }
 // Local path validity, not proof of remaining globally optimal cost.
 isRouteCurrent(route){
  if(!route||!Array.isArray(route.nodes)||!Array.isArray(route.edges)||route.nodes.length!==route.edges.length+1||!this.#adj.has(route.nodes[0]))return false;
  let total=0;for(let i=0;i<route.edges.length;i++){const stamp=route.edges[i],e=this.#edges.get(stamp?.id);if(!e||!e.enabled||e.revision!==stamp.revision||e.from!==route.nodes[i]||e.to!==route.nodes[i+1])return false;total+=e.cost;}
  return total===route.cost;
 }
}
