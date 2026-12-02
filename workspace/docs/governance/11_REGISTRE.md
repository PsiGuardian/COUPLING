# Registre directeur R6
| ID | Décision | État |
|---|---|---|
| R6-D01 | Assauts exclusivement issus des décisions autonomes des civilisations ; jamais déclenchés par joueur | Validée par le responsable ; à implémenter |
| R6-D02 | ZETA, HYDROS, MORPHOS indépendants ; suppression de HYDROS embarqué par couplage | Validée ; à implémenter |
| R6-D03 | Tri important de la structure pour maintenance | Validée ; plan de migration proposé |
| R6-D04 | Sprites uniquement pour êtres vivants, monde 3D | Validée antérieurement ; préserver |
| R6-D05 | Observation continue, yeux du personnage, possession contestée | Validée comme direction ; implémentation à venir |
| R6-D06 | Six familles, 120 ondes, composition et ressources | Référentiel fonctionnel ; réglages proposés |
| R6-D07 | W11-A SOCLE avant W11-B OCULUS | Proposition de séquencement |
| R6-D08 | Arborescence cible, port injecté, événements versionnés | Proposition technique à valider par recette |

État W10 : laboratoires raccordés, jeu actif historique. R6 : documentation produite, audit statique effectué. W11-A : à démarrer, aucune migration prétendument effectuée. À chaque livraison ajouter date, commits/versions, fichiers, statut, critères, tests et limites. Les décisions historiques incompatibles sont supplantées par R6 ; ne pas supprimer leurs archives d'origine.

## W11-A — 2026-12-01
D01 : interdiction des vagues manuelles appliquée ; assauts autonomes à venir W16. D02 et D03 : migration du port et structure réalisées. D04 : invariant préservé. D05–D06 : non implémentés. D07–D08 : jalon SOCLE livré, validation interactive encore ouverte. Versions et limites dans workspace.json et le rapport W11-A.

## W11-B — 2026-12-01
Population historique sortie des routes du jeu. Une session SDK ZETA par partie, le Worker reçoit HYDROS externe via COUPLING. Caméra indépendante des commandes, perte de cible explicite, journal local borné. Aucun ancien pouvoir reconnecté artificiellement, aucun assaut. Le mode yeux reste une approximation optique. Tests et limites : rapport W11-B. Promotion visuelle non acquise.

## W11-C — 2026-12-01
D09 : sprites nets, vêtements articulés, locomotion raccordée aux pieds, temps accélérable. D10 : aucune naissance humaine après fondation sans reproduction entre deux adultes homme/femme ; besoins vitaux réels affichés à la sélection. D09 traité en prototype de recette (projection visuelle, pas navigation physique). D10 inscrit à W13-VITA, non implémenté. Profondeurs historiques isolées ; prochain lot W12.

- R6.2 : couverture obligatoire V–XV, 120 identifiants et critères de sortie ; W12 candidat noyau individuel. Nulle commande d’assaut joueur.

## W13-A — DOMINIUM
Port moteur natif testé, contrôle par cellule et réserve native isolée ; W13 reste partiel. W13-B : navigation continue, collisions dynamiques et composition du corps équipé à 256 px, recette visuelle. Ne pas contourner les moteurs ni permettre la reproduction ou le déclenchement d’un assaut par commande de possession. VITA reste obligatoire, puis W14–W17 ; aucune exigence V–XV ne disparaît.

## W13-B — CORPUS
Candidat partiel : pas fins validés et journalisés, franchissement ZETA, composition rigide à 256 px sur les six actions actives. `docs/architecture/W13-B-CORPUS.md` à la racine et contrat CORPUS v1. Aucun retour au GLB vivant ni réduction des sprites actifs. Ne pas déclarer la dynamique collective, les vêtements déformables ni la faune résolus ; recette interactive et unification des horloges restent ouvertes. VITA est le prochain chantier, en conservant le reliquat CORPUS ; les 226 exigences restent obligatoires.

## W13-C — CONSOLIDATION
Recette utilisateur W13-B.1 : 784 tests distincts, WebGL Intel accéléré, vidéo, trois exports réels 23/38/45 confirmant possession, marche fine et transfert de pierre. W13-C : restauration des trois exports validée sous Node 22.16.0, tolérance maximum 4 ULP limitée aux scores dérivés MATTER rigidity/insulation. Interdire toute tolérance globale ou sur données autoritaires ; refuser tout écart de décision, inventaire, masse, position ou journal. Sauvegardes IndexedDB locales, export portable, vendor Three.js vérifié. Recette WebGL/IndexedDB nouvelle version non exécutée ici ; ne pas clore les défauts de vêtements, locomotion autonome ni collisions simultanées par simple déclaration. VITA reste prochain lot, préserver le reliquat et 226 exigences. Voir docs/reports/W13-C/VALIDATION.md.

