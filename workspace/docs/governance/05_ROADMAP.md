# Ligne conductrice W11–W17
Ne pas ouvrir le lot suivant si les invariants du précédent échouent. La qualité de l'expérience et l'autonomie priment sur le nombre de fonctionnalités. Les numéros de versions de jeu et de moteurs seront déterminés selon les changements réels et leurs contrats.

| Lot | Mission | Livrable minimum | Porte de sortie |
|---|---|---|---|
| W11-A SOCLE | Indépendance, tri et suppression des assauts manuels | Une structure canonique, port HYDROS injecté, routes et lanceur nettoyés, documents alignés | Tests transversaux, une seule physique, zéro commande d'assaut joueur, archive propre et migration |
| W11-B OCULUS | Population unique et observation | Session intégrée, identités stables, caméra libre/suivi/épaule/yeux, observation non intrusive | Même trajectoire avec/sans observateur, disparition de cible gérée, souris/tactile, aucun GLB vivant |
| W11-C RECETTE | Correctifs visuels et horloge | Atlas nets, short articulé, marche liée à distance, avance rapide | Comparatif réel, tests du pas et de vitesse, recette WebGL sur appareil |
| W12 PSYCHÉ | Signature psychique et possession contestée | Accordage, intrusion, confrontation, fragmentation/reconstitution, maintien, libération, échec | Pas de réussite garantie, ressources bornées, reprise/rejeu exact, autonomie récupérable |
| W13 DOMINIUM | Incarnation et intentions motrices | Contrôle d'un corps, déplacement, interaction, inventaire et équipement dynamique | Faisabilité et propriété validées, aucun téléport/matière implicite, correspondance corps/sprite |
| W13-C CONSOLIDATION | Portabilité bornée du rejeu, recette utilisateur, sauvegardes et diagnostic GPU | Trois exports réels rejouables, tests falsification, Three.js hors ligne, sauvegardes locales | Vérifications Node/HTTP réussies ; recette WebGL/IndexedDB et fluidité à confirmer |
| W13-VITA | Corps vivant et reproduction sexuée humaine | Besoins réels, deux parents, gestation, croissance, jauges, extinction possible | Pas de naissance hors conception valide, conservation, données vérifiées, rejeu |
| W14 RESONANCE | Grammaire composable des six familles | Registre 120 ondes, primitives, éditeur, arbitrage et coûts | Chaque onde a un statut réel et contrat ; pas de succès fictif ; combinaison déterministe |
| W14-C.1 NATURA | Survie localisée et navigation humaine sur le terrain entier | Sources physiques, accès de proximité, mémoire et routes ; faune à compléter | Prélèvements à distance impossibles, déplacements natifs continus, pas de limites artificielles de clairière ; calibration et recette graphique ouvertes |
| W15 ECHO | Perception subjective et traces sociales | Témoins, mémoire, sources, propagation naturelle/artificielle, hypothèses et contre-épreuves | Aucune omniscience, distinction perception/fait, traces rejouables |
| W16 CIVILISATION | Décisions collectives et défense émergente | Actions autonomes d'étude, protection, évitement, confrontation, assauts éventuels | Provenance de chaque attaque, trajectoires sans attaque valides, aucune vague/trigger scénarisé |
| W17 AETERNUM | Civilisations persistantes, fabrication ouverte | Temps long, cycles démographiques, archives culturelles, artefacts et migrations | Sauvegarde/rejeu multi-moteur, bilans matière, performances et recette utilisateur |

## Découpage immédiat
W11-A.1 inventaire et références ; A.2 port et compatibilité physique ; A.3 retrait duplication ; A.4 regroupement dossiers ; A.5 suppression de l'interface et de la logique d'assaut manuel (à bloquer dès A.1, migrer ensuite) ; A.6 recette intégrale. Aucune activation automatique de l'assaut en guise de remplacement temporaire. Si les décisions collectives ne sont pas prêtes, le jeu fonctionne sans assaut autonome plutôt que d'en inventer un.

## Trajectoires non garanties
Les dix stades d'observation, les institutions, les inventions nouvelles et les assauts sont des phénomènes à mesurer, pas des jalons internes forcés des civilisations. Les expériences libres peuvent conclure à l'absence de phénomène. Les scénarios contrôlés vérifient les mécanismes sans prétendre prouver une émergence libre.

