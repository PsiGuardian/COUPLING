# W13-A — recette du candidat DOMINIUM

- Suite complète : `node tools/test-workspace.mjs` retour 0. 770 tests distincts (ZETA 212, HYDROS 272, MORPHOS 102, ARKHE 71, COUPLING et sous-modules 113). 55 tests ZETA également exécutés sans fournisseur, inclus dans les 212. 25 tests nouveaux. Journal `workspace-tests.log`.
- `demo.json` : session réelle graine 27, lien, ramassage, déplacement, dépôt, restauration exacte.
- Une seule population, un seul GLB (Arche), aucun déclenchement manuel d'assaut. MORPHOS inchangé. Port MATTER v1 inchangé ; ZETA 1.7.2 et HYDROS 1.0.1 ajoutent des capacités autonomes.
- Installation de Three.js : échec DNS EAI_AGAIN (`npm-install.log`). Pas de recette WebGL réelle, de souris/tactile ni de validation visuelle des vêtements. Les tests de déplacement portent sur l'état et l'interpolation, non une capture navigateur.
- W13 incomplet : collisions dynamiques et navigation continue, mouvement autonome physique, équipements portés visibles cohérents (256 px), fabrication dans le jeu, corps et espèces multiples. VITA non réalisé. Les stocks natifs et MATTER ne sont pas unifiés. Les primitives disponibles ne sont pas encore les ondes RESONANCE.
- Installer dans un nouveau dossier, conserver W12 et les sauvegardes. `./lancer.sh 8180`. Les exports W12 s'importent sans création rétroactive de pierre ; garder l'export d'origine pour revenir à W12. Le format DOMINIUM n'est pas annoncé rétrocompatible vers W12.