## W13-VITA-A — 2026-12-01
Profil VITA v1 natif ZETA 1.8.0 actif pour les nouvelles parties. Les anciens journaux 1.7.2 conservent leurs lois et ne sont pas convertis en généalogies inventées. Conceptions mutuelles, gestation, registre à deux parents, cinq jauges et croissance testés ; proximité cellulaire et réserves écologiques abstraites, non bilan HYDROS. Aucun assaut manuel, aucun contrôle reproductif direct, aucun GLB vivant. W13-VITA-B (faune et ports spécifiques), W13-VITA-C (physiologie physique, enfance, apparences et besoins complémentaires), recette interactive restent à traiter. Les 226 exigences V–XV demeurent obligatoires, avant RESONANCE lorsque dépendance. Voir `docs/architecture/W13-VITA-A.md` et `Coupling/contracts/vita-port-v1.md` à la racine.

## W13-VITA-B — FAUNA (premier lot, R6.3)
Décision utilisateur : conserver le mammouth historique, retrouver poissons et oiseaux historiques sous forme GLB ; animaux en GLB, humains/gardien en sprites. ZETA 1.8.1 FAUNA v1 natif, quatre espèces fondatrices fixes, besoins, déplacement discret, reproduction, généalogie et mortalité. Projection et caméra animale de lecture seule. La possession animale, la spéciation, la faune domestiquée, les troupeaux coordonnés, l’intégration physique et les interactions humaines/animales restent ouvertes. Les profils historiques restent inchangés. Voir `docs/architecture/W13-VITA-B-FAUNA.md`.

## W13-VITA-B.1 — MORPHOGENESIS (R6.4)
Retour au style humain procédural 0.0.2, orientation de rendu supersédant R6.3 pour les humains. MORPHOS 1.1.0 expose profil et IK indépendants du renderer ; ARKHÉ 0.0.17 instancie Three.js, LOD proche/distant, portage rigide. Garde des archives historiques ; faune GLB et ZETA 1.8.1 inchangés. Pas de modification des sauvegardes ou de la logique. Le rendu hybride n’est pas une évolution génétique. Recette WebGL, locomotion sur relief, tissus, morphologies héritables et possession animale restent ouverts. Les 226 exigences restent obligatoires ; prochain chantier PHYSIOLOGIA.

## W13-VITA-C — PHYSIOLOGIA (R6.5, noyau v1)
Profil 1.8.2 opt-in natif ZETA ; réserve respiratoire, confort thermique, hygiène, charge de maladie et blessures abstraites ; dépendance précoce et soins parentaux locaux par coopération. Dix jauges humaines. Anciennes sauvegardes restaurées. La physiologie physique HYDROS, l’enfance spatiale, les besoins sociaux et de sécurité, les soins avancés et la physiologie animale restent ouverts ; aucune clôture intégrale de VITA. Voir le contrat physiologia-v1 et la recette W13-VITA-C.

## W13-VITA-C.1 — METABOLISMOS (R6.6)
Port physique HYDROS v1 livré pour les humains : réserves environnementales finies, prélèvements en grammes et charge thermique en joules, profil ZETA 1.8.3 compatible avec les anciens. Les réserves de scénario, besoins et soins normalisés ne sont pas un cycle écologique ou métabolique fermé. Les ressources partagées avec la faune, les matériaux des vêtements, l’atmosphère et la thermorégulation dynamique restent ouverts. Voir `docs/architecture/W13-VITA-C.1-METABOLISMOS.md` et `Coupling/contracts/metabolism-v1.md`. Aucune clôture nouvelle des exigences V–XV sans preuve ; recette navigateur ouverte.


## W13-VITA-C.2 — BIOSPHERA (R6.7)
Profil courant partagé entre humains et animaux, registre HYDROS unique pour eau, nourriture et oxygène ; réserves finies, pas de cycle écologique fermé. Le responsable accepte les ruptures de sauvegarde si elles deviennent nécessaires ; aucun profil ancien ne doit bloquer l’évolution des moteurs. Les profils historiques conservés ne sont jamais activés par défaut dans ARKHÉ ou le laboratoire principal couplé. La version publique ZETA représente la livraison, non le profil historique. Source unique des versions : workspace.json ; verrou runtime contrôlé par le lanceur. Voir rapport et architecture. La prochaine étape RESONANCE peut s’appuyer sur ces contrats ; prédation physique, nutrition énergétique, thermorégulation animale, recyclage et fabrication isolante demeurent des chantiers explicites.