## État de livraison W11-B
OCULUS implémenté dans le jeu actif, tests Node et HTTP réalisés. La recette interactive demeure une porte ouverte (voir rapport). Le mode yeux fournit une caméra optique estimée ; les sens, les animaux et le champ perceptif cognitif restent à contractualiser. W12 est le prochain lot après cette recette.

## W11-C — Retour du responsable
Voir `12_VITA_LOCOMOTION.md`. W11-C est une correction de la recette OCULUS avant W12. L’ancienne reproduction abstraite et la réserve d’énergie de ZETA ne constituent pas encore le modèle VITA.

## W12 — couverture et état de livraison
Toutes les sections V–XV sont obligatoires pour la trajectoire complète. Voir `13_COUVERTURE_ONDES_V_XV.md`. W12 établit un état de liaison contestable, des ressources bornées et le rejeu de la session jointe. Les intentions restent des suggestions et non une prise de contrôle moteur. W13 doit fournir cette autorité explicite ; W13-VITA doit précéder les pouvoirs dépendant du vivant. La recette W11-C et W12 sur appareil demeure ouverte ; aucune promotion automatique.

## W13-A — DOMINIUM
Port moteur natif testé, contrôle par cellule et réserve native isolée ; W13 reste partiel. W13-B : navigation continue, collisions dynamiques et composition du corps équipé à 256 px, recette visuelle. Ne pas contourner les moteurs ni permettre la reproduction ou le déclenchement d’un assaut par commande de possession. VITA reste obligatoire, puis W14–W17 ; aucune exigence V–XV ne disparaît.

## W13-B — CORPUS
Candidat partiel : pas fins validés et journalisés, franchissement ZETA, composition rigide à 256 px sur les six actions actives. `docs/architecture/W13-B-CORPUS.md` à la racine et contrat CORPUS v1. Aucun retour au GLB vivant ni réduction des sprites actifs. Ne pas déclarer la dynamique collective, les vêtements déformables ni la faune résolus ; recette interactive et unification des horloges restent ouvertes. VITA est le prochain chantier, en conservant le reliquat CORPUS ; les 226 exigences restent obligatoires.

## État W13-C
Les sauvegardes 23/38/45 restaurent leur état ; la portabilité des exports directs ZETA à ancre non initiale et le déterminisme universel restent à traiter. Les exigences de la matrice ne sont pas déclarées intégralement closes.

## W13-VITA-A — 2026-12-01
Profil VITA v1 natif ZETA 1.8.0 actif pour les nouvelles parties. Les anciens journaux 1.7.2 conservent leurs lois et ne sont pas convertis en généalogies inventées. Conceptions mutuelles, gestation, registre à deux parents, cinq jauges et croissance testés ; proximité cellulaire et réserves écologiques abstraites, non bilan HYDROS. Aucun assaut manuel, aucun contrôle reproductif direct, aucun GLB vivant. W13-VITA-B (faune et ports spécifiques), W13-VITA-C (physiologie physique, enfance, apparences et besoins complémentaires), recette interactive restent à traiter. Les 226 exigences V–XV demeurent obligatoires, avant RESONANCE lorsque dépendance. Voir `docs/architecture/W13-VITA-A.md` et `Coupling/contracts/vita-port-v1.md` à la racine.

## W13-VITA-B — FAUNA (premier lot, R6.3)
Décision utilisateur : conserver le mammouth historique, retrouver poissons et oiseaux historiques sous forme GLB ; animaux en GLB, humains/gardien en sprites. ZETA 1.8.1 FAUNA v1 natif, quatre espèces fondatrices fixes, besoins, déplacement discret, reproduction, généalogie et mortalité. Projection et caméra animale de lecture seule. La possession animale, la spéciation, la faune domestiquée, les troupeaux coordonnés, l’intégration physique et les interactions humaines/animales restent ouvertes. Les profils historiques restent inchangés. Voir `docs/architecture/W13-VITA-B-FAUNA.md`.

## Discussion graphique à instruire
Le responsable préfère visuellement les anciens humains préhistoriques en 3D. Proposition à évaluer : rétablir les humains articulés historiques à proximité et conserver les sprites comme LOD distant ; aucune modification du rendu humain dans FAUNA. Voir docs/reports/W13-VITA-B/VALIDATION.md.

