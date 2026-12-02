# W13-VITA-A — Rapport de validation

Livraison 0.0.15 / ZETA 1.8.0 / COUPLING 0.2.6. Base W13-C, Node 22.16.0. Profil biologique opt-in pour nouvelles parties ; conservation des trois sauvegardes réelles W13-B.1 et de la tolérance W13-C strictement limitée à MATTER.

## Recette exécutée
`node tools/test-workspace.mjs` terminé avec code 0. Journal `tests.txt` : 809 tests distincts (222 ZETA, 81 ARKHÉ, 272 HYDROS, 102 MORPHOS, 132 couplage et laboratoires) ; 65 tests ZETA autonomes réexécutés, soit 874 exécutions. 13 nouveaux tests par rapport à W13-C. Le véritable Worker du jeu est testé avec adaptation du transport Node, pas un navigateur. HTTP : 194 ressources locales, chemins legacy/GLB vivant refusés. Les trois fixtures réelles sont restaurées et contrôlées dans la suite historique.

Expérience `experience.json` : graine 27, 24 fondateurs (12 F / 12 M), modules EVOLUTION, DYNAMICS, MATTER avec port externe, DIVERGENCE, CONFLUENCE actifs. À 300 ticks : 42 conceptions, 37 naissances, 40 décès, 21 vivants, 5 gestations ouvertes. Invariant contrôlé chaque tick ; reprise exacte de 300 à 308. Les tests isolés comprennent individu seul/extinction, deux intentions, sexes opposés, proximité cellulaire, gestation, plafond de population, registre de conception/naissance, nourriture/eau/repos, interdiction de suggestion reproductive, restauration et altération refusée.

Comparaison SHA-256 avec archive W13-C : HYDROS 207/207, MORPHOS 228/228, ressources graphiques ARKHÉ 73/73, vendor Three.js 6/6 inchangés. Aucun GLB d'être vivant ajouté. Les 226 exigences du référentiel sont conservées ; VITA est partiel.

## Limites
Pas de recette WebGL/IndexedDB native de cette livraison (blocage Chromium local déjà constaté lors de W13-C). Les stocks d'eau/nourriture sont des quantités normalisées ZETA, non des quantités physiques HYDROS ; proximité par cellule. Les durées en ticks, seuils et capacité de population sont ludiques et provisoires. Gestations à terme refusées par le plafond enregistrées explicitement. Les enfants utilisent une échelle du sprite existant, non une anatomie infantile dédiée. Pas de variantes graphiques homme/femme, de dépendance aux adultes ni de physiologie détaillée (température, respiration, soins, maladie, hygiène, sécurité/social). La faune native, son observation et sa possession restent VITA-B. Les échelles temporelles, collisions simultanées, navigation autonome continue et vêtements souples restent ouverts. Voir `docs/architecture/W13-VITA-A.md` et `Coupling/contracts/vita-port-v1.md`.
