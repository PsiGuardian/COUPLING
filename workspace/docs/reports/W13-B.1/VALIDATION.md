# W13-B.1 — Correctif Invalid visual clock

Le code livré W13-B initialisait `last` avec `performance.now()` immédiatement avant `requestAnimationFrame`. Le timestamp de la première frame peut être antérieur ; le delta négatif faisait échouer `advanceLocomotion` et arrêtait la boucle de rendu. Le message générique Three.js/WebGL masquait la nature du défaut.

Correction : une horloge pure alimentée par les timestamps RAF, delta initial nul, timestamps répétés/antérieurs/non finis ignorés, intervalle maximal de 0,1 s. La garde stricte de `advanceLocomotion` est conservée. Le diagnostic d'erreur d'animation est distinct de celui d'initialisation et reste lisible lors d'un changement de langue. Aucun changement de simulation, sprite, contrat ou sauvegarde.

Recette Node 22.16.0 : ARKHÉ 75/75 (4 nouveaux tests) ; Workspace 784 tests distincts réussis, et 55 tests ZETA autonomes réexécutés (déjà compris dans 212 tests ZETA). Voir les journaux. Le test de régression couvre notamment une première frame et des timestamps obsolètes, et les écarts après suspension de l'onglet. La recette WebGL sur navigateur réel n'a pas été exécutée dans ce correctif.

Installation incrémentale : extraire l'archive de remplacement à la racine W13-B existante, redémarrer puis Ctrl+F5. Ne pas supprimer les sauvegardes. Une archive complète est également fournie. Le manifeste couvre les fichiers distribués et non les données locales ajoutées.
