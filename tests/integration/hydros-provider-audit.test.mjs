import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
const matrix=JSON.parse(readFileSync(new URL('../fixtures/hydros-compatibility-r2.json',import.meta.url)));
const root=resolve(process.env.COMPAT_HYDROS_ROOT),mroot=resolve(process.env.COMPAT_MORPHOS_ROOT),spec=matrix.providers.find(p=>p.id===process.env.COMPAT_PROVIDER);
const git=root=>execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
test('CP-01 exact checkout, public exports, package version and fail-closed negotiation',async()=>{
 assert.ok(spec);assert.equal(git(root),spec.sha);assert.equal(git(mroot),matrix.morphos);
 const pkg=JSON.parse(readFileSync(resolve(root,'package.json'))),h=await load(root,'index.js'),m=await load(mroot,'src/index.js');
 assert.equal(pkg.version,spec.packageVersion);assert.equal(h.HYDROS_VERSION,pkg.version);assert.equal(h.HYDROS_PORT_VERSION,1);assert.equal(pkg.exports,'./index.js');assert.equal(pkg.scripts.test,'node --test tests/*.test.js');
 assert.equal(typeof h.HydrosMaterials,'function');
 const observations=[];
 for(let v=1;v<=5;v++){
  const name=v===1?'physicalObservationPort':'physicalObservationPortV'+v,port=h[name],world=h[matrix.worldPorts[v-1]];
  if(!spec.observations.includes(v)){assert.equal(port,undefined);assert.equal(world,undefined);assert.throws(()=>connectPhysicalObservation(h,m,{observationVersion:v}),/HYDROS port/);continue;}
  assert.equal(port.version,v);assert.equal(world.version,v);
  for(const k of ['world','stepWorld','physiology','stepPhysiology'])assert.equal(typeof port[k],'function',name+'.'+k);
  for(const k of ['create','step','audit','checkpoint','restore'])assert.equal(typeof world[k],'function',matrix.worldPorts[v-1]+'.'+k);
  const bridge=connectPhysicalObservation(h,m,{observationVersion:v});assert.equal(bridge.version,1);assert.equal(bridge.observationVersion??1,v);
  observations.push({version:v,observation:name,world:matrix.worldPorts[v-1],mechanicalVersionExpected:matrix.mechanicalVersions[v-1]});
 }
 const candidates={};if(spec.id==='current-candidate')for(const [name,[version,...methods]] of Object.entries(matrix.candidatePorts)){assert.equal(h[name]?.version,version,name);for(const k of methods)assert.equal(typeof h[name][k],'function',name+'.'+k);candidates[name]={version,methods};}
 const report={provider:spec,actualSha:git(root),morphosSha:git(mroot),packageVersion:pkg.version,publicPortVersion:h.HYDROS_PORT_VERSION,observations,candidatePorts:candidates,exportNames:Object.keys(h).sort(),scripts:pkg.scripts,scope:'public API audit; not a native dynamics qualification'};
 console.log(JSON.stringify(report));if(process.env.COMPAT_REPORT)writeFileSync(process.env.COMPAT_REPORT,JSON.stringify(report,null,2)+'\n');
});
