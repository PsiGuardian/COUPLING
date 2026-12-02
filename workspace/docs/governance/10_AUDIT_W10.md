# Audit statique W10 — 1 décembre 2026
Archive inspectée : `ARKHE-Workspace-W10-INTEGRATION(1).zip`. SHA-256 : `32a79ce7ea3af9b4f1527a6dd04f77c58b81d45c0bd6dd6acead9b5b85a9d3e2`.

Versions lues dans package.json : ARKHÉ 0.0.7, ZETA 1.7.0, HYDROS 1.0.0, MORPHOS-engine 1.0.0. Onze packages à la racine ; MORPHOS contient le référentiel séparé, MORPHOS-engine le moteur. IntegrationSDK contient le test croisé W10 ; la population du jeu demeure historique. Les README et AGENTS successifs accumulent des prescriptions anciennes. `ARKHE/web/js/world.js` expose `startWave`, importé par `main.js` et plusieurs tests. `lancer.sh` appelle `npm run test:hydros` dans ZETA. La migration doit donc couvrir code, interface, tests, documentation et scripts.

## Duplication physique confirmée
| Fichier | SHA-256 commun | Comparaison |
|---|---|---|
| matter.js | 3a4f93166b8b4f35bc680a090a8f8f1a7b01b5b8b2f47b90e86d0391c09a226d | identiques |
| ledger.js | 31bde6e3b06f6ad6394c91835a4e206f75b3737708402146d0ab6a1746b58b27 | identiques |
Le paquet embarqué contient également index.js, package.json, README et tests. HYDROS 1.0 possède un SDK de session V1 et son propre package. L'identité des deux fichiers ne démontre ni migration de session ni unicité des stocks. Les tests n'ont pas été réexécutés pour cette livraison documentaire.

