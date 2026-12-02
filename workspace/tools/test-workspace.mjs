import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readdirSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
const packages=['ARKHE','HYDROS','MORPHOS','Coupling','Coupling/adapters/fabrication','Coupling/anatomy','Coupling/imago','Coupling/emergence','Coupling/persistence','Coupling/tests/sdk'];
function run(cmd,args,cwd){console.log('\n=== '+cwd+' ===');const p=spawnSync(cmd,args,{cwd:resolve(root,cwd),stdio:'inherit'});if(p.error)throw p.error;if(p.status!==0)process.exit(p.status??1);}
run('npm',['test'],'ZETA');
run(process.execPath,['--import','../Coupling/adapters/zeta/bootstrap.js','--test',...readdirSync(resolve(root,'ZETA/tests')).filter(f=>f.endsWith('.test.js')).map(f=>'tests/'+f)],'ZETA');
for(const pkg of packages)run('npm',['test'],pkg);

run('npm',['run','test:providers'],'Coupling');
