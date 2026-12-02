# W13-VITA-C — PHYSIOLOGIA — recette du noyau v1

## Résultats effectivement exécutés
Node 22.16.0. Suite complète `node tools/test-workspace.mjs` : 836 tests distincts, 911 exécutions en incluant les 75 tests ZETA autonomes redondants, zéro échec. Sept nouveaux tests (six ZETA, un COUPLING). Détail WORKSPACE-TESTS.log. Vérification du profil, lavage avec débit réel du stock écologique, effet de l'effort et repos, transferts conservatifs normalisés, dépendance, 300 ticks, rejeu, falsifications, projection SDK et restauration DOMINIUM. La restauration DOMINIUM refuse une modification de jauge physiologique.

Les trois exports réels 23/38/45 ont restauré respectivement 24 habitants et 845/410/1 E au tick attendu. Ils ne sont pas inclus dans le ZIP. Logs : REPLAY.log.

Expérience de 300 ticks, seed 27, 24 humains fondateurs, 21 animaux, modules de décision et MATTER via HYDROS actifs : 39 naissances humaines, 38 décès humains, 25 humains vivants, 155 transferts parentaux, 9 animaux vivants. Continuation identique au tick 308 après restauration. Une seule graine ; aucune généralisation de stabilité démographique.

## Limites / choix de conception
Les cinq nouveaux indices sont normalisés ; environnement thermique abstrait et réserve respiratoire liée à l'effort, pas de modèle de température ou de gaz HYDROS. Aucun modèle épidémiologique ou collision-blessure. Soins uniquement parentaux, locaux, via coopération ; le nourrisson ne se déplace pas seul pendant six ticks mais n'est pas porté, suivi ou allaité explicitement. Les réserves de naissance et les apports écologiques historiques restent abstraits. Pas de bilan matériel/énergétique SI. Paramètres provisoires choisis pour le prototype, non validés biologiquement. Faune et MORPHOS inchangés. Recette WebGL/IndexedDB non exécutée dans ce tour. Les trois sauvegardes historiques restent dans leur profil. La comparaison de rejeu conserve la tolérance W13-C sur les deux scores MATTER uniquement. Les exigences V–XV restent ouvertes selon le registre historique.
