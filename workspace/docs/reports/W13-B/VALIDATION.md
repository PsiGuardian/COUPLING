# W13-B — Validation du candidat CORPUS

- Suite `node tools/test-workspace.mjs` : code de sortie 0 ; 780 tests distincts réussis (ZETA 212, HYDROS 272, MORPHOS 102, ARKHE 71, COUPLING et sous-modules 123). Les 55 tests ZETA autonomes réexécutés sont inclus dans le total, sans double comptage. Voir TESTS.log.
- Recette HTTP automatisée : 191 ressources locales ; anciens chemins et GLB vivants bloqués.
- Comparaison avec W13-A : 693 fichiers des frameworks inchangés ({'ZETA': 258, 'HYDROS': 207, 'MORPHOS': 228}), 66 WebP inchangés. Seul GLB : ARK-001. Aucun HYDROS embarqué dans ZETA.
- 18 atlas de profondeur, 864 images, 17 points d'attache par pose. Égalité RGBA visible vérifiée lors du bake. Six cas de composition réelle : 320 pixels d'équipement visibles, 510 fragments rejetés par occultation.
- Exemple de mouvement : huit pas de 0,60 m, 4,80 m, un franchissement de cellule ZETA, restauration identique.
- Pas de recette WebGL/tactile : npm hors ligne ENOTCACHED, en ligne EAI_AGAIN, Three.js non disponible.
- Limites : voir docs/architecture/W13-B-CORPUS.md. Navigation par pas cardinaux, autres agents projetés, contraintes physiques nominales et collisions contre instantanés ; pas de contacts simultanés ni de déformation des vêtements souples.
