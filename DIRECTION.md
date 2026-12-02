# COUPLING — Direction de l'orchestration

Coordonner ZETA, HYDROS et MORPHOS par adaptateurs et contrats versionnés. Ordre des ticks, transactions, synchronisation, budgets fictifs Ψ, sauvegardes et rejeu. Ne pas dupliquer leurs autorités. Le noyau d'orchestration doit rester réutilisable ; les adaptateurs spécifiques au jeu sont isolés.

## Trajectoire autonome (cibles, non livraisons)
- 0.2.30 : base RESILIENTIA / CIRCULATIO v4.
- 0.3.0 CONTRACTUS : négociation de capacités et contrats génériques.
- 0.4.0 TEMPORIS : synchronisation multifréquence.
- 0.5.0 TRANSACTIO : atomicité, idempotence et cohérence.
- 0.6.0 CAUSALITAS : ordre causal.
- 0.7.0 PERSISTENTIA : checkpoints distribués et restauration.
- 0.8.0 SCALABILITAS : budgets et parallélisation.
- 0.9.0 VERIFICATIO : invariants inter-frameworks.
- 1.0.0 UNIVERSALIS : orchestrateur générique stabilisé.

AETAS, OECONOMIA et CIVILISATION restent des rendez-vous d'intégration, sans imposer les versions natives. Préserver les dépendances épinglées par SHA, la matrice de compatibilité et les validations inter-dépôts. Liaison Ψ aux cycles uniquement selon un contrat explicite respectant les 120 ondes existantes. Aucun effet arbitraire. Chaque jalon doit être testable avec des fournisseurs fictifs indépendants d'ARKHÉ.

## Règles communes
Une autorité par état ; contrats publics versionnés ; tests reproductibles ; aucune dépendance circulaire ; pas de régression silencieuse. Les frameworks doivent rester réutilisables hors du jeu. Les résultats contrôlés et les émergences spontanées sont distingués. Toute rupture de contrat exige une version, une note de migration et une validation chez les consommateurs. Les seuils de simulation sont provisoires. VITA AETERNA relève de la physique fictive du jeu, pas de la biologie médicale.

## Collaboration
Publier les incréments validés directement sur main, sans branche supplémentaire ni push forcé. Vérifier la tête courante, préserver les modifications concurrentes, documenter les invariants et joindre les tests. Aucun secret ni ressource tierce non autorisée. Le code et la documentation originaux sont sous licence MIT (voir LICENSE). Les éléments tiers conservent leurs licences respectives ; vérifier leurs droits de redistribution avant inclusion.
