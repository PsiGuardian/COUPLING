# Index R6
- 01_CONSTITUTION : décisions impératives et hiérarchie.
- 02_ARCHITECTURE : responsabilités, contrats, cycle de tick.
- 03_DECOUPLAGE_HYDROS : plan de migration de ZETA.
- 04_STRUCTURE : arborescence cible et migration des lots W4–W10.
- 05_ROADMAP : trajectoire W11-A à W17.
- 06_OBSERVATION_POSSESSION : 15 modes, cycle de possession.
- 07_ONDES : catalogue complet de 120 ondes et composition.
- 08_CIVILISATIONS : découverte, assauts, mémoire et adaptation.
- 09_ACCEPTATION : portes de validation et livraison.
- 10_AUDIT_W10 : constats vérifiés dans les sources.
- 11_REGISTRE : décisions et avancement.

État courant : W11-A SOCLE implémenté, voir `../architecture/W11-A-SOCLE.md` et `../reports/W11-A/`. Les plans R6 décrivent aussi des objectifs futurs. W10 et le manifeste initial R6 sont archivés dans history.

État W11-B : migration du jeu active, voir `../architecture/W11-B-OCULUS.md` et `../reports/W11-B/`. Validation interactive ouverte ; W12 ne doit pas masquer les écarts.

- 12_VITA_LOCOMOTION : retour utilisateur W11-B, critères de locomotion, vêtements, temps, reproduction biparentale et besoins vitaux.

État W11-C : voir `../reports/W11-C/`. W12 : noyau PSYCHÉ livré comme candidat.

- 13_COUVERTURE_ONDES_V_XV et coverage-waves.json : suivi exhaustif des exigences de la source V–XV ; mise à jour obligatoire à chaque livraison.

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

## W13-VITA-C.1 — METABOLISMOS (R6.6)
Port physique HYDROS v1 livré pour les humains : réserves environnementales finies, prélèvements en grammes et charge thermique en joules, profil ZETA 1.8.3 compatible avec les anciens. Les réserves de scénario, besoins et soins normalisés ne sont pas un cycle écologique ou métabolique fermé. Les ressources partagées avec la faune, les matériaux des vêtements, l’atmosphère et la thermorégulation dynamique restent ouverts. Voir `docs/architecture/W13-VITA-C.1-METABOLISMOS.md` et `Coupling/contracts/metabolism-v1.md`. Aucune clôture nouvelle des exigences V–XV sans preuve ; recette navigateur ouverte.


## W13-VITA-C.2 — BIOSPHERA (R6.7)
Profil courant partagé entre humains et animaux, registre HYDROS unique pour eau, nourriture et oxygène ; réserves finies, pas de cycle écologique fermé. Le responsable accepte les ruptures de sauvegarde si elles deviennent nécessaires ; aucun profil ancien ne doit bloquer l’évolution des moteurs. Les profils historiques conservés ne sont jamais activés par défaut dans ARKHÉ ou le laboratoire principal couplé. La version publique ZETA représente la livraison, non le profil historique. Source unique des versions : workspace.json ; verrou runtime contrôlé par le lanceur. Voir rapport et architecture. La prochaine étape RESONANCE peut s’appuyer sur ces contrats ; prédation physique, nutrition énergétique, thermorégulation animale, recyclage et fabrication isolante demeurent des chantiers explicites.

- `docs/architecture/W14-A-RESONANCE.md` et `Coupling/contracts/resonance-v1.md` : contrat actuel et limites.

## W14-C — SPECTRUM
Douze presets partiels, huit nouveaux. Cinq nouveaux canaux natifs, port SPECTRUM v1 ; séparation perception/fait, connaissances non effacées, aucun assaut manuel. Les 226 obligations V–XV restent maintenues. Les effets visuels auditifs, mémoire épisodique, comportements moteurs insolites, liens sociaux complexes et propagation restent ouverts. Voir `docs/architecture/W14-C-SPECTRUM.md` et `Coupling/contracts/spectrum-v1.md` à la racine.


## W14-C.1.1 — NATURA (2 décembre 2026)
Le responsable réaffirme l’indépendance des frameworks et interdit la duplication des lois dans ARKHÉ. ZETA porte les intentions ; HYDROS les trajectoires, l’accès et les bilans ; MORPHOS les poses et formes ; COUPLING les contrats et la projection. NATURA v2 introduit faune localisée, réserve alimentaire portable, ombre naturelle et registre comestible prototype. Les GLB historiques 0.0.5 et animaux restent autorisés, comme établi par HARMONIA. Ne pas clôturer la calibration, les abris fabriqués, le cycle écologique, la recette WebGL et les 226 exigences. Les anciennes règles de rendu et de compatibilité contradictoires sont historiques. Voir `docs/architecture/W14-C.1.1-NATURA.md` et `Coupling/contracts/natura-v2.md`.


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
