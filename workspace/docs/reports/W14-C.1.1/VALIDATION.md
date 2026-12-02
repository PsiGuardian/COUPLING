# W14-C.1.1 — NATURA | Recette finale

**Livraison :** ARKHÉ 0.0.25, ZETA 1.9.3, HYDROS 1.0.5, MORPHOS 1.1.2, COUPLING 0.2.16 ; Three.js 0.180.0. Profil courant NATURA v2. Le responsable accepte la rupture de compatibilité des sauvegardes : NATURA v1 n'est pas converti. Créer une nouvelle partie.

## Exécution

Node 22.16.0. `node tools/test-workspace.mjs` terminé avec code de retour 0 sur la version finale après intégration des marqueurs de carcasse. 903 tests distincts, 994 exécutions en comptant les 91 tests autonomes ZETA, tous réussis. Une tentative de recette antérieure dans le chantier interrompu ne fournissait pas un code de retour exploitable ; les chiffres ci-dessous viennent de la nouvelle exécution complète, pas de cette tentative.

| Ensemble | Tests |
|---|---:|
| ZETA avec fournisseur physique | 256 |
| ARKHÉ | 93 |
| HYDROS | 284 |
| MORPHOS | 109 |
| COUPLING (94 + 11 + 12 + 18 + 10 + 15 + 1) | 161 |
| Total distinct | 903 |

Tests autonomes supplémentaires, dans trois dossiers temporaires distincts ne contenant chacun que le framework : ZETA 91/91, HYDROS 284/284, MORPHOS 109/109. ZETA requiert un fournisseur physique conforme pour activer NATURA ; le mode autonome ne prétend pas simuler cette physique. Le test d'architecture NATURA vérifie les imports des nouveaux modules et l'absence de dépendance de production directe des adaptateurs testés vers ARKHÉ. Cela ne constitue pas un audit exhaustif de toutes les duplications historiques.

Les tests ciblés vérifient positions natives, portées, nage cinématique, atterrissage préalable, trajectoires aériennes bornées, invariant du registre de collecte, débit unique, refus de consommation à distance, conservation de chair, refus d'une alimentation végétale par le loup, sélection d'une carcasse et choix du repos à l'ombre dans un cas contrôlé. La restauration et la continuation de NATURA v2 sont testées. La recette des trois anciens exports utilisateur n'est pas renouvelée spécifiquement dans ce lot.

## Expérience de 100 ticks, graine 27

Exécution réelle : `node Coupling/tests/natura-wildlife-experiment.mjs`. Population initiale 24 humains, 21 animaux. Au tick 100 : 10 humains et 18 animaux (3 mammouths, 0 oiseaux, 13 poissons, 2 loups). 128 déplacements de mammouths, 175 d'oiseaux, 422 de poissons et 129 de loups. 57 pas d'ascension d'oiseaux observés, 160 déplacements humains avec une réserve alimentaire avant et après le pas. Six sites aquatiques. Les loups consomment 2 436 g de chair. Un repos à l'ombre est testé dans un cas contrôlé mais aucun tick de repos à l'ombre n'est observé dans l'expérience libre.

Réserve alimentaire humaine : 8 072 g collectés = 7 552 g consommés depuis la réserve + 410 g portés + 110 g abandonnés. Résidu 0 g. Les bilans de ressources et de fraction comestible sont validés par les invariants pendant le rejeu ; continuation jusqu'au tick 108 identique après restauration. Les 18 animaux finaux ne démontrent pas un équilibre écologique, car les oiseaux ont disparu et la mortalité humaine est élevée.

## Livraison et intégrité

`node tools/versions.mjs --check` : 445 fichiers runtime verrouillés. Lanceur réel `./lancer.sh 8580 --profile all` : cinq services et cinq manifestes cohérents, 22 chemins de ressources ciblés répondent HTTP 200. Vérifications HEAD, pas de navigateur. Les sept fichiers GLB sont identiques octet pour octet à NATURA v1, les deux fichiers de couverture des 226 exigences sont identiques. Aucun modèle externe introduit.

## Limites et décisions provisoires

- Faune : déplacements cinématiques, pas une simulation complète des fluides ou des muscles ; oiseaux et poissons ont des habitats simplifiés, oxygène commun encore abstrait. Les carcasses sont représentées par des marqueurs au sol, sans corps mort anatomique ni décomposition. Le registre de chair porte sur une fraction comestible, non la masse complète des organismes, et le nouveau-né commence avec une fraction comestible nulle. Pas de chasse ou pêche humaine.
- Réserves : capacité provisoire de 300 g par humain, pas de contenant, pas de modèle porté, réserve de nourriture distincte des objets de DOMINIUM ; pas de stockage communautaire, récupération des dépôts ni transfert entre individus.
- Abris : points d'ombre associés aux arbres, coefficient conventionnel 0,85, aucune fabrication d'abri ni cycle météorologique complet. Le terrain est toujours celui du scénario actuel, défini en HYDROS. Une configuration géographique générique et l'élimination des duplications historiques du décor restent ouvertes.
- WebGL et IndexedDB natifs non testés. Les tests de syntaxe, de projection, de rejeu et HTTP ne remplacent pas la recette graphique et interactive. Les performances GPU ne sont pas mesurées.
- Aucun assaut manuel, aucun repeuplement artificiel, aucune nouvelle onde exécutable. Toutes les exigences restantes sont conservées. PHANTASIA peut ensuite être développé sans déclarer NATURA entièrement achevé.
