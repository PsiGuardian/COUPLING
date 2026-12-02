import * as T from 'three';
import {GLTFLoader} from '/vendor/examples/jsm/loaders/GLTFLoader.js';
import {ZetaClient,workerTransport} from '/ZETA/src/sdk.js';
import {CoupledObservation} from '/Coupling/src/session.js';
import {buildLandscape,terrainHeight} from '/game-js/scene/landscape.js';
import {atlasFrame,atlasUV} from '/game-js/scene/human-lod.js';
const $=id=>document.getElementById(id),status=s=>{$('status').textContent=s;};
const labels={forage:'Recherche de nourriture',explore:'Exploration',experiment:'Expérimentation',communicate:'Communication',cooperate:'Coopération',rest:'Repos',reproduce:'Reproduction'};
let worker,host,view,selected=null,running=false,busy=false,eventCounter=0,scene,camera,renderer,landscape,ring,manifest,textureCache=new Map(),actors=new Map();
const controls=['step','step8','auto','agent','psi','archive','save','restore'];
function buttons(){for(const id of controls)$(id).disabled=busy||!view||((id==='psi')&&selected===null);$('auto').textContent=running?'Pause':'Lecture';}
async function job(fn){if(busy)return;busy=true;buttons();try{await fn();}catch(e){running=false;status('Erreur : '+e.message);}finally{busy=false;buttons();}}
function refreshDetail(){const a=view?.actors.find(a=>a.agentId===selected);$('detail').textContent=a?`Agent #${a.agentId} · cellule ${a.cell} · âge ${a.age} · ${labels[a.action]}${a.psiEventId?' · Ψ active':''}`:'Aucun individu sélectionné';$('agent').value=a?String(a.agentId):'';buttons();}
function accept(result,reset=false){view=result.view;const active=new Set(view.actors.map(a=>a.key));for(const [key,m] of actors)if(reset||!active.has(key)){scene.remove(m.mesh);m.mesh.geometry.dispose();m.mesh.material.dispose();actors.delete(key);}
 for(const a of view.actors){let m=actors.get(a.key);if(!m){const mesh=new T.Mesh(new T.PlaneGeometry(manifest.worldSize,manifest.worldSize),new T.MeshBasicMaterial({transparent:false,alphaTest:.4,side:T.DoubleSide,toneMapped:false}));mesh.userData.agentId=a.agentId;mesh.visible=false;scene.add(mesh);m={mesh,x:a.x,z:a.z,heading:0,walkUntil:0};actors.set(a.key,m);}if(m.x!==a.x||m.z!==a.z){m.heading=Math.atan2(a.x-m.x,a.z-m.z);m.walkUntil=performance.now()+900;}m.a=a;}
 $('summary').textContent=`Tick ${view.tick} · ${view.actors.length} agents · ${view.actors.filter(a=>a.psiEventId).length} influences Ψ actives`;
 const list=$('agent');list.replaceChildren(new Option('—', ''));for(const a of view.actors)list.add(new Option(`#${a.agentId} · ${labels[a.action]}`,String(a.agentId)));if(!view.actors.some(a=>a.agentId===selected))selected=null;refreshDetail();}