## W13-VITA-B.1 — MORPHOGENESIS (R6.4)
Retour au style humain procédural 0.0.2, orientation de rendu supersédant R6.3 pour les humains. MORPHOS 1.1.0 expose profil et IK indépendants du renderer ; ARKHÉ 0.0.17 instancie Three.js, LOD proche/distant, portage rigide. Garde des archives historiques ; faune GLB et ZETA 1.8.1 inchangés. Pas de modification des sauvegardes ou de la logique. Le rendu hybride n’est pas une évolution génétique. Recette WebGL, locomotion sur relief, tissus, morphologies héritables et possession animale restent ouverts. Les 226 exigences restent obligatoires ; prochain chantier PHYSIOLOGIA.

## W13-VITA-C — PHYSIOLOGIA (R6.5, noyau v1)
Profil 1.8.2 opt-in natif ZETA ; réserve respiratoire, confort thermique, hygiène, charge de maladie et blessures abstraites ; dépendance précoce et soins parentaux locaux par coopération. Dix jauges humaines. Anciennes sauvegardes restaurées. La physiologie physique HYDROS, l’enfance spatiale, les besoins sociaux et de sécurité, les soins avancés et la physiologie animale restent ouverts ; aucune clôture intégrale de VITA. Voir le contrat physiologia-v1 et la recette W13-VITA-C.

## W13-VITA-C.1 — METABOLISMOS (R6.6)
Port physique HYDROS v1 livré pour les humains : réserves environnementales finies, prélèvements en grammes et charge thermique en joules, profil ZETA 1.8.3 compatible avec les anciens. Les réserves de scénario, besoins et soins normalisés ne sont pas un cycle écologique ou métabolique fermé. Les ressources partagées avec la faune, les matériaux des vêtements, l’atmosphère et la thermorégulation dynamique restent ouverts. Voir `docs/architecture/W13-VITA-C.1-METABOLISMOS.md` et `Coupling/contracts/metabolism-v1.md`. Aucune clôture nouvelle des exigences V–XV sans preuve ; recette navigateur ouverte.


## W13-VITA-C.2 — BIOSPHERA (R6.7)
Profil courant partagé entre humains et animaux, registre HYDROS unique pour eau, nourriture et oxygène ; réserves finies, pas de cycle écologique fermé. Le responsable accepte les ruptures de sauvegarde si elles deviennent nécessaires ; aucun profil ancien ne doit bloquer l’évolution des moteurs. Les profils historiques conservés ne sont jamais activés par défaut dans ARKHÉ ou le laboratoire principal couplé. La version publique ZETA représente la livraison, non le profil historique. Source unique des versions : workspace.json ; verrou runtime contrôlé par le lanceur. Voir rapport et architecture. La prochaine étape RESONANCE peut s’appuyer sur ces contrats ; prédation physique, nutrition énergétique, thermorégulation animale, recyclage et fabrication isolante demeurent des chantiers explicites.

## W14-A
Premier exécuteur de grammaire, éditeur, coût et composition sur une action. W14-B multi-canaux et signaux ; W14-C perceptions, comportement, relations et propagation ; W14-D combinaisons et jonction ECHO. Le lot W14 demeure ouvert.

## W14-B — HARMONIA
Quatre primitives, signaux temporels, composition multicanal, budget et arbitrage Ω testés. W14-C SPECTRUM reste le prochain chantier. Révision artistique : style humain 0.0.5 réintroduit par son GLB original procédural, variante vêtue, sprites distants et primitives MORPHOS disponibles. Le choix supersède la restriction sans GLB humain pour ces deux ressources originales. Recette WebGL et morphologie héréditaire restent ouvertes.

## W14-C — SPECTRUM
Douze presets partiels, huit nouveaux. Cinq nouveaux canaux natifs, port SPECTRUM v1 ; séparation perception/fait, connaissances non effacées, aucun assaut manuel. Les 226 obligations V–XV restent maintenues. Les effets visuels auditifs, mémoire épisodique, comportements moteurs insolites, liens sociaux complexes et propagation restent ouverts. Voir `docs/architecture/W14-C-SPECTRUM.md` et `Coupling/contracts/spectrum-v1.md` à la racine.

