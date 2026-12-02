import {createHash} from 'node:crypto';
import {verifyRelease,releases} from './versions.mjs';
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const profiles={game:['/game/index.html',8080],projection:['/labs/projection/index.html',8082],fabrication:['/labs/fabrication/index.html',8083],anatomy:['/labs/anatomy/index.html',8084],imago:['/labs/imago/index.html',8085],zeta:['/ZETA/lab/index.html',8081],hydros:['/HYDROS/lab/integration.html',8083],morphos:['/examples/lab/index.html',8084]};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.gz':'application/octet-stream','.glb':'model/gltf-binary','':'text/plain; charset=utf-8'};
const routes=[['/game/','ARKHE/web',/^(index\.html|VERSION|css\/(main|imperium)\.css|locales\/(fr|en)\.json|js\/(release|main|imperium|tempus|resonance-console|oculus-console|dominium-console|performance|observation|save-library|scene\/(oculus|landscape|human-lod|human-procedural|human-historical|human-native|animal-native|fauna|subjective-audio)|ecology\/habitat)\.js|artlab\/(index\.html|main\.js|style\.css)|assets\/(manifest\.json|sprites\/[\w.-]+\.(webp|json)|models\/(ARK-001|ANI-00[1-4]|HUM-00[56])\.glb)|vendor\/three\/[\w/.-]+\.js)$/],['/labs/','labs',/^(projection|fabrication|anatomy|imago)\/[^/]+\.(js|css|html)$/],['/ZETA/lab/','ZETA/lab',/^[^/]+\.(html|css|js)$/],['/ZETA/src/','ZETA/src',/^(?:[\w/-]+\.js|(?:associatio|experimentum|praevisio|strategia|representation)\.mjs)$/],['/HYDROS/lab/','HYDROS/lab',/^[\w-]+\.(html|js|css)$/],['/HYDROS/','HYDROS',/^[\w-]+\.js$/],['/MORPHOS/src/','MORPHOS/src',/^[\w/.-]+\.js$/],['/MORPHOS/examples/','MORPHOS/examples',/^(lab\/[\w.-]+\.(html|js|css)|fixtures\.js)$/],['/MORPHOS/adapters/','MORPHOS/adapters',/^[\w/.-]+\.js$/],['/Coupling/src/','Coupling/src',/^(?:[\w/-]+\.js|representation-feed\.mjs)$/],['/Coupling/adapters/hydros/','Coupling/adapters/hydros',/^[\w-]+\.js$/],['/Coupling/adapters/morphos/','Coupling/adapters/morphos',/^[\w-]+\.js$/],['/Coupling/adapters/zeta/','Coupling/adapters/zeta',/^[\w-]+\.js$/],['/Coupling/adapters/fabrication/src/','Coupling/adapters/fabrication/src',/^[\w-]+\.js$/],['/Coupling/anatomy/src/','Coupling/anatomy/src',/^[\w-]+\.js$/],['/Coupling/imago/src/','Coupling/imago/src',/^[\w-]+\.js$/],['/Coupling/imago/assets/','Coupling/imago/assets',/^[\w.-]+\.(gz|json)$/],['/ARKHE/web/js/ecology/','ARKHE/web/js/ecology',/^habitat\.js$/],['/ARKHE/web/js/scene/','ARKHE/web/js/scene',/^human-lod\.js$/],['/game-js/','ARKHE/web/js',/^[\w/-]+\.js$/],['/sprites/','ARKHE/web/assets/sprites',/^[\w/.-]+\.(webp|json)$/],['/models/','ARKHE/web/assets/models',/^(ARK-001|ANI-00[1-4]|HUM-00[56])\.glb$/],['/vendor/','ARKHE/web/vendor/three',/^[\w/.-]+\.js$/]];
export function serveLab(profile='projection',port=Number(process.env.PORT??profiles[profile]?.[1])){
 if(!profiles[profile]||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid profile or PORT');
 const release=verifyRelease();
 return createServer(async(req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(p==='/release.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify({releases,workspace:release.workspace,profile}));return;}
 if(p==='/'){res.writeHead(302,{Location:profiles[profile][0]});res.end();return;}
 if(p==='/artlab/'||p==='/artlab'){res.writeHead(302,{Location:'/game/artlab/index.html'});res.end();return;}
 if(p.startsWith('/lab/')){res.writeHead(302,{Location:'/ZETA'+p});res.end();return;}
 if(p==='/ZETA/lab/host-config.js')p='/Coupling/adapters/zeta/lab-host.js';
 if(profile==='morphos'&&/^\/(src|adapters\/(canvas|worker)|examples)\//.test(p))p='/MORPHOS'+p;
 const route=routes.find(([prefix])=>p.startsWith(prefix));if(!route)throw Error('route');
 const suffix=p.slice(route[0].length);if(!route[2].test(suffix)||suffix.split('/').some(s=>s==='.'||s==='..'))throw Error('path');
 const base=await realpath(resolve(root,route[1])),f=await realpath(resolve(base,suffix)),type=types[extname(f)];if(!f.startsWith(base+sep)||!type)throw Error('path');
 const bytes=await readFile(f);const key=route[1]+'/'+suffix;if(release.files[key]!==createHash('sha256').update(bytes).digest('hex')){res.writeHead(409,{'Cache-Control':'no-store'});res.end('Runtime modifie : relancer le Workspace verifie');return;}res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self'; img-src 'self' data: blob:"});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`${profile}: http://127.0.0.1:${port}/`));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))serveLab(process.argv[2]??'projection');
