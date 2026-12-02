# W14-C.3 — KINESIS : validation technique

Livraison ARKHÉ 0.0.27 / ZETA 1.9.5 / HYDROS 1.0.6 / MORPHOS 1.1.4 / COUPLING 0.2.18. Profil écologique NATURA v2 conservé. Source canonique : workspace.json ; 450 fichiers runtime verrouillés.

## Recette exécutée

La suite `node tools/test-workspace.mjs` s'est terminée avec code retour 0. 922 tests distincts (1 018 exécutions en incluant les 96 tests ZETA autonomes redondants) : ZETA couplé 264, ARKHÉ 95, HYDROS 286, MORPHOS 112, Coupling et sous-modules 165. Après les ajouts de documentation et traductions, une recette ciblée finale de 7 tests est passée. Les journaux sont conservés dans le présent dossier.

Les trois frameworks ont aussi été copiés dans des dossiers isolés, sans ARKHÉ ni COUPLING, puis testés : ZETA 96/96, HYDROS 286/286, MORPHOS 112/112. ZETA requiert un fournisseur physique injecté pour activer les profils physiques. Les cinq services du lanceur sur ports 9880 à 9884 ont répondu avec le même manifeste ; neuf ressources HTTP pertinentes ont retourné 200. Les 128 fichiers du répertoire ARKHE/web/assets présents dans PHANTASIA sont inchangés octet pour octet. Le fichier HUM-005.glb fait 1 251 708 octets, identique au précédent.

## Résultats ciblés

- Sélection motrice native des quatre canaux ; protection des besoins vitaux et du soin parental ; refus du port sans NATURA et du signal alterné ; combinaison et neutralisation HARMONIA.
- Trajets reverse réellement admis par HYDROS (au maximum 0,9 m par tick adulte). Gestes stationnaires : déplacement nul. Admission statique avec enveloppe et pente locale. Refus d'une position dans l'Arche.
- Épisodes exécutés et projection publique ; coûts d'énergie biologique et PSYCHÉ distincts ; aucune ressource créée, inventaire préservé ; rejeu DOMINIUM identique et expiration.
- Véritables modèles GLB via le chargeur Three.js : chevilles ancrées selon les poses IK, articulations et retour de la pose, préhension conservée.
- Premier essai de l'intégration collective : aucune exécution spontanée sur le premier tick avec quatre canaux ; le test a ensuite séparé admission des quatre canaux et exécution d'une danse, obtenue en combinant Χ05 avec une impulsion Ω02 d'exploration. Ce n'est pas une garantie d'exécution individuelle. Les quatre comportements sont vérifiés dans des scénarios unitaires natifs contrôlés.

## Limites et décisions

Les trois gestes sont des imitations stationnaires paramétrées, non des comportements appris ; pas de marche quadrupède, de cri, de chorégraphie complète, de saut ni de simulation musculaire. Un seul épisode moteur admissible par individu et par tick ; les canaux peuvent coexister. La marche inversée utilise la géographie et le modèle d'obstacles statiques existants. Pas de contact dynamique entre individus, collision exacte du maillage ou validation de vêtement. L'enveloppe physique est approximative ; les seuils biologiques, les dimensions et coûts sont provisoires. L'animation du dernier épisode peut continuer pendant la pause, sans progression de la simulation. La mémoire détaillée de l'imitation n'est pas encore implémentée. Les 19 presets sont partiels, aucune onde n'est déclarée validée en jeu. Les travaux NATURA (mortalité et écologie) restent ouverts. Le rendu WebGL, le son et IndexedDB n'ont pas été testés dans ce lot ; tests de rigs et service HTTP ne constituent pas une recette navigateur. Pas de revendication de migration universelle des sauvegardes. Contrats et archives autonomes de chaque framework fournis.

## Reproduction

```
node tools/versions.mjs --check
node tools/test-workspace.mjs
node --import ./Coupling/adapters/zeta/bootstrap.js --test ZETA/tests/kinesis.test.js HYDROS/tests/kinesis.test.js MORPHOS/tests/kinesis.test.js
node --test Coupling/tests/kinesis.test.js ARKHE/tests/historical-human.test.js
```
