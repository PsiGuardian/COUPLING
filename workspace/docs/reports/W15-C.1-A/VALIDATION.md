# W15-C.1-A — Validation du candidat VITALIS

## Campagne Node
`node tools/test-workspace.mjs` achevée avec code 0 sur le runtime final : 974 tests distincts (293 ZETA avec ports externes, 95 ARKHÉ, 294 HYDROS, 112 MORPHOS, 113 COUPLING, 11 fabrication, 12 anatomy, 18 imago, 10 emergence, 15 persistence, 1 SDK), plus 125 exécutions ZETA autonomes redondantes. Aucun échec dans la campagne finale. Six tests VITALIS nouveaux (quatre couplés, deux HYDROS). Journal : TESTS.log, TESTS.exit, TARGETED.log. Deux fixtures historiques qui modifient volontairement la réserve au tick zéro ont été réinitialisées explicitement avant simulation ; aucune réinitialisation de réserve n'est permise dans le jeu. Les tests de versions et les fixtures d'ancien profil BIOSPHERA ont été adaptés à la nouvelle version. Les premiers essais ont détecté ces écarts de fixture avant correction.

Test contrôlé : un humain et un mammouth positionnés à âge 10 000 passent un tick. Ce n'est pas une simulation de 10 000 ticks. Naissance financée, identité des décès, bilans et rejet d'un déséquilibre, replay SDK validés. Les suites historiques conservent leurs vérifications. Aucune recette graphique sur appareil, IndexedDB réel, longue durée multi-époques ni analyse de performance mobile exécutée.

## Pilotes autonomes
Commande `node Coupling/tests/vitalis-experiment.mjs`, trois graines, 24 humains initiaux par monde, 120 ticks, énergie Ψ constante 1000 ; aucun ordre humain. Les bilans portent sur tous les vivants (humains et animaux).

| Graine | Humains finaux | Naissances humaines | Décès humains énergie | Décès humains santé | Animaux finaux | Décès animaux santé | Décès animaux prédation |
|---|---:|---:|---:|---:|---:|---:|---:|
| 27 | 6 | 6 | 8 | 16 | 10 | 9 | 5 |
| 42 | 6 | 8 | 7 | 19 | 13 | 4 | 4 |
| 103 | 7 | 4 | 11 | 10 | 13 | 7 | 4 |

Chaque pilote : zéro écart de quantification cumulé, vérification native par tick. Les décès humains totalisent 26 par énergie et 45 par santé ; le total de 71 décès comprend des personnes nées pendant les pilotes. Les causes sont terminales et non une décomposition causale des déficits ; les indices terminaux sont enregistrés pour l'analyse future. Déclin démographique persistant sans perturbation Ψ. Aucun résultat de longévité indéfinie, ni de santé stable, ni d'immortalité n'est démontré. Les paramètres nutritionnels et le crédit de naissance sont provisoires. Ne pas interpréter la réserve normalisée comme une énergie physique en joules.

## Déploiement
Nouvelle partie pour activer VITALIS. Pas de conversion silencieuse des sauvegardes. Conserver TRADITIO pour retour arrière. `node tools/versions.mjs --check`, `sha256sum -c SHA256SUMS`, `./lancer.sh --port 8080 --profile all`. Le manifeste de distribution couvre les fichiers finaux hors lui-même ; verrou runtime régénéré. Les 226 obligations historiques restent au registre, le document 14_VITA_AETERNA ajoute dix exigences complémentaires sans promotion artificielle des obligations antérieures.
