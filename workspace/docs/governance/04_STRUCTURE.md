# Restructuration du Workspace — proposition W11-A
Le rangement doit préserver la séparation des responsabilités et la capacité de distribution indépendante. Garder les quatre noms racine pour limiter les changements de lancement. Aucun sous-module expérimental ne doit devenir une dépendance implicite du runtime.

```text
ARKHE-Workspace/
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── workspace.json          # versions, contrats, chemins, profils
├── lancer.sh               # profil jeu/laboratoires, ports paramétrables
├── SHA256SUMS
├── ARKHE/                  # jeu et client web
├── ZETA/                   # cognition, sans physique embarquée
├── HYDROS/                 # unique moteur physique
├── MORPHOS/                # moteur 1.1.0 et sa documentation
├── Coupling/
│   ├── contracts/          # schémas versionnés, capacités
│   ├── adapters/           # zeta, hydros, morphos, arkhe
│   ├── src/                # session, tick, projection, événements
│   ├── anatomy/            # rig et profils ARKHÉ historiques
│   ├── imago/              # composition et ressources historiques
│   ├── emergence/          # politiques expérimentales et provenance
│   ├── persistence/        # journal, checkpoints, migrations
│   └── tests/              # tests croisés
├── labs/                   # interfaces et démonstrations non production
│   ├── projection/
│   ├── fabrication/
│   ├── anatomy/
│   ├── imago/
│   └── emergence/
├── docs/
│   ├── governance/         # R6, décisions et feuille de route
│   ├── architecture/       # contrats et documentation de déploiement
│   └── history/            # index des références W1–W10 et rapports
└── tools/                  # audit, build, tests transversaux
```

| Emplacement W10 | Destination proposée | Condition |
|---|---|---|
| ARKHE | ARKHE | Préserver frontend et comportement légitime ; retirer commandes d'assaut manuel. |
| ZETA/src/hydros | supprimé | Uniquement après migration des appels, des tests et sauvegardes. |
| HYDROS | HYDROS | Paquet autonome conservé ; ne pas aplatir ses sources par commodité. |
| MORPHOS-engine | MORPHOS | Déplacer le paquet canonique et ses assets, pas fusion destructive. |
| MORPHOS (R2) | MORPHOS/docs/foundation ou docs/history | Préserver le référentiel ; éviter d'écraser les docs du moteur. |
| Coupling | Coupling/src + labs/projection | Conserver la projection et ses tests. |
| Integration | Coupling/adapters + labs/fabrication | Regrouper les contrats réellement réutilisables et isoler les fixtures. |
| Anatomy | Coupling/anatomy + labs/anatomy | Préserver offsets et provenance, conserver générateurs hors frontend. |
| Imago | Coupling/imago + labs/imago | Préserver atlas, profondeur et tests de pixels. |
| Emergence | Coupling/emergence + labs/emergence | Ne pas promouvoir les politiques expérimentales sans recette. |
| Persistence | Coupling/persistence | Versionner les formats W9/W10, garder la possibilité de relire les exports. |
| IntegrationSDK | Coupling/tests/sdk | Conserver le test croisé W10, rapports datés en historique. |

## Méthode de tri
Inventorier chaque fichier, identifier les imports, URLs, scripts, tests et manifests avant déplacement. Déplacer en lots vérifiables ; lister anciens/nouveaux chemins et fichiers supprimés avec justification. Corriger les chemins de serveurs/labs et les références de scripts ; ne pas exposer l'ensemble du Workspace par HTTP. Ne jamais copier les moteurs pour résoudre des chemins relatifs. Le référentiel historique doit être consultable sans contredire AGENTS actif. Les anciennes archives W1–W10 restent hors de l'arborescence distribuée ; aucune suppression sur la machine utilisateur.

Le lanceur doit fonctionner depuis n'importe quel répertoire, détecter les ports occupés, permettre le choix des profils, lancer une unique session de jeu, arrêter tous les processus et exécuter les suites dans leurs propres packages. Les laboratoires historiques peuvent rester lancés séparément. Une livraison de déplacement/suppression exige une archive complète à extraire dans un nouveau dossier, et une procédure de migration des seules données compatibles. Les chemins ci-dessus sont proposés, à valider par les imports et tests avant promotion.
