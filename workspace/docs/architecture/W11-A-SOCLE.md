# W11-A — SOCLE : architecture et limites

## Autorités
ZETA décide et conserve ses connaissances ; HYDROS calcule la physique ; MORPHOS définit les formes ; ARKHÉ orchestre l'expérience du joueur via les adaptateurs de COUPLING. Les moteurs n'importent pas leurs voisins. Le port synchrone MATTER v1 est validé par ZETA puis injecté dans chaque session, restauration et rejeu. Le fournisseur est HYDROS 1.0.0 public. Un fournisseur absent ne doit pas être remplacé par une physique locale. L'inscription globale explicite est réservée à la compatibilité des entrées historiques.

Le registre MATTER historique est une instance HYDROS distincte du système d'inventaire natif des laboratoires de fabrication. Ces domaines sont isolés ; la fabrication native initialise sa session ZETA sans MATTER. Aucun transfert ou inventaire partagé n'est revendiqué. La migration vers une autorité de population unique appartient à OCULUS ; l'unification matérielle éventuelle doit respecter conservation et transactions.

## Migration des packages
MORPHOS-engine devient MORPHOS ; ancien référentiel dans docs/history/MORPHOS-R2. Integration devient Coupling/adapters/fabrication ; Anatomy, Imago, Emergence, Persistence deviennent les sous-packages correspondants de Coupling ; IntegrationSDK devient Coupling/tests/sdk. Interfaces de laboratoire sous labs/ ; serveur commun dans tools/. Les packages restent testables séparément pour limiter le risque de régression.

## Compatibilité
ZETA accepte les checkpoints W10 1.7.0 avec fournisseur compatible ; fixtures réelles de trois politiques MATTER et session SDK. Persistance portable v2 : export v1 vérifié par rejeu, chaîne de hachage et état final avant création du nouveau stockage. Pour SQLite v1 utiliser l'export W10, ne pas modifier la base originale ; commandes dans README. Le champ historique wave reste dans les snapshots ARKHÉ pour compatibilité, mais aucune commande de déclenchement ne subsiste. Les actions de combat internes ne constituent pas une politique autonome d'assaut.

## Écarts et recette
Pas de nouveau pouvoir, de suivi caméra ou de population fusionnée. Le projet reste à W11-A. Les versions sont incrémentées selon les changements ; la version HYDROS et MORPHOS reste 1.0.0. Tests physiques Node et contrôles HTTP documentés dans reports/W11-A. Installation npm bloquée par DNS, Chromium interdit les URL locales ; aucune validation WebGL ni interaction navigateur revendiquée. Valider sur appareil avant promotion de la prochaine étape.