## W14-A — RESONANCE (grammaire v1)
Les 120 noms et descriptions du catalogue original sont exposés dans le jeu. Quatre primitives de biais de décision seulement, avec énergie PSYCHE partagée et refus des canaux incompatibles. Les 226 exigences restent ouvertes selon leur statut ; aucun changement des trois frameworks indépendants. Voir `docs/architecture/W14-A-RESONANCE.md` et `Coupling/contracts/resonance-v1.md`.

## W14-B — HARMONIA
Quatre primitives, signaux temporels, composition multicanal, budget et arbitrage Ω testés. W14-C SPECTRUM reste le prochain chantier. Révision artistique : style humain 0.0.5 réintroduit par son GLB original procédural, variante vêtue, sprites distants et primitives MORPHOS disponibles. Le choix supersède la restriction sans GLB humain pour ces deux ressources originales. Recette WebGL et morphologie héréditaire restent ouvertes.

## W14-C — SPECTRUM
Douze presets partiels, huit nouveaux. Cinq nouveaux canaux natifs, port SPECTRUM v1 ; séparation perception/fait, connaissances non effacées, aucun assaut manuel. Les 226 obligations V–XV restent maintenues. Les effets visuels auditifs, mémoire épisodique, comportements moteurs insolites, liens sociaux complexes et propagation restent ouverts. Voir `docs/architecture/W14-C-SPECTRUM.md` et `Coupling/contracts/spectrum-v1.md` à la racine.

## W14-C.1 — NATURA
Exigence utilisateur : déplacement humain sur tout le terrain actuel ; accès effectif à la nourriture et à l’eau. Nouveau profil 1.9.2, positions natives et validation HYDROS. Aucun nouveau preset, aucun assaut manuel. Les anciens GLB restent conservés. Les sources visibles proviennent de l’observation des stocks physiques. Localisation animale, calibration, navigation complète des soins et perception/occlusion restent ouvertes. Voir rapport W14-C.1.


## W14-C.1.1 — NATURA (2 décembre 2026)
Le responsable réaffirme l’indépendance des frameworks et interdit la duplication des lois dans ARKHÉ. ZETA porte les intentions ; HYDROS les trajectoires, l’accès et les bilans ; MORPHOS les poses et formes ; COUPLING les contrats et la projection. NATURA v2 introduit faune localisée, réserve alimentaire portable, ombre naturelle et registre comestible prototype. Les GLB historiques 0.0.5 et animaux restent autorisés, comme établi par HARMONIA. Ne pas clôturer la calibration, les abris fabriqués, le cycle écologique, la recette WebGL et les 226 exigences. Les anciennes règles de rendu et de compatibilité contradictoires sont historiques. Voir `docs/architecture/W14-C.1.1-NATURA.md` et `Coupling/contracts/natura-v2.md`.

W14-C.3 : KINESIS v1, quatre canaux moteurs natifs, port physique et pose anatomique ; aucune nouvelle autorité dans ARKHÉ. 19 presets partiels sur 120.

W14-D : noyau CONFLUENTIA testé (fronts progressifs directionnels, atténuation à réception, quota prépayé, composition native sur réceptions communes, annulation et rejeu). 19 presets partiels seulement ; 101 indisponibles, combinaisons sémantiques complètes et ECHO restent ouverts. Voir `docs/architecture/W14-D-CONFLUENTIA.md`.


## W14-D.1 — CONFLUENTIA
Croisements balayés HYDROS 1.0.8, transmission fictive COUPLING 0.2.20, transaction unique de réceptions ZETA 1.9.6, ARKHÉ 0.0.29 ; MORPHOS 1.1.4 inchangé. Contrat CONFLUENTIA v2. Les 226 exigences, 120 ondes (19 presets partiels), 15 combinaisons et travaux NATURA restent ouverts selon leurs statuts. Ne pas confondre interpolation linéaire et trajet physique exact, transaction de réceptions et transaction du tick, coefficient fictif et propriété mesurée. Recette interactive et réflexion/diffraction/occlusion 3D non réalisées. Voir `docs/architecture/W14-D.1-CONFLUENTIA.md` ; prochaine direction ECHO selon R6, sans oublier le reliquat.


