# ARKHÉ — Référentiel directeur R6
Applicable aux mises à jour à partir de W11. Référence de départ : W10-INTEGRATION, ARKHÉ 0.0.7, ZETA 1.7.0, HYDROS 1.0.0, MORPHOS 1.0.0.

## Autorité
Les décisions explicites du responsable les plus récentes priment. R6 remplace les prescriptions incompatibles des anciens référentiels (vagues, GLB vivants, HYDROS embarqué, double simulation). Le code existant décrit un état transitoire, pas une permission de conserver les écarts. Les anciens documents non contradictoires restent utiles jusqu'à leur classement. Les paramètres numériques et noms de lots proposés ne sont pas des décisions irrévocables.

## Lecture obligatoire
Lire `docs/governance/00_INDEX.md`, `01_CONSTITUTION.md`, `02_ARCHITECTURE.md`, `03_DECOUPLAGE_HYDROS.md`, `04_STRUCTURE.md`, `05_ROADMAP.md`, `09_ACCEPTATION.md`, puis le dossier fonctionnel du lot. Lire les AGENTS propres aux moteurs et `ARKHE/UPDATE_RULES.md` tant que leurs règles sont compatibles. Ne pas modifier un moteur par commodité sans contrat et version appropriés.

## Priorité immédiate
W11-A SOCLE : socle restructuré et port physique externe. W11-B OCULUS : population active ZETA et quatre caméras implémentées, recette Node/HTTP réussie ; promotion visuelle à réaliser sur appareil. W11-C corrige les sprites, le vêtement, la locomotion et le temps ; recette visuelle requise. Lire impérativement `docs/governance/12_VITA_LOCOMOTION.md`. W12 PSYCHÉ : noyau individuel livré, recette interactive ouverte ; contrôle moteur W13. Lire impérativement `docs/governance/13_COUVERTURE_ONDES_V_XV.md` et `coverage-waves.json` dans ce même dossier. Couvrir chaque exigence V–XV et ne jamais confondre mécanisme testé et onde complète. W13-VITA : reproduction sexuée, besoins réels et généalogie biparentale avant RESONANCE. Ne pas réintroduire `ARKHE/legacy/` dans la boucle active. Les lots suivants restent conditionnés par leurs critères de sortie.

## Livraison
Fichiers finaux, aucun script de patch. Nouvelle archive complète propre pour tout déplacement/suppression ; jamais de simple superposition qui laisse les fichiers obsolètes. Manifeste SHA-256, résultats réellement exécutés, versions, migration, retour arrière, registre des écarts. Ne pas présenter un laboratoire comme une fonctionnalité du jeu. GLB animaux autorisés depuis FAUNA ; humains et gardien exclusivement en sprites. Une autorité par état. Pas d'assaut imposé, pas de recettes imposées, pas de matière inventée par le rendu.

## W13-A — DOMINIUM
Port moteur natif testé, contrôle par cellule et réserve native isolée ; W13 reste partiel. W13-B : navigation continue, collisions dynamiques et composition du corps équipé à 256 px, recette visuelle. Ne pas contourner les moteurs ni permettre la reproduction ou le déclenchement d’un assaut par commande de possession. VITA reste obligatoire, puis W14–W17 ; aucune exigence V–XV ne disparaît.

## W13-B — CORPUS
Candidat partiel : pas fins validés et journalisés, franchissement ZETA, composition rigide à 256 px sur les six actions actives. `docs/architecture/W13-B-CORPUS.md` à la racine et contrat CORPUS v1. Aucun retour au GLB humain ni réduction des sprites humains actifs. Ne pas déclarer la dynamique collective, les vêtements déformables ni la faune résolus ; recette interactive et unification des horloges restent ouvertes. VITA est le prochain chantier, en conservant le reliquat CORPUS ; les 226 exigences restent obligatoires.

## W13-C — CONSOLIDATION
Recette utilisateur W13-B.1 : 784 tests distincts, WebGL Intel accéléré, vidéo, trois exports réels 23/38/45 confirmant possession, marche fine et transfert de pierre. W13-C : restauration des trois exports validée sous Node 22.16.0, tolérance maximum 4 ULP limitée aux scores dérivés MATTER rigidity/insulation. Interdire toute tolérance globale ou sur données autoritaires ; refuser tout écart de décision, inventaire, masse, position ou journal. Sauvegardes IndexedDB locales, export portable, vendor Three.js vérifié. Recette WebGL/IndexedDB nouvelle version non exécutée ici ; ne pas clore les défauts de vêtements, locomotion autonome ni collisions simultanées par simple déclaration. VITA reste prochain lot, préserver le reliquat et 226 exigences. Voir docs/reports/W13-C/VALIDATION.md.

