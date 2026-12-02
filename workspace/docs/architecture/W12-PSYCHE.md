# W12 — PSYCHÉ / contrat v1

Le module `Coupling/src/psyche.js` gère exclusivement l'état fictif des liaisons de l'Arche. ZETA reste l'unique autorité démographique et décisionnelle, HYDROS la physique, MORPHOS les formes. Aucune duplication de moteur. Les trois frameworks sont inchangés. L'identité de la signature est dérivée de la graine ZETA et de l'identifiant vivant ; les valeurs sont des paramètres ludiques, pas des traits scientifiques ou psychologiques. Stabilité est informative à ce stade. Adaptation, cohérence et autonomie évoluent avec l'histoire de la liaison. Les morts ne sont jamais réassignés.

## Cycle
Accordage → intrusion → confrontation → fragmentation éventuelle → reconstitution → liaison établie → maintien ; branches de rejet, récupération spontanée, libération, rupture, épuisement, disparition. Une fragmentation non reconstituée récupère spontanément. Pas de réussite garantie ; la reconstitution est une opération abstraite sur la liaison fictive. L'énergie est bornée à 1000, activation 30, maintien 5 + plafond(puissance/5) par tick, suggestion 12. Régénération 16/tick hors liaison. Une liaison maximum. Tous ces paramètres sont des choix de prototype à calibrer. La cohérence est récupérable, l'adaptation persiste pour les vivants. Les commandes n'avancent pas le temps. Les ticks accélérés exécutent chaque étape et non une approximation.

## Effet réel et limites
La liaison autorise une suggestion d'action existante (`forage`, `explore`, `experiment`, `communicate`, `cooperate`, `rest`) via le SDK ZETA V1 `action-suggestion` d'une durée d'un tick. ZETA peut choisir une autre action. Ni déplacement direct, ni reproduction commandée, ni manipulation matérielle, ni assaut. La libération annule une suggestion encore active. Les états de liaison n'injectent pas de faux souvenirs ni d'autres effets de ZETA. La perception et la culture évoluent seulement selon les capacités déjà présentes de ZETA. W13 doit créer le vrai contrat d'intentions motrices ; W14 la composition multicanal. Les autres ondes restent à développer. Le canal expérimental Ψ W11 est retiré du jeu actif mais disponible dans le laboratoire ZETA ; pas de bypass de coût.

## Persistance
Le format `arkhe-psyche` v1 contient une ancre ZETA (save SDK), les commandes PSYCHÉ acceptées, le checkpoint final ZETA, et l'état final PSYCHÉ. Restauration dans un nouveau Worker : replay de l'ancre, de toutes les commandes puis comparaison canonique des deux états. Le changement de Worker n'intervient qu'après réussite. Les exports ZETA W11 restent importables, sans prétendre reconstituer une ancienne signature PSYCHÉ. Horizon actuel 2048 ticks ; journal PSYCHÉ borné à 4096 commandes ; capacité à long terme à développer dans AETERNUM. Les fichiers ne sont pas signés : la cohérence de rejeu n'est pas une preuve d'authenticité.

## Interface
Les jauges correspondent aux états du modèle de liaison, pas aux besoins vitaux. La caméra aux yeux demeure une observation non intrusive, commandes Ω indisponibles dans ce mode. Contrôle du personnage indépendant de la sélection ; la liaison conserve l'identité même si l'on observe quelqu'un d'autre. Aucun GLB d'être vivant ajouté. Les corrections W11-C demeurent inchangées.

## Recette
Tests déterministes avec ZETA réel et fournisseur HYDROS externe. Rendu WebGL, gestes tactiles, qualité des sprites et équilibrage restent à valider sur appareil. Aucun résultat de civilisation émergente revendiqué. Voir `docs/governance/13_COUVERTURE_ONDES_V_XV.md`.
