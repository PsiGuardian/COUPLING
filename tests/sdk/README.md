> W11-A : package désormais situé dans `Coupling/tests/sdk/`. Depuis la racine du Workspace : `npm --prefix Coupling/tests/sdk test`. Les exemples de chemins des lots historiques ci-dessous sont archivés ; les imports du code ont été migrés. Voir le README racine et Coupling/README.md.

# W10 — audit d'intégration MORPHOS 1.0

MORPHOS-engine fournit le SDK indépendant. W4–W9 restent les adaptateurs de référence. Le test croisé crée deux civilisations identiques, attend une pièce réellement fabriquée, l'associe à son détenteur via la commande W9, compose le sprite historique HUM-001 et génère un sprite de la pièce avec le Worker SDK. Il contrôle l'égalité du checkpoint avant/après les lectures, la reprise, le tick suivant face au témoin, puis le rejeu complet. Aucun GLB de personnage ni nouvelle action ZETA. Le test a révélé une contamination des identifiants de transport ZETA dans W9 : les lectures d'inventaire/apparence font désormais abandonner l'instance transitoire, et le rejeu reproduit la validation préalable des commandes avant application. Le journal W9 V1 et son étiquette historique `morphos:0.6.0` restent inchangés pour le périmètre historique du checkpoint. Une sauvegarde ancienne dont les empreintes sont incohérentes avec le rejeu n'est pas réparée ni acceptée silencieusement. Export préalable recommandé. Les sources W9 originales restent dans l'archive précédente.

## Exécution

```sh
npm test
```

Node.js 22.13+ (SQLite intégré). Aucun service externe. Les journaux de toutes les suites exécutées sont dans `results/`. Le jeu ARKHÉ actif reste inchangé ; les adaptateurs W10 restent des laboratoires externes. Le SDK ne s'approprie pas les états ZETA et HYDROS.
