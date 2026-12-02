# W13-A — DOMINIUM : incarnation native, candidat

ARKHÉ 0.0.12 → COUPLING 0.2.3 → ZETA 1.7.2 (motorPort 1), HYDROS 1.0.1 (kinematics 1 et transferts natifs), MORPHOS 1.0.0 (raster existant). Les trois moteurs demeurent indépendants. Aucun assaut manuel, aucun GLB vivant, une population ZETA par partie.

## Contrôle
Le joueur établit une liaison PSYCHÉ puis active Incarner. La caméra aux yeux et le contrôle sont indépendants : sortir du contrôle ne rompt pas la liaison, observer n'agit pas. Les commandes cardinales clavier/tactiles demandent une cellule voisine ; chaque commande acceptée fait avancer toute la population d'un tick. Coût moteur 12 E en plus du maintien. Les intentions natives rest/forage/experiment/communicate/cooperate passent par ZETA, avec pair local si nécessaire. Une commande ne garantit pas la réussite matérielle de l'activité. La reproduction n'est pas commandable. Voir `../../Coupling/contracts/motor-port-v1.md`.

## Trajet
Le port HYDROS teste le trajet projeté, échantillonné tous les 0,2 m au maximum horizontalement, rayon 0,29 m, hauteur 1,75 m, pente maximale 0,5, distance maximale 12 m. La clairière actuellement déclarée couvre x=[4,5;25,5], z=[-17,5;17,5], sans obstacle statique déclaré. Les segments de marche sont rendus à vitesse bornée par le système W11-C. Ce n'est pas une navigation continue ni une intégration des forces ; les agents autonomes restent projetés sur les cellules. Les axes cardinaux sont ceux du monde, non relatifs au regard.

## Inventaire
À la fondation, une réserve physique distincte de MATTER contient une pierre cubique de 80 mm, 1280 g par agent initial (24 par défaut), dans la limite de 80. Les pierres proviennent du stock déclaré `dominium-native-stone@1`, non d'une extraction du paysage. Aucun stock supplémentaire lors d'une naissance. Ramasser/déposer : portée de 1,2 m, même cellule, capacité d'un objet, propriété validée par HYDROS ; coût 12 E, sans tick. Une libération laisse l'objet à son propriétaire ; une disparition le dépose à la dernière position observée. La forme et la matière physiques déterminent le sprite MORPHOS 128 px au sol ; atlas humains 256 px inchangés. L'objet porté est affiché dans l'inventaire seulement. Pas de fabrication ni fusion des stocks expérimentaux.

## Reprise
Format arkhe-dominium v1 : ancre PSYCHÉ, commandes ordonnées, témoin PSYCHÉ/ZETA et instantané HYDROS, rejeu et comparaison canonique. Import W11/W12 sans réserve rétroactive. Horizon 2048 ticks, journaux bornés à 4096 commandes ; capacité d'identifiants propriétaires natifs jusqu'à 1023. Les restaurations invalides sont refusées. Hôte local de confiance, pas d'autorisation réseau.

## Suite
W13-B doit traiter navigation continue et collisions (y compris dynamiques), articulations et équipement porté cohérent avec les atlas haute résolution, interopérabilité de la fabrication, recette interactive. VITA : besoins biologiques, reproduction à deux parents et gestation, faune, extinction ; non encore implémentés. W14–W17 : couverture V–XV complète, aucune onde n'est déclarée entièrement validée en jeu.