## W13-VITA-A — 2026-12-01
Profil VITA v1 natif ZETA 1.8.0 actif pour les nouvelles parties. Les anciens journaux 1.7.2 conservent leurs lois et ne sont pas convertis en généalogies inventées. Conceptions mutuelles, gestation, registre à deux parents, cinq jauges et croissance testés ; proximité cellulaire et réserves écologiques abstraites, non bilan HYDROS. Aucun assaut manuel, aucun contrôle reproductif direct, aucun GLB vivant. W13-VITA-B (faune et ports spécifiques), W13-VITA-C (physiologie physique, enfance, apparences et besoins complémentaires), recette interactive restent à traiter. Les 226 exigences V–XV demeurent obligatoires, avant RESONANCE lorsque dépendance. Voir `docs/architecture/W13-VITA-A.md` et `Coupling/contracts/vita-port-v1.md` à la racine.

## W13-VITA-B — décision R6.3, 2026-12-01
Le responsable autorise les animaux en GLB et demande le mammouth historique et les formes historiques des poissons et oiseaux. Humains et gardien restent en sprites. Le registre FAUNA v1 appartient uniquement à ZETA ; la projection ne crée ni ne déplace logiquement les animaux. Espèces fondatrices fixes pour ce lot ; à terme spéciation, hérédité morphologique et bifurcations évolutives véritables à partir de quelques espèces de base. Les besoins et réserves animaux sont encore abstraits et séparés du bilan HYDROS ; aucune possession animale ni navigation physique complète dans ce premier lot. Les interdictions historiques des GLB animaux sont supplantées, pas les autres exigences. Voir `docs/architecture/W13-VITA-B-FAUNA.md` à la racine.

## W13-VITA-B.1 — MORPHOGENESIS (R6.4)
Retour au style humain procédural 0.0.2, orientation de rendu supersédant R6.3 pour les humains. MORPHOS 1.1.0 expose profil et IK indépendants du renderer ; ARKHÉ 0.0.17 instancie Three.js, LOD proche/distant, portage rigide. Garde des archives historiques ; faune GLB et ZETA 1.8.1 inchangés. Pas de modification des sauvegardes ou de la logique. Le rendu hybride n’est pas une évolution génétique. Recette WebGL, locomotion sur relief, tissus, morphologies héritables et possession animale restent ouverts. Les 226 exigences restent obligatoires ; prochain chantier PHYSIOLOGIA.

## W14-A — RESONANCE
Le catalogue 120 est exposé, quatre primitives de biais de décision seulement, sans action garantie. Voir `Coupling/contracts/resonance-v1.md`. Conserver les exigences V–XV, le verrou de versions et la règle d’autonomie des assauts. Le responsable a levé la rétrocompatibilité obligatoire des sauvegardes ; ne pas inventer d’histoire biologique. La décision MORPHOGENESIS supersède les anciens rappels « humains exclusivement sprites ».


## W14-C.1.1 — NATURA (2 décembre 2026)
Le responsable réaffirme l’indépendance des frameworks et interdit la duplication des lois dans ARKHÉ. ZETA porte les intentions ; HYDROS les trajectoires, l’accès et les bilans ; MORPHOS les poses et formes ; COUPLING les contrats et la projection. NATURA v2 introduit faune localisée, réserve alimentaire portable, ombre naturelle et registre comestible prototype. Les GLB historiques 0.0.5 et animaux restent autorisés, comme établi par HARMONIA. Ne pas clôturer la calibration, les abris fabriqués, le cycle écologique, la recette WebGL et les 226 exigences. Les anciennes règles de rendu et de compatibilité contradictoires sont historiques. Voir `docs/architecture/W14-C.1.1-NATURA.md` et `Coupling/contracts/natura-v2.md`.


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


