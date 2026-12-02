# W13-C — CONSOLIDATION : recette cumulative

## Sources de la recette
- Workspace complet W13-B.1 fourni lors des lots précédents, correctif horloge inclus.
- Rapports techniques utilisateur : intégrité 1342 fichiers et 784 tests distincts (55 réexécutions autonomes ZETA supplémentaires), Node 26.13.1 ; vidéo réelle du jeu, confirmation utilisateur du ramassage de pierre ; rapport Chromium WebGL accéléré Intel HD 4000, aucun crash du processus GPU à la date du rapport.
- Three.js 0.180.0 fourni par le responsable (`three-0.180.0.tgz`) ; extraction minimale, licence MIT et empreintes locales. La provenance du tarball est celle déclarée par l'utilisateur, pas une signature npm vérifiée en ligne.
- Exports réels 23/38/45 conservés dans les fixtures privées du couplage, SHA-256 dans FIXTURES.sha256. Ils ne sont pas servis par HTTP.

## Rejeu
| Export | Commandes | Population | Énergie | Phase | Écarts avant | Après |
|---|---:|---:|---:|---|---:|---|
| 23 | 19 | 24 | 845 | confrontation | 3 | restauré |
| 38 | 49 | 24 | 410 | maintenance | 4 | restauré |
| 45 | 116 | 24 | 1 | maintenance | 4 | restauré |

Le tick 45 comporte 60 commandes de marche, 4 commandes motrices et 3 transferts pickup/drop/pickup de stone:1, détenue par l'individu 17. Position fine x=10.690703457, z=-9.429496719, cellule 0. Les seules différences avant correction sont des arrondis dans les scores dérivés MATTER (voir DIFFERENCES-AVANT.txt). Le rejeu après correction utilise exclusivement l'état recalculé. Six tests spécifiques vérifient les trois restaurations et roundtrips locaux, le checkpoint PSYCHE, la limite 4 ULP et le refus effectif de falsification. Les trois fixtures ne sont pas modifiées. La libération, les décès et le maintien restent couverts par les tests historiques ; la confirmation utilisateur n'établit pas à elle seule une recette exhaustive de chacun.

## Graphismes
- Les atlas de W13-B.1 n'ont pas changé. Audit CPU des 18 atlas de profondeur : 864 images, 3 493 778 pixels visibles, zéro incohérence entre alpha visible et profondeur valide. Planche de 64 poses/angles extraites (SPRITES-RECETTE.jpg).
- La génération historique partitionne une même surface de cuisse en matières peau/tissu et conserve les poids articulaires. Le bassin conserve une enveloppe séparée, donc cela ne prouve pas l'absence de toute intersection. Aucun solveur de vêtements souples ajouté.
- Test de cadence 100×10 ms vs 20×50 ms : même distance et même phase de marche. Delta nul : pas d'interruption de la marche. Tests sur projection et animation, pas sur collision dynamique de toute la population.
- Three.js importé sous Node, REVISION=180 ; GLB Arche vérifié par tests historiques. HTTP des 4 modules et du nouveau module de sauvegarde : 200. Fixtures : 404. Lancement des 5 services sans node_modules, Ctrl+C arrêt des services.
- Chromium lancé en headless puis navigation locale refusée : `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Pas de contournement de ce blocage. Ni FPS mesuré, ni validation WebGL/tactile de W13-C, ni recette native IndexedDB. La vidéo atteste W13-B.1 seulement.

## Gestionnaire de sauvegardes
Tests purs : validation du nom et du format, identité JSON, métadonnées, quota logique et nombre d'emplacements, horloge d'auto-enregistrement. La transaction IndexedDB doit être validée sur navigateur réel. 1 slot auto par origine, huit nommés, 15 secondes minimum, 96 Mio cumulés et 50 Mio par fichier. Le quota réel peut être inférieur ; export manuel demeure recommandé. Les sauvegardes locales ne sont pas des sauvegardes serveur ni un cloud.

## Statut de recette
| Lot | Preuve | Réserve |
|---|---|---|
| W11-A SOCLE | Tests, intégrité, services, dépendances séparées | Aucun déclencheur d'assaut manuel ; assauts autonomes futurs |
| W11-B OCULUS | Vidéo, sélection et filature, tests | Champ perceptif réel, tactile, autres modes |
| W11-C RECETTE | Vidéo, audit atlas, tests locomotion et horloge | Gros plans et fluidité à vérifier, pas de certification vestimentaire exhaustive |
| W12 PSYCHÉ | Exports 23/38, cycle de confrontation puis maintien | Modèle ludique et équilibrage ; ondes futures |
| W13-A DOMINIUM | Export 45, confirmation ramassage/dépôt | Ressources abstraites et réserve physique séparées |
| W13-B CORPUS | Export 45, 60 commandes marche, équipement rigide | Navigation autonome continue, collisions simultanées, déformation souple, anatomie articulée |
| W13-B.1 | Console vide signalée et tests horloge | Pas de garantie d'absence de toute erreur |
| W13-C | Rejeu et tests, HTTP, audit CPU, lancement hors ligne | Nouvelle recette navigateur et portabilité numérique générale |

Les 226 exigences restent inscrites. W13-VITA reste prochain lot. Aucune validation complète de la faune, reproduction, besoins, temps biologique, 120 ondes et assauts autonomes n'est revendiquée.

## Suites finales
796 tests distincts réussis (851 exécutions, dont 55 réexécutions autonomes ZETA), zéro échec. Node 22.16.0. ZETA 212, ARKHÉ 81, HYDROS 272, MORPHOS 102, COUPLING et sous-modules 129. Voir TESTS.log.
