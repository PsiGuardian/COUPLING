# R6.1 — Recette OCULUS et trajectoire VITA
Décisions du responsable, 1 décembre 2026, sur la base de sa capture W11-B : ancien style mieux défini, flou, traversée du short, locomotion visuellement trop rapide ou sans appui, accélération temporelle, reproduction sexuée humaine et besoins vitaux consultables. Ce document est prioritaire sur les dispositions antérieures incompatibles. Les nouvelles lois biologiques ci-dessous sont un cahier des charges, pas des capacités certifiées.

## W11-C — Recette visuelle corrective
- Conserver le style procédural historique, sprites exclusivement pour les humains et le gardien ; animaux en GLB autorisés depuis FAUNA. Les atlas humains doivent être nets à la distance normale de suivi, sans retour au GLB humain. L'Arche et le paysage restent en 3D.
- Vêtement de base articulé, absence d'interpénétration peau/vêtement dans les poses couvertes. Le short peut utiliser la même surface segmentée avec matière visuelle différente ; pour des vêtements inventés, prévoir surface commune de profondeur, masques d'occlusion, ajustement selon le corps, articulation, collisions et attaches MORPHOS. Ne pas traiter des catégories d'objets comme une liste fermée.
- La locomotion doit suivre la distance réelle affichée, vitesse bornée, pied d'appui, pas, terrain et transition marche/repos. En W11-C une projection de cellule est un déplacement visuel, pas un trajet physique certifié. Aucun sprite ne doit inventer une position logique. W13 doit remplacer les segments par un contrat de locomotion et de navigation physique, vérification des obstacles, dénivelés, port de charges et capacités corporelles. La caméra suit la position rendue sans modifier ZETA.
- Lecture/pause, progression pas à pas et avance rapide. En accélération W11-C, afficher explicitement les instantanés ; ne pas accélérer artificiellement les jambes pour faire croire à un déplacement continu. Les lots ultérieurs définiront durée physique du tick, jour, nuit, saisons et années indépendamment du taux d'affichage. Aucune interpolation ne change le bilan biologique ou le résultat du rejeu.
- Référentiel anatomique et profondeurs IMAGO à recalibrer sur la révision active, et non mélanger deux versions d'atlas. La référence 128 px reste un laboratoire isolé. Recette sur appareil : gros plan, vues à la première personne, mouvements, vêtements, changement de vitesse, portrait/paysage, GPU ancien, aucune régression d'observation.

## W13-VITA — Corps vivant et démographie (après PSYCHÉ et locomotion DOMINIUM, avant RESONANCE)
ZETA 1.7.1 possède une réserve d'énergie et une reproduction abstraite à parent unique. `ZETA/src/index.js`, fonction `agent`, sélection et exécution de `reproduce`. Le Game Bridge observe l'identité, l'âge, la cellule, l'action et un parent, mais pas de besoins détaillés ni de sexe. Il n'existe pas de reproduction humaine sexuée dans le jeu actif. Ne pas faire passer une naissance monoparentale pour un accouplement en inventant un second parent dans le frontend.

### Cycle de vie humain
- Population fondatrice créée uniquement lors de l'initialisation explicite. Après celle-ci, naissance humaine uniquement issue d'une reproduction biologique entre un homme et une femme adultes et fertiles dans la simulation. Pas de respawn, injection démographique, seuil minimum auto-rempli ni création d'adulte instantanée.
- Sexes, maturité, âge, fertilité, conditions corporelles, proximité réelle, intentions réciproques autonomes, interaction abstraite (aucune représentation sexuelle explicite), gestation à durée définie, naissance, croissance, dépendance, vieillissement, décès. Les ondes ne contournent pas les contraintes biologiques et ne déclenchent pas directement une naissance. La reproduction ne doit jamais être un pouvoir ou une commande de possession. Préserver la possibilité d'extinction. Ni nombre d'enfants garanti ni obligation de couple/monogamie imposée.
- Identités stables et généalogie biparentale ; enfants avec apparence et taille correspondant à leur âge, variantes adultes masculines/féminines dans le style existant. Hérédité des traits biologiques distinguée de la transmission culturelle. Événements de conception/naissance uniques ; aucune double naissance par rejeu ou double consommation de ressources. Les anciens checkpoints abstraits ne doivent pas être convertis en généalogies fictives ; définir mode de compatibilité ou nouvelle partie, expliciter la migration.
- Un seul moteur démographique : ZETA. HYDROS fournit les quantités physiques et bilans des consommations ; MORPHOS fournit profils corporels et apparences ; COUPLING coordonne par contrats publics. ARKHÉ ne crée aucun habitant supplémentaire.