function cameraUpdate(){const a=Number($('angle').value)*Math.PI/180,r=Number($('zoom').value);camera.position.set(13+Math.sin(a)*r*.86, r*.52,Math.cos(a)*r*.86);camera.lookAt(13,0,0);}
async function init(){
 const holder=$('scene');scene=new T.Scene();scene.background=new T.Color(0xa6c8d8);scene.fog=new T.Fog(0xa6c8d8,50,115);camera=new T.PerspectiveCamera(48,1,.1,180);
 renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;holder.append(renderer.domElement);
 function size(){const w=holder.clientWidth,h=holder.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}new ResizeObserver(size).observe(holder);size();cameraUpdate();
 scene.add(new T.HemisphereLight(0xfff1d4,0x55715d,2));const sun=new T.DirectionalLight(0xffdfae,2.5);sun.position.set(-14,28,12);scene.add(sun);landscape=buildLandscape(T,scene);landscape.quality('medium');
 const ark=await new GLTFLoader().loadAsync('/models/ARK-001.glb');scene.add(ark.scene);const light=new T.PointLight(0xffb530,16,12);light.position.set(0,1.5,3.2);scene.add(light);
 manifest=await fetch('/sprites/HUM-001.json').then(r=>{if(!r.ok)throw Error('Atlas absent');return r.json();});
 const loader=new T.TextureLoader();await Promise.all(['idle','walk'].flatMap(a=>manifest.actions[a].paths.map(async path=>{const t=await loader.loadAsync('/'+path);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=false;textureCache.set(path,t);})));
 ring=new T.Mesh(new T.TorusGeometry(.55,.035,8,36),new T.MeshBasicMaterial({color:0xffd26d}));ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring);
 worker=new Worker('/Coupling/adapters/zeta/session-worker.js',{type:'module'});host=new CoupledObservation(new ZetaClient(workerTransport(worker),{prefix:'w3-'+crypto.randomUUID()}));accept(await host.init());status('Connecté à ZETA 1.7.1 · API v1');
 const d=new T.Vector3(),up=new T.Vector3(),ray=new T.Raycaster(),p=new T.Vector2();let previous=performance.now();
 renderer.domElement.addEventListener('pointerup',e=>{const r=renderer.domElement.getBoundingClientRect();p.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(p,camera);const hit=ray.intersectObjects([...actors.values()].map(m=>m.mesh),false)[0];if(hit){selected=hit.object.userData.agentId;refreshDetail();}});
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-previous)/1000);previous=now;cameraUpdate();landscape.update(now/1000,1);ring.visible=false;
 for(const m of actors.values()){const a=m.a,remaining=Math.hypot(a.x-m.x,a.z-m.z);if(remaining>.03){const f=Math.min(1,dt*3);m.x+=(a.x-m.x)*f;m.z+=(a.z-m.z)*f;}else{m.x=a.x;m.z=a.z;}const mesh=m.mesh;mesh.position.set(m.x,terrainHeight(m.x,m.z),m.z);d.copy(camera.position).sub(mesh.position);const action=remaining>.03?'walk':'idle';const f=atlasFrame(manifest,action,m.heading,Math.atan2(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),now/1000,a.agentId);if(!f){mesh.visible=false;continue;}const t=textureCache.get(f.path);if(mesh.material.map!==t){mesh.material.map=t;mesh.material.needsUpdate=true;}const [u0,v1,u1,v0]=atlasUV(manifest,f),uv=mesh.geometry.attributes.uv;uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);uv.needsUpdate=true;camera.getWorldQuaternion(mesh.quaternion);up.set(0,1,0).applyQuaternion(mesh.quaternion);mesh.position.add(up.multiplyScalar(manifest.centerAbovePivot));mesh.visible=true;if(a.agentId===selected){ring.visible=true;ring.position.set(m.x,terrainHeight(m.x,m.z)+.06,m.z);}}
 renderer.render(scene,camera);}requestAnimationFrame(frame);
}
$('step').onclick=()=>job(async()=>accept(await host.step(1)));$('step8').onclick=()=>job(async()=>accept(await host.step(8)));$('auto').onclick=()=>{running=!running;buttons();};setInterval(()=>{if(running&&!busy)job(async()=>accept(await host.step(1)));},700);
$('agent').onchange=()=>{selected=$('agent').value?Number($('agent').value):null;refreshDetail();};
$('psi').onclick=()=>job(async()=>{if(selected===null)return;const r=await host.psi({eventId:`psi-${crypto.randomUUID()}-${++eventCounter}`,agentId:selected,intensity:Number($('intensity').value),duration:Number($('duration').value)});accept(r);status('Influence enregistrée · aucun résultat imposé');});
$('archive').onclick=()=>job(async()=>{const r=await host.archive(selected??undefined);$('report').textContent=JSON.stringify({tick:r.tick,retention:r.retention,totals:r.totals,...(r.agent?{agent:r.agent}:{})},null,2);});
$('save').onclick=()=>job(async()=>{const save=await host.save(),u=URL.createObjectURL(new Blob([JSON.stringify(save)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='zeta-session-w3.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
$('restore').onchange=()=>job(async()=>{running=false;const f=$('restore').files[0];if(!f)return;if(f.size>20*1024*1024)throw Error('Sauvegarde trop volumineuse');accept(await host.restore(JSON.parse(await f.text())),true);$('report').textContent='—';$('restore').value='';status('Session restaurée et rejouée');});
window.addEventListener('pagehide',()=>worker?.terminate());init().catch(e=>{status('Initialisation impossible : '+e.message+' — préparer Three.js avec npm run vendor dans ARKHE.');worker?.terminate();});