## W15-C — TRADITIO (candidat partiel)
ZETA 1.14.0, COUPLING 0.2.25, ARKHÉ 0.0.34 ; HYDROS 1.0.9 et MORPHOS 1.1.4 inchangés. ECHO v5 : pratiques observées, essais autonomes avec résultat personnel, provenance culturelle et apprentissage parental après naissance. Aucun jeton de connaissance hérité à la naissance en ECHO. Pas de compréhension causale, variation intentionnelle de technique ni tradition collective stable démontrées. Nouvelle partie ; conserver INQUISITIO pour les sauvegardes v4. Les 226 exigences R6 restent au registre. Voir `docs/architecture/W15-C-TRADITIO.md`, `Coupling/contracts/echo-v5.md`, `docs/reports/W15-C/VALIDATION.md`.


## W15-C.1-A — VITALIS (candidat partiel)
ZETA 1.15.0, HYDROS 1.0.10, COUPLING 0.2.26, ARKHÉ 0.0.35 ; MORPHOS 1.1.4 inchangé. Axe VITA AETERNA approuvé : voir `docs/governance/14_VITA_AETERNA.md`. Nouveau profil `vitalis-v1` sans échéance d'âge humaine ou animale, réserves normalisées auditées par le port HYDROS, crédit de naissance compensé et registre des causes terminales. Aucun quota d'immortels, aucune immortalité physiologique démontrée. Anciens profils non convertis ; nouvelle partie pour VITALIS. Prochain lot CIRCULATIO. Les 226 obligations historiques restent au registre. Voir `docs/architecture/W15-C.1-A-VITALIS.md`, `Coupling/contracts/vitalis-v1.md`, `docs/reports/W15-C.1-A/VALIDATION.md`.


## W15-C.1-B — CIRCULATIO (candidat partiel)
ZETA 1.16.0, HYDROS 1.0.11, MORPHOS 1.1.5, COUPLING 0.2.27, ARKHÉ 0.0.36. Profil `circulatio-v1` : quatre régions corporelles, transport passif conservatif, déficit local et signal physiologique. Pas de pompe, de dissipation SI, de réparation, de maîtrise apprise ni de longévité indéfinie démontrée. 980 tests distincts réussis par suites, six nouveaux. Pilotes libres 120 ticks : déficits avec réserve >=40 observés, déclin démographique persistant. Nouvelle partie pour le nouveau profil. Les 226 obligations historiques restent applicables. Voir `docs/architecture/W15-C.1-B-CIRCULATIO.md`, `Coupling/contracts/circulatio-v1.md`, `docs/reports/W15-C.1-B/VALIDATION.md`. Prochain lot RHYTHMOS.



## W15-C.1-B.1 — ANATOMIA (candidat partiel)
ZETA 1.16.1, HYDROS 1.0.12, MORPHOS 1.1.6, COUPLING 0.2.28, ARKHÉ 0.0.37. Profil `circulatio-v2` : 16/8/7/4/3 régions pour humain/mammouth/loup/oiseau/poisson, liées aux pièces et poses natives ou aux repères GLB historiques compilés. Pas de suppression morphologique, pas de pompe ni de réseaux organiques complets. Réserves nommées et agrégation conservative ; nouvelle partie, v1 non migré. Prochain lot RHYTHMOS. Les 226 obligations et dix exigences VITA restent applicables sans promotion de statut. Voir `docs/architecture/W15-C.1-B.1-ANATOMIA.md`, `Coupling/contracts/circulatio-v2.md`, `docs/reports/W15-C.1-B.1/VALIDATION.md`.


## W15-C.1-C — RHYTHMOS (candidat partiel)
ZETA 1.17.0, HYDROS 1.0.13, MORPHOS 1.1.7, COUPLING 0.2.29, ARKHÉ 0.0.38. Profil `circulatio-v3` : oscillateurs attachés aux régions ANATOMIA, coût local conservatif VITALIS, résistance dynamique et gradient actif normalisé. 994 tests distincts réussis, sept nouveaux ; trois pilotes libres avec déficits/désynchronisations et déclin démographique. Pas de circuit fermé, de raccordement direct Ψ, de régénération ou de longévité démontrée. Nouvelle partie, v2 non migré. Les 226 obligations historiques et dix critères VITA demeurent applicables. Voir `docs/architecture/W15-C.1-C-RHYTHMOS.md`, `Coupling/contracts/circulatio-v3.md`, `docs/reports/W15-C.1-C/VALIDATION.md`.
