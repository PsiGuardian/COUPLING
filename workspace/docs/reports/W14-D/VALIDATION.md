# W14-D — CONFLUENTIA : validation technique

Livraison ARKHÉ 0.0.28, ZETA 1.9.5, HYDROS 1.0.7, MORPHOS 1.1.4, COUPLING 0.2.19. Profil NATURA v2 maintenu. 453 fichiers runtime contrôlés par `tools/versions.mjs`.

## Recettes exécutées

- Suite générale `node tools/test-workspace.mjs` : code 0, 928 tests distincts (1 024 exécutions en incluant 96 ZETA autonomes redondants). Elle précède le dernier test distinct-origins et le bornage immédiat de l'historique lors d'une annulation.
- Après ces dernières modifications, intégralité des suites directement modifiées réexécutées : COUPLING 103/103 (102 avant), ARKHÉ 95/95 ; tests ciblés 7/7. Total de couverture distincte réussie : 929 (ZETA couplé 264, HYDROS 288, MORPHOS 112, ARKHÉ 95, COUPLING et sous-modules 170). Ne pas confondre ce total avec une seule exécution intégrale sur les fichiers finaux.
- HYDROS isolé sans ARKHÉ, ZETA, MORPHOS ou COUPLING : 288/288, dont deux nouveaux tests géométriques. ZETA et MORPHOS ne sont pas modifiés dans ce lot ; leurs suites intégrées ont passé.
- Lanceur `--profile all` sur 9980–9984 : cinq manifestes de versions identiques. Dix ressources HTTP pertinentes retournent 200 avec empreintes identiques à release-lock.json ; syntaxe des modules principaux vérifiée. Aucune recette navigateur interactive WebGL ou IndexedDB.
- Sept nouveaux tests : géométrie, prépaiement, absence d'influence instantanée, réception et résistance, direction et délai, positions mouvantes, rejeu complet DOMINIUM et refus de falsification, annulation sans remboursement, cible possédée refusée, composition opposée à zéro et coexistence de deux familles sur réception commune depuis deux origines distinctes.

## Expérience native reproductible

`node Coupling/tests/confluentia-experiment.mjs`, graine 27, 24 humains. Φ12, amplitude 80%, portée 20 m, vitesse 4 m/tick, délai 1, durée locale 3 ticks, quota 12. Coût prépayé 173 E (12×14+5), énergie de 1000 à 827. Tick 1 : 0 m, aucune réception. Tick 2 : 4 m, 4 réceptions. Tick 3 : 8 m, aucune nouvelle réception. Tick 4 : 12 m, 8 nouvelles réceptions, quota épuisé, 4 refus de quota. Front arrêté à 12 m. Les 12 événements restent actifs jusqu'à leur expiration respective ; 0 actif au tick 7. Le budget PSYCHÉ régénère selon sa règle existante (16 E/tick sans liaison), pas de remboursement du front. Journal détaillé `EXPERIMENT.log`.

## Décisions et limites

Propagation fictive, échantillonnée après chaque tick natif, non continue ; aucun milieu dispersif, réflexion, occultation, diffraction, ni effet à distance non justifié par une réception. Paramètres de portée, vitesse, atténuation et coût sont des conventions provisoires de gameplay. Origine fixe, quota prépayé, composition native des réceptions communes, ordre d'émission déterministe pour arbitrer les conflits de capacité. Pas de garantie d'atomicité globale sur plusieurs fronts, uniquement un batch natif par front et tick ; session invalidée en cas d'erreur imprévue. Pas de propagation animale ni de relais social. L'annulation arrête les futures réceptions, pas les événements déjà livrés. Une annulation ou un quota non utilisé ne donne pas de remboursement. Les 19 presets restent partiels, aucune validation intégrale des 120 ondes ou des 15 combinaisons inter-familles sémantiques. Les problèmes écologiques et les travaux NATURA restent ouverts. La vue extérieure dessine les fronts actifs, sans influence sur les acteurs ni ajout d'objet physique. Pas de recette visuelle native. Les nouveaux saves sont validés au rejeu ; aucune promesse de migration universelle des anciens saves. Aucun assaut manuel.

## Reproduction

```
node tools/versions.mjs --check
node tools/test-workspace.mjs
node --test HYDROS/tests/radial-front.test.js Coupling/tests/confluentia.test.js
node Coupling/tests/confluentia-experiment.mjs
```
