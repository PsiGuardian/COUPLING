# W13-VITA-B.1 — Recette MORPHOGENESIS

Base : ARKHE-Workspace-W13-VITA-B-FAUNA.zip et renderer.js de ARKHE 0.0.2 (archive (2)).
Versions : ARKHE 0.0.17, MORPHOS 1.1.0, COUPLING 0.2.8, ZETA 1.8.1, HYDROS 1.0.1. SDK MORPHOS 1.0.0 et compilateur 0.4.0 inchangés.

## Tests exécutés
Node 22.16.0 : `node tools/test-workspace.mjs`, code de sortie 0. Voir TESTS.log.

| Suite | Tests réussis |
|---|---:|
| ZETA avec fournisseur externe | 226 |
| ARKHE | 90 |
| HYDROS | 272 |
| MORPHOS | 108 |
| Coupling | 66 |
| Fabrication | 11 |
| Anatomie | 12 |
| IMAGO | 18 |
| Émergence | 10 |
| Persistance | 15 |
| SDK | 1 |
| Total distinct | 829 |

69 tests ZETA autonomes réexécutés, compris dans les 226 ; 898 exécutions. 13 nouveaux tests de morphogenèse (6 MORPHOS, 7 ARKHE). Les tests ARKHE utilisent les véritables modules Three.js, sans créer un contexte WebGL. Appuis rectilignes, IK et points d'attache vérifiés numériquement. Un test de portage garantit les dimensions mondiales du cuboïde de 80 mm pour plusieurs échelles corporelles et sa suppression au dépôt.

HTTP : 13 ressources vérifiées en 200 dont le générateur, l'adaptateur, le rendu et les cinq GLB autorisés. Deux anciens chemins (GLB humain, simulation historique) vérifiés en 404. Les 262 fichiers ZETA, 207 HYDROS, 5 GLB, 71 fichiers sprites et 6 fichiers vendor Three.js comparés octet pour octet à FAUNA sont inchangés. Le format de sauvegarde et les autorités logiques sont inchangés. Les suites historiques de restauration passent ; aucune nouvelle recette interactive des sauvegardes n'est revendiquée.

## Recette visuelle
APERCU-CPU.jpg : projection logicielle orthographique des triangles réels construits par le renderer Three.js, avec éclairage illustratif et tri approximatif de profondeur. Ce n'est pas une capture WebGL. Chromium headless n'a pas terminé le démarrage (timeout 12 s, échecs ANGLE/XCB et D-Bus), aucune image interactive obtenue. La qualité réelle, le changement de LOD, les vêtements, les transitions et les FPS nécessitent une recette sur appareil. Les variations anatomiques sont initiales, non génétiques ; l'IK ne règle pas les contacts sur relief ni la déformation des tissus. Voir l'architecture et le contrat v1.
