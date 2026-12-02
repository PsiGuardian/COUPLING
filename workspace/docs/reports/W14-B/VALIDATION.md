# W14-B — HARMONIA / ARKHÉ 0.0.22

## Livraison
Versions canoniques : ARKHÉ 0.0.22, ZETA 1.9.0, HYDROS 1.0.3, MORPHOS 1.1.0, COUPLING 0.2.13, Three.js 0.180.0. Profil biologique courant BIOSPHERA 1.8.4, distinct de la version logicielle. Quatre primitives partielles exécutables sur les 120 entrées du catalogue.

## Validation
| Ensemble | Tests distincts réussis |
|---|---:|
| ZETA avec le port physique injecté | 242 |
| HYDROS | 276 |
| MORPHOS | 108 |
| ARKHÉ, recette finale après révision visuelle | 93 |
| Coupling | 84 |
| Fabrication | 11 |
| Anatomie | 12 |
| Imago | 18 |
| Emergence | 10 |
| Persistance | 15 |
| SDK | 1 |
| Total | 870 |

Le lancement global initial s'est interrompu au niveau de la persistance SQLite. Celle-ci et le SDK ont ensuite passé séparément leurs tests. Les 83 tests autonomes ZETA, déjà couverts par la recette avec port physique, passent également. Trois tests graphiques supplémentaires ont été exécutés dans la suite finale ARKHÉ de 93 tests. Les dix tests HARMONIA ciblés sont compris dans les totaux, et non comptés deux fois. Les rapports détaillés sont dans ce répertoire. Les sauvegardes réelles 23, 38 et 45 ont été restaurées à nouveau (24 humains à chaque tick ; énergie respective 845, 410 et 1). Aucun fichier de sauvegarde utilisateur n'est incorporé à la livraison.

## HARMONIA
- Émission native atomique par batch après validation complète ; six actions admissibles, pas de reproduction imposée.
- Jusqu'à quatre composantes dans l'éditeur et seize événements programmés par individu. Somme signée bornée par action ; continu, pulsé, alterné, délai ; annulation individuelle sans remboursement.
- Le budget PSYCHE unique reste la source du coût ; le moteur conserve son arbitrage autonome. Liaison Ω exclusive sur sa cible, possibilité d'agir sur d'autres individus simultanément. Ni perception Ψ ni possession multiple ni propagation physique dynamique.
- Rejeu natif, invalidation de sauvegardes falsifiées et Worker ZETA testés. Les 226 entrées du registre V–XV sont conservées.

## Révision graphique de la demande utilisateur
Le modèle masculin historique est identique octet pour octet au fichier HUM-001.glb de ARKHE-0.0.5.zip (SHA-256 : 55b551361f75ca2a986b8c95bf63996741a198f55982b34c77994ba273d94a02). Il est nommé HUM-005.glb dans la livraison pour ne pas le confondre avec les anciens atlas. HUM-006.glb est une dérivation de son générateur original, sans barbe ni favoris et avec tunique. Les deux sources Python sont conservées. Aucun modèle humain tiers. Le mode auto utilise les GLB proches et les atlas distants ; 3D (0.0.5) force les modèles à toute distance ; primitives MORPHOS conserve le rendu précédent. Le maillage historique est skinné et articulé, piloté par le solveur MORPHOS. Le test charge les véritables GLB avec GLTFLoader/Three.js et vérifie l'indépendance des squelettes, les chevilles et le portage à deux échelles. Les femmes et les jeunes utilisent le modèle à tunique, redimensionné selon la croissance ; leur anatomie spécifique reste un prototype. Les GLB ne sont pas un système de génération d'anatomies évolutives. La marche sur relief, la déformation textile, l'apparence en mouvement, le coût GPU et le changement discret de hauteur du bassin nécessitent une recette réelle.

## Serveurs
Les cinq services 8380–8384 répondent avec le manifeste HARMONIA. Les modèles et adaptateurs historiques sont servis (HTTP 200) ; l'ancien chemin HUM-001.glb reste interdit (404). Le verrou contient 433 fichiers runtime. Le contrôle ne constitue pas une signature éditeur indépendante.

## Limites
Pas de recette WebGL/IndexedDB native ni de mesure FPS dans ce lot. Les quatre primitives restent des biais décisionnels, non des actions garanties. Les 116 entrées restantes du catalogue ne sont pas exécutables dans l'éditeur. Aucun changement de la simulation physique, biologique ou animale pour la révision graphique. Les exigences écologiques et les autres chantiers W14-C/D, W15–W17 restent ouverts.
