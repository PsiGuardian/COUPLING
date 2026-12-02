# ARKHÉ — Workspace W4 / nettoyage SPRITES

Archive complète de l'espace actif : ARKHÉ 0.0.7, ZETA 1.7.0 (avec HYDROS 0.1.0), Coupling 0.1.1 et référentiel MORPHOS R2. Aucun GLB de personnage ni master réaliste, aucun MakeHuman. L'ancien Workspace W1–W3 doit être conservé séparément pour les sources historiques et licences ; cette archive ne supprime pas tes fichiers locaux.

## Installation
Extraire dans un nouveau dossier, **ne pas superposer sur un ancien Workspace**. Les fichiers absents ne seraient pas supprimés par `unzip -o`. Conserver aussi toute version indépendante plus récente de MORPHOS ou ZETA.
```sh
cd ARKHE-Workspace-W4
chmod +x lancer.sh
./lancer.sh 8080 8081 --tests
```
ARKHÉ : http://127.0.0.1:8080/ ; atelier sprites : http://127.0.0.1:8080/artlab/ ; ZETA : http://127.0.0.1:8081/.
Pour le laboratoire de couplage, dans un autre terminal depuis cette racine :
```sh
PORT=8082 npm --prefix Coupling run serve
```
Vérifier l'intégrité avec `sha256sum -c SHA256SUMS`. Les rapports W1–W3 sont historiques et ne décrivent pas les fichiers actuels. Aucun modèle source ancien ni archive lourde n'est requis.

## État
Le jeu possède ses propres agents historiques ; le laboratoire Coupling utilise ZETA. MORPHOS n'est pas encore intégré ; son dossier ne contient que des instructions. Les tests de simulation et d'assets sont réalisés, mais la recette WebGL et les performances réelles restent ouvertes.

## W5 — laboratoire de raccordement (ajout indépendant)

Le jeu ARKHÉ reste en 0.0.7 et Coupling W4 reste inchangé. Le dossier `MORPHOS/` conserve le référentiel R2 ; `MORPHOS-engine/` contient le moteur 0.6.0 et `HYDROS/` le moteur natif 1.0.0 fourni. `Integration/` contient le laboratoire W5 indépendant. Ne pas écraser un workspace actif : extraire dans un nouveau dossier. Pour tester W5 :

```sh
cd Integration
npm test
npm run demo
npm run serve
```

Ouvrir http://127.0.0.1:8083/. Voir `Integration/README.md` pour périmètre, refus de granularité, sauvegardes, sécurité et limites. Pas de migration des populations historiques ni d'équipement dynamique du rig historique. La version exécutable ARKHÉ n'est pas incrémentée. Pour revenir à W4, utiliser l'archive W4 originale ; aucun état joueur n'a été importé.

## W6 — Anatomy / RIG-001
Le nouveau laboratoire externe `Anatomy/` reconstruit les 16 articulations HUM-001 et 17 points d'attache proposés à partir des sources procédurales historiques. Voir [Anatomy/README.md](Anatomy/README.md), `cd Anatomy && npm test && npm run serve` (port 8084). W5, les quatre moteurs et les atlas historiques sont préservés. Diagnostic uniquement, pas de rendu équipé avec occlusion ni de migration du jeu.

## W7 — IMAGO historique
Le laboratoire `Imago/` compose les inventions MORPHOS et les vrais sprites HUM-001 avec un tampon de profondeur commun. Les 1 920 vues reproduisent les pixels visibles historiques sans GLB. Les quatre noyaux, les atlas du jeu et les laboratoires précédents sont conservés. `cd Imago && npm test && npm run serve` (port 8085), voir [Imago/README.md](Imago/README.md). Candidats visuels uniquement, pas de promotion de gameplay. Recette interactive et mobile, profils animaux, morphologie corporelle dynamique, cache GPU, EMERGENCE natif et persistance commune restent à traiter.

## W8 — EMERGENCE natif

`Emergence/` contient le laboratoire d'apprentissage et de transmission des propositions de découpage HYDROS 1.0, les contrôles de propriété et le raccordement des fragments fabriqués au compositeur historique W7. Voir `Emergence/README.md`. `cd Emergence && npm test && npm run demo`. Les noyaux et le jeu actif restent inchangés. La sauvegarde durable commune W9 n'est pas livrée.

## W9 — PERSISTENCE
`Persistence/` fournit une sauvegarde transactionnelle locale du laboratoire W8 avec journal, reprise et export portable. Voir `Persistence/README.md`. `cd Persistence && npm test && npm run demo`. Le jeu actif n'est pas migré; les quatre noyaux restent inchangés.

## W10 — MORPHOS 1.0.0 / INTEGRATION

`MORPHOS-engine/` est désormais le paquet autonome 1.0.0, compilateur historique 0.4.0, protocole SDK V1. `IntegrationSDK/` contient le test croisé avec W9 et le rendu historique. Le correctif de rejeu W9 isole les lectures de la numérotation des commandes persistées ; voir [IntegrationSDK/README.md](IntegrationSDK/README.md). Les quatre moteurs restent indépendants et le jeu actif n'est pas migré. Aucun GLB de personnage.

```sh
(cd MORPHOS-engine && npm test)
(cd IntegrationSDK && npm test)
```
