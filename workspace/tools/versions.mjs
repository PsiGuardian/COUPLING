// Canonical release declaration: workspace.json. Local modules are generated so
// each framework can still be distributed independently of the Workspace.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const w=json('workspace.json');
export const releases=Object.freeze({...Object.fromEntries(Object.entries(w.frameworks).map(([k,v])=>[k,v.version])),COUPLING:w.coupling.version,THREE:w.vendor.three});
const locations={ARKHE:'ARKHE/web/js/release.js',ZETA:'ZETA/src/release.js',HYDROS:'HYDROS/release.js',MORPHOS:'MORPHOS/src/release.js',COUPLING:'Coupling/src/release.js'};
const encode=v=>JSON.stringify(v,null,2)+'\n';
const header='// Generated from workspace.json by tools/versions.mjs; do not edit.\n';
const expected=new Map();
const profiles=()=>`export const SIMULATION_VERSIONS=Object.freeze(${JSON.stringify(w.simulationProfiles)});\nexport const CURRENT_WORLD_PROFILE=Object.freeze(${JSON.stringify(w.currentWorldProfile)});\nexport const simulationVersion=c=>{for(const k of Object.keys(SIMULATION_VERSIONS).reverse())if(k==='legacy'||c?.[k])return SIMULATION_VERSIONS[k];};\n`;

for(const [k,path] of Object.entries(locations)){
 const dir=k==='COUPLING'?'Coupling':k;
 const pkg=json(dir+'/package.json');pkg.version=releases[k];if(k==='ARKHE')pkg.dependencies.three=releases.THREE;
 expected.set(dir+'/package.json',encode(pkg));
 expected.set(path,header+`export const RELEASE_VERSION=${JSON.stringify(releases[k])};\n`+(k==='COUPLING'||k==='ARKHE'?`export const WORKSPACE_RELEASES=Object.freeze(${JSON.stringify(releases)});\n`:'')+(['ARKHE','ZETA','COUPLING'].includes(k)?profiles():''));
}
expected.set('ARKHE/web/VERSION',releases.ARKHE+'\n');
const manifestPath='release-lock.json';
function files(dir){return readdirSync(resolve(root,dir),{withFileTypes:true}).flatMap(d=>{const p=dir+'/'+d.name;return d.isDirectory()?(['node_modules','.git'].includes(d.name)?[]:files(p)):d.isFile()?[p]:[];});}
// All served code/assets, package metadata and launch machinery. Reports, tests,
// and historical private assets remain covered by the distribution SHA256SUMS.
function runtimeFiles(){return [...new Set(['workspace.json','MORPHOS/examples/fixtures.js','lancer.sh','tools/lab-server.mjs','tools/versions.mjs',...Object.keys(locations).map(k=>(k==='COUPLING'?'Coupling':k)+'/package.json'),...['ARKHE/web','ARKHE/tools','ZETA/src','ZETA/lab','HYDROS/lab','MORPHOS/src','MORPHOS/adapters','MORPHOS/examples/lab','MORPHOS/tools','Coupling/src','Coupling/adapters','Coupling/anatomy/src','Coupling/imago/src','Coupling/imago/assets','labs'].flatMap(files),...readdirSync(resolve(root,'HYDROS')).filter(x=>x.endsWith('.js')).map(x=>'HYDROS/'+x)])].sort();}
function lock(){return {schema:1,workspace:w.workspace,releases,files:Object.fromEntries(runtimeFiles().map(p=>[p,createHash('sha256').update(readFileSync(resolve(root,p))).digest('hex')]))};}
export function verifyRelease(){for(const [p,content] of expected)if(read(p)!==content)throw Error('Version désynchronisée: '+p);const saved=json(manifestPath),actual=lock();if(JSON.stringify(saved)!==JSON.stringify(actual)) {const names=new Set([...Object.keys(saved.files??{}),...Object.keys(actual.files)]);const changed=[...names].filter(p=>saved.files?.[p]!==actual.files[p]);throw Error('Workspace mélangé ou modifié: '+(changed.slice(0,8).join(', ')||'release-lock.json'));}return actual;}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--write')){for(const [p,content] of expected)writeFileSync(resolve(root,p),content);writeFileSync(resolve(root,manifestPath),encode(lock()));}
 const r=verifyRelease();console.log(`${r.workspace} · ${Object.entries(releases).map(([k,v])=>k+' '+v).join(' · ')} · ${Object.keys(r.files).length} fichiers runtime vérifiés`);
}