### Besoins vitaux et décisions
Proposer des valeurs bornées, unités et seuils documentés ; ne jamais confondre jauge d'interface et état réel. Chaque besoin déclenche une pression sur les choix, pas un script imposé.
| Indicateur | État à contractualiser | Conséquence possible |
|---|---|---|
| Santé | Intégrité corporelle | Incapacité, récupération, décès |
| Nutrition | Réserves et apports alimentaires | Recherche, partage, consommation |
| Hydratation | Eau disponible et consommée | Recherche d'eau, déshydratation |
| Énergie | Dépenses et apports métaboliques | Réduction de capacité motrice |
| Fatigue / sommeil | Besoin de récupération | Repos, baisse de vigilance |
| Température | Exposition, thermorégulation | Recherche d'abri, vêtements inventés |
| Respiration | Oxygène accessible selon milieu | Suffocation ou retour vers milieu compatible |
| Blessures / douleur | États corporels simulés | Protection, soins, évitement |
| Hygiène / maladie | Conditions environnementales, état sanitaire | Réaction individuelle, contagion si modèle validé |
| Sécurité | Risques effectivement perçus | Fuite, protection, coopération |
| Besoins sociaux | Dispositions et relations | Interaction, isolement, entraide |
Les seuils, taux et effets exacts sont des paramètres de conception à valider. Les besoins non vitaux (curiosité, appartenance, affection, ambition) sont séparés des variables physiologiques. Aucune valeur aléatoire ajoutée par la GUI. Pas de matière ou énergie consommée deux fois entre les domaines historiques et natifs.

### Observatoire
À la sélection d'un individu, panneau compact des jauges réelles (0–100 % normalisés avec valeur brute/unité si disponible), identité, âge, sexe, activité, parents, enfants, état de gestation si applicable, équipement, état psychique et source de chaque donnée. Jauges de besoins vitaux dans un panneau distinct de la possession. Couleurs accessibles, libellés, état inconnu explicite, actualisation au tick, pas d'invention de données absentes. Le mode yeux peut masquer les données souveraines. Consultation non intrusive, tests FR/EN et tactile.

### Critères d'acceptation VITA
- Pas de naissance après fondation avec population d'un seul sexe, individu isolé ou absence de reproduction admissible ; deux parents effectivement présents et identifiés lors de la conception ; gestation avant naissance ; rejeu identique ; extinction sans réapparition.
- Consommation, croissance, vieillissement et décès attribués une seule fois à l'autorité responsable. Sans eau/nourriture disponible, besoins ne se remplissent pas artificiellement. Les actions d'un individu changent selon ses besoins réels. Aucun seuil d'habitants imposé pour maintenir le gameplay.
- Barres alimentées par contrat public versionné, pas des états de façade. Préserver les tests historiques dans leur mode abstrait, mais distinguer clairement la nouvelle configuration biologique humaine. Vérifier les sauvegardes, temps accéléré et invariants multi-moteurs.

## Reprise PSYCHÉ (W12)
Le prochain lot reprend la signature psychique fictive, l'accordage, le refus, la fragmentation/reconstitution contestable, la possession, le maintien et la libération. Contrats de décision versionnés et ressource de l'Arche bornée ; aucune écriture directe des états internes de ZETA. Les états physiologiques, futurs, demeurent distincts des états psychiques. W12 ne doit pas introduire de reproduction ni de mouvement biologique parallèle. Ne pas promouvoir W11-C sans recette visuelle. Les travaux VITA ne bloquent pas la conception de PSYCHÉ, mais DOMINIUM et RESONANCE doivent respecter leurs contrats.

