> W11-C : référence historique 128 px, sources privées figées dans `docs/history/visual-reference-v1/`. Ne pas composer ces repères/profondeurs avec les sprites actifs 256 px. Recalibration requise avant la migration MORPHOS.

> W11-A : package désormais situé dans `Coupling/imago/`. Depuis la racine du Workspace : `npm --prefix Coupling/imago test`. Les exemples de chemins des lots historiques ci-dessous sont archivés ; les imports du code ont été migrés. Voir le README racine et Coupling/README.md.

# ARKHÉ W7 — IMAGO historique 0.1.0

## Décision de rendu
D018/D019 et clarification du responsable : sprites directionnels historiques des êtres vivants dans un monde 3D. Ne jamais réintroduire de GLB de personnage, y compris comme dépendance obligatoire de génération. Le seul GLB actif du jeu historique reste ARK-001 (décor). Le lot externe Imago ne modifie aucun noyau. Aucun nouvel atlas combinatoire d'équipements. Un sprite ne donne aucun droit de possession ni certificat physique.

## Génération des données de profondeur (hors jeu)
`tools/generate-depth.py` exécute les sections géométriques et d'assemblage d'attributs inspectées de `ARKHE/tools/create-human.py` dans des tableaux NumPy, sans exécuter l'écriture du GLB. Les matrices de pose W6, poids du générateur, cartes albedo/alpha et fonction de rasterisation historique sont réutilisés ; le rasteriseur retourne aussi sa profondeur. L'accessoire historique de transport du bois est inclus. 16 444 triangles du corps original, hors bois porté. 80 images clés × 8 azimuts × 3 inclinaisons = 1 920 vues. Les couleurs de tous les pixels visibles et les silhouettes concordent exactement avec les WebP historiques, après mise à zéro du RGB des pixels transparents. Ce constat est limité aux fichiers W6 et à l'environnement de génération testé. Aucun GLB n'est lu, créé, servi ou requis par W7.

`assets/manifest.json` V1 contient 48 fichiers gzip, leurs tailles et SHA-256. Format par frame (ordre image puis direction) : 65 536 octets RGBA8 original, 65 536 RGBA8 reconstruit, 32 768 octets de profondeur int16 little-endian. Profondeur = arrondi à 10 000 unités/m, valeur -32768 = vide. Quantification maximale 0,05 mm avant erreurs flottantes. Les deux couleurs sont volontairement conservées pour pouvoir distinguer un atlas non équipé d'une paire couleur/profondeur cohérente même en cas de divergence lors d'une génération future. Tous les fichiers actuels concordent. Les empreintes détectent les erreurs de transport, ne sont pas une signature d'autorité. Manifeste de confiance fourni par l'hôte.

## API
```js
import {HistoricalFrameBank} from './src/frames.js';
import {HistoricalAppearance, HistoricalSprites} from './src/historical-sprite.js';
// manifest de confiance, load(filename, expectedBytes) => Promise<Uint8Array>
const bank = new HistoricalFrameBank(manifest, {load});
// Descriptions GENESIS/FORM, MaterialRegistry et liaisons CORPUS déjà validées par l'hôte.
const appearance = new HistoricalAppearance(designs, registry, equipment);
const sprites = new HistoricalSprites(bank);
const result = await sprites.render(appearance, {action:'walk',frame:3,direction:1,elevationIndex:1});
// result.pixels : RGBA8 détachés, result.metadata : pivot, échelle, diagnostics.
```
Le compositeur choisit le sprite original en l'absence d'équipement visible. Sinon il part de la paire couleur/profondeur et projette les triangles MORPHOS par `projectAtlas` (même pose et vue W6). Opaques comparés au z-buffer, puis translucides triés par pixel. Le corps gagne les égalités, plus marge de 0,05 mm pour le quantifié. Éclairage des nouvelles pièces reprend les coefficients historiques et la variation visuelle générique de MORPHOS ; ce ne sont pas des textures artistiques de vêtements. Fixed frame 128², côté 2,8 m, pivot (0.5, 0.828571...), 45,714 px/m. Un objet dépassant le cadre est rejeté, pas silencieusement redimensionné. Les collisions, ombres portées, contact avec le sol, déformations de tissu et occlusions avec le décor ne sont pas simulés. Le corps n'est pas morphologiquement modifiable dans cette version ; seules les pièces attachées le sont. Anatomie et dynamique natives des autres espèces à développer.

## Cache et budgets
Banque gzip chargée par action/inclinaison, 32 Mio de données décompressées retenues par défaut, LRU, 2 chargements distincts simultanés maximum, déduplication des chargements égaux, vérification SHA avant inflation bornée, retour de copies détachées. Cache sprites 16 Mio par défaut, identité canonique exacte (forme, matière, pose, vue, version, SHA de l'asset), sans ID d'individu ni position monde ; le cache n'est jamais une source de données physiques. Le budget n'inclut pas les copies, données transitoires en cours de chargement, GPU, navigateur et géométries préparées. La banque est consultée même si le sprite est en cache. 50 000 triangles d'équipement, 256 parties, 150 000 sommets, 8 000 000 visites pixels, 262 144 fragments translucides et 32 couches par pixel maximum. Pas de Worker ni cache GPU. Les erreurs ne changent pas le gameplay ; l'hôte gère les replis. Le laboratoire ignore les réponses obsolètes par numéro de révision.

## Exécution
Node.js >=22, navigateur moderne avec DecompressionStream et WebCrypto (localhost). Aucun npm install. `npm test`, `npm run benchmark`, `npm run serve`, ouvrir http://127.0.0.1:8085/. Le serveur de laboratoire est limité à 127.0.0.1 et à ses routes de présentation. Ne pas l'utiliser comme service de production. `npm run generate` optionnel : Python 3, numpy, trimesh, Pillow, numba (versions de l'environnement dans results/environment.txt). Exécuter uniquement sur les sources historiques de confiance ; le générateur reprend des sections exécutables Python inspectées, pas du code arbitraire fourni par des joueurs. `node tools/preview.js && python3 tools/preview.py` (Pillow, DejaVu Sans) régénère la planche. Retour arrière : conserver l'archive W6 ; aucune sauvegarde de joueur migrée.

## Validation
14 tests W7 réussis, contrôle de 48 assets / 1 920 frames, 80 poses équipées et 24 vues de gait ; profondeur synthétique, transparence, échec de cadrage, intégrité, cache et véritable perforation FORM. 12 Anatomy, 11 Integration, 50 ARKHE, 90 MORPHOS-engine tests rejoués (total 177). Les suites ZETA, HYDROS et W4 ne sont pas rejouées dans ce lot. Planche de 10 paires avant/après, dont plaque réellement percée ; les objets sont des candidats visuels, pas des fabrications HYDROS 1.0. HTTP testé, Chromium a expiré (exit 124), pas de recette interactive ou mobile. Mesures séquentielles Node avec atlas préchargé, pas de FPS. Les quatre moteurs restent inchangés. Voir results/ pour journaux et mesures. Aucun résultat de calibration physique ni certification Lean.
