// Run a named historical ZETA npm script with the external physics provider preloaded.
import {spawnSync} from 'node:child_process';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),cwd=fileURLToPath(new URL('../ZETA/',import.meta.url)),boot=fileURLToPath(new URL('../Coupling/adapters/zeta/bootstrap.js',import.meta.url));
const [name,...args]=process.argv.slice(2),pkg=JSON.parse(readFileSync(cwd+'package.json','utf8')),script=pkg.scripts[name];
if(!script||!script.startsWith('node ')||name==='serve')throw Error('Use a ZETA Node script name; for the coupled lab use lancer.sh or tools/lab-server.mjs zeta');
// NODE_OPTIONS is inherited by Node workers/processes; quote the fixed absolute file path.
const nodeOptions=`${process.env.NODE_OPTIONS??''} --import=${JSON.stringify(boot)}`.trim();
const p=spawnSync('npm',['run',name,'--',...args],{cwd,env:{...process.env,NODE_OPTIONS:nodeOptions},stdio:'inherit'});if(p.error)throw p.error;process.exitCode=p.status??1;