## W15 — ECHO (candidat partiel)
ZETA 1.10.0, COUPLING 0.2.21, ARKHÉ 0.0.30 ; HYDROS 1.0.8 et MORPHOS 1.1.4 inchangés. Profil `echo-v1` activé pour les nouveaux mondes. Mémoire bornée, témoignage local, témoin moteur, biais de décision et non-récurrence ; aucun identifiant de source Ψ dans les souvenirs. Six tests nouveaux distincts ; campagne complète 941 tests distincts sans échec, 102 exécutions autonomes ZETA redondantes. Pilotes libres 3 graines : 4 souvenirs persistants par graine, aucun témoignage à 24 ticks. Pas de preuve d'adoption culturelle ni d'hypothèse causale. Les 226 exigences, 120 ondes et 15 combinaisons restent au registre. Recette interactive et reliquats W14 ouverts. Voir `docs/architecture/W15-ECHO.md`, `Coupling/contracts/echo-v1.md`, `docs/reports/W15/VALIDATION.md`.


## W15-B.2 — INQUISITIO (candidat partiel)
ZETA 1.13.0, COUPLING 0.2.24, ARKHÉ 0.0.33 ; HYDROS 1.0.9 et MORPHOS 1.1.4 inchangés. ECHO v4 : intention persistante, suspension/reprise, nouveaux repères datés et clôture de pistes. 960 tests distincts réussis, 117 exécutions autonomes ZETA redondantes ; six pilotes libres, deux repères ultérieurs observés sur 103, aucune intention active ou contre-épreuve spatiale échantillonnée. Déclin démographique non masqué. Nouvelle partie, echo-v3 non migré. Pas de recette interactive ni de causalité démontrée ; seuils provisoires. Les 226 exigences, 120 ondes et 15 combinaisons demeurent au registre sans promotion. Voir `docs/architecture/W15-B.2-INQUISITIO.md`, `Coupling/contracts/echo-v4.md`, `docs/reports/W15-B.2/VALIDATION.md`.


## W15-C — TRADITIO (candidat partiel)
ZETA 1.14.0, COUPLING 0.2.25, ARKHÉ 0.0.34 ; HYDROS 1.0.9 et MORPHOS 1.1.4 inchangés. ECHO v5 : pratiques observées, essais autonomes avec résultat personnel, provenance culturelle et apprentissage parental après naissance. Aucun jeton de connaissance hérité à la naissance en ECHO. Pas de compréhension causale, variation intentionnelle de technique ni tradition collective stable démontrées. Nouvelle partie ; conserver INQUISITIO pour les sauvegardes v4. Les 226 exigences R6 restent au registre. Voir `docs/architecture/W15-C-TRADITIO.md`, `Coupling/contracts/echo-v5.md`, `docs/reports/W15-C/VALIDATION.md`.


## W15-C.1-A — VITALIS (candidat partiel)
ZETA 1.15.0, HYDROS 1.0.10, COUPLING 0.2.26, ARKHÉ 0.0.35 ; MORPHOS 1.1.4 inchangé. Axe VITA AETERNA approuvé : voir `docs/governance/14_VITA_AETERNA.md`. Nouveau profil `vitalis-v1` sans échéance d'âge humaine ou animale, réserves normalisées auditées par le port HYDROS, crédit de naissance compensé et registre des causes terminales. Aucun quota d'immortels, aucune immortalité physiologique démontrée. Anciens profils non convertis ; nouvelle partie pour VITALIS. Prochain lot CIRCULATIO. Les 226 obligations historiques restent au registre. Voir `docs/architecture/W15-C.1-A-VITALIS.md`, `Coupling/contracts/vitalis-v1.md`, `docs/reports/W15-C.1-A/VALIDATION.md`.


## W15-C.1-B.1 — ANATOMIA (candidat partiel)
ZETA 1.16.1, HYDROS 1.0.12, MORPHOS 1.1.6, COUPLING 0.2.28, ARKHÉ 0.0.37. Profil `circulatio-v2` : 16/8/7/4/3 régions pour humain/mammouth/loup/oiseau/poisson, liées aux pièces et poses natives ou aux repères GLB historiques compilés. Pas de suppression morphologique, pas de pompe ni de réseaux organiques complets. Réserves nommées et agrégation conservative ; nouvelle partie, v1 non migré. Prochain lot RHYTHMOS. Les 226 obligations et dix exigences VITA restent applicables sans promotion de statut. Voir `docs/architecture/W15-C.1-B.1-ANATOMIA.md`, `Coupling/contracts/circulatio-v2.md`, `docs/reports/W15-C.1-B.1/VALIDATION.md`.
