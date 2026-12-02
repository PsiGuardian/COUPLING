# VITA — contrat public v1

Profil opt-in `config.biology = "vita-v1"`, sélectionné à la fondation d'une nouvelle partie ARKHÉ. Le moteur ZETA 1.8.0 produit un checkpoint 1.8.0 dans ce profil ; sans le profil, son comportement et son format historique 1.7.2 restent inchangés. `VERSION` reste la version du format historique pour les clients existants, `RELEASE_VERSION` identifie la livraison 1.8.0. Le SDK v1 publie la version effective du profil dans `capabilities` et `exportSave`. Aucun changement rétroactif des journaux.

## Observation (extension additive)
- `agents[].vita`: `sex` (female/male), `stage` (juvenile/adult/elder), `growth` (0.38–1), `health`, `satiety`, `hydration`, `energy`, `rest` (0–100), `parents` (0 pour fondateur, 2 pour naissance), `gestation` (null ou père identifié, conception, échéance et traits héritables).
- `biology`: `version:1`, `lineage` (registre de toutes les identités y compris décès), `conceptions` (registre de conception et issue), `water` (stock écologique par cellule et capacité). Pas de fabrication de données par COUPLING ou ARKHÉ.
- `parent` historique demeure la mère pour les modules culturels existants. `vita.parents` fournit la filiation biologique complète, distincte de la transmission culturelle.
- Toute commande motrice ou suggestion visant directement `reproduce` est refusée en VITA. Les actions reproductives sont choisies par les agents eux-mêmes et validées après résolution des autres actions.
- Les champs biologiques restent soumis à comparaison exacte au rejeu. La tolérance W13-C sur les deux scores MATTER ne s'étend pas à VITA.

## Limites du modèle
Temps discret, unités normalisées et stocks écologiques abstraits. Pas de conversion en litres, joules ou années humaines ; pas de bilan physique HYDROS unifié. Proximité = cellule commune, pas mesure de contact réelle. Capacité de population conservée comme limite de calcul, issue `capacity` explicitement enregistrée à l'échéance ; pas de repeuplement. Pas de commande de conception, pas de représentation sexuelle explicite. La faune et ses ports sensoriels/moteurs, la physiologie thermique/respiratoire, les maladies et l'enfance dépendante sont des lots ouverts.