Après SPECTRUM : NATURA (noyau humain livré, faune localisée et équilibre à compléter), PHANTASIA, KINESIS, CONFLUENTIA, puis ECHO. Le terrain entier actuel doit être exploitable ; les futures extensions du monde doivent étendre à la fois la géographie physique et les cellules natives.


## W14-C.1.1 — NATURA (2 décembre 2026)
Le responsable réaffirme l’indépendance des frameworks et interdit la duplication des lois dans ARKHÉ. ZETA porte les intentions ; HYDROS les trajectoires, l’accès et les bilans ; MORPHOS les poses et formes ; COUPLING les contrats et la projection. NATURA v2 introduit faune localisée, réserve alimentaire portable, ombre naturelle et registre comestible prototype. Les GLB historiques 0.0.5 et animaux restent autorisés, comme établi par HARMONIA. Ne pas clôturer la calibration, les abris fabriqués, le cycle écologique, la recette WebGL et les 226 exigences. Les anciennes règles de rendu et de compatibilité contradictoires sont historiques. Voir `docs/architecture/W14-C.1.1-NATURA.md` et `Coupling/contracts/natura-v2.md`.

## W14-C.2 — PHANTASIA
Trois nouveaux presets partiels. Distinction perception/réalité, rappel d’action enregistrée, investigation physique et représentation privée. Aucun assaut manuel. KINESIS est le prochain lot ; la mémoire autobiographique et le champ perceptif avancé restent ouverts, ainsi que l’équilibre NATURA.

## W14-C.3 — KINESIS
Quatre primitives motrices partielles ; ports indépendants et poses historiques. Suite : CONFLUENTIA. Les comportements complexes, l’imitation apprise, les contacts dynamiques, l’écologie et la recette visuelle restent ouverts.

W14-D : noyau CONFLUENTIA testé (fronts progressifs directionnels, atténuation à réception, quota prépayé, composition native sur réceptions communes, annulation et rejeu). 19 presets partiels seulement ; 101 indisponibles, combinaisons sémantiques complètes et ECHO restent ouverts. Voir `docs/architecture/W14-D-CONFLUENTIA.md`.


## W14-D.1 — CONFLUENTIA
Croisements balayés HYDROS 1.0.8, transmission fictive COUPLING 0.2.20, transaction unique de réceptions ZETA 1.9.6, ARKHÉ 0.0.29 ; MORPHOS 1.1.4 inchangé. Contrat CONFLUENTIA v2. Les 226 exigences, 120 ondes (19 presets partiels), 15 combinaisons et travaux NATURA restent ouverts selon leurs statuts. Ne pas confondre interpolation linéaire et trajet physique exact, transaction de réceptions et transaction du tick, coefficient fictif et propriété mesurée. Recette interactive et réflexion/diffraction/occlusion 3D non réalisées. Voir `docs/architecture/W14-D.1-CONFLUENTIA.md` ; prochaine direction ECHO selon R6, sans oublier le reliquat.


## W15 — ECHO (candidat partiel)
ZETA 1.10.0, COUPLING 0.2.21, ARKHÉ 0.0.30 ; HYDROS 1.0.8 et MORPHOS 1.1.4 inchangés. Profil `echo-v1` activé pour les nouveaux mondes. Mémoire bornée, témoignage local, témoin moteur, biais de décision et non-récurrence ; aucun identifiant de source Ψ dans les souvenirs. Six tests nouveaux distincts ; campagne complète 941 tests distincts sans échec, 102 exécutions autonomes ZETA redondantes. Pilotes libres 3 graines : 4 souvenirs persistants par graine, aucun témoignage à 24 ticks. Pas de preuve d'adoption culturelle ni d'hypothèse causale. Les 226 exigences, 120 ondes et 15 combinaisons restent au registre. Recette interactive et reliquats W14 ouverts. Voir `docs/architecture/W15-ECHO.md`, `Coupling/contracts/echo-v1.md`, `docs/reports/W15/VALIDATION.md`.


