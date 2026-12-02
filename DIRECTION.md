# COUPLING — Direction de l'orchestration

Coordonner ZETA, HYDROS et MORPHOS par adaptateurs et contrats versionnés. Ordre des ticks, transactions, synchronisation, budgets fictifs Ψ, sauvegardes et rejeu. Ne pas dupliquer leurs autorités. Le noyau d'orchestration doit rester réutilisable ; les adaptateurs spécifiques au jeu sont isolés.

## Trajectoire
- 0.2.30 : candidat RESILIENTIA, CIRCULATIO v4 et exposition des signaux de récupération.
- Dépendances épinglées par SHA, matrice de compatibilité et validation inter-dépôts.
- Liaison Ψ aux cycles uniquement selon un contrat explicite respectant les 120 ondes existantes ; aucun effet ajouté arbitrairement.
- AETAS, OECONOMIA, CIVILISATION : synchronisation et persistance des états natifs, conservation et transactions cohérentes.

## Règles communes
Une autorité par état ; contrats publics versionnés ; tests reproductibles ; aucune dépendance circulaire ; pas de régression silencieuse. Les frameworks doivent rester réutilisables hors du jeu. Les résultats contrôlés et les émergences spontanées sont distingués. Toute rupture de contrat exige une version, une note de migration et une validation chez les consommateurs. Les seuils de simulation sont provisoires. VITA AETERNA relève de la physique fictive du jeu, pas de la biologie médicale.

## Collaboration
Travailler sur une branche feature/fix, ouvrir une pull request, documenter les invariants et joindre les tests. Aucun secret ni ressource tierce non autorisée. Le code et la documentation originaux sont sous licence MIT (voir LICENSE). Les éléments tiers conservent leurs licences respectives ; vérifier leurs droits de redistribution avant inclusion.
