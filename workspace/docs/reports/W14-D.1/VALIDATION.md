# W14-D.1 — Validation (Node 22.16.0)

- Campagne intégrale `node tools/test-workspace.mjs` sur les sources runtime et tests finaux : **935 tests distincts réussis, 0 échec**, 1 032 exécutions en incluant les 97 tests autonomes ZETA également présents dans la suite couplée. Détail : ZETA couplé 265, ARKHÉ 95, HYDROS 291, MORPHOS 112, COUPLING 105 et sous-modules 67. `WORKSPACE-TESTS.log`.
- 6 nouveaux tests distincts : 3 HYDROS (croisement traversant, secteur/temps tronqué, empreintes), 2 COUPLING (croisement et transmission, transaction unique et rejeu), 1 ZETA (lot de 120, refus atomique des invalides et limite 768). Les anciens tests ciblés restent présents. `TARGETED.log` : 18/18 avant synchronisation des versions ; la campagne intégrale est post-synchronisation.
- `node tools/versions.mjs --check` : 453 fichiers runtime vérifiés. `node Coupling/tests/confluentia-experiment.mjs` : expérience native graine 27, journal `EXPERIMENT.log`. Les paramètres restent des conventions de jeu, pas des mesures physiques.
- Pas de recette interactive navigateur, WebGL, IndexedDB, appareil tactile, portrait/paysage ni de benchmark mobile. Le rendu des fronts reste celui de W14-D. La promotion du lot demeure une candidature technique, non une validation visuelle ou exhaustive.

## Installation / reprise
Extraire l'archive dans un dossier neuf (ne pas superposer sur un ancien workspace), exécuter `node tools/versions.mjs --check`, puis `./lancer.sh`. Pour un port spécifique, consulter `./lancer.sh --help`. Créer une nouvelle partie recommandée ; ne pas écraser les exports antérieurs. Conserver l'archive W14-D d'origine pour revenir aux versions précédentes et reprendre ses sauvegardes. Les sauvegardes avec fronts v1 peuvent être refusées au rejeu : aucune migration inventée. Le profil biologique NATURA v2 n'est pas modifié.

## Limites / décisions
Coefficients fictionnels de transmission par empreintes planes statiques (Arche 1/m, roche 0.7/m, arbre 0.2/m), interpolation linéaire entre états natifs, contact au sous-tick mais effet à frontière de tick ; sans reconstruction du chemin détaillé ni occultation verticale. Atomicité des réceptions uniquement, pas du tick global. Aucune réflexion/diffraction ni interaction sans récepteur, aucun relais social ou animal, aucune nouvelle onde complète. Les 226 exigences et 15 combinaisons sont conservées sans promotion artificielle. En cas d'échec inattendu session invalidée, revenir à un export validé. Aucun assaut manuel.

## HTTP
Lanceur profil `all`, ports 19980–19984 : les cinq manifestes de versions concordent, dix ressources HTTP retournent 200 avec empreintes SHA-256 conformes au verrou runtime ; trois documents privés répondent 404. Voir `HTTP.log`. Ce contrôle ne remplace pas un navigateur WebGL.