## W13-VITA-A — 2026-12-01
Profil VITA v1 natif ZETA 1.8.0 actif pour les nouvelles parties. Les anciens journaux 1.7.2 conservent leurs lois et ne sont pas convertis en généalogies inventées. Conceptions mutuelles, gestation, registre à deux parents, cinq jauges et croissance testés ; proximité cellulaire et réserves écologiques abstraites, non bilan HYDROS. Aucun assaut manuel, aucun contrôle reproductif direct, aucun GLB vivant. W13-VITA-B (faune et ports spécifiques), W13-VITA-C (physiologie physique, enfance, apparences et besoins complémentaires), recette interactive restent à traiter. Les 226 exigences V–XV demeurent obligatoires, avant RESONANCE lorsque dépendance. Voir `docs/architecture/W13-VITA-A.md` et `Coupling/contracts/vita-port-v1.md` à la racine.

## W13-VITA-B — FAUNA (premier lot, R6.3)
Décision utilisateur : conserver le mammouth historique, retrouver poissons et oiseaux historiques sous forme GLB ; animaux en GLB, humains/gardien en sprites. ZETA 1.8.1 FAUNA v1 natif, quatre espèces fondatrices fixes, besoins, déplacement discret, reproduction, généalogie et mortalité. Projection et caméra animale de lecture seule. La possession animale, la spéciation, la faune domestiquée, les troupeaux coordonnés, l’intégration physique et les interactions humaines/animales restent ouvertes. Les profils historiques restent inchangés. Voir `docs/architecture/W13-VITA-B-FAUNA.md`.

## W13-VITA-C — PHYSIOLOGIA (R6.5, noyau v1)
Profil 1.8.2 opt-in natif ZETA ; réserve respiratoire, confort thermique, hygiène, charge de maladie et blessures abstraites ; dépendance précoce et soins parentaux locaux par coopération. Dix jauges humaines. Anciennes sauvegardes restaurées. La physiologie physique HYDROS, l’enfance spatiale, les besoins sociaux et de sécurité, les soins avancés et la physiologie animale restent ouverts ; aucune clôture intégrale de VITA. Voir le contrat physiologia-v1 et la recette W13-VITA-C.

## W13-VITA-C.1 — METABOLISMOS (R6.6)
Port physique HYDROS v1 livré pour les humains : réserves environnementales finies, prélèvements en grammes et charge thermique en joules, profil ZETA 1.8.3 compatible avec les anciens. Les réserves de scénario, besoins et soins normalisés ne sont pas un cycle écologique ou métabolique fermé. Les ressources partagées avec la faune, les matériaux des vêtements, l’atmosphère et la thermorégulation dynamique restent ouverts. Voir `docs/architecture/W13-VITA-C.1-METABOLISMOS.md` et `Coupling/contracts/metabolism-v1.md`. Aucune clôture nouvelle des exigences V–XV sans preuve ; recette navigateur ouverte.


## W13-VITA-C.2 — BIOSPHERA (R6.7)
Profil courant partagé entre humains et animaux, registre HYDROS unique pour eau, nourriture et oxygène ; réserves finies, pas de cycle écologique fermé. Le responsable accepte les ruptures de sauvegarde si elles deviennent nécessaires ; aucun profil ancien ne doit bloquer l’évolution des moteurs. Les profils historiques conservés ne sont jamais activés par défaut dans ARKHÉ ou le laboratoire principal couplé. La version publique ZETA représente la livraison, non le profil historique. Source unique des versions : workspace.json ; verrou runtime contrôlé par le lanceur. Voir rapport et architecture. La prochaine étape RESONANCE peut s’appuyer sur ces contrats ; prédation physique, nutrition énergétique, thermorégulation animale, recyclage et fabrication isolante demeurent des chantiers explicites.
