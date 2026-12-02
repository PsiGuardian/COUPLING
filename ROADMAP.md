# Feuille de route — COUPLING

CIRCULATIO v4 et RESILIENTIA ; liaison Ψ explicite sans modifier arbitrairement les 120 ondes ; AETAS, OECONOMIA et intégration des états persistants.

Les étapes ne constituent pas une certification de fonctionnalités non testées.

## Cycle autonome — Orchestration générique (2 décembre 2026)

Voir [MISSION.md](MISSION.md). Base constatée : 0.2.30. Les versions sont des cibles indépendantes de ZETA, HYDROS, MORPHOS et ARKHÉ.

| Version | Jalon | Livrable et critère de sortie |
|---|---|---|
| 0.3.0 | CONTRACTUS | Registre de capacités, identité, versions, références, unités et repères ; négociation et refus explicites |
| 0.4.0 | TEMPORIS | Horloges, fréquences et synchronisation des observations |
| 0.5.0 | TRANSACTIO | Intentions, commandes, résultats autoritatifs, idempotence et atomicité selon garanties des fournisseurs |
| 0.6.0 | CAUSALITAS | Événements observables, provenance d'audit séparée et ordre causal |
| 0.7.0 | PERSISTENTIA | Checkpoints cohérents, sauvegarde/restauration et rejeu |
| 0.8.0 | SCALABILITAS | Budgets, parallélisation et mesures reproductibles |
| 0.9.0 | VERIFICATIO | Projections clientes, invariants et recette multi-fournisseurs |
| 1.0.0 | UNIVERSALIS | Noyau indépendant du jeu, adaptateurs isolés et contrats stables |

Préserver les contrats AETAS et historiques. Recette pierres/boue : distinguer demande, admission, exécution, résultat, projection sensorielle et apprentissage ; vérifier refus, duplication, référence périmée, unités incompatibles, confidentialité, restauration et échecs. Tester chaque étape avec fournisseurs fictifs puis avec versions natives épinglées par SHA. Ne pas imposer une version commune aux moteurs. Aucun succès physique ou cognitif déduit d'une commande.