## W15-B — INTERPRETATIO (candidat partiel)
ZETA 1.11.0, COUPLING 0.2.22, ARKHÉ 0.0.31 ; HYDROS 1.0.8 et MORPHOS 1.1.4 inchangés. ECHO v2 : hypothèses prédictives localisées/récurrentes/sporadiques, observations autonomes et avis de pairs sans fusion des preuves. Aucun accès à la cause Ψ. 946 tests distincts réussis ; pilote 3 graines : un essai à 24 ticks, aucune comparaison spontanée. Profil echo-v1 non migré ; conserver l'archive précédente. Les 226 exigences restent ouvertes selon le registre, pas de réputation ou causalité démontrée. Voir `docs/architecture/W15-B-INTERPRETATIO.md`, `Coupling/contracts/echo-v2.md`, `docs/reports/W15-B/VALIDATION.md`.


## W15-B.1 — CAUSA (candidat partiel)
ZETA 1.12.0, HYDROS 1.0.9, COUPLING 0.2.23, ARKHÉ 0.0.32 ; MORPHOS 1.1.4 inchangé. ECHO v3 : repères statiques physiquement observés, navigation d'enquête et fréquence conditionnelle à deux sites. Aucune source Ψ révélée. 953 tests distincts sans échec, suites restantes relancées après limite d'exécution ; six pilotes libres sans contre-épreuve spatiale observée. Pas de causalité démontrée ni de recette WebGL. Nouvelle partie ; echo-v2 non migré. Conserver les 226 obligations R6. Voir `docs/architecture/W15-B.1-CAUSA.md`, `Coupling/contracts/echo-v3.md`, `docs/reports/W15-B.1/VALIDATION.md`.


## W15-B.2 — INQUISITIO (candidat partiel)
ZETA 1.13.0, COUPLING 0.2.24, ARKHÉ 0.0.33 ; HYDROS 1.0.9 et MORPHOS 1.1.4 inchangés. ECHO v4 : intention persistante, suspension/reprise, nouveaux repères datés et clôture de pistes. 960 tests distincts réussis, 117 exécutions autonomes ZETA redondantes ; six pilotes libres, deux repères ultérieurs observés sur 103, aucune intention active ou contre-épreuve spatiale échantillonnée. Déclin démographique non masqué. Nouvelle partie, echo-v3 non migré. Pas de recette interactive ni de causalité démontrée ; seuils provisoires. Les 226 exigences, 120 ondes et 15 combinaisons demeurent au registre sans promotion. Voir `docs/architecture/W15-B.2-INQUISITIO.md`, `Coupling/contracts/echo-v4.md`, `docs/reports/W15-B.2/VALIDATION.md`.
Le prochain chantier reste la consolidation de W15 et TRADITIO selon les portes de sortie existantes.

## W15-C.1-A — VITALIS (candidat partiel)
ZETA 1.15.0, HYDROS 1.0.10, COUPLING 0.2.26, ARKHÉ 0.0.35 ; MORPHOS 1.1.4 inchangé. Axe VITA AETERNA approuvé : voir `docs/governance/14_VITA_AETERNA.md`. Nouveau profil `vitalis-v1` sans échéance d'âge humaine ou animale, réserves normalisées auditées par le port HYDROS, crédit de naissance compensé et registre des causes terminales. Aucun quota d'immortels, aucune immortalité physiologique démontrée. Anciens profils non convertis ; nouvelle partie pour VITALIS. Prochain lot CIRCULATIO. Les 226 obligations historiques restent au registre. Voir `docs/architecture/W15-C.1-A-VITALIS.md`, `Coupling/contracts/vitalis-v1.md`, `docs/reports/W15-C.1-A/VALIDATION.md`.


## W15-C.1-B.1 — ANATOMIA (candidat partiel)
ZETA 1.16.1, HYDROS 1.0.12, MORPHOS 1.1.6, COUPLING 0.2.28, ARKHÉ 0.0.37. Profil `circulatio-v2` : 16/8/7/4/3 régions pour humain/mammouth/loup/oiseau/poisson, liées aux pièces et poses natives ou aux repères GLB historiques compilés. Pas de suppression morphologique, pas de pompe ni de réseaux organiques complets. Réserves nommées et agrégation conservative ; nouvelle partie, v1 non migré. Prochain lot RHYTHMOS. Les 226 obligations et dix exigences VITA restent applicables sans promotion de statut. Voir `docs/architecture/W15-C.1-B.1-ANATOMIA.md`, `Coupling/contracts/circulatio-v2.md`, `docs/reports/W15-C.1-B.1/VALIDATION.md`.