## Références de code détectées (extraits)
- `ARKHE/tests/community.test.js:2` — `import {createWorld,tick,applyPower,startWave,snapshot} from '../web/js/world.js';`
- `ARKHE/tests/community.test.js:12` — `test('power or wave interrupts both participants without rewarding unfinished conversation',()=>{for(const trigger of [w=>applyPower(w,1,'chicken',p),startWave]`
- `ARKHE/tests/ecology.test.js:2` — `import {createWorld,tick,snapshot,applyPower,release,startWave} from '../web/js/world.js';`
- `ARKHE/tests/ecology.test.js:11` — `test('direct control and assault interrupt daily activity',()=>{const w=createWorld(27,1),a=w.agents[0];a.hunger=.9;tick(w);assert.equal(a.action,'forage');cons`
- `ARKHE/tests/graphics.test.js:4` — `import {createWorld,tick,startWave} from '../web/js/world.js';`
- `ARKHE/tests/graphics.test.js:11` — `test('assault agents stop outside physical Ark and can strike',()=>{const w=createWorld(27,4);startWave(w);for(let k=0;k<1500&&w.mode!=='defeat';k++){tick(w);fo`
- `ARKHE/tests/world.test.js:1` — `import test from 'node:test';import assert from 'node:assert/strict';import {createWorld,tick,applyPower,release,startWave,snapshot} from '../web/js/world.js';i`
- `ARKHE/tests/world.test.js:9` — `test('assault damages ark, defeat state',()=>{const w=createWorld(27,1);w.agents[0].x=0;w.agents[0].z=3;w.integrity=1;assert.equal(startWave(w),true);assert.equ`
- `ARKHE/web/js/main.js:1` — `import {createWorld,tick,STEP,applyPower,release,startWave} from './world.js';`
- `ARKHE/web/js/main.js:11` — `$('#lang').addEventListener('change',e=>loadLocale(e.target.value).catch(console.error));$('#quality').addEventListener('change',e=>renderer?.quality(e.target.v`
- `ARKHE/web/js/world.js:14` — `export function startWave(w){if(w.mode!=='observe'||w.integrity<=0)return false;w.mode='assault';w.wave++;for(const a of w.agents){if(a.hp<=0)continue;interrupt`
- `Anatomy/server.js:2` — `const root=fileURLToPath(new URL('../',import.meta.url)),port=Number(process.env.PORT??8084);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Inva`
- `Anatomy/src/diagnostic.js:1` — `import {point} from '../../MORPHOS-engine/src/index.js';import {HistoricalAnatomy,historicalProfile,historicalManifest,projectAtlas} from './rig.js';import {pro`
- `Anatomy/src/probe.js:1` — `import {MaterialRegistry,transform} from '../../MORPHOS-engine/src/index.js';`
- `Anatomy/src/rig.js:1` — `import {Corpus,transform,identity,mm,point,rigidInverse,sub,add,mul,dot,cross,norm,unit,attachRigid} from '../../MORPHOS-engine/src/index.js';`
- `Anatomy/tests/anatomy.test.js:2` — `import {HistoricalAnatomy,historicalProfile,historicalManifest,historicalSources,frameInput,projectAtlas} from '../src/rig.js';import {probeFixture,probeEquipme`
- `Emergence/src/host.js:5` — `import {canonical} from '../../MORPHOS-engine/src/index.js';`
- `HYDROS/results/integration/compatibility.json:28` — `    "reference": "HYDROS 0.1.0 and ZETA 1.7.0/src/hydros",`
- `Imago/server.js:2` — `const root=fileURLToPath(new URL('../',import.meta.url)),port=Number(process.env.PORT??8085);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Inva`
- `Imago/src/demo-appearance.js:2` — `import {transform,applyForm} from '../../MORPHOS-engine/src/index.js';`
- `Imago/src/historical-sprite.js:1` — `import {Corpus,SpriteCache,canonical,point,sub,cross,dot,norm,unit,jsonData} from '../../MORPHOS-engine/src/index.js';`
- `Imago/tests/imago.test.js:2` — `import {historicalManifest} from '../../Anatomy/src/rig.js';import {identity} from '../../MORPHOS-engine/src/index.js';import {HistoricalFrameBank,unpackFrame,P`
- `Integration/server.js:2` — `const root=fileURLToPath(new URL('../',import.meta.url)),port=Number(process.env.PORT??8083);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Inva`
- `Integration/src/fixture.js:2` — `import {MaterialRegistry} from '../../MORPHOS-engine/src/index.js';`
- `Integration/src/native-cut.js:2` — `import {applyForm,compileShape,transform,MaterialRegistry,canonical,fields,id,integer,jsonData,rasterSprite} from '../../MORPHOS-engine/src/index.js';`
- `IntegrationSDK/tests/sdk-coupling.test.js:4` — `import {nodeMorphos} from '../../MORPHOS-engine/adapters/worker/node.js';`
- `IntegrationSDK/tests/sdk-coupling.test.js:5` — `import {transform} from '../../MORPHOS-engine/src/index.js';`
- `ZETA/examples/cognition-benchmark.js:2` — `import {normalizeDesign,designId,evaluateDesign,probeFluid,DESIGN_SPACE} from '../src/hydros/index.js';`
- `ZETA/examples/logos-benchmark.js:2` — `import {normalizeDesign,designId,evaluateDesign,probeFluid,DESIGN_SPACE,REFERENCE_FLUID} from '../src/hydros/index.js';`
- `ZETA/package.json:28` — `    "test:hydros": "node --test src/hydros/tests/*.test.js",`
- `ZETA/src/discovery.js:2` — `import {PROBE_HEAT_J} from './hydros/index.js';`
- `ZETA/src/discovery.js:4` — `import {HydrosMatter,SOLIDS,DESIGN_SPACE,normalizeDesign,designId,designInputs,evaluateDesign,probeFluid,validateFluid,REFERENCE_FLUID} from './hydros/index.js'`
- `ZETA/src/index.js:12` — `export {HYDROS_VERSION,HYDROS_PORT_VERSION} from './hydros/index.js';`
- `ZETA/src/logos.js:2` — `import {designInputs, designId, evaluateDesign, probeFluid, REFERENCE_FLUID} from './hydros/index.js';`
- `ZETA/tests/cognition.test.js:5` — `import {normalizeDesign,designId} from '../src/hydros/index.js';`
- `ZETA/tests/decoupling.test.js:4` — `import * as hydros from '../src/hydros/index.js';`
- `ZETA/tests/decoupling.test.js:6` — `test('single physics implementation and no reverse dependency',()=>{assert.equal(evaluateDesign,hydros.evaluateDesign);assert.equal(DiscoveryEngine,MatterEngine`
- `ZETA/tests/logos.test.js:6` — `import {normalizeDesign} from '../src/hydros/index.js';`

Audit indicatif des références textuelles, non un graphe exhaustif d'exécution. Refaire le scan complet et les tests lors de W11-A ; inclure HTML, URLs, imports dynamiques, scripts et chemins d'assets. Aucune suppression effective dans cette livraison.