### État de publication CONTRACTUS
0.3.0 publié : [commit 58e0daf](https://github.com/PsiGuardian/COUPLING/commit/58e0daf27678e7c6c33126b6a7c65872c5ee5e22), [CI post-promotion](https://github.com/PsiGuardian/COUPLING/actions/runs/46834820439), [rapport](contracts/contractus-validation.md). Prochain jalon autonome : 0.4.0 TEMPORIS. Les commandes mutantes, transactions durables et compatibilités de plages ne sont pas déclarées achevées.

### État de publication TEMPORIS
0.4.0 publié : [commit 049c0cc](https://github.com/PsiGuardian/COUPLING/commit/049c0cc87729b7857d8b76542e264b38ac0d3f69), [CI post-promotion](https://github.com/PsiGuardian/COUPLING/actions/runs/46836890071), [rapport](contracts/temporis-validation.md). Prochain jalon autonome : 0.5.0 TRANSACTIO. Le port de représentation MORPHOS est un chantier transversal et ne change pas cette timeline.

### État de publication TRANSACTIO
0.5.0 publié : [commit 5b9f606](https://github.com/PsiGuardian/COUPLING/commit/5b9f60694b5d123808b6d1244d9f2478d1d093aa), [CI](https://github.com/PsiGuardian/COUPLING/actions/runs/46841175451), [rapport](contracts/transactio-v1-candidate.md). CI post-promotion : trois jobs ciblés réussis (5/5 physique, 5/5 représentation, 4/4 providers), 502 empreintes vérifiées ; le job global n'était pas terminé lors de cette consignation. La CI complète du candidat précédent est verte. Prochain jalon autonome : 0.6.0 CAUSALITAS. Les compensations doivent rester de nouvelles transactions natives autorisées ; la persistance globale et l'activation en jeu ne sont pas déclarées achevées.

### État de publication CAUSALITAS
0.6.0 publié : [commit 9695f40](https://github.com/PsiGuardian/COUPLING/commit/9695f40a2160972ed91a281eddf72c5e004a00d0). CI complète du candidat réussie (1 315 exécutions sans échec). Trois recettes ciblées post-promotion réussies (5/5, 5/5, 6/6), manifeste de 504 fichiers vérifié ; job global post-promotion non terminé au dernier contrôle. [Rapport CI](https://github.com/PsiGuardian/COUPLING/actions/runs/46843459393). [Rapport et limites](contracts/causalitas-v1-candidate.md). Prochain jalon autonome : 0.7.0 PERSISTENTIA. Les nouveaux parcours restent opt-in ; aucune activation en jeu ou découverte technologique générale n'est présumée.

### État du candidat PERSISTENTIA
0.7.0 candidat sur main : [commit 11fedf7](https://github.com/PsiGuardian/COUPLING/commit/11fedf71e9d0a2a4bd215a5a808f1b564aea6ed9), [CI 1332/1332](https://github.com/PsiGuardian/COUPLING/actions/runs/46845763094), [rapport et condition de promotion](contracts/persistentia-v1-candidate.md). Les quatre jobs du candidat sont réussis. Promotion conditionnée à la synchronisation des métadonnées ARKHÉ et à la CI de la composition finale. Prochain jalon après promotion : 0.8.0 SCALABILITAS.

### État du candidat SCALABILITAS
0.8.0 candidat sur main : [commit e2afb0b](https://github.com/PsiGuardian/COUPLING/commit/e2afb0b115cec832b8ae1f1f349d5cc7d67197eb), [CI 1342/1342](https://github.com/PsiGuardian/COUPLING/actions/runs/46847639098), [rapport](contracts/scalabilitas-v1-candidate.md). Budgets natifs, indexation, graphe optimisé, transmission différentielle et workers CPU de lecture validés. Promotion après PERSISTENTIA et synchronisation de la composition de référence. Prochain jalon autonome après promotion : 0.9.0 VERIFICATIO.

### État du candidat VERIFICATIO
0.9.0 candidat sur main : [commit 12f7fa6](https://github.com/PsiGuardian/COUPLING/commit/12f7fa6844aa10e441d058e6bcb118f8e7456986), [CI 1347/1347](https://github.com/PsiGuardian/COUPLING/actions/runs/46849992983), [rapport](contracts/verificatio-v1-candidate.md). Six jobs réussis, 23 tests ciblés, 511 empreintes runtime. Promotion après PERSISTENTIA et SCALABILITAS et synchronisation de la composition de référence. Prochain jalon autonome après promotion : 1.0.0 UNIVERSALIS.

### État du candidat UNIVERSALIS
SDK v1 candidat à COUPLING 1.0.0 : [commit e40b711](https://github.com/PsiGuardian/COUPLING/commit/e40b711cd5eb977453abcbaac7c8fa736c14360c), [FABER 6c1eed8](https://github.com/PsiGuardian/COUPLING/commit/6c1eed8dc33450d69ad90b67704ec8eaaa48c506), [CI 1472/1472](https://github.com/PsiGuardian/COUPLING/actions/runs/46852598907), [rapport](contracts/universalis-v1-candidate.md). Huit jobs réussis, 25 tests ciblés, 548 empreintes. Promotion des versions 0.7.0 à 1.0.0 après synchronisation de la composition de référence. Finalisation de la recette FABER complète et intégration des intentions matérielles autonomes à coordonner avec ZETA INTELLIGENTIA/SAPIENTIA et les autorités natives.

### Raccordement INTELLIGENTIA / FABER construction
[Port agence et liaisons natives](contracts/intelligentia-agency-candidate.md), [CI 1473/1473 et 26/26 ciblés](https://github.com/PsiGuardian/COUPLING/actions/runs/46855738570). Recette ZETA 1.27.0, HYDROS et MORPHOS épinglés ; sauvegarde entre geste confirmé et apprentissage. Les limites de locomotion et de construction depuis matière brute restent ouvertes. Promotion UNIVERSALIS toujours conditionnée à la composition de référence.

### SAPIENTIA — orchestration candidate
[Contrat et rapport](contracts/sapientia-v2-candidate.md), [CI 1476/1476 et 29 tests ciblés](https://github.com/PsiGuardian/COUPLING/actions/runs/46861113768). Flux perceptif v2, pilote de barrière, navigation native et préparation de mélange depuis matières brutes validés. Candidats UNIVERSALIS et SAPIENTIA encore distincts des versions officielles historiques ; synchronisation des métadonnées et corps physiques, puis recette de construction complète et validation collective restent nécessaires.
